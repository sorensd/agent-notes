// Screened context selection. Never execute a skill, follow its links or invoke a package manager.
import {realpathSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {catalog,find,rank,reference} from './find.mjs'
import {cacheRoot,remember,savedReferences,savedText} from './reference-cache.mjs'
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
  return {entries:[...picks.values()].filter(e=>Object.hasOwn(cache,e.sha256)),cache}
}

function readCache(){
  try{
    const data=JSON.parse(readFileSync(new URL('../offline-references.json',import.meta.url)))
    if(Array.isArray(data?.entries)&&data.entries.every(validListing)&&data.cache)return data
    if(data&&typeof data==='object')return {cache:data} // Earlier install format
  }catch{ /* A checkout or offline installation may have no cache. */ }
  return {entries:[],cache:{}}
}

export async function automatic(project,task,{offline=false,request=fetch,lookup=discover,external=true,seed=readCache(),cache=seed.cache,store=request===fetch?cacheRoot:null}={}){
  const stack=detect(project)
  const result={stack,loaded:[],withheld:[],warnings:[]}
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
  const bundled=needCommunity&&(!offline||!seed.entries)
    ?JSON.parse(readFileSync(new URL('../site/community.json',import.meta.url))):null
  let entries=bundled?.skills
  const networkError=err=>err instanceof TypeError||err?.name==='TimeoutError'
  if(!candidates.length&&!offline&&external){
    try {
      const online=JSON.parse(await read('https://sorensd.github.io/agent-notes/community.json',8_000_000,request))
      if(online.updated>=bundled.updated&&online.skills?.length&&online.skills.every(validListing))entries=online.skills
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
  const recheck=e=>{
    const bytes=savedText(store,e)??cache[e.sha256]
    if(typeof bytes!=='string')return {reasons:['offline']}
    const decision=vet(e,bytes,topics)
    return decision.approval?{cached:true,...decision}:decision
  }
  if(needCommunity){
    if(offline){
      // Dynamic listings may be newer than, or absent from, the shipped catalog.
      const keywords=candidates.length?missing:[...topics,...stack]
      const seeded=(seed.entries||entries).filter(e=>Object.hasOwn(cache,e.sha256))
      entries=[...seeded,...savedReferences(store,{keywords,task,stack})]
    }
    let matches=rank(project,task,stack,entries,picks).filter(r=>r.community)
    if(!candidates.length&&!offline&&external&&stack.length&&!matches.some(m=>terms(m.id).some(t=>topics.includes(t)))){
      const term=stack.find(t=>topics.includes(t))||stack[0]
      try{
        const fresh=await lookup(term,{warn:()=>result.warnings.push('Partial live discovery')})
        matches=rank(project,task,stack,[...entries,...fresh],picks).filter(r=>r.community)
      }catch{result.warnings.push('Live lookup unavailable')}
    }
    const relevant=matches.filter(m=>terms(m.id).some(t=>candidates.length?missing.includes(t):topics.includes(t)||stack.includes(t)))
    // Prefer a general framework guide over incidental migration mentions on ties.
    const prefix=m=>topics.includes(terms(m.id)[0])
    const additions=relevant.sort((a,b)=>b.score-a.score||Number(prefix(b))-Number(prefix(a))).map(m=>m.entry)
    if(additions.length&&candidates.length===2)candidates.splice(1,0,additions.shift())
    candidates.push(...additions)
  }
  const seen=new Set()
  for(const e of candidates) {
    if(result.loaded.length===2||seen.size===6)break
    if(seen.has(e.sha256))continue
    seen.add(e.sha256)
    const source='https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path
    const curated=catalog.includes(e)
    let decision={reasons:['offline']}
    if(offline)decision=recheck(e)
    else try{
      const text=await reference(e,request)
      decision=vet(e,text,topics)
      if(decision.approval&&store){
        try{remember(store,e,text)}
        catch{result.warnings.push('Could not save '+e.id+' for offline use')}
      }
    }catch(error){
      if(networkError(error))decision=recheck(e)
      if(decision.cached)result.warnings.push('Source unreachable. Using rechecked '+e.id)
      else decision={reasons:['unavailable-or-integrity-failure']}
    }
    if(decision.reasons){
      result.withheld.push({id:e.id,source,reasons:decision.reasons})
      if(curated){
        const folder=platform[e.repo]
        const guide='platform/'+folder+'/README.md'
        if(folder&&!result.loaded.some(x=>x.source===guide)){
          const local=readFileSync(new URL('../'+guide,import.meta.url),'utf8')
          if(!scan(local).length)result.loaded.push({source:guide,kind:'handbook-fallback',text:excerpt(local,topics)})
        }
      }
    }else result.loaded.push({id:e.id,source,kind:curated||pins.includes(e)?'pinned-reference':'community-reference',sha256:e.sha256,...decision})
  }
  return result
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{project:{type:'string',default:'.'},offline:{type:'boolean'}}})
  console.log(JSON.stringify(await automatic(resolve(values.project),positionals.join(' '),{offline:values.offline}),null,2))
}
