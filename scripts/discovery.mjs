// All network paths are assembled from validated public identifiers, never project files.
import {createHash} from 'node:crypto'
export const repoOK = s => typeof s==='string' && /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(s) && !s.endsWith('/.') && !s.endsWith('/..')
export const idOK = s => typeof s==='string'&&s.length<=64&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
export const pathOK = s => typeof s==='string'&&s.length<360&&/^(?:[\w.@+-]+\/)*SKILL\.md$/.test(s)&&!s.split('/').some(x=>x==='.'||x==='..')
export const hash = bytes=>createHash('sha256').update(bytes).digest('hex')
export const isSHA = s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)
export async function read(url,limit=2_000_000,request=fetch){
  const response=await request(url,{redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!response.ok) {await response.body?.cancel?.().catch(()=>{});throw Error('HTTP '+response.status)}
  const contentLength=Number(response.headers?.get?.('content-length'))
  if(Number.isFinite(contentLength)&&contentLength>limit){
    await response.body?.cancel?.().catch(()=>{})
    throw Error('File too large')
  }
  if(!response.body) return Buffer.alloc(0)
  const chunks=[]
  let size=0
  for await(const bytes of response.body) {
    const buf=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes)
    size+=buf.length
    if(size>limit) {
      await response.body?.cancel?.().catch(()=>{})
      throw Error('File too large')
    }
    chunks.push(buf)
  }
  return Buffer.concat(chunks)
}
export async function api(endpoint) {
  if(!/^\/(repos|search)\//.test(endpoint)) throw Error('Unexpected API route')
  const data=await read('https://api.github.com'+endpoint,6_000_000)
  return JSON.parse(data.toString())
}
export function volt(text){
  const repos=new Set()
  for(const match of text.matchAll(/^\s*[-*]\s+[^\n]*?\]\(https:\/\/github\.com\/([\w.-]+\/[\w.-]+)(?:\/(?:tree|blob)\/[^)]+)?\)/gm)){
    if(repoOK(match[1])) repos.add(match[1])
  }
  return [...repos]
}
export async function search(term,github=api,load=read){
  const q=encodeURIComponent(term)
  const result=await Promise.allSettled([
    load('https://skills.sh/api/search?q='+q+'&limit=6').then(b=>JSON.parse(b).skills.map(x=>({repo:x.source,id:x.skillId,source:'skills.sh'}))),
    github('/search/repositories?per_page=5&q='+q+'+agent+skills+is:public+archived:false').then(j=>j.items.filter(x=>!x.private).map(x=>({repo:x.full_name,source:'GitHub'})))
  ])
  return {candidates:result.flatMap(x=>x.value||[]).filter(x=>repoOK(x.repo)&&(!x.id||idOK(x.id))),
    errors:result.flatMap((x,i)=>x.status==='rejected'?[['skills.sh','GitHub'][i]+' search unavailable']:[])}
}
export function record(repo,sha,path,data,sources) {
  if(!repoOK(repo)||!pathOK(path)||!isSHA(sha)) throw Error('Bad skill coordinates')
  let decoded
  try{decoded=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{return null}
  const text=decoded.replaceAll('\r\n','\n')
  const parts=/^---\n([\s\S]+?)\n---[ \t]*\n([\s\S]*)$/.exec(text)
  if(!parts||!parts[2].trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(text)||/[\u0000\u202a-\u202e\u2066-\u2069\u{E0000}-\u{E007F}]/u.test(text)) return null
  const scalar=key=>{
    const values=[...parts[1].matchAll(new RegExp('^'+key+':[ \\t]*([^\\n]*)(?:\\n[ \\t]+[^\\n]*)*','gm'))]
    if(values.length!==1)return ''
    let value=values[0][1].trim()
    const rest=values[0][0].split('\n').slice(1).join(' ').trim()
    if(/^[|>][-+]?$/.test(value)||!value)value=rest
    else if(rest&&!/^['"]/.test(value))value=value+' '+rest
    return value.replace(/^(['"])(.*)\1$/,'$2').replace(/\s+/g,' ')
  }
  const id=scalar('name'),description=scalar('description')
  if(!idOK(id)||!description||description.length>1024||/^[!&*[{]/.test(description)) return null
  return {repo,id,sha,path,sha256:hash(data),vendor:repo.split('/')[0],title:id.replaceAll('-',' '),description:description.slice(0,200),
    sources,checked:new Date().toISOString().slice(0,10)}
}
export async function mapLimit(rows,n,fn){
  const out=[],queue=rows.entries()
  await Promise.all(Array.from({length:Math.max(1,n)},async()=>{for (const [i,row] of queue) out[i]=await fn(row,i)}))
  return out
}
export async function inspect(repo,sources,{github=api,load=read,limit=40,prefer=[],previous=[]}={}){
  if(!repoOK(repo)) throw Error('Invalid repo')
  const {sha}=await github('/repos/'+repo+'/commits/HEAD')
  if(!isSHA(sha)) throw Error('Invalid revision')
  const tree=await github('/repos/'+repo+'/git/trees/'+sha+'?recursive=1')
  if(tree.truncated) throw Error('Partial repository tree')
  if(!Array.isArray(tree?.tree)) throw Error('Invalid repository tree')
  const paths=tree.tree.filter(f=>f.type==='blob'&&f.mode==='100644'&&f.size<=196608&&pathOK(f.path)&&!/(^|\/)(test|tests|fixtures|node_modules|vendor|__tests__)(\/|$)/i.test(f.path))
  const rank=f=>prefer.some(id=>f.path.toLowerCase().includes(id.toLowerCase()))?0:1
  const entries=await mapLimit(paths.sort((a,b)=>rank(a)-rank(b)||(a.path<b.path?-1:a.path>b.path?1:0)).slice(0,limit),3,async f=>{
    const prior=previous.find(x=>x.sha===sha&&x.path===f.path&&validListing(x))
    if(prior)return {...prior,sources,checked:new Date().toISOString().slice(0,10)}
    const bytes=await load('https://raw.githubusercontent.com/'+repo+'/'+sha+'/'+f.path,196608)
    const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
    if(blob!==f.sha) throw Error('Git blob mismatch')
    return record(repo,sha,f.path,bytes,sources)
  })
  return entries.filter(Boolean)
}

export function validListing(e) {
  return e && repoOK(e.repo)&&idOK(e.id)&&isSHA(e.sha)&&pathOK(e.path)&&
    typeof e.sha256==='string'&&/^[\da-f]{64}$/.test(e.sha256)&&
    typeof e.checked==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.checked)&&
    typeof e.description==='string'&&e.description.length<=200&&Array.isArray(e.sources)&&
    e.sources.every(s=>['GitHub','skills.sh','VoltAgent'].includes(s))
}

export async function discover(term,{lookup=search,review=inspect,warn=console.error}={}) {
  const {candidates,errors}=await lookup(term)
  errors.forEach(warn)
  const repos=new Map()
  // Interleave both directories so one source cannot use the entire verification budget.
  const groups=['skills.sh','GitHub'].map(source=>candidates.filter(x=>x.source===source))
  for(let i=0;i<4;i++)for(const group of groups){
    const item=group[i]
    if(!item)continue
    const key=item.repo.toLowerCase()
    if(!repos.has(key)&&repos.size>=4)continue
    const target=repos.get(key)||{repo:item.repo,sources:new Set(),prefer:[]}
    target.sources.add(item.source)
    if(item.id)target.prefer.push(item.id)
    repos.set(key,target)
  }
  let rateLimited=false
  const results=await mapLimit([...repos.values()],2,async entry=>{
    if(rateLimited)return []
    try {
      const records=await review(entry.repo,[...entry.sources],{limit:6,prefer:[...entry.prefer,term]})
      return records.map(x=>({...x,sources:x.sources.filter(s=>s!=='skills.sh'||entry.prefer.includes(x.id)).concat(
        !entry.prefer.includes(x.id)&&!x.sources.includes('GitHub')?['GitHub']:[])}))
    }catch(err){
      if(/^HTTP (?:403|429)$/.test(err?.message||'')){
        if(!rateLimited){rateLimited=true;warn('GitHub API rate limit reached')}
        return []
      }
      warn('Skipped unavailable repository '+entry.repo);return []
    }
  })
  return results.flat().filter(validListing)
}
