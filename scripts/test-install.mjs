import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const home=mkdtempSync(join(tmpdir(),'notes install '))
const env={HOME:home,USERPROFILE:home,PATH:process.env.PATH}
const run=(...args)=>execFileSync(process.execPath,args,{env,encoding:'utf8',stdio:'pipe'})
const install=(...args)=>run('scripts/install.mjs',...args)
const read=file=>readFileSync(file,'utf8')
const dir=join(home,'.agent-notes')
const files=['.codex/AGENTS.md','.claude/CLAUDE.md','.config/opencode/AGENTS.md'].map(name=>join(home,name))
const plugin=join(home,'.config/opencode/plugins/agent-notes-managed.js')
try {
  const original='Preserve these instructions.\n'
  mkdirSync(join(home,'.codex'))
  writeFileSync(files[0],original)
  install()
  const first=files.map(read)
  install()
  assert.deepEqual(files.map(read),first)
  for(const text of first)assert(text.includes(join(dir,'scripts/auto.mjs')))
  let handler,notice
  const {default:definition}=await import(pathToFileURL(plugin))
  await definition.setup({session:{
    hook:async(name,fn)=>{assert.equal(name,'prompt');handler=fn},
    synthetic:async data=>{notice=data}
  }})
  await handler({sessionID:'test',delivery:'now'})
  assert.equal(notice.resume,false)
  assert.match(notice.text,/auto\.mjs/)
  writeFileSync(join(home,'package.json'),'{"dependencies":{"stripe":"latest"}}')
  const result=JSON.parse(run(join(dir,'scripts/auto.mjs'),'--project',home,'--offline','stripe'))
  assert(result.stack.includes('stripe'))
  assert.equal(result.loaded[0].kind,'handbook-fallback')
  install('--uninstall')
  assert.equal(read(files[0]),original)
  for(const file of [...files.slice(1),dir,plugin])assert(!existsSync(file))
  install('--client','claude')
  assert.equal(read(files[0]),original)
  assert(!existsSync(plugin))
  install('--uninstall')
  symlinkSync(files[0],files[1])
  assert.throws(()=>install(),/Refusing symlink/)
  assert.equal(read(files[0]),original)
  assert(!existsSync(dir))
  console.log('Fresh install, profile preservation, upgrade, OpenCode prompt, isolated loader, removal and symlink checks passed')
}finally{rmSync(home,{recursive:true,force:true})}
