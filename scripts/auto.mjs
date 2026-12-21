// Screened context selection. Never execute a skill, follow its links or invoke a package manager.
import {realpathSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {catalog,find,rank,reference} from './find.mjs'
import {cacheRoot,freshAt,remember,savedReferences,savedText} from './reference-cache.mjs'
import {decisionsFor} from './lessons.mjs'
import {detect} from './stack.mjs'
import {scan,excerpt,vet} from './vet.mjs'
export {scan}
import {validListing,read,discover} from './discovery.mjs'

// These exact community revisions are eligible only for screening as text.
const pins=JSON.parse(readFileSync(new URL('./auto-pins.json',import.meta.url),'utf8'))
if(!pins.every(validListing))throw Error('Invalid automatic reference pins')
const stop=new Set('the with and for this that from code project review use fix add implement build app create'.split(' '))
const terms=s=>[...new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!stop.has(w)))]
const platform={'cloudflare/skills':'cloudflare','Shopify/agent-skills':'shopify','stripe/ai':'stripe','expo/skills':'expo',
  'firebase/agent-skills':'firebase','vercel-labs/agent-skills':'vercel','supabase/agent-skills':'supabase','aws/agent-toolkit-for-aws':'aws'}

// Keep just the matching public listings with the install seed. Offline tasks
// need not load the entire discovery snapshot to find these few sources.
export async function prepareOffline(project,request=fetch){
  const stack=detect(project)
  if(!stack.length)return {entries:[],cache:{}}
  const entries=JSON.parse(readFileSync(new URL('../site/community.json',import.meta.url))).skills
  const ranked=rank(project,'',stack,entries)
  const picks=new Map()
  for(const m of ranked){
    if(m.community&&terms(m.id).some(t=>stack.includes(t))&&!picks.has(m.id))picks.set(m.id,m.entry)
    if(picks.size===6)break
  }
  const cache={}
  await Promise.all([...picks.values()].map(async e=>{
    try{
      const text=await reference(e,request)
      if(vet(e,text,stack).approval)cache[e.sha256]=text
    }catch{ /* Optional public references may be unavailable. */ }
  }))
  return {verifiedAt:Date.now(),entries:[...picks.values()].filter(e=>Object.hasOwn(cache,e.sha256)),cache}
}

const isPlainObject=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v))
const transientHttp=/^HTTP (?:408|429|5\d\d)$/
const netCodes=new Set(['ECONNREFUSED','ECONNRESET','ENOTFOUND','EAI_AGAIN','ETIMEDOUT','ENETUNREACH','EHOSTUNREACH','EPIPE','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT','UND_ERR_SOCKET'])
const networkError=err=>err instanceof TypeError||err?.name==='TimeoutError'||err?.name==='AbortError'||netCodes.has(err?.code)||netCodes.has(err?.cause?.code)||transientHttp.test(err?.message||'')

function readCache(){
  try{
    const data=JSON.parse(readFileSync(new URL('../offline-references.json',import.meta.url)))
    if(Array.isArray(data?.entries)&&data.entries.every(validListing)&&isPlainObject(data.cache))return data
    if(isPlainObject(data))return {cache:data} // Earlier install format
  }catch{ /* A checkout or offline installation may have no cache. */ }
  return {entries:[],cache:{}}
}

// Local research routes stay separate from incident decisions and screened external text.
const designRoutes=[
  ['storage',/\b(storage|files?|uploads?|downloads?|archives?|backups?|snapshots?|delta|versions?|revisions?|editors?|dedup\w*|compression|chunking|fastcdc|zstd|zstandard|content addressable|packing|packs?|merkle|erasure|tiering|s3|r2|b2|telnyx|drive|pdf|objects?|copy on write|structural sharing)\b/,'Compare physical bytes and restore cost. Verify exact recovery and ownership before cleanup.'],
  ['media',/\b(media|raw|photos?|images?|jpe?g|png|avif|webp|video\w*|audio|ffmpeg|mp4|hevc|hls|dng|ffv1|transcod\w*|thumbnails?|renditions?|ocr|recordings?)\b/,'Keep exact masters distinct from samples and previews. Bound derivative count and memory.'],
  ['realtime',/\b(chat|calls?|messages?|sms|voip|sfu|messaging|rocky|assistant\w*|llms?|prompts?|webrtc|websockets?|realtime|real time|crdts?|yjs|collaboration|recordings?)\b/,'Separate acknowledgement, delivery and media or model latency. Test replay, retries and revocation.'],
  ['cache',/\b(cloudflare|cdn|cach\w*|stampedes?|request collapsing|ttl|revalidat\w*|coalesc\w*|thundering herd)\b/,'Check cache isolation, freshness limits and simultaneous origin starts at expiry.'],
  ['data',/\b(queries|query|sql\w*|d1|postgres\w*|databases?|analytics|dashboards?|index(es)?|indexing|hll|bloom|hyperloglog|materialized|incremental|columnar|parquet|queues?|batch\w*|backpressure|idempoten\w*|kafka|redis|clickhouse)\b/,'Compare reads and writes per result. Bound queues and test duplicate inputs.']
]
function systemDesign(task,stack){
  const topic=[task,...stack].join(' ').toLowerCase().replace(/[-_]/g,' ')
  return {
    source:'engineering/system-design/README.md',
    check:'Count stored copies and repeated work first. Preserve correctness. Aim for warm nearby interactive p95 below 100 ms where feasible. Measure before and after or state the gap.',
    guides:designRoutes.filter(([,pattern])=>pattern.test(topic)).map(([name,,check])=>({source:'engineering/system-design/'+name+'.md',check}))
  }
}

