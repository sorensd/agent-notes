// Live public lookups in disposable homes. No tokens or private project data.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const root=resolve(process.argv[2]||'.'),runs=Number(process.argv[3]||5)
const home=mkdtempSync(join(realpathSync(tmpdir()),'notes-network-'))
const env={HOME:home,USERPROFILE:home,PATH:process.env.PATH}
try{
  const probe=join(home,'fetch.cjs')
  writeFileSync(probe,`const request=global.fetch,hosts=[]
global.fetch=(url,...args)=>{hosts.push(new URL(url).hostname);return request(url,...args)}
process.on('exit',()=>console.log(JSON.stringify(hosts)))`)
  for(const [task,file,manifest] of [['django','requirements.txt','Django>=5.2'],['rust','Cargo.toml','[package]\nname="example"']]){
    const project=join(home,task)
    mkdirSync(project)
    writeFileSync(join(project,file),manifest)
    let expected
    const samples=[]
    for(let i=0;i<=runs;i++){
      const start=performance.now()
      const out=execFileSync(process.execPath,['--require',probe,join(root,'scripts/auto.mjs'),'--project',project,task],{env,encoding:'utf8',timeout:90000})
      const split=out.trim().lastIndexOf('\n')
      const result=JSON.parse(out.slice(0,split)),hosts=JSON.parse(out.slice(split))
      const ms=Math.round((performance.now()-start)*10)/10
      assert(result.stack.includes(task))
      assert.equal(result.loaded.length,2)
      assert(result.loaded.every(x=>x.kind==='community-reference'&&x.approval==='automatic-reference-only'&&x.id.includes(task)&&x.text.length))
      assert.deepEqual(result.warnings,[])
      const pins=result.loaded.map(x=>[x.source,x.sha256]).sort()
      if(!i){expected=pins;assert(hosts.length)}
      else assert.deepEqual(pins,expected)
      if(i&&process.argv.includes('--check'))assert.equal(hosts.length,0)
      samples.push({ms,hosts})
    }
    const cold=samples.shift(),times=samples.map(x=>x.ms).sort((a,b)=>a-b)
    console.log(JSON.stringify({task,node:process.version,cold,repeatMs:times,median:times[Math.floor(runs/2)],requests:samples.map(x=>x.hosts.length)}))
  }
}finally{rmSync(home,{recursive:true,force:true})}
