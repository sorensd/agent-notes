import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,symlinkSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {find,catalog,validate,retrieve} from './find.mjs'
const project=mkdtempSync(join(tmpdir(),'finder-'))
try {
  assert.deepEqual(find(project,'unknownkit'),[])
  for (const e of catalog) assert.equal(find(project,e.id)[0].id,e.id)
  assert.equal(find(project,'Stripe webhook retries')[0].id,'stripe-best-practices')
  assert.equal(find(project,'Shopify Liquid')[0].id,'shopify-liquid')
  writeFileSync(join(project,'package.json'),JSON.stringify({dependencies:{stripe:'latest'}}))
  assert.equal(find(project,'')[0].id,'stripe-best-practices')
  symlinkSync('package.json',join(project,'firebase.json'))
  assert(!find(project,'').some(x=>x.id.startsWith('firebase')))
  writeFileSync(join(project,'wrangler.toml'),'')
  assert(find(project,'').some(x=>x.id==='wrangler'))
  for(const patch of [{sha:'main'},{id:'x;bad'},{path:'../SKILL.md'},{repo:'a/b;c'}])
    assert.throws(()=>validate([{...catalog[0],...patch}]))
  await assert.rejects(retrieve('unknownkit'),/Unknown skill/)
  await assert.rejects(retrieve(catalog[0].id,async()=>new Response('changed')),/digest mismatch/)
  console.log('Finder tests passed for',catalog.length,'pinned skills')
} finally {rmSync(project,{recursive:true})}