export async function automatic(project,task,{offline=false,refresh=false,now=Date.now(),request=fetch,lookup=discover,external=true,seed=readCache(),cache=seed?.cache,store=request===fetch?cacheRoot:null}={}){
  task=typeof task==='string'?task:''
  cache=isPlainObject(cache)?cache:{}
  const stack=detect(project)
  const result={stack,decisions:decisionsFor(task),systemDesign:systemDesign(task,stack),loaded:[],withheld:[],warnings:[]}
  const topics=terms(task)
  const picks=find(project,task)
  const selected=picks.filter(p=>{
    const entry=catalog.find(e=>e.id===p.id)
    const clues=terms([entry.title,...entry.keywords].join(' '))
    return p.score>=25||!topics.length||clues.some(t=>topics.includes(t))
  })
  // Avoid pulling a project-wide dependency into an unrelated task.
  const candidates=selected.filter((p,i)=>!i||p.score>=selected[0].score/2).slice(0,2).map(p=>catalog.find(x=>x.id===p.id))
  const extra=pins.filter(e=>{
    const keyword=e.id.split('-')[0]
    return topics.includes(keyword)||(!topics.length&&stack.includes(keyword))
  })
  if(extra.length)candidates.splice(0,2,...[...extra,...candidates].slice(0,2))
  // A broad project match must not hide a more specific community topic.
  const covered=new Set(candidates.flatMap(e=>terms([e.id,...(e.keywords||[])].join(' '))))
  const missing=topics.filter(t=>!covered.has(t)&&stack.includes(t))
  const needCommunity=!candidates.length||missing.length>0
  const recheck=(e,fresh=false)=>{
    const local=savedText(store,e,fresh?now:undefined)
    const rawCache=Object.hasOwn(cache,e.sha256)?cache[e.sha256]:undefined
    const bytes=local??(!fresh||freshAt(seed?.verifiedAt,now)?rawCache:undefined)
    if(typeof bytes!=='string')return {reasons:['offline']}
    const decision=vet(e,bytes,topics)
    return decision.approval?{cached:true,...decision}:decision
  }
  const localEntries=seeded=>{
    const keywords=candidates.length?missing:[...topics,...stack]
    return [...(seeded||[]).filter(e=>Object.hasOwn(cache,e.sha256)),...savedReferences(store,{keywords,task,stack})]
  }
  const choose=matches=>{
    const relevant=matches.filter(m=>terms(m.id).some(t=>candidates.length?missing.includes(t):topics.includes(t)||stack.includes(t)))
    const prefix=m=>topics.includes(terms(m.id)[0])
    return relevant.sort((a,b)=>b.score-a.score||Number(prefix(b))-Number(prefix(a))).map(m=>m.entry)
  }
  const unique=list=>list.filter((e,i,all)=>all.findIndex(x=>x.sha256===e.sha256)===i)
  const sourceOf=e=>'https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path
  const approved=(e,decision)=>({id:e.id,source:sourceOf(e),kind:catalog.includes(e)||pins.includes(e)?'pinned-reference':'community-reference',sha256:e.sha256,...decision})
  // Use only fresh, relevant pins. A new stack or a broken record must reach discovery.
  if(!offline&&!refresh){
    const local=needCommunity?choose(rank(project,task,stack,localEntries(seed?.entries),[],Infinity).filter(r=>r.community)):[]
    const selected=unique([...candidates,...local]).slice(0,2)
    const clues=new Set(selected.flatMap(e=>terms([e.id,...(e.keywords||[])].join(' '))))
    const requested=topics.filter(t=>stack.includes(t))
    if(selected.length&&requested.every(t=>clues.has(t))&&
       (candidates.length||!topics.length||topics.some(t=>clues.has(t)))){
      const hits=selected.map(e=>approved(e,recheck(e,true)))
      if(hits.every(x=>x.approval))return {...result,loaded:hits}
    }
  }
  const bundled=needCommunity&&(!offline||(!seed?.entries&&Object.keys(cache).length>0))
    ?JSON.parse(readFileSync(new URL('../site/community.json',import.meta.url))):null
  let entries=bundled?.skills
  if(!candidates.length&&!offline&&external){
    try {
      const online=JSON.parse(await read('https://sorensd.github.io/agent-notes/community.json',16_000_000,request))
      if(typeof online?.updated==='string'&&/^\d{4}-\d{2}-\d{2}/.test(online.updated)&&Array.isArray(online.skills)&&online.skills.length&&online.skills.every(validListing)){
        if(online.updated>=bundled.updated)entries=online.skills
      }else result.warnings.push('Using bundled community index')
    }catch(error){
      if(networkError(error)){
        const local=await automatic(project,task,{offline:true,seed,cache,store})
        if(local.loaded.length){
          local.warnings.push('Community index unreachable. Using rechecked offline references.')
          return local
        }
      }
      result.warnings.push('Using bundled community index')
    }
  }
  if(needCommunity){
    if(offline)entries=localEntries(seed?.entries||entries)
    let matches=rank(project,task,stack,entries,[],Infinity).filter(r=>r.community)
    if(!candidates.length&&!offline&&external&&stack.length&&!matches.some(m=>terms(m.id).some(t=>(topics.length?topics:stack).includes(t)))){
      const term=stack.find(t=>topics.includes(t))||stack[0]
      try{
        const fresh=await lookup(term,{warn:()=>result.warnings.push('Partial live discovery')})
        matches=rank(project,task,stack,[...entries,...fresh],[],Infinity).filter(r=>r.community)
      }catch{result.warnings.push('Live lookup unavailable')}
    }
    const additions=choose(matches)
    if(additions.length&&candidates.length===2)candidates.splice(1,0,additions.shift())
    candidates.push(...additions)
  }
  const evaluate=async e=>{
    if(offline)return recheck(e)
    if(!refresh){
      const local=recheck(e,true)
      if(local.approval)return local
    }
    let decision
    try{
      const text=await reference(e,request)
      decision=vet(e,text,topics)
      if(decision.approval&&store){
        try{remember(store,e,text)}
        catch{result.warnings.push('Could not save '+e.id+' for offline use')}
      }
    }catch(error){
      if(networkError(error))decision=recheck(e)
      if(decision?.cached)result.warnings.push('Source unreachable. Using rechecked '+e.id)
      else if(!decision||decision.reasons?.[0]==='offline')decision={reasons:['unavailable-or-integrity-failure']}
    }
    return decision
  }
  // Fetch only as many candidates in parallel as there are free excerpt slots.
  const queue=unique(candidates).slice(0,6)
  while(queue.length&&result.loaded.length<2){
    const batch=queue.splice(0,2-result.loaded.length)
    const decisions=await Promise.all(batch.map(evaluate))
    for(const [i,e] of batch.entries()){
      const decision=decisions[i]
      const source=sourceOf(e)
      const curated=catalog.includes(e)
      if(decision.reasons){
        result.withheld.push({id:e.id,source,reasons:decision.reasons})
        if(curated){
          const folder=platform[e.repo]
          const guide='platform/'+folder+'/README.md'
          if(folder&&!result.loaded.some(x=>x.source===guide)){
            const local=readFileSync(new URL('../'+guide,import.meta.url),'utf8')
            const text=excerpt(local,topics)
            if(text&&!scan(local).length&&!scan(text).length)result.loaded.push({source:guide,kind:'handbook-fallback',text})
          }
        }
      }else result.loaded.push(approved(e,decision))
    }
  }
  return result
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{project:{type:'string',default:'.'},offline:{type:'boolean'},refresh:{type:'boolean'},help:{type:'boolean'}}})
  if(values.help){
    console.log('node scripts/auto.mjs [--project <dir>] [--offline] [--refresh] [keywords]')
    process.exit(0)
  }
  console.log(JSON.stringify(await automatic(resolve(values.project),positionals.join(' '),{offline:values.offline,refresh:values.refresh}),null,2))
}
