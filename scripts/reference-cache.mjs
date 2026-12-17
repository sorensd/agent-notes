// One atomic file per public source. Concurrent projects never rewrite a shared index.
import {lstatSync,mkdirSync,readdirSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {hash,validListing} from './discovery.mjs'

export const cacheRoot=join(homedir(),'.cache','agent-notes','references-v1')
const filename=e=>hash(e.repo.toLowerCase()+'/'+e.path)+'.json'
const limit=128

function files(root){
  if(!lstatSync(root).isDirectory())throw Error('Invalid cache directory')
  return readdirSync(root).filter(name=>/^[a-f0-9]{64}\.json$/.test(name)).flatMap(name=>{
    const path=join(root,name)
    const info=lstatSync(path,{throwIfNoEntry:false})
    return info?.isFile()?[{name,path,size:info.size,time:info.mtimeMs}]:[]
  }).sort((a,b)=>b.time-a.time)
}

// Cache contents are candidates only. The loader must vet the selected bytes again.
export function savedReferences(root){
  if(!root)return []
  try{
    return files(root).slice(0,limit).flatMap(({name,path,size})=>{
      if(size>1_200_000)return []
      try{
        const {entry,text,checksum}=JSON.parse(readFileSync(path,'utf8'))
        if(!validListing(entry)||filename(entry)!==name||typeof text!=='string'||Buffer.byteLength(text)>196608)return []
        if(hash(JSON.stringify([entry,text]))!==checksum)return []
        return [{entry,text}]
      }catch{return []}
    })
  }catch{return []}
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
  for(const old of files(root).slice(limit))unlinkSync(old.path)
}
