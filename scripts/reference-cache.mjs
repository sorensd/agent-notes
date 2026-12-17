// One atomic file per public source, plus a rebuildable metadata index.
import {lstatSync,mkdirSync,readdirSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {rankingTerms} from './find.mjs'
import {hash,validListing} from './discovery.mjs'

export const cacheRoot=join(homedir(),'.cache','agent-notes','references-v1')
const filename=e=>hash(e.repo.toLowerCase()+'/'+e.path)+'.json'

function readRecord(root,name){
  try{
    const path=join(root,name)
    const info=lstatSync(path)
    if(!info.isFile()||info.size>1_200_000)return
    const {entry,text,checksum}=JSON.parse(readFileSync(path,'utf8'))
    if(!validListing(entry)||filename(entry)!==name||typeof text!=='string'||Buffer.byteLength(text)>196608)return
    if(hash(JSON.stringify([entry,text]))!==checksum)return
    return {entry,text,stamp:info.mtimeMs}
  }catch{return undefined}
}

// The index is disposable. Only the original, rechecked record may supply text.
const recordName=/^[a-f0-9]{64}\.json$/
const temporary=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.tmp$/
const day=86400000
export const freshAt=(stamp,now)=>Number.isFinite(stamp)&&stamp<=now&&now-stamp<day/4
const require=createRequire(import.meta.url)

function indexWriter(db){
  const put=db.prepare('INSERT OR REPLACE INTO refs VALUES (?,?,?,?)')
  const clear=db.prepare('DELETE FROM words WHERE file=?')
  const word=db.prepare('INSERT INTO words VALUES (?,?,?)')
  return (file,entry,stamp)=>{
    clear.run(file)
    put.run(file,entry.id,JSON.stringify(entry),stamp)
    const strong=new Set(entry.id.split('-'))
    const tokens=new Set([...strong,...entry.description.toLowerCase().split(/[^a-z0-9]+/)])
    for(const token of tokens)if(token.length>1)word.run(token,file,strong.has(token)?1:0)
  }
}

// Reconcile legacy files once. Later sweeps check names and timestamps, reading
// bodies only for new or externally changed files. Never age out approved text.
function reconcile(db,root,now){
  const known=new Map(db.prepare('SELECT file,stamp FROM refs').all().map(row=>[row.file,row.stamp]))
  const put=indexWriter(db)
  for(const file of readdirSync(root)){
    if(!recordName.test(file)&&!temporary.test(file))continue
    const path=join(root,file)
    const info=lstatSync(path,{throwIfNoEntry:false})
    if(!info?.isFile())continue
    if(temporary.test(file)){
      if(now-info.mtimeMs>day)try{unlinkSync(path)}catch{}
      continue
    }
    if(known.get(file)!==info.mtimeMs){
      const record=readRecord(root,file)
      if(!record)continue
      put(file,record.entry,info.mtimeMs)
    }
    known.delete(file)
  }
  const removeWords=db.prepare('DELETE FROM words WHERE file=?')
  const removeRef=db.prepare('DELETE FROM refs WHERE file=?')
  for(const file of known.keys()){
    removeWords.run(file)
    removeRef.run(file)
  }
  db.prepare('INSERT OR REPLACE INTO maintenance VALUES (1,?)').run(now)
}

function openIndex(root,write,read,now){
  const path=join(root,'lookup-v1.sqlite')
  const info=lstatSync(path,{throwIfNoEntry:false})
  if(info&&!info.isFile())throw Error('Invalid cache index')
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync(path)
  try{
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=2000')
    if(!db.prepare('PRAGMA user_version').get().user_version){
      db.exec('BEGIN IMMEDIATE')
      if(!db.prepare('PRAGMA user_version').get().user_version){
        db.exec(`CREATE TABLE IF NOT EXISTS refs(file TEXT PRIMARY KEY,id TEXT,meta TEXT,stamp REAL);
          CREATE TABLE IF NOT EXISTS words(token TEXT,file TEXT,strong INTEGER,PRIMARY KEY(token,file)) WITHOUT ROWID;
          CREATE INDEX IF NOT EXISTS by_file ON words(file);
          CREATE TABLE IF NOT EXISTS maintenance(id INTEGER PRIMARY KEY,last_run INTEGER);
          PRAGMA user_version=1`)
      }
      db.exec('COMMIT')
    }
    const due=()=>{
      const last=db.prepare('SELECT last_run FROM maintenance WHERE id=1').get()?.last_run||0
      return now-last>=day||now<last
    }
    if(write||due()){
      db.exec('BEGIN IMMEDIATE')
      if(due())reconcile(db,root,now)
      if(write)write(indexWriter(db))
      db.exec('COMMIT')
    }
    return read?.(db)
  }finally{db.close()}
}

function withIndex(root,write,read,now=Date.now()){
  try{return openIndex(root,write,read,now)}
  catch(error){
    if(error?.code==='ERR_UNKNOWN_BUILTIN_MODULE'||error?.message==='Invalid cache index')throw error
    const msg=String(error?.message||'')
    if(!/corrupt|not a database|malformed|no such table|disk image/i.test(msg))throw error
    const path=join(root,'lookup-v1.sqlite')
    for(const suffix of ['','-wal','-shm','-journal']){
      const target=path+suffix
      const info=lstatSync(target,{throwIfNoEntry:false})
      if(info?.isFile())try{unlinkSync(target)}catch{}
    }
    return openIndex(root,write,read,now)
  }
}

// Score in the index before parsing JSON, including for very common stack terms.
// Match find.mjs weights. Leave room for curated duplicates before final ranking.
function candidates(db,{keywords,task,stack}){
  const {explicit,hints}=rankingTerms(task,stack)
  const eligible=new Set(keywords)
  const query=[...new Set([...explicit,...hints,...eligible])].map(t=>
    [t,Number(explicit.has(t)),Number(hints.has(t)),Number(eligible.has(t))])
  return db.prepare(`WITH q AS MATERIALIZED (
      SELECT value->>0 AS token,value->>1 AS requested,value->>2 AS inferred,value->>3 AS eligible
      FROM json_each(?)
    ), scores AS (
      SELECT file, sum(requested*(3+15*strong))+min(12,sum(inferred*(1+5*strong))) AS score
      FROM q CROSS JOIN words USING(token)
      GROUP BY file HAVING max(eligible*strong)=1
    )
    SELECT meta FROM scores JOIN refs USING(file)
    ORDER BY score+80*(id=?) DESC,
      EXISTS (SELECT 1 FROM q WHERE requested=1 AND (id=token OR id LIKE token||'-%')) DESC,
      id,file LIMIT 128`).all(JSON.stringify(query),task.trim().toLowerCase())
}

export function savedReferences(root,query,now){
  if(!root)return []
  try{
    if(!lstatSync(root).isDirectory())return []
    return withIndex(root,null,db=>{
      const rows=query?candidates(db,query):db.prepare('SELECT meta FROM refs').all()
      return rows.map(row=>JSON.parse(row.meta)).filter(validListing)
    },now)
  }catch{
    // Older Node builds or an unavailable index can still read the original files.
    try{return readdirSync(root).filter(name=>recordName.test(name)).map(name=>readRecord(root,name)?.entry).filter(Boolean)}
    catch{return []}
  }
}

// A concurrent update can replace a revision between ranking and loading.
export function savedText(root,e,now){
  try{if(!root||!lstatSync(root).isDirectory())return}catch{return}
  const record=readRecord(root,filename(e))
  if(record&&record.entry.sha256===e.sha256&&record.entry.sha===e.sha&&
    (now===undefined||freshAt(record.stamp,now)))return record.text
}

export function remember(root,e,text){
  const {repo,id,path,sha,sha256,checked,description,sources}=e
  const entry={repo,id,path,sha,sha256,checked,description,sources:sources||['GitHub']}
  if(!validListing(entry))throw Error('Invalid cache metadata')
  if(typeof text!=='string'||Buffer.byteLength(text)>196608)throw Error('Invalid cache content')
  mkdirSync(root,{recursive:true,mode:0o700})
  if(!lstatSync(root).isDirectory())throw Error('Invalid cache directory')
  const name=filename(entry)
  const old=readRecord(root,name)
  if(old?.entry.sha===sha&&old.entry.sha256===sha256&&old.text===text&&freshAt(old.stamp,Date.now())){
    try{withIndex(root)}catch{ /* The verified file remains usable. */ }
    return
  }
  const tmp=join(root,randomUUID()+'.tmp')
  try{
    writeFileSync(tmp,JSON.stringify({entry,text,checksum:hash(JSON.stringify([entry,text]))}),{mode:0o600,flag:'wx'})
  }catch(err){
    try{unlinkSync(tmp)}catch{}
    throw err
  }
  const pathOnDisk=join(root,name)
  try{
    withIndex(root,put=>{
      const stamp=lstatSync(tmp).mtimeMs
      put(name,entry,stamp)
      renameSync(tmp,pathOnDisk)
    })
  }catch{
    if(lstatSync(tmp,{throwIfNoEntry:false})){
      try{renameSync(tmp,pathOnDisk)}catch(failure){try{unlinkSync(tmp)}catch{};throw failure}
    }
  }
}
