// Offline by default. Only a validated catalog URL is sent when --fetch is explicit.
import {realpathSync,readFileSync, lstatSync} from 'node:fs'
import {resolve} from 'node:path'
import {hash,read,discover,validListing} from './discovery.mjs'
import {vet} from './vet.mjs'
import {detect,projectDirs,readManifest} from './stack.mjs'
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
  const dirs=projectDirs(project)
  const existsIn = (base, filename) => {
    try {
      let path=base
      const parts=filename.split('/')
      for(let i=0;i<parts.length;i++) {
        path=resolve(path,parts[i])
        const info=lstatSync(path,{throwIfNoEntry:false})
        if(!info||info.isSymbolicLink()) return false
        if(i<parts.length-1?!info.isDirectory():!info.isFile()) return false
      }
      return true
    } catch { return false }
  }
  const exists = filename => dirs.some(base=>existsIn(base,filename))
  const packages=new Set()
  for(const base of dirs) {
    if(!existsIn(base,'package.json')) continue
    let pkg={}
    try{pkg=JSON.parse(readManifest(resolve(base,'package.json')))||{}}catch{ /* Malformed manifest, use markers only. */ }
    for(const key of ['dependencies','devDependencies','peerDependencies','optionalDependencies']) {
      const bag=pkg[key]
      if(bag&&typeof bag==='object'&&!Array.isArray(bag))
        for(const name of Object.keys(bag)) packages.add(name)
    }
  }
  const words=s=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
  const query=words(task)
  return catalog.map(e=>{
    const files=e.files.filter(exists)
    const deps=e.packages.filter(x=>packages.has(x))
    const seenTerms=new Set(),terms=[]
    for(const raw of [e.vendor,e.id,...e.keywords]){
      const norm=words(raw)
      if(norm.length>2&&!seenTerms.has(norm)&&query.includes(norm)){seenTerms.add(norm);terms.push(raw)}
    }
    const score=(query.includes(words(e.id))?200:0)+25*terms.length+4*deps.length+2*files.length
    return {id:e.id,title:e.title,score,signals:[...new Set([...terms,...deps,...files])],
      source:'https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path,
      checked:e.checked,install:'npx skills add '+e.repo+' --skill '+e.id}
  }).filter(e=>e.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,5)
}

export async function retrieve(id,request=fetch) {
  const e=catalog.find(x=>x.id===id)
  if(!e)throw Error('Unknown skill')
  return reference(e,request)
}
export async function reference(e,request=fetch) {
  if(!catalog.includes(e)&&!validListing(e))throw Error('Invalid skill')
  const data=await read('https://raw.githubusercontent.com/'+e.repo+'/'+e.sha+'/'+e.path,196608,request)
  if(hash(data)!==e.sha256) throw Error('Source digest mismatch')
  const text=data.toString('utf8')
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(text))throw Error('Unsafe control characters')
  return text
}

const tokens=s=>s.toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>1)
const generic=new Set('js ts and or for skill skills with use help review project the app code best practices'.split(' '))
export function rankingTerms(task,stack) {
  const explicit=new Set(tokens(task).filter(x=>!generic.has(x)))
  const hints=new Set(stack.flatMap(tokens))
  return {explicit,hints}
}
export function rank(project,task,stack,entries,primary=find(project,task),limit=10) {
  const {explicit,hints}=rankingTerms(task,stack)
  const unique=new Map()
  for(const e of entries) {
    if(!validListing(e)||catalog.some(c=>c.repo.toLowerCase()===e.repo.toLowerCase()&&c.path===e.path&&c.sha===e.sha)) continue
    const strong=new Set(tokens(e.id))
    const weak=new Set(tokens(e.description))
    const matches=[...explicit].filter(x=>strong.has(x)||weak.has(x))
    const inferred=[...hints].filter(x=>strong.has(x)||weak.has(x))
    const score=(task.trim().toLowerCase()===e.id?80:0)+
      matches.reduce((sum,x)=>sum+(strong.has(x)?18:3),0)+Math.min(12,inferred.reduce((sum,x)=>sum+(strong.has(x)?6:1),0))
    if(score===0)continue
    unique.set(e.repo.toLowerCase()+'/'+e.path,{id:e.id,repo:e.repo,score,signals:[...new Set([...matches,...inferred])],
      source:'https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path,checked:e.checked,
      sources:e.sources,sha256:e.sha256,community:true,entry:e})
  }
  return [...primary,...unique.values()].sort((a,b)=>b.score-a.score||Number(!!a.community)-Number(!!b.community)||a.id.localeCompare(b.id)).slice(0,limit)
}

if(process.argv[1] && import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href) {
  const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
    project:{type:'string',default:'.'},json:{type:'boolean'},fetch:{type:'boolean'},list:{type:'boolean'},
    digest:{type:'string'},discover:{type:'boolean'},search:{type:'string'},stack:{type:'boolean'}
  }})
  if(v.fetch&&v.list) throw Error('Choose a task before fetching')
  const project=resolve(v.project)
  const stack=detect(project)
  if(v.stack){console.log(JSON.stringify(stack));process.exit(0)}
  let snapshot=JSON.parse(readFileSync(new URL('../site/community.json',import.meta.url),'utf8'))
  if(v.search!==undefined&&!/^[a-z0-9][a-z0-9 +#._-]{0,59}$/i.test(v.search))throw Error('Use a short, public technology query')
  const live=v.discover||v.search!==undefined
  const task=[...positionals,v.search].filter(Boolean).join(' ')
  let fresh=[]
  if(live){
    try{
      const newer=JSON.parse(await read('https://sorensd.github.io/agent-notes/community.json',16_000_000))
      if(typeof newer?.updated==='string'&&/^\d{4}-\d{2}-\d{2}/.test(newer.updated)&&newer.updated>=snapshot.updated&&Array.isArray(newer.skills)&&newer.skills.length&&newer.skills.every(validListing))snapshot=newer
    }catch{console.error('Live index unavailable. Using the bundled snapshot.')}
    const languages=new Set('javascript nodejs python ruby java typescript npm yarn pnpm php rust go'.split(' '))
    const sorted=stack.slice().sort((a,b)=>Number(languages.has(a))-Number(languages.has(b)))
    const terms=v.search?[v.search]:sorted.slice(0,2)
    if(!terms.length)console.error('No project markers. Use --search with a public technology name.')
    for(const term of terms)fresh.push(...await discover(term))
  }
  const entries=[...snapshot.skills,...fresh]
  const results=v.list?[...catalog,...entries.filter(validListing)]:rank(project,task,stack,entries)
  if(v.fetch&&results.length) {
    const first=results[0]
    const entry=first.entry||catalog.find(e=>e.id===first.id)
    if(v.digest!==undefined&&v.digest!==entry.sha256)throw Error('Source digest mismatch')
    const decision=vet(entry,await reference(entry),tokens(task))
    if(decision.reasons)throw Error('Reference withheld: '+decision.reasons.join(', '))
    first.reference=decision.text
    first.approval=decision.approval
  }
  if(v.json||v.list)console.log(JSON.stringify(results,(key,value)=>key==='entry'?undefined:value,2))
  else if(!results.length)console.log('No match. Try --search with a public framework name or check the publisher documentation.')
  else for(const item of results) {
    console.log(item.id+' · '+item.signals.join(', ')+'\n'+item.source+'\n'+(item.install||'Untrusted community reference · '+item.sources.join(', ')+'\nSHA-256 '+item.sha256)+'\n')
    if(item.reference)console.log('Screened reference · untrusted text only\n'+item.reference)
  }
}
