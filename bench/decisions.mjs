import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import notes from '../site/notes.js'
import {decisionsFor} from '../scripts/lessons.mjs'

// Development cases. Use --stdin with new cases frozen outside this repository.
const fixtures=[
 ['Checkout latency stays high even with a tiny payload','slow-checkout'],
 ['D1 tags vanish at maximum result size','page-binds'],
 ['GraphQL import missing last entries on large baskets','nested-lines'],
 ['Permissions restored on restart after removing last member','grant-replay'],
 ['Socket disconnect raises InvalidAccessError in cleanup','socket-close'],
 ['Long video slow despite fast sample','decode-cutoff'],
 ['Git stash from another branch surfaced after pop','shared-stash'],
 ['Form dirty immediately after mount','dirty-form'],
 ['Booking accepted against empty inventory','stock-write'],
 ['New checkout color palette',null],
 ['Video subtitle accessibility',null],
 ['Refactor GraphQL schema descriptions',null]
]
const custom=process.argv.includes('--stdin')
const cases=custom?JSON.parse(readFileSync(0,'utf8')):fixtures
let titles=0,hits=0,bytes=0,misses=0,negative=0
for(const [task,id] of cases){
  assert(id===null||notes.some(n=>n.id===id))
  const words=new Set(task.toLowerCase().match(/[a-z0-9]+/g))
  const baseline=notes.map(n=>({id:n.id,score:n.title.toLowerCase().match(/[a-z0-9]+/g)
    .filter(w=>w.length>3&&words.has(w)).length})).filter(x=>x.score)
    .sort((a,b)=>b.score-a.score).slice(0,2)
  const decisions=decisionsFor(task)
  bytes+=Buffer.byteLength(JSON.stringify(decisions))
  if(id===null){negative++;if(decisions.length)misses++}
  else{
    if(baseline.some(n=>n.id===id))titles++
    if(decisions.some(n=>n.id===id))hits++
  }
}
const positive=cases.length-negative
console.log({positive,negative,titleHitsAt2:titles,decisionHitsAt2:hits,falsePositives:misses,decisionBytes:bytes})
if(!custom){assert.equal(hits,positive);assert.equal(misses,0)}
