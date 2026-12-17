import notes from '../site/notes.js'
import {realpathSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline'

// Match a subsystem AND a symptom. Never return user input or run a document.
export function decisionsFor(task){
  const words=new Set(task.toLowerCase().match(/[a-z0-9]+/g))
  const hits=list=>list.split(' ').filter(word=>words.has(word))
  return notes.map(({id,evidence,subject,signal,path,proof})=>{
    const a=hits(subject), b=hits(signal)
    const rank=a.length && b.length ? new Set([...a,...b]).size : 0
    return {rank,decision:{id,evidence,path,proof}}
  }).filter(x=>x.rank>=2).sort((a,b)=>b.rank-a.rank).slice(0,2).map(x=>x.decision)
}

const fields=['symptom','misleading','decision','before','after','limits']
export function draft(row){
  if(!row || !['observed','prevented'].includes(row.outcome) ||
     Object.keys(row).some(k=>![...fields,'outcome','id','case'].includes(k)) ||
     !/^[a-z][a-z0-9-]{1,39}$/.test(String(row.case)) || typeof row.case!=='string')
    throw Error('Expected a local case slug and observed or prevented outcome')
  const note=notes.find(n=>n.id===row.id)
  if(!note && !(row.id==='new' && row.outcome==='observed')) throw Error('Unknown decision')
  for(const k of fields){
    const v=row[k]
    if(typeof v!=='string'||v.trim().length<6||v.length>300||
       /[\p{C}@<>`\\/\[\]]|(?:secret|password|bearer|token)\s*[:= ]|\S{48}/iu.test(v))
      throw Error('Use short sanitized plain text for '+k)
  }
  if(row.before.trim()===row.after.trim()) throw Error('Supply distinct before and after evidence')
  return ['### '+row.symptom,'Draft · '+row.outcome+' · '+row.case+' · '+row.id,
    ...(note?[note.path]:[]),...fields.slice(1).map(k=>'**'+k+'** '+row[k])].join('\n\n')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const counts=new Map(),seen=new Set()
  const summary=process.argv[2]==='--summary'
  try {
    if(process.argv.length!==(summary?3:2))throw Error()
    for await(const line of createInterface({input:process.stdin})){
      const row=JSON.parse(line)
      const body=draft(row)
      if(!summary) console.log(body+'\n')
      else if(row.outcome==='prevented'){
        const key=row.id+':'+row.case
        if(seen.has(key)) continue
        seen.add(key)
        counts.set(row.id,(counts.get(row.id)||0)+1)
      }
    }
    if(summary)console.log(JSON.stringify(Object.fromEntries(counts)))
  }catch{
    console.error('Invalid lesson input. See process/lessons.md. No rejected input displayed.')
    process.exitCode=1
  }
}
