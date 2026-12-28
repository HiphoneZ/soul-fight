import { attacks, launchFrames, launchLift, launchTravel, pursuitArc } from './martial-frames.js'
import { handBeats, flurryForm } from './flurry.js'

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const unit=x=>clamp(x,0,1)
const ease=x=>x*x*(3-2*x)
const mix=(a,b,u)=>a+(b-a)*u
const bladeBeats=[9,21,35]

// Heights are positive distances above the deck. Only the mode adapters
// convert to floor coordinates and apply damage, freeze, events and meter.
export function pursuitTrack(target,dx,button,automatic,lin,armed,from,min,max,scale,limit) {
  const kick=button==='k'
  const form=flurryForm(button,lin)
  const sequence=automatic ? armed && !kick ? bladeBeats : form.beats : null
  const start=sequence?sequence[0]:attacks[kick?'air':'plunge'][Number(lin)][0]
  const flight={...target.launch}
  const handFlurry=sequence===handBeats
  // The arena recoil sheet has a higher chest than a street opponent.
  let offset=kick?1:armed?13:9
  let gap=kick?29:armed?31:23
  if(automatic) {
    offset=kick?1:armed?-7:scale>1?9:5
    gap=kick?32:handFlurry?form.gap:lin?22:25
  }
  let label=armed && !kick?'空中追斩':'空中追击'
  if(automatic) label=kick?'飞身追踢':armed?'空中三连斩':lin?'空中六连掌':'空中六连拳'
  const arc=pursuitArc(flight,scale,start,offset)
  return {
    target,dx,button,sequence,armed,lin,min,max,scale,from,tx:target.x,flight,arc,
    frame:0,start,count:0,age:0,at:start,limit:sequence?sequence.length:limit,
    label,gap,handFlurry,
    x:from,ex:target.x,lift:0,enemyLift:launchLift(flight.frame,flight.initial,scale),
    queued:'',last:button,spent:0,release:null
  }
}

// Each press belongs to exactly one beat. Never poll held keys for a repeat.
export function queuePursuit(s,press) {
  if(s.sequence || s.release || s.queued || s.count>=s.limit)return
  if(s.at!==null ? s.at-s.frame>4 || s.count+1>=s.limit : s.age>10)return
  if(press.has('j'))s.queued='j'
  else if(press.has('k'))s.queued='k'
}

export function releasePursuit(s,miss=false) {
  if(s.release)return
  const duration=miss?13:s.sequence?17:s.age>=10?9:14
  const landingPush=miss?0:s.last==='k'?28:10
  const recoil=miss?0:6
  let drop=0,enemyDrop=0
  if (s.dropAt) {
    // Either fighter can clear the edge independently during the final push.
    drop=s.dropAt(clamp(s.x-s.dx*s.scale*recoil,s.min,s.max))
    enemyDrop=s.dropAt(clamp(s.ex+s.dx*s.scale*landingPush,s.min,s.max))
  }
  const fall=Math.max(drop,enemyDrop)
  const frames=fall?Math.ceil(Math.sqrt(duration*duration+2*fall*60*60/770)):duration
  s.release={at:s.frame,lift:s.lift,height:s.enemyLift,x:s.x,ex:s.ex,miss,
    duration:frames,recovery:duration,landingPush,recoil,drop,enemyDrop}
  s.queued=''
}

function land(s) {
  const {release:r,dx,scale}=s
  const u=unit((s.frame-r.at)/r.duration)
  const v=s.last==='j' && !r.enemyDrop?unit(u*1.45):u
  s.lift=r.lift*(1-u*u)-r.drop*u*u
  s.enemyLift=r.height*(1-v*v)-r.enemyDrop*v*v
  s.ex=clamp(r.ex+dx*scale*r.landingPush*(1-(1-u)**2),s.min,s.max)
  s.x=clamp(r.x-dx*scale*r.recoil*u,s.min,s.max)
  if(u===1)s.done=true
}

