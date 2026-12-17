// One atomic file per public source. Concurrent projects never rewrite a shared index.
import {lstatSync,mkdirSync,readdirSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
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
    return {entry,text}
  }catch{return undefined}
}

// Rank every source without retaining the entire collection of bodies in memory.
export function savedReferences(root){
  if(!root)return []
  try{
    if(!lstatSync(root).isDirectory())return []
    const entries=[]
    for(const name of readdirSync(root)){
      if(!/^[a-f0-9]{64}\.json$/.test(name))continue
      const record=readRecord(root,name)
      if(record)entries.push(record.entry)
    }
    return entries
  }catch{return []}
}

// A concurrent update can replace a revision between ranking and loading.
export function savedText(root,e){
  try{if(!root||!lstatSync(root).isDirectory())return}catch{return}
  const record=readRecord(root,filename(e))
  if(record&&record.entry.sha256===e.sha256&&record.entry.sha===e.sha)return record.text
}

export function remember(root,e,text){
  const {repo,id,path,sha,sha256,checked,description,sources}=e
  const entry={repo,id,path,sha,sha256,checked,description,sources:sources||['GitHub']}
  if(!validListing(entry))throw Error('Invalid cache metadata')
  mkdirSync(root,{recursive:true,mode:0o700})
  if(!lstatSync(root).isDirectory())throw Error('Invalid cache directory')
  const tmp=join(root,randomUUID()+'.tmp')
  writeFileSync(tmp,JSON.stringify({entry,text,checksum:hash(JSON.stringify([entry,text]))}),{mode:0o600,flag:'wx'})
  try{renameSync(tmp,join(root,filename(entry)))}
  catch(error){unlinkSync(tmp);throw error}
}
