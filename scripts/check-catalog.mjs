import {readFileSync} from 'node:fs'
import {repoOK,validListing} from './discovery.mjs'
import assert from 'node:assert/strict'
const contents=readFileSync(process.argv[2]||'site/community.json')
assert(contents.length<16_000_000)
const data=JSON.parse(contents)
assert(new Date(data.updated).toISOString()===data.updated)
assert(data.queue.length<=10000 && data.queue.every(repoOK))
assert(Number.isSafeInteger(data.offset)&&data.offset>=0)
assert(data.skills.length>=50)
const unique=new Set()
for(const e of data.skills){
  assert(validListing(e))
  const key=e.repo.toLowerCase()+'/'+e.path
  assert(!unique.has(key))
  unique.add(key)
}
console.log(unique.size,'distinct pinned files from',new Set(data.skills.map(x=>x.repo)).size,'repositories')