function meet(s) {
  const {flight,frame,scale,start,dx,arc}=s
  const t=Math.min(launchFrames,flight.frame+frame)
  s.ex=clamp(s.tx+dx*scale*launchTravel*frame/launchFrames,s.min,s.max)
  s.enemyLift=launchLift(t,flight.initial,scale)
  const u=unit(frame/start)
  const desired=s.gap*scale
  const step=clamp(s.ex-dx*desired-s.from,-3.6*scale*frame,3.6*scale*frame)
  s.x=clamp(s.from+step*ease(u),s.min,s.max)
  s.lift=arc*frame*(22-frame)*.5
  if(frame<start)return
  const gap=(s.ex-s.x)*dx/scale
  const reach=s.button==='j'?(s.armed?49:35):38
  if(t>=launchFrames || gap<0 || gap>reach || s.enemyLift<=0 || Math.abs(s.lift-s.enemyLift)>20*scale)
    releasePursuit(s,true)
}

function juggle(s) {
  const {scale,dx,first}=s
  const span=s.frame-s.start
  // A single aerial arc drives both bodies. A manual extension has a
  // smaller second lift, and never restarts the original 36-frame launch.
  const duration=s.sequence?s.sequence.at(-1)-s.start:32
  const u=unit(span/duration)
  const height=s.sequence?first.height+scale*(12*Math.sin(Math.PI*u)-4*u):
    s.baseHeight+scale*((s.count===1?5:3)*Math.sin(Math.PI*unit(s.age/13))-5*unit(s.age/14)**2)
  const travel=s.sequence?(s.sequence===bladeBeats?67:103):Math.min(48,duration*1.45)
  s.enemyLift=Math.max(5*scale,height)
  const rise=s.armed?2:s.lin?1:-5
  const offset=s.handFlurry ? first.offset : s.sequence===bladeBeats
    ? span<12?mix(first.offset,rise*scale,ease(span/12)):mix(rise,s.armed?14:8,ease((span-12)/14))*scale
    : mix(first.offset,(s.button==='k'?1:s.count===1?rise:9)*scale,unit(span/9))
  s.lift=Math.max(3*scale,s.enemyLift+offset)
  s.ex=clamp(first.ex+dx*scale*travel*u,s.min,s.max)
  const approach=s.sequence===bladeBeats && s.armed?6*unit(span/14):0
  s.x=clamp(first.x+s.ex-first.ex-dx*approach*scale,s.min,s.max)
}

// Return true only on a real contact. A missed first hit spends no cooldown.
export function stepPursuit(s,dt) {
  s.frame+=dt
  s.age+=dt
  if(s.release) {land(s);return false}
  if(!s.count)meet(s)
  else {
    if(s.at===null && s.queued) {
      s.button=s.queued
      s.queued=''
      s.at=s.frame+Math.max(4,11-s.age)
    }
    juggle(s)
    if(s.at===null && s.age>=10)releasePursuit(s)
  }
  if(s.release || s.at===null || s.frame<s.at)return false
  if (!s.count)s.first={x:s.x,ex:s.ex,height:s.enemyLift,offset:s.lift-s.enemyLift}
  s.count++
  s.last=s.button
  s.age=0
  s.baseHeight=s.enemyLift
  s.at=s.sequence && s.count<s.limit?s.sequence[s.count]:null
  if(s.count===s.limit)releasePursuit(s)
  return true
}

export function pursuitDamage(s,ring) {
  const i=s.count-1
  if(ring) {
    if(s.handFlurry)return [2,2,2,3,3,4][i]
    if(s.sequence)return s.last==='k'?[2,2,2,3,3,5][i]:[3,5,8][i]
    return i===0?(s.last==='j'?11:12)-Number(s.lin):i===1?3:2
  }
  if(s.sequence) {
    const total=s.armed?5.5:4
    return total*(s.sequence===bladeBeats?[.2,.3,.5][i]:[.1,.1,.15,.15,.2,.3][i])
  }
  return i===0?(s.last==='j' && s.armed?3:2):i===1?1.25:.75
}

export function pursuitEnergy(s) {
  if(s.sequence)return s.sequence===bladeBeats?4:2
  return [9,2,1][s.count-1]
}
