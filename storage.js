import { newProfile, indexStages, checkpoint, rename, updateBook, serialize, parseSave, mergeSave } from './save-rules.js'

const databaseName='soul-fight.web.v1'
const slot='campaign'
let temporary=null
const memoryEvents=new Set()
const memorySessions=new Map()
export const temporarySession=()=>temporary!==null

function openDatabase() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(databaseName,1)
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('saves')
      request.result.createObjectStore('receipts')
    }
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
}
const ready=openDatabase().catch(error=>{
  console.warn('当前浏览器无法使用 IndexedDB，只保留本次游玩的临时存档。', error)
  temporary=newProfile()
  return null
})

// Two tabs can earn awards at once. Read, merge and record any event receipt
// in the same read/write transaction before acknowledging the queued change.
async function update(change,eventId,session){
  const receiptId=eventId||session
  const db=await ready
  if(!db) {
    if(eventId && memoryEvents.has(eventId))return structuredClone(temporary)
    const data=structuredClone(temporary)
    const value=change?change(data,memorySessions.get(session)):data
    if(session)memorySessions.set(session,value.receipt)
    temporary=data
    if(eventId)memoryEvents.add(eventId)
    return structuredClone(value)
  }
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(receiptId?['saves','receipts']:['saves'],change?'readwrite':'readonly')
    const store=tx.objectStore('saves')
    const receipt=receiptId && tx.objectStore('receipts').get(receiptId)
    const request=store.get(slot)
    let result,problem
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(problem||tx.error||new Error('存档写入中断'))
    request.onsuccess=()=>{
      const p=request.result || newProfile()
      indexStages(p)
      if(!change || (eventId && receipt.result!==undefined)) {
        result=p
        return
      }
      try {
        result=change(p,session && receipt.result)
        if(session)tx.objectStore('receipts').put(result.receipt,session)
        store.put(p,slot)
        if(eventId)tx.objectStore('receipts').put(true,eventId)
      } catch(error) {
        problem=error
        tx.abort()
      }
    }
  })
}
export const readProfile=()=>update()
export const saveProgress=row=>update(p=>checkpoint(p,row))
export const saveName=value=>update(p=>rename(p,value))
export const saveArchive=(route,delta)=>{
  if(route==='stats'){
    return update((p,previous={ms:0,deaths:0})=>{
      p.stats ||= {ms:0,deaths:0}
      const receipt={ms:Math.max(previous.ms,delta.ms),deaths:Math.max(previous.deaths,delta.deaths)}
      p.stats.ms+=receipt.ms-previous.ms
      p.stats.deaths+=receipt.deaths-previous.deaths
      return {stats:p.stats,receipt}
    },null,'play:'+delta.session)
  }
  const event=delta.event||delta.duel
  return update(p=>updateBook(p,route,delta),event && event.id)
}
export const exportProfile=async()=>serialize(await readProfile())
export async function importProfile(file) {
  if(file.size>1024*1024)throw new Error('文件过大，请选择网页版导出的 JSON 存档。')
  let backup
  try {
    backup=parseSave(await file.text())
  } catch(error){
    console.warn('未导入存档',error)
    throw new Error('文件内容无效，请选择《魂战突围》网页版导出的 JSON 存档。')
  }
  return update(p=>mergeSave(p,backup))
}
