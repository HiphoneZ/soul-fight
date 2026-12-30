import { punchPath, samplePunch } from './chain-punch.js'
import { swallowPath, sampleSwallow } from './swallow.js'

// The two modes share an input contract. Count held directions separately:
// W + S must survive even though the vertical movement axis would be zero.
export const extraFrames=5
export const jumpWindow=6+extraFrames
export function signatureKeys(lin,keys,face) {
  if (keys.has('l') || keys.has('i')) return 0
  if (!lin && (keys.has('w') || keys.has(face>0?'a':'d'))) return 0
  const fourth=lin?'w':face>0?'d':'a'
  return Number(keys.has('j'))+Number(keys.has('k'))+
    Number(keys.has('s'))+Number(keys.has(fourth))
}
export function signatureEdge(lin,press,face) {
  return press.has('j') || press.has('k') || press.has('s') ||
    press.has(lin?'w':face>0?'d':'a')
}

export function signatureOpener(lin,name) {
  return ['jab','kick','drive','knee','rise','sweep'].includes(name) ||
    lin && ['air','plunge','back','recoil'].includes(name)
}

// Reserve only the last wind-up step, and only with three keys held near
// a legal target. Releasing a key resumes immediately. A pair never waits.
export function holdOpener(lin,move,keys,face,step) {
  if (!signatureOpener(lin,move.name) || signatureKeys(lin,keys,face)!==3) return false
  const waited=move.signatureWait || 0
  if (waited>=extraFrames) return false
  move.signatureWait=waited+step
  return true
}

const punch={action:'chainPunch',title:'日字冲拳',event:'chainPunchLanded',
  damage:[6,3,3,3,3,3,3,3,3,10],
  cues:['boot','fist','hook','fist','hook','fist','hook','fist','hook','punch']}
const swallow={action:'swallowDrop',title:'燕落千钧',event:'swallowLanded',
  damage:[6,6,10,18],pauses:[4,4,4,8],cues:['kick','heel','boot','slam']}

export function signatureTrack(lin,dx,px,ex,left,right,scale,lift,hp,limit,blocked,minHp=0) {
  const path=lin?swallowPath(dx,px,ex,left,right,scale,lift,blocked):
    punchPath(dx,px,ex,left,right,scale,blocked)
  return {...path,lin,move:lin?swallow:punch,dx,px,ex,scale,blocked,
    initial:hp,budget:Math.min(hp-minHp,limit),weight:0,frame:0,count:0,
    lift,enemyLift:0,fall:0}
}

// Deduct the cumulative damage once per real impact. Prorate a lethal
// string over all beats, preserving the seven HP reserved for Qin's catch.
export function stepSignature(s,frames,hp) {
  const prev=s.frame
  s.frame+=frames
  if (s.lin) sampleSwallow(s)
  else samplePunch(s)
  if (s.blocked) return prev<10 && s.frame>=10?{blocked:true,cue:s.move.cues[0]}:null
  if (s.count===s.beats.length || s.frame<s.beats[s.count]) return null
  const i=s.count++
  const first=i===0,last=s.count===s.beats.length
  s.weight+=s.move.damage[i]
  const remaining=s.initial-s.budget*s.weight/40
  const left=last?s.initial-s.budget:Math.round(remaining*1e6)/1e6
  return {first,last,damage:hp-left,prior:s.initial-hp,
    pause:s.lin?s.move.pauses[i]:first?3:last?6:1,
    cue:s.move.cues[i]}
}
