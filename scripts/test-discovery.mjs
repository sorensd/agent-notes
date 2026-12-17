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
await assert.rejects(read('x',2,async()=>({ok:true,headers:new Headers({'content-length':'99'}),body:null})),/too large/)
assert.equal((await read('x',10,async()=>({ok:true,headers:new Headers(),body:null}))).length,0)
assert.equal(record(repo,sha,path,Buffer.from([0x2d,0x2d,0x2d,0x0a,0xff,0xfe]),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('---\nname: demo\ndescription: First line\n  second line\n---\nbody'),[])?.description,'First line second line')
assert.equal(record(repo,sha,path,Buffer.from('---\nname: demo\ndescription:\n  Indented text\n---\nbody'),[])?.description,'Indented text')
const badBytes=Buffer.from([0x2d,0x2d,0x2d,0x0a,0xff,0xfe])
const badBlob=createHash('sha1').update('blob '+badBytes.length+'\0').update(badBytes).digest('hex')
const mixedTree={sha,tree:[row,{...row,path:'skills/bad-utf8/SKILL.md',size:badBytes.length,sha:badBlob}]}
const mixedOut=await inspect(repo,['GitHub'],{github:async url=>url.endsWith('HEAD')?{sha}:mixedTree,load:async url=>url.includes('bad-utf8')?badBytes:data})
assert.deepEqual(mixedOut,[listing])
assert.equal(await reference(listing,async()=>new Response(data)),data.toString())
await assert.rejects(reference(listing,async()=>new Response('bad')),/digest/)
const results=await search('django',async()=>({items:[{full_name:repo},{full_name:'private/name',private:true}]}),async()=>{throw Error('offline')})
assert.equal(results.errors.length,1)
assert.equal(results.candidates.length,1)
const entries=await discover('django',{lookup:async()=>results,review:async()=>out,warn:()=>{}})
assert.equal(rank('.', 'django', [],entries)[0].id,'demo')
assert.equal(rank('.', 'django', [],[...entries,...entries]).length,1)
// Rate-limit 403/429 short-circuits remaining inspect() calls cleanly.
let reviewCalls=0
const warnings=[]
const rateLimited=await discover('django',{
  lookup:async()=>({candidates:[
    {repo:'example/one',source:'GitHub'},
    {repo:'example/two',source:'GitHub'},
    {repo:'example/three',source:'GitHub'},
    {repo:'example/four',source:'GitHub'}
  ],errors:[]}),
  review:async()=>{reviewCalls++;throw Error('HTTP 403')},
  warn:w=>warnings.push(w)
})
assert.deepEqual(rateLimited,[])
assert(reviewCalls<=2)
assert.deepEqual(warnings,['GitHub API rate limit reached'])
console.log('Discovery fixtures passed')
assert.equal(record(repo,sha,path,Buffer.concat([data,Buffer.from('\u001b[0m')]),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('---\nname: ok\ndescription: test\n---\n'),[]),null)
assert.equal(record(repo,sha,path,Buffer.from('---\nname: -unsafe\ndescription: test\n---\ntext'),[]),null)
