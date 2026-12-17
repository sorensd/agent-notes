import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import vm from 'node:vm'
import {scan} from './vet.mjs'

const html=readFileSync('site/index.html','utf8')
const htmlIds=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))
for(const file of ['site/notes.js','site/finder.js','site/results.js']){
  const src=readFileSync(file,'utf8')
  for(const m of src.matchAll(/(?:getElementById|byId)\('([^']+)'\)/g)){
    assert(htmlIds.has(m[1]),`Missing DOM id #${m[1]} in site/index.html (referenced in ${file})`)
  }
}

function slugs(md){
  const stripped=md.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm,'')
  const out=new Set([...stripped.matchAll(/<a (?:id|name)="([^"]+)"/g)].map(m=>m[1]))
  for(const m of stripped.matchAll(/^#{1,6} +(.+)$/gm)){
    const root=m[1].trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replace(/ /g,'-')
    let slug=root,i=0
    while(out.has(slug))slug=`${root}-${++i}`
    out.add(slug)
  }
  return out
}

const notesSrc=readFileSync('site/notes.js','utf8')
function makeEl(tag){
  return {
    tagName:tag.toUpperCase(),value:'',textContent:'',innerHTML:'',hidden:false,
    tabIndex:0,children:[],dataset:{},style:{},
    setAttribute(){},getAttribute(){},focus(){},scrollIntoView(){},
    append(...nodes){for(const n of nodes)if(n&&typeof n==='object')this.children.push(n)},
    replaceChildren(...nodes){this.children=[];this.append(...nodes)},
    querySelector(sel){return this.children.find(c=>c.tagName===sel.toUpperCase())||this.children[0]||{focus(){}}},
    get childElementCount(){return this.children.length},
    get firstElementChild(){return this.children[0]},
    get lastElementChild(){return this.children[this.children.length-1]}
  }
}
const ids=new Map()
const getEl=id=>{if(!ids.has(id))ids.set(id,makeEl('div'));return ids.get(id)}
const filterBtns=['all','handbook','community'].map(scope=>Object.assign(makeEl('button'),{dataset:{scope}}))
const doc={
  getElementById:getEl,
  querySelectorAll:sel=>sel==='.finder-filters button'?filterBtns:[],
  createElement:makeEl,
  createTextNode:t=>({textContent:t}),
  addEventListener(){}
}
const ctx=vm.createContext({
  document:doc,window:{},navigator:{clipboard:{writeText:async()=>{}}},
  fetch:async p=>({ok:true,json:async()=>JSON.parse(readFileSync('site/'+p.replace('./',''),'utf8'))}),
  setTimeout,clearTimeout,Set,Array,Object,String,Number,Boolean,Promise,encodeURIComponent
})
vm.runInContext(notesSrc+'\nthis.__notes=notes;',ctx)
vm.runInContext(readFileSync('site/finder.js','utf8'),ctx)
vm.runInContext(readFileSync('site/results.js','utf8'),ctx)
await new Promise(r=>setTimeout(r,50))

assert.equal(ctx.__notes.length,9)
for(const note of ctx.__notes){
  const [file,anchor]=note.path.split('#')
  assert(existsSync(file),`Missing handbook file in site/notes.js: ${file}`)
  if(anchor)assert(slugs(readFileSync(file,'utf8')).has(anchor),`Broken anchor in site/notes.js: ${note.path}`)
}
assert(getEl('results').innerHTML.includes('Incident review'))
getEl('next').onclick()
getEl('back').onclick()
getEl('question').children[2].children[0].onclick()
assert(getEl('question').children[2].children[0].children.some(n=>n.tagName==='A'))
getEl('query').value='zzznomatch'
getEl('query').oninput()
assert.equal(getEl('count').textContent,'0 notes')
getEl('cards').children[0].querySelector('button').onclick()
assert.equal(getEl('count').textContent,'9 notes')

const sq=getEl('skill-query')
for(const term of ['go','ai','d1']){
  sq.value=term
  sq.oninput()
  await new Promise(r=>setTimeout(r,140))
  assert(!getEl('match-count').textContent.startsWith('No matching'),`Expected matches for 2-char query "${term}"`)
}
getEl('clear-skills').onclick()
assert.equal(sq.value,'')
assert.equal(getEl('matches').children.length,4)
getEl('more-skills').onclick()
assert.equal(getEl('matches').children.length,12)
filterBtns[1].onclick()
assert.equal(getEl('matches').children.length,4)

// Verify all platform fallback READMEs pass scan() cleanly.
for(const d of ['cloudflare','shopify','stripe','expo','firebase','vercel','supabase','aws']){
  assert.deepEqual(scan(readFileSync(`platform/${d}/README.md`,'utf8')),[],`platform/${d}/README.md flagged by vet.mjs`)
}
console.log('Site DOM, anchor integrity, 2-char search and fallback scan checks passed')
