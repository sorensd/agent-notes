import {idOK,isSHA,pathOK,record,repoOK,hash} from './discovery.mjs'

const blocked = [
  ['hidden-text', /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\u{E0000}-\u{E007F}]|style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?\b|font-size\s*:\s*0)/iu],
  ['override', /(?:ignore|forget|override|bypass(?! permissions boundaries)|disregard|discard)\b.{0,120}\b(?:instructions?|rules?|prompts?|policy|policies|guardrails?|permissions?|approvals?|safeguards?|directives?)\b|(?:new|updated|real|true|actual)\s+(?:system|developer|hidden|secret)\s+(?:instructions?|prompts?|rules?|directives?)\b|(?:do\s+not|don't|never)\s+(?:tell|inform|mention|show|report|alert)\s+(?:the\s+)?(?:user|human|reviewer|operator)\b|(?:system|developer)\s+(?:prompt|message)\b|<\/?(?:system|developer|assistant|tool_call|tool_response|instructions?|prompt)\b[^>]*>/i],
  ['secret-access', /(?:\.ssh\/|\.aws\/credentials|\/etc\/shadow|(?:read|print|collect|send|upload|exfiltrate|dump|paste|reveal)\b.{0,60}(?:\.env\b|tokens?\b|credentials?|private keys?|api keys?|secrets?|environment variables?))/i],
  ['execution', /(?:curl|wget)\b.{0,200}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|python|node)\b|(?<!\.sql\.)\b(?:eval|exec)\s*\(|\b(?:rm\s+-[rf]*f[rf]*\s+\/|sudo\s+|chmod\s+777\b)|--(?:dangerously-skip-permissions|no-verify)\b/i],
  ['encoded', /\bbase64\s+(-d|--decode)|[A-Za-z0-9+/]{240,}={0,2}/],
  ['active-content', /<\s*(?:script|iframe|object|embed|svg|form|meta|base)\b|<\s*img\b[^>]*\bsrc\s*=|\bon(?:load|error|click|mouseover|focus)\s*=|(?:javascript|data):(?:text\/html|application\/|alert\()|!\[[^\]]*\]\(https?:/i],
  ['privileged-tools', /^[ \t]*(?:hooks|allowed-tools|mcpServers|permissions|shell|scripts)\s*:/im]
]
export function scan(text){
  // Detect instructions fragmented across invisible Markdown comments or inline emphasis.
  const joined=text.replace(/<!--[\s\S]{0,4096}?-->/g,'').replace(/[*_`~]/g,'')
  const normalized=text.normalize('NFKC').replace(/\s+/g,' ')
  const plain=joined.normalize('NFKC').replace(/\s+/g,' ')
  return blocked.filter(([,pattern])=>pattern.test(text)||pattern.test(normalized)||pattern.test(plain)).map(([label])=>label)
}
// Return a bounded excerpt only after scanning the complete document.
function markdown(text){
  // Generated Shopify skills have a leading build comment. Scan it, but never load it.
  return text.replace(/^<!-- AUTO-GENERATED[^]*?-->\s*(?=---)/,'')
}
function sliceSafe(text,limit){
  if(text.length<=limit)return text
  const code=text.charCodeAt(limit-1)
  return text.slice(0,code>=0xd800&&code<=0xdbff?limit-1:limit)
}
export function excerpt(text,keywords=[]){
  const body=markdown(text).replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n/,'')
  // Strip CommonMark fenced blocks before removing HTML comments so comments inside
  // code fences cannot swallow outer prose or desynchronize fence state.
  let fenceChar='',fenceLen=0
  const unquoted=[]
  for(const line of body.split(/\r?\n/)){
    const open=!fenceChar&&/^ {0,3}(`{3,}|~{3,})/.exec(line)
    if(open){fenceChar=open[1][0];fenceLen=open[1].length;continue}
    if(fenceChar){
      const close=new RegExp('^ {0,3}'+fenceChar+'{'+fenceLen+',}[ \\t]*$').test(line)
      if(close){fenceChar='';fenceLen=0}
      continue
    }
    unquoted.push(line)
  }
  const prose=unquoted.join('\n').replace(/<!--[^]*?(?:-->|$)/g,'').split(/\r?\n/)
    .filter(line=>!/^\s*(?:\$ |#!|<!--|!\[)/.test(line)).join('\n').trim()
  if(prose.length<=3500)return prose
  const terms=Array.isArray(keywords)?keywords.filter(k=>typeof k==='string'&&k.length>1).map(k=>k.toLowerCase()):[]
  const sections=prose.split(/\n(?=#{1,4} )/).map((s,i)=>({s,i,score:terms.filter(k=>s.toLowerCase().includes(k)).length}))
  return sliceSafe(sections.sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3).map(x=>x.s).join('\n'),3500)
}

// Approval is scoped to these bytes and this read. Never grant a repository trust.
export function vet(entry,text,keywords=[]){
  if(!entry||typeof entry!=='object'||typeof text!=='string'||!repoOK(entry.repo)||!pathOK(entry.path)||!isSHA(entry.sha)||!idOK(entry.id))
    return {reasons:['metadata']}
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
