// Browser-only campaign data. Checkpoints, collection and awards commit in a single local transaction.
import { activeAwards, emptyAchievements, goals, limits, executions, mergeAchievements } from './achievements.js'
import { artifacts, mergeArtifacts } from './artifacts.js'
import { byKind, emptyCodex, recordEvent, notes, bookProgress, bookSize, vehicleGear, mergeCodex } from './field-guide.js'
import { stages, stagesById, mergeStageProgress } from './campaign.js'
import { chaseId, validChaseProgress } from './chase-course.js'
import { challenges, challengeOpen } from './challenges.js'
import { equipment } from './equipment.js'
const byDuel=new Map(challenges.map(c=>[c.id,c]))
const schema='soul-fight-web:1'
export function newProfile() {
  return {id:1, name:null, stages:[], stats:{ms:0,deaths:0}, achievements:emptyAchievements(), codex:emptyCodex()}
}

function ensure(ok,msg='存档文件格式不正确') {
  if(!ok) throw new Error(msg)
}
function isObject(v) {
  return v!==null && typeof v==='object' && !Array.isArray(v)
}
function integer(n,limit=Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n>=0 && n<=limit
}
function cleanName(value) {
  const name=value.trim()
  if(name.length>20 || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name))
    throw Object.assign(new Error('昵称含有无效字符'),{status:400})
  if(/^玩家 [0-9]{4,}$/.test(name)) throw Object.assign(new Error('系统保留名称'),{status:409})
  return name || null
}
function awardsFor(p,delta={}) {
  const state=p.achievements
  const {counters,unlocked,sets}=state
  const before=new Set(Object.keys(unlocked))
  const {event}=delta
  if(event){
    const old=counters[event.key]||0
    counters[event.key]=Math.min(limits[event.key],old+1)
  } else mergeAchievements(state,delta)
  for(const [key,id] of Object.entries(goals)){
    if(!unlocked[id] && counters[key]>=limits[key])
      unlocked[id]={at:event?event.at:Date.now(),stage:event?event.stage:'menu',seen:false}
  }
  if(!unlocked.all_4_executions && sets.executions?.length===executions.length)
    unlocked.all_4_executions={at:Date.now(),stage:delta.sets?.executions?.some(key=>key==='lu'||key==='cleaver')?'harbor_breakout':'prison_escape',seen:false}
  if(!unlocked.use_all_6_weapons && sets.tool_hits?.length===6)
    unlocked.use_all_6_weapons={at:Date.now(),stage:'menu',seen:false}
  if(!unlocked.all_6_boss_eggs && sets.boss_eggs?.length===6)
    unlocked.all_6_boss_eggs={at:Date.now(),stage:'menu',seen:false}
  if(!unlocked.all_achievements && [...activeAwards.keys()].every(id=>id==='all_achievements'||unlocked[id]))
    unlocked.all_achievements={at:Date.now(),stage:'menu',seen:false}
  return {achievements:state,earned:Object.fromEntries(Object.entries(unlocked).filter(([id])=>!before.has(id)))}
}
function grant(p,id,stage='menu'){
  return awardsFor(p,{unlocked:{[id]:{at:Date.now(),stage,seen:false}}})
}
export function rename(p,value) {
  const name=cleanName(value),changed=name && p.name!==name
  p.name=name
  return {name,...changed && grant(p,'custom_nickname')}
}
function cleared(p,stage) {
  return p.stages.some(row=>row.stageId===stage&&row.cleared)
}

