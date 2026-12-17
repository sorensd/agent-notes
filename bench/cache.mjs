// Run with node bench/cache.mjs [checkout] [sources] [runs] [broad] [--check]. Uses disposable data only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,realpathSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {hash,record} from '../scripts/discovery.mjs'
const broad=process.argv[5]==='broad'
const root=resolve(process.argv[2]||'.'), count=Number(process.argv[3]||12000), runs=Number(process.argv[4]||11)
const home=mkdtempSync(join(realpathSync(tmpdir()),'notes-bench-'))
const store=join(home,'.cache','agent-notes','references-v1')
const env={HOME:home,USERPROFILE:home,PATH:process.env.PATH}
try{
  mkdirSync(store,{recursive:true})
  writeFileSync(join(home,'Cargo.toml'),'[package]\nname="example"')
  for(let i=0;i<count;i++){
    const id=i<2?'rust-ownership-'+i:(broad?'rust':'python')+'-guide-'+i
    const text=('---\nname: '+id+'\ndescription: '+id+' engineering reference\n---\n# Guide\n').padEnd(8192,'Check the return value. ')
    const entry=record('example/tools','a'.repeat(40),id+'/SKILL.md',Buffer.from(text),['GitHub'])
    const name=hash(entry.repo+'/'+entry.path)+'.json'
    writeFileSync(join(store,name),JSON.stringify({entry,text,checksum:hash(JSON.stringify([entry,text]))}))
  }
  const probe=join(home,'probe.cjs')
  writeFileSync(probe,`const fs=require('node:fs'),read=fs.readFileSync;let files=0;
fs.readFileSync=function(p,...args){if(/[a-f0-9]{64}\\.json$/.test(String(p)))files++;return read.call(this,p,...args)}
require('node:module').syncBuiltinESMExports()
process.on('exit',()=>console.log(files))`)
  function run(task){
    const start=performance.now()
    const out=execFileSync(process.execPath,['--require',probe,join(root,'scripts/auto.mjs'),'--offline','--project',home,task],{env,encoding:'utf8'})
    const ms=performance.now()-start
    const split=out.trim().lastIndexOf('\n')
    const result=JSON.parse(out.slice(0,split))
    assert.equal(result.loaded.length,2)
    assert(result.loaded.every(x=>x.cached&&x.approval==='automatic-reference-only'&&x.id.startsWith('rust-ownership-')))
    return {ms:Math.round(ms*10)/10,reads:Number(out.slice(split))}
  }
  const first=run('rust ownership')
  const samples=Array.from({length:runs},()=>run('rust ownership')).sort((a,b)=>a.ms-b.ms)
  if(process.argv.includes('--check'))assert(samples.every(x=>x.reads===2),'Unrelated cache files read during steady-state lookup')
  console.log(JSON.stringify({node:process.version,count,runs,broad,first,median:samples[Math.floor(runs/2)],p95:samples[Math.ceil(runs*.95)-1],maxReads:Math.max(...samples.map(x=>x.reads))}))
}finally{rmSync(home,{recursive:true,force:true})}
