import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {discover,record,validListing,inspect,read,search,volt} from './discovery.mjs'
import {reference,rank} from './find.mjs'
const sha='1'.repeat(40),repo='example/tools',path='skills/demo/SKILL.md'
const data=Buffer.from('---\nname: demo\ndescription: >-\n  Django tools\n  for database migrations\n---\nInstructions')
const blob=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')
const row={path,type:'blob',mode:'100644',size:data.length,sha:blob}
const listing=record(repo,sha,path,data,['GitHub'])
assert(validListing(listing))
assert.equal(listing.description,'Django tools for database migrations')
assert.equal(record(repo,sha,path,Buffer.from('---\nname: demo\nname: fake\ndescription: x\n---\nbody'),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('arbitrary markdown'),[]),null)
for(const patch of [{repo:'-evil/x'},{repo:'a/..'},{path:'../x/SKILL.md'},{path:'a?b/SKILL.md'},{sha:'latest'},{id:'a b'},{sources:['<img>']},{sha256:'bad'}])
  assert(!validListing({...listing,...patch}))
assert.deepEqual(volt('- **[test](https://github.com/example/tools/tree/main/skills)**\n- [x](https://github.com/example/tools)\n- [ignore](https://github.com.evil.org/test/repo)'),[repo])
const github=async url=>url.endsWith('HEAD')?{sha}:{tree:[row,{...row,mode:'120000'},{...row,path:'tests/SKILL.md'}]}
const out=await inspect(repo,['GitHub'],{github,load:async()=>data})
assert.deepEqual(out,[listing])
await assert.rejects(inspect(repo,[],{github,load:async()=>Buffer.from('tampering')}),/mismatch/)
await assert.rejects(inspect(repo,[],{github:async()=>({sha,truncated:true})}),/Partial/)
await assert.rejects(read('x',2,async()=>new Response('1234')),/too large/)
assert.equal(await reference(listing,async()=>new Response(data)),data.toString())
await assert.rejects(reference(listing,async()=>new Response('bad')),/digest/)
const results=await search('django',async()=>({items:[{full_name:repo},{full_name:'private/name',private:true}]}),async()=>{throw Error('offline')})
assert.equal(results.errors.length,1)
assert.equal(results.candidates.length,1)
const entries=await discover('django',{lookup:async()=>results,review:async()=>out,warn:()=>{}})
assert.equal(rank('.', 'django', [],entries)[0].id,'demo')
assert.equal(rank('.', 'django', [],[...entries,...entries]).length,1)
console.log('Discovery fixtures passed')
assert.equal(record(repo,sha,path,Buffer.concat([data,Buffer.from('\u001b[0m')]),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('---\nname: ok\ndescription: test\n---\n'),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('---\nname: -unsafe\ndescription: test\n---\ntext'),[]),null)