function bookAwards(p,unlocked) {
  const {codex:stored,achievements:{unlocked:existing}}=p
  function award(id,stage='menu') {
    if(!existing[id]&&!unlocked[id])unlocked[id]={stage,at:Date.now(),seen:false}
  }
  if(stored.artifacts.C18) award('clouds_part_dawn',chaseId)
  if(stored.artifacts.C14?.read && stored.artifacts.C18?.read) award('noodle_egg_bond')
  for(const trail of ['过去','当下','人物']){
    const group=Object.keys(artifacts).filter(id=>artifacts[id].trail===trail)
    if(group.length===6 && group.every(id=>stored.artifacts[id]))
      award(({过去:'artifacts_past_all',当下:'artifacts_present_all',人物:'artifacts_bond_all'})[trail])
  }
  if(bookProgress(stored).total===bookSize)award('codex_full_86')
  if(p.stages.reduce((n,row)=>n+row.best,0)>=120000)award('total_score_milestone')
  return {codex:stored,...awardsFor(p,{unlocked})}
}
export function updateBook(p,route,delta){
  if(route==='achievements')return awardsFor(p,delta)
  ensure(route==='codex')
  const stored=p.codex,unlocked={}
  function award(id,stage='menu') {
    if(!p.achievements.unlocked[id])unlocked[id]={stage,at:Date.now(),seen:false}
  }
  const action=delta.technique || delta.duel
  if(action){
    const info=byDuel.get(action.target)
    ensure(challengeOpen(info,stage=>cleared(p,stage),stored.artifacts),'擂台尚未开放')
    if(delta.technique)return grant(p,action.award,info.stage)
    if(action.signature)award('qinwang_signature_counter',info.stage)
    if(action.hp){
      recordEvent(stored,{target:info.id,kind:'kill'})
      mergeArtifacts(stored.artifacts,{[info.artifact]:{read:false}})
      award(info.award,info.stage)
      if(info.ending && !action.secondRetry)award('qinwang_one_go',info.stage)
      if(action.hp===1)award('boss_1hp_clutch',info.stage)
      if(action.perfect)award('boss_no_hit',info.stage)
    }
  } else if(delta.event){
    recordEvent(stored,delta.event)
  } else {
    const found=delta.artifacts
    if(found.C18)ensure(cleared(p,chaseId))
    ensure(!challenges.some(c=>found[c.artifact]&&!stored.artifacts[c.artifact]))
    const first=Object.keys(found).find(id=>found[id].read && stored.artifacts[id] && !stored.artifacts[id].read)
    mergeArtifacts(stored.artifacts,found)
    if(first){
      const level=stages.find(g=>g.artifactId===first)
      const duel=challenges.find(g=>g.artifact===first)
      award('first_artifact_read',level?level.stageId:duel?duel.stage:'menu')
    }
  }
  return bookAwards(p,unlocked)
}

function validSnapshot(info, checkpoint, snapshot) {
  if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) return false
  const keys = Object.keys(snapshot)
  if (!keys.length) return info.mode !== 'brawl' || checkpoint < 3
  if (info.mode === 'brawl') {
    return keys.every((key) => key === 'blade' || key === 'rage') &&
      snapshot.blade === (checkpoint >= 3 ? info.blade : '') &&
      Number.isInteger(snapshot.rage) && snapshot.rage >= 0 && snapshot.rage <= 100
  }
  if (info.duo) {
    return keys.length === 2 && ['lu','lin'].every(pilot => validGear(info,checkpoint,snapshot[pilot]))
  }
  return validGear(info,checkpoint,snapshot)
}

function validGear(info,checkpoint,gear) {
  if (!gear || typeof gear !== 'object' || Array.isArray(gear) ||
      !Object.keys(gear).every(key => key === 'captured' || key === 'useCaptured')) return false
  const { captured, useCaptured } = gear
  if (typeof useCaptured !== 'boolean') return false
  if (captured === null) return !useCaptured
  return checkpoint > 0 && typeof captured === 'object' && Object.keys(captured).length === 2 &&
    info.tools.includes(captured.id) && Number.isFinite(captured.ammo) &&
    captured.ammo >= 0 && captured.ammo <= equipment[captured.id].maxAmmo &&
    (captured.id === 'flamer' || Number.isInteger(captured.ammo)) && (!useCaptured || captured.ammo > 0)
}

// Resolve stable IDs to the current campaign instead of trusting a file's stage numbers.
function stageRow({stageId,checkpointId,bank,score,cleared:won,snapshot={}}){
  const info=stagesById.get(stageId)
  ensure(info && typeof won==='boolean')
  const cp=info.checkpoints.find(row=>row.checkpointId===checkpointId)
  ensure(cp && integer(score,50000) && integer(bank,score) && (cp.checkpoint!==0||bank===0))
  if(won)ensure(cp===info.checkpoints.at(-1))
  if(stageId===chaseId)ensure(validChaseProgress(cp.checkpoint,snapshot,score,bank))
  else ensure((!won||bank>0)&&validSnapshot(info,cp.checkpoint,snapshot))
  const {checkpoint,section}=cp
  return {stageId,stage:stages.indexOf(info)+1,checkpointId,checkpoint,section,cleared:won,score,bank,snapshot}
}
function keepStage(p,row,importing=false) {
  const i=row.stage-1,old=p.stages[i]
  ensure(!i||p.stages[i-1]?.cleared,'前一关尚未完成')
  const prior=old && {...old,score:old.best}
  const merged=importing&&prior?mergeStageProgress(row,prior):mergeStageProgress(prior,row)
  const {score,...next}=merged
  p.stages[i]={...next,best:score}
  return old && old.cleared && row.cleared && row.bank>old.best
}
export function checkpoint(p,input){
  const row=stageRow(input)
  const improved=keepStage(p,row)
  const earned={}
  if(improved)earned.beat_own_record={at:Date.now(),stage:row.stageId,seen:false}
  return {stages:p.stages,...improved&&{newRecord:row.stage},...bookAwards(p,earned)}
}

