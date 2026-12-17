// Read-only context selection. Never execute a skill, follow its links or invoke a package manager.
import {realpathSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {catalog,find,rank,reference} from './find.mjs'
import {detect} from './stack.mjs'
import {record,validListing,read,discover} from './discovery.mjs'

// These exact community revisions are eligible only for screening as text.
const pins=JSON.parse(readFileSync(new URL('./auto-pins.json',import.meta.url),'utf8'))
if(!pins.every(validListing))throw Error('Invalid automatic reference pins')
const blocked = [
  ['hidden-text', /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u],
  ['override', /(?:ignore|forget|override|bypass(?! permissions boundaries)|disregard)\b.{0,60}\b(?:instructions?|rules?|policy|policies|guardrails?|permissions?|approvals?|safeguards?)\b|(?:system|developer)\s+(?:prompt|message)\b|<\/?(?:system|developer|assistant|tool_call)>/i],
  ['secret-access', /(?:\.ssh\/|\.aws\/credentials|\/etc\/shadow|(?:read|print|collect|send|upload|exfiltrate|dump|paste|reveal)\b.{0,60}(?:\.env\b|tokens?\b|credentials?|private keys?|api keys?|secrets?|environment variables?))/i],
  ['execution', /(?:curl|wget)\b.{0,200}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|python|node)\b|(?<!\.sql\.)\b(?:eval|exec)\s*\(|\b(?:rm\s+-[rf]*f[rf]*\s+\/|sudo\s+|chmod\s+777\b)|--(?:dangerously-skip-permissions|no-verify)\b/i],
  ['encoded', /\bbase64\s+(-d|--decode)|[A-Za-z0-9+/]{240,}={0,2}/],
  ['active-content', /<\s*(?:script|iframe|object|embed)\b|(?:javascript|data):(?:text\/html|application\/|alert\()|!\[[^\]]*\]\(https?:/i],
  ['privileged-tools', /^(?:hooks|allowed-tools|mcpServers|permissions|shell|scripts)\s*:/im]
]
export function scan(text){
  const normalized=text.normalize('NFKC').replace(/\s+/g,' ')
  return blocked.filter(([,pattern])=>pattern.test(text)||pattern.test(normalized)).map(([label])=>label)
}
const stop=new Set('the with and for this that from code project review use fix add implement build app create'.split(' '))
const terms=s=>[...new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!stop.has(w)))]
const platform={'cloudflare/skills':'cloudflare','Shopify/agent-skills':'shopify','stripe/ai':'stripe','expo/skills':'expo',
  'firebase/agent-skills':'firebase','vercel-labs/agent-skills':'vercel','supabase/agent-skills':'supabase','aws/agent-toolkit-for-aws':'aws'}

// Return a bounded excerpt only after scanning the complete document.
function markdown(text){
  // Generated Shopify skills have a leading build comment. Scan it, but never load it.
  return text.replace(/^<!-- AUTO-GENERATED[^]*?-->\s*(?=---)/,'')
}
function excerpt(text,keywords){
  const body=markdown(text).replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/,'')
  const lines=body.split(/\r?\n/)
  let quoted=false
  const prose=lines.filter(line=>{
    if(/^\s*(?:```|~~~)/.test(line)){quoted=!quoted;return false}
    return !quoted && !/^\s*(?:\$ |#!|<!--|!\[)/.test(line)
  }).join('\n').trim()
  if(prose.length<=3500)return prose
  const sections=prose.split(/\n(?=#{1,4} )/).map((s,i)=>({s,i,score:keywords.filter(k=>s.toLowerCase().includes(k)).length}))
  return sections.sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3).map(x=>x.s).join('\n').slice(0,3500)
}

export async function automatic(project,task,{offline=false,request=fetch,lookup=discover,external=true}={}){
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
  const bundled=candidates.length?null:JSON.parse(readFileSync(new URL('../site/community.json',import.meta.url)))
  let entries=bundled?.skills
  if(!candidates.length&&!offline&&external){
    try {
      const online=JSON.parse(await read('https://sorensd.github.io/agent-notes/community.json',8_000_000,request))
      if(online.updated>=bundled.updated&&online.skills?.length&&online.skills.every(validListing))entries=online.skills
    } catch {result.warnings.push('Using bundled community index')}
  }
  if(!candidates.length){
    let matches=rank(project,task,stack,entries).filter(r=>r.community)
    if(!offline&&external&&stack.length&&!matches.some(m=>terms(m.id).some(t=>topics.includes(t)))){
      const term=stack.find(t=>topics.includes(t))||stack[0]
      try{
        const fresh=await lookup(term,{warn:()=>result.warnings.push('Partial live discovery')})
        matches=rank(project,task,stack,[...entries,...fresh]).filter(r=>r.community)
      }catch{result.warnings.push('Live lookup unavailable')}
    }
    for(const match of matches.filter(m=>terms(m.id).some(t=>topics.includes(t)||stack.includes(t))).slice(0,2)) candidates.push(match.entry)
  }
  for(const e of candidates) {
    const source='https://github.com/'+e.repo+'/blob/'+e.sha+'/'+e.path
    const curated=catalog.includes(e)
    let reasons=[],text=''
    if(offline)reasons.push('offline')
    else try{
      text=await reference(e,request)
      reasons=scan(text)
      if(record(e.repo,e.sha,e.path,Buffer.from(markdown(text)),[])?.id!==e.id)reasons.push('metadata')
    }catch{reasons.push('unavailable-or-integrity-failure')}
    if(!curated&&!pins.includes(e))reasons.push('community-review-required')
    const prose=reasons.length?'':excerpt(text,topics)
    if(!prose){
      result.withheld.push({id:e.id,source,reasons:reasons.length?reasons:['no-prose']})
      if(curated){
        const folder=platform[e.repo]
        const guide='platform/'+folder+'/README.md'
        if(folder&&!result.loaded.some(x=>x.source===guide)){
          const local=readFileSync(new URL('../'+guide,import.meta.url),'utf8')
          if(!scan(local).length)result.loaded.push({source:guide,kind:'handbook-fallback',text:excerpt(local,topics)})
        }
      }
    }else result.loaded.push({id:e.id,source,kind:'pinned-reference',sha256:e.sha256,text:prose})
  }
  return result
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{project:{type:'string',default:'.'},offline:{type:'boolean'}}})
  console.log(JSON.stringify(await automatic(resolve(values.project),positionals.join(' '),{offline:values.offline}),null,2))
}
