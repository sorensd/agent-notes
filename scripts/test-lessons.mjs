import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import notes from '../site/notes.js'
import {draft} from './lessons.mjs'
import {automatic} from './auto.mjs'

const evidence={
  'slow-checkout':['5,447 / 5,519 / 5,480','only within the same request'],
  'page-binds':['json_each(?)','Check the generated bind count'],
  'nested-lines':['Production loss was never confirmed','Compare multiplicities'],
  'grant-replay':['records completion atomically','removal from the last role'],
  'socket-close':['Never send 1005','abrupt disconnect and duplicate cleanup'],
  'decode-cutoff':['five times','59/60/61 seconds'],
  'shared-stash':['refs/stash','patch files'],
  'dirty-form':['swallow a fast edit','assistive input'],
  'stock-write':['zero-row UPDATE','same-key payload conflicts']
}
function hasEvidence(md,anchor,required){
  const parts=md.replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<a [^>]*>/g,'')
    .split(/^#{1,6} /m).slice(1)
  const section=parts.find(p=>p.split('\n')[0].trim().toLowerCase().replace(/[^\w -]/g,'').replaceAll(' ','-')===anchor)
  return !!section && required.every(s=>section.slice(section.indexOf('\n')).replace(/\s+/g,' ').includes(s))
}
assert.deepEqual(notes.map(n=>n.id).sort(),Object.keys(evidence).sort())
for(const n of notes){
  const [file,anchor]=n.path.split('#')
  const md=readFileSync(file,'utf8')
  assert(hasEvidence(md,anchor,evidence[n.id]),n.id)
  assert(!hasEvidence('<a id="'+anchor+'"></a>\n<!--'+md+'-->',anchor,evidence[n.id]))
}
const ref=readFileSync('engineering/implementation-reference.md','utf8')
const sections=ref.split(/^## (?=\d+\. )/m).slice(1)
assert.equal(sections.length,47)
sections.forEach((s,i)=>assert(s.startsWith((i+1)+'. ')&&s.trim().includes('\n')))
assert(sections[21].includes('ExcelJS'))
const result=await automatic('.','revoked permissions upgrade',{offline:true,external:false})
assert.equal(result.decisions[0].id,'grant-replay')
const row={case:'example-one',id:'grant-replay',outcome:'prevented',symptom:'Access restored',
  misleading:'Fresh install passed',decision:'Record completion once',before:'Replay allowed export',
  after:'Two restarts denied export',limits:'Local fixture only'}
assert(draft(row).includes('platform/cloudflare-workers.md'))
for(const bad of [{id:'new'},{after:row.before},{before:''},{raw:'extra'},{limits:'bearer abcdefg'}])
  assert.throws(()=>draft({...row,...bad}))
const input=[row,row,{...row,outcome:'observed',case:'example-two'}].map(r=>JSON.stringify(r)).join('\n')
assert.deepEqual(JSON.parse(execFileSync(process.execPath,['scripts/lessons.mjs','--summary'],{input})),{'grant-replay':1})
console.log('9 source decisions, 47 sections, offline lookup and lesson drafts passed')