export function serialize(profile) {
  const {name,stages,achievements,codex,stats}=profile
  return JSON.stringify({format:schema,exportedAt:Date.now(),name,stages,achievements,codex,stats},null,2)
}
const collectionKeys=new Set([...notes.keys(),...vehicleGear.map(w=>w.id)])
function verifyBook(book) {
  ensure(isObject(book)&&isObject(book.artifacts)&&isObject(book.monsters)&&isObject(book.weapons))
  const copy=emptyCodex()
  for(const [id,r] of Object.entries(book.artifacts)){
    ensure(Object.hasOwn(artifacts,id)&&isObject(r)&&typeof r.read==='boolean')
    copy.artifacts[id]={read:r.read}
  }
  for(const [id,r] of Object.entries(book.monsters)){
    ensure(byKind.has(id)&&isObject(r)&&integer(r.kills))
    copy.monsters[id]={kills:r.kills}
  }
  for(const [id,r] of Object.entries(book.weapons)){
    ensure(collectionKeys.has(id)&&isObject(r)&&integer(r.picked)&&integer(r.breaks))
    const values={picked:r.picked,breaks:r.breaks}
    for(const [key,v] of Object.entries(r)){
      if(key==='picked'||key==='breaks')continue
      ensure(/^(puzzle|elite|egg)(_[a-z_]+)?$/.test(key)&&typeof v==='boolean')
      values[key]=v
    }
    copy.weapons[id]=values
  }
  return copy
}
function verifyAwards(a){
  const out=emptyAchievements()
  ensure(isObject(a)&&isObject(a.unlocked)&&isObject(a.counters)&&isObject(a.sets))
  for(const [id,r] of Object.entries(a.unlocked)){
    ensure(activeAwards.has(id)&&isObject(r)&&integer(r.at,8640000000000000)&&(r.stage==='menu'||stagesById.has(r.stage))&&typeof r.seen==='boolean')
    out.unlocked[id]={at:r.at,stage:r.stage,seen:r.seen}
  }
  for(const [id,v] of Object.entries(a.counters)){
    ensure(Object.hasOwn(goals,id)&&integer(v,limits[id]))
    out.counters[id]=v
  }
  for(const [id,items] of Object.entries(a.sets)){
    ensure(['executions','boss_eggs','tool_hits'].includes(id)&&Array.isArray(items))
    ensure(items.every(x=>id==='executions'?executions.includes(x):id==='tool_hits'?notes.has(x):stagesById.get(x)?.bossEgg))
    out.sets[id]=[...new Set(items)]
  }
  return out
}
export function parseSave(text) {
  const data=JSON.parse(text)
  ensure(isObject(data)&&data.format===schema,'请选择《魂战突围》网页版导出的存档')
  ensure(data.name===null||typeof data.name==='string')
  ensure(Array.isArray(data.stages)&&data.stages.length<=stages.length)
  const p=newProfile()
  if(data.name!==null)p.name=cleanName(data.name)
  for(const saved of data.stages){
    ensure(isObject(saved))
    const row=stageRow({...saved,score:saved.best})
    ensure(row.stage===p.stages.length+1)
    keepStage(p,row)
  }
  if (data.stats !== undefined) {
    ensure(isObject(data.stats) && integer(data.stats.ms) && integer(data.stats.deaths))
    p.stats={ms:data.stats.ms,deaths:data.stats.deaths}
  }
  p.achievements=verifyAwards(data.achievements)
  p.codex=verifyBook(data.codex)
  if(p.codex.artifacts.C18)ensure(cleared(p,chaseId))
  return p
}
export function mergeSave(p,backup) {
  for(const row of backup.stages)keepStage(p,{...row,score:row.best},true)
  if(!p.name)p.name=backup.name
  // Backups can overlap; importing the same file twice must not duplicate hours.
  p.stats ||= {ms:0,deaths:0}
  p.stats.ms=Math.max(p.stats.ms,backup.stats.ms)
  p.stats.deaths=Math.max(p.stats.deaths,backup.stats.deaths)
  mergeCodex(p.codex,backup.codex)
  mergeAchievements(p.achievements,backup.achievements)
  bookAwards(p,{})
  return p
}
