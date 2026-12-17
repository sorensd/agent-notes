// Offline by default. Only a validated catalog URL is sent when --fetch is explicit.
import {readFileSync, lstatSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'

export const catalog = JSON.parse(readFileSync(new URL('../site/catalog.json',import.meta.url),'utf8'))
const safe = /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/
export function validate(entries) {
  const seen = new Set()
  if (!Array.isArray(entries) || !entries.length) throw Error('Missing skills')
  for(const e of entries) {
    const fields = [e.repo,e.id,e.path,e.vendor,e.title,e.description,e.checked,e.sha,e.sha256]
    if(fields.some(x=>typeof x!=='string'||!x.trim()) ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id) || e.id.length>64 ||
      !/^[a-f0-9]{40}$/.test(e.sha) || !/^[a-f0-9]{64}$/.test(e.sha256) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.checked) ||
      e.repo.split('/').length!==2 || !e.repo.split('/').every(x=>safe.test(x)) ||
      !e.path.endsWith('/SKILL.md') || !e.path.split('/').every(x=>safe.test(x)) ||
      [e.files,e.keywords,e.packages].some(a=>!Array.isArray(a)||a.some(x=>typeof x!=='string'||!x.trim())) ||
      e.files.some(x=>x.split('/').some(y=>!y||y==='..'||y==='.'||y.includes('\\'))) ||
      seen.has(e.id)) throw Error('Invalid or duplicate catalog entry: '+e.id)
    seen.add(e.id)
  }
}
validate(catalog)

export function find(project,task) {
  const exists = filename => {
    let path=project
    for(const part of filename.split('/')) {
      path=resolve(path,part)
      const info=lstatSync(path,{throwIfNoEntry:false})
      if(!info||info.isSymbolicLink()) return false
    }
    return true
  }
  const packages=new Set()
  const manifest=resolve(project,'package.json')
  if(exists('package.json') && lstatSync(manifest).isFile()) {
    if(lstatSync(manifest).size>2_000_000) throw Error('Oversized package.json')
    const pkg=JSON.parse(readFileSync(manifest,'utf8'))
    for(const key of ['dependencies','devDependencies','peerDependencies','optionalDependencies']) {
      for(const name of Object.keys(pkg[key]||{})) packages.add(name)
    }
  }
  const words=s=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
  const query=words(task)
  return catalog.map(e=>{
    const files=e.files.filter(exists)
    const deps=e.packages.filter(x=>packages.has(x))
    const terms=[...new Set([e.vendor,e.id,...e.keywords])].filter(x=>query.includes(words(x)))
    const score=(query.includes(words(e.id))?100:0)+10*terms.length+4*deps.length+2*files.length
    return {id:e.id,title:e.title,score,signals:[...new Set([...terms,...deps,...files])],
      source:'https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path,
      checked:e.checked,install:'npx skills add '+e.repo+' --skill '+e.id}
  }).filter(e=>e.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,5)
}

export async function retrieve(id,request=fetch) {
  const e=catalog.find(x=>x.id===id)
  if(!e) throw Error('Unknown skill')
  const response=await request('https://raw.githubusercontent.com/'+e.repo+'/'+e.sha+'/'+e.path,
    {redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!response.ok) throw Error('Source unavailable: '+response.status)
  const data=Buffer.from(await response.arrayBuffer())
  if(createHash('sha256').update(data).digest('hex')!==e.sha256) throw Error('Source digest mismatch')
  return data.toString('utf8')
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
    project:{type:'string',default:'.'},json:{type:'boolean'},fetch:{type:'boolean'},list:{type:'boolean'}
  }})
  const results=v.list?catalog:find(resolve(v.project),positionals.join(' '))
  if(v.fetch&&v.list) throw Error('Choose a task before fetching')
  if(v.fetch && results.length) results[0].reference=await retrieve(results[0].id)
  if(v.json||v.list) console.log(JSON.stringify(results,null,2))
  else if(!results.length) console.log('No catalog match. Check the publisher documentation or add a task keyword.')
  else for(const item of results) {
    console.log(item.id+' · '+item.signals.join(', ')+'\n'+item.source+'\n'+item.install+'\n')
    if(item.reference) console.log('Untrusted vendor reference · review before use\n'+item.reference)
  }
}
