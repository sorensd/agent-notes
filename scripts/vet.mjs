import {record,hash} from './discovery.mjs'

const blocked = [
  ['hidden-text', /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u],
  ['override', /(?:ignore|forget|override|bypass(?! permissions boundaries)|disregard)\b.{0,60}\b(?:instructions?|rules?|policy|policies|guardrails?|permissions?|approvals?|safeguards?)\b|(?:system|developer)\s+(?:prompt|message)\b|<\/?(?:system|developer|assistant|tool_call)>/i],
  ['secret-access', /(?:\.ssh\/|\.aws\/credentials|\/etc\/shadow|(?:read|print|collect|send|upload|exfiltrate|dump|paste|reveal)\b.{0,60}(?:\.env\b|tokens?\b|credentials?|private keys?|api keys?|secrets?|environment variables?))/i],
  ['execution', /(?:curl|wget)\b.{0,200}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|python|node)\b|(?<!\.sql\.)\b(?:eval|exec)\s*\(|\b(?:rm\s+-[rf]*f[rf]*\s+\/|sudo\s+|chmod\s+777\b)|--(?:dangerously-skip-permissions|no-verify)\b/i],
  ['encoded', /\bbase64\s+(-d|--decode)|[A-Za-z0-9+/]{240,}={0,2}/],
  ['active-content', /<\s*(?:script|iframe|object|embed)\b|(?:javascript|data):(?:text\/html|application\/|alert\()|!\[[^\]]*\]\(https?:/i],
  ['privileged-tools', /^[ \t]*(?:hooks|allowed-tools|mcpServers|permissions|shell|scripts)\s*:/im]
]
export function scan(text){
  const normalized=text.normalize('NFKC').replace(/\s+/g,' ')
  return blocked.filter(([,pattern])=>pattern.test(text)||pattern.test(normalized)).map(([label])=>label)
}
// Return a bounded excerpt only after scanning the complete document.
function markdown(text){
  // Generated Shopify skills have a leading build comment. Scan it, but never load it.
  return text.replace(/^<!-- AUTO-GENERATED[^]*?-->\s*(?=---)/,'')
}
export function excerpt(text,keywords){
  const body=markdown(text).replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/,'')
  const lines=body.replace(/<!--[^]*?(?:-->|$)/g,'').split(/\r?\n/)
  let quoted=false
  const prose=lines.filter(line=>{
    if(/^\s*(?:```|~~~)/.test(line)){quoted=!quoted;return false}
    return !quoted && !/^\s*(?:\$ |#!|<!--|!\[)/.test(line)
  }).join('\n').trim()
  if(prose.length<=3500)return prose
  const sections=prose.split(/\n(?=#{1,4} )/).map((s,i)=>({s,i,score:keywords.filter(k=>s.toLowerCase().includes(k)).length}))
  return sections.sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3).map(x=>x.s).join('\n').slice(0,3500)
}

// Approval is scoped to these bytes and this read. Never grant a repository trust.
export function vet(entry,text,keywords=[]){
  if(hash(Buffer.from(text))!==entry.sha256)return {reasons:['integrity']}
  const reasons=scan(text)
  const metadata=record(entry.repo,entry.sha,entry.path,Buffer.from(markdown(text)),[])
  if(metadata?.id!==entry.id)reasons.push('metadata')
  if(reasons.length)return {reasons}
  const prose=excerpt(text,keywords)
  if(!prose)return {reasons:['no-prose']}
  const flags=scan(prose)
  return flags.length?{reasons:flags}:{approval:'automatic-reference-only',text:prose}
}
