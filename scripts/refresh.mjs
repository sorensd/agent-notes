// Trusted maintainer job. Never load project code from discovered repositories.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {inspect,read,search,volt,mapLimit} from './discovery.mjs'
const exec=promisify(execFile)
const file='site/community.json'
const old=existsSync(file)?JSON.parse(readFileSync(file)):{skills:[],queue:[],offset:0}
const curated=JSON.parse(readFileSync('site/catalog.json'))
const github=async endpoint=>{
  const {stdout}=await exec('gh',['api',endpoint.slice(1)],{timeout:18000,maxBuffer:6_000_000})
  return JSON.parse(stdout)
}
const day=new Date().toISOString()
const repos=new Map()
function add(repo,source,id){
  const key=repo.toLowerCase()
  const found=repos.get(key)||{repo,sources:new Set(),prefer:[]}
  found.sources.add(source)
  if(id)found.prefer.push(id)
  repos.set(key,found)
}
const terms=['django','rust','kubernetes','typescript','go','postgres','laravel','swift','docker','python','flutter','rails','kotlin','terraform','react','angular','dotnet','spring','elixir','vue','svelte','redis','fastapi','unity','scala','nextjs','mysql','java','android','playwright','zig','graphql','astro','pytorch','nuxt','tailwind','ruby','nodejs','csharp','mongodb']
const feed=volt((await read('https://raw.githubusercontent.com/VoltAgent/claude-code-skills/main/README.md')).toString())
if(feed.length<100)throw Error('Unexpected VoltAgent feed shape, retaining the last snapshot')
const start=old.offset||0
const queries=Array.from({length:6},(_,i)=>terms[(start+i)%terms.length])
for(const term of queries){
  const results=await search(term,github)
  for(const hit of results.candidates)add(hit.repo,hit.source,hit.id)
  if(results.errors.length) console.warn('Search unavailable',term,results.errors.length)
}
const incoming=[...repos.keys()].filter(k=>!old.queue.includes(k))
for(const repo of feed)add(repo,'VoltAgent')
for(const e of curated)add(e.repo,'GitHub')
for(const e of old.skills) for(const s of e.sources)add(e.repo,s)
const keys=[...repos.keys()]
const queue=[...new Set([...incoming,...(old.queue||[]).filter(k=>repos.has(k)),...keys])]
const batch=queue.slice(0,process.argv.includes('--bootstrap')?keys.length:120)
const previous=new Map()
for(const item of old.skills){
  const k=item.repo.toLowerCase()
  if(!previous.has(k))previous.set(k,[])
  previous.get(k).push(item)
}
let errors=0,completed=0
const started=Date.now()
await mapLimit(batch,4,async k=>{
  const {repo,sources,prefer}=repos.get(k)
  try{
    const found=await inspect(repo,[...sources],{github,prefer,previous:previous.get(k)||[]})
    previous.set(k,found)
  }catch{errors++}
  if(++completed%100===0)console.log('Processed',completed,'of',batch.length,'in',Math.round((Date.now()-started)/1000),'seconds')
})
const skills=[...previous.values()].flat().filter(e=>!curated.some(c=>c.repo.toLowerCase()===e.repo.toLowerCase()&&c.path===e.path&&c.sha===e.sha))
skills.sort((a,b)=>(a.repo<b.repo?-1:a.repo>b.repo?1:a.path<b.path?-1:a.path>b.path?1:0))
const nextQueue=[...queue.slice(batch.length),...batch].slice(0,10000)
const report={updated:day,offset:(start+queries.length)%terms.length,queries,voltRepos:feed.length,attempted:batch.length,errors,queue:nextQueue,skills}
console.log('Community:',skills.length,'skills,',batch.length,'attempts,',errors,'unavailable')
if(errors>=batch.length*0.5||skills.length<Math.max(50,old.skills.length*0.85))throw Error('Abnormal source loss. Keep previous snapshot.')
writeFileSync(file,JSON.stringify(report)+'\n')
