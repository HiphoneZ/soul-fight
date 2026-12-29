// Equipment coordinates are relative to the locked 512 px view. Living crew
// are always regular combat entities in world space. Machines have no kill ID.
import { play, battleMix } from './audio.js'
import { flameTouches } from './weapons.js'
import { floor } from './sectors.js'

export const clamp01=n=>Math.min(1,Math.max(0,n))
export const ease=n=>{const u=clamp01(n);return u*u*(3-2*u)}
export const mix=(a,b,t)=>a+(b-a)*ease(t)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const live=(w,role)=>w.crew.some(e=>e.role===role && e.hp>0)
const count=(w,role)=>w.crew.filter(e=>e.role===role && e.hp>0).length

// Every actuator is driven by the tick clock, including the art and the hit regions.
function mode(w,next){
  w.machine.mode=next
  w.machine.at=w.t
  if(shoulderBurst[next])w.machine.belt=0
  if(next==='blast' || next==='push' || next==='douse')w.machine.portShots=0
}
export function cannonPose(m){
  const reach=154-m.kick
  const angle=m.angle
  return {x:m.x-Math.cos(angle)*reach,y:m.pivot-Math.sin(angle)*reach,angle}
}

// The round counter never resets. The first three shots seat the carriage
// against the stops, the next five overheat it, the last six split the tube.
const magazines=[
  {last:3,reload:.79,track:.73,lock:.78,rest:.73,ports:10,gap:.067},
  {last:8,reload:.43,track:.4,lock:.65,rest:.62,ports:11,gap:.054},
  {last:14,reload:.21,track:.22,lock:.56,rest:.49,ports:11,gap:.043}
]
export const reloadTime=m=>magazines[m.round].reload
export const lockTime=m=>m.number===0 ? .93 : magazines[m.round].lock
export const returnTime=1.72, douseTime=2.08, burstTime=.94
export const gunApron=x=>x-77
export const apronTop=199
export const brakePins=[-72,-28]
export const nozzleFlash=(m,t)=>t-m.lastPort<.06
export function cannonHeat(m){
  if(m.blown)return 0
  return clamp01((m.number-3)/6)
}

function newCannon(){
  return {mode:'load',at:0,x:373,pivot:211,angle:0,kick:0,number:0,round:0,
    brakes:[2,2],iced:-1,fired:-10,lastPort:-10,loaded:true,high:false,retreat:false}
}
export function cannonLine(w){
  const m=w.machine
  const {x,y,angle}=cannonPose(m)
  return {x,y,slope:Math.tan(angle),radius:m.high?34:27}
}
export const lineY=(line,x)=>line.y+(x-line.x)*line.slope

function recoil(g,w){
  const m=w.machine
  const aim=cannonLine(w)
  m.number++
  m.loaded=false
  m.fired=w.t
  m.shell={...aim,hit:false}
  m.retreat=m.brakes.every(h=>!h)
  m.from=m.x
  const travel=m.round===0?18:m.round===1?13:11
  m.travel=Math.min(430-m.x,travel+2*(2-count(w,'brace')))
  mode(w,'blast')
  g.shake=5
  battleMix(.33)
  play('broadside')
  play('deckSlam',.08)
  if(m.round<2)play('steamRelease',.31)
}

// The paired secondary barrels follow the same elevation as the main
// gun. Their tracers stay inside the marked band and leave the other level free.
// The carriage comes level before a covering burst during repairs.
export const coverDelay=.58
const covering={ports:11,gap:.081}
function flankGuns(g,w,t){
  const m=w.machine,main=m.mode==='blast'
  const drum=main ? magazines[m.round] : covering
  const delay=main ? .045 : coverDelay
  if(m.portShots>=drum.ports || t<delay+m.portShots*drum.gap)return
  const muzzle=cannonPose(m)
  const vx=-253-m.round*23
  for(const i of [-1,1]){
    const dy=i*(11+2*(m.portShots%2))
    g.shots.push({enemy:true,tracer:true,x:w.left+muzzle.x+12,y:muzzle.y+dy,
      vx,vy:vx*Math.tan(muzzle.angle)+i*4})
  }
  if(m.portShots%2===0)play('deckGun')
  m.lastPort=w.t
  m.portShots++
}
function advanceShell(g,w,dt){
  const m=w.machine,b=m.shell
  if(!b)return
  const p=g.p
  const local=p.x-w.left
  const x=b.x-=535*dt
  for(const crate of g.room.covers){
    const cx=crate.x-w.left
    if(!crate.hp || Math.abs(x-cx)>36 || lineY(b,cx)+b.radius<crate.y-26)continue
    crate.hp=0
    crate.launched=w.t
    g.burst(crate.x,crate.y-13,12,'#fac45c')
  }
  // One moving hit region per shell. The pressure wake, snow, shell
  // fragments and the door are deliberately cosmetic.
  if(!b.hit && Math.abs(x-local)<36){
    const y=lineY(b,local)
    if(p.y>y-b.radius && p.y-(p.crouch?13:30)<y+b.radius){
      b.hit=true
      g.hurt(p,{source:b})
    }
  }
  if(x < -54)m.shell=null
}

function rollAway(g,w){
  const m=w.machine
  mode(w,'depart')
  battleMix(1)
  g.watch.gunShield=null
  m.departed=w.t
  m.landing=Math.min(434,g.p.x-w.left+23)
  m.from=m.x
  for(const e of w.crew){
    if(!e.hp || e.reserve)continue
    e.rollX=e.x
    e.rollY=e.y
    e.rollAt=.08+e.slot*.038
    e.arrives=g.time+e.rollAt+.61
    e.burstTarget=null
  }
  play('tireSkid')
  play('metalDoor',.41)
  play('deckSlam',.72)
  play('rivet',1.14)
}

function positionCrew(g,w){
  const m=w.machine
  const t=w.t-m.at
  for(const e of w.crew){
    if(!e.hp || e.loose || e.reserve)continue
    if(m.mode==='depart'){
      const u=clamp01((t-e.rollAt)/.61)
      const landing=e.role==='aim'?335:164+e.slot*49
      e.x=mix(e.rollX,w.left+landing,u)
      e.y=mix(e.rollY,e.deck-14,u)-Math.sin(Math.PI*u)*(39+e.slot%3*12)
      e.tumble=u
      if(u>=1){
        e.loose=true
        e.tumble=0
        e.cool=.36+e.slot*.078
        e.face=Math.sign(g.p.x-e.x)||-1
      }
      continue
    }
    const shuffle=m.mode==='blast'?Math.sin(Math.PI*clamp01(t/.46)):0
    const shift=m.x-373
    let x=373+e.post+shift-shuffle*8
    if(e.role==='aim')x=369+shift*.5
    if(e.captain)x=189+shift*.2-shuffle*9
    if(e.slot===3)x=404+shift*.36
    if(e.slot===5)x=445+shift*.26
    if(e.role==='brake')x=470+shift*.33
    e.y=e.deck-14
    e.face=e.slot===2?1:-1
    if(m.mode==='push'){
      const u=ease(t/.34)-ease((t-returnTime+.4)/.4)
      if(e.slot===2){x=mix(x,m.x-113,u);e.face=1}
      if(e.slot===3)x=mix(x,Math.min(417,m.x+14),u)
      if(e.slot===5)x=mix(x,Math.min(456,m.x+82),u)
      if(e.role==='brake')x=mix(x,Math.min(492,m.x+117),u)
    }
    if(m.mode==='douse' && m.carrier===e){
      const lift=ease(t/.57)-ease((t-1.5)/.57)
      x=mix(x,m.x-16,lift)
      e.y-=lift*72
    }
    e.x=w.left+x
  }
}

function startReturn(w){
  const m=w.machine
  m.from=m.x
  m.pushTo=m.round===0?353:343
  mode(w,'push')
  play('duneBrake')
  play('chainRattle',.29)
  play('tireSkid',.33)
}

function startLoad(w){
  const m=w.machine
  m.round=magazines.findIndex(d=>d.last>m.number)
  mode(w,'load')
  play('latch')
}

function burstBarrel(g,w){
  const m=w.machine
  m.blown=true
  m.burstAt=w.t
  mode(w,'rupture')
  g.watch.gunShield=null
  g.shake=6
  g.burst(w.left+m.x-64,m.pivot,29,'#ffbb39',50)
  play('backfire')
  play('tubeCrack',.04)
  play('gateTear',.08)
  play('tireBurst',.23)
  play('steamRelease',.46)
}

function cannon(g,w,dt){
  const m=w.machine,t=w.t-m.at,drum=magazines[m.round]
  if(m.mode==='gone')return
  if(m.mode==='douse' && !m.carrier.hp && !m.spill){
    m.spill={x:m.carrier.x-w.left,y:m.carrier.y+14,t,at:w.t}
    play('pailClang',.48)
  }
  advanceShell(g,w,dt)
  if(g.result)return
  if(m.mode==='depart'){
    if(t>=1.42)mode(w,'gone')
  }else if(m.mode==='rupture'){
    if(t>=burstTime)rollAway(g,w)
  }else if(!m.shell && !w.crew.some(e=>!e.reserve && e.hp)){
    rollAway(g,w)
  }else if(m.mode==='blast'){
    m.kick=16*Math.sin(Math.PI*clamp01(t/.26))
    m.x=m.from+m.travel*(1-Math.pow(1-clamp01(t/Math.min(.59,drum.rest)),3))
    flankGuns(g,w,t)
    if(t>=drum.rest && !m.shell){
      battleMix(1)
      if(m.retreat || !live(w,'load'))rollAway(g,w)
      else if(m.number<drum.last)startLoad(w)
      else if(m.round<magazines.length-1)startReturn(w)
      else burstBarrel(g,w)
    }
  }else if(!m.loaded && !live(w,'load')){
    rollAway(g,w)
  }else if(m.mode==='push'){
    m.x=mix(m.from,m.pushTo,(t-.26)/(returnTime-.49))
    m.pivot=mix(m.pivot,211,Math.min(1,dt*23))
    m.angle=mix(m.angle,0,Math.min(1,dt*23))
    flankGuns(g,w,t)
    if(t>=returnTime){
      m.pivot=211;m.angle=0;m.high=false
      if(m.round===0)startLoad(w)
      else{
        mode(w,'douse')
        m.carrier=w.crew.find(e=>e.role==='load' && e.hp)
        play('pailClang')
      }
    }
  }else if(m.mode==='douse'){
    flankGuns(g,w,t)
    if(t>=.78 && !m.splashed && m.carrier.hp){
      m.splashed=true
      play('pailPour')
      play('steamRelease',.16)
      play('steamRelease',.45)
    }
    if(t>=douseTime)startLoad(w)
  }else if(m.mode==='load'){
    if(!m.loaded && t>drum.reload*.85)m.loaded=true
    if(t>=(m.number?drum.reload:.18)){
      if(m.number && (m.round || live(w,'aim'))){
        // With the spotter gone the ratchet still advances, but it can only
        // alternate fixed elevations. It cannot follow the player.
        if(!live(w,'aim'))m.high=m.number%2===0
        mode(w,'track')
      }
      else{mode(w,'lock');play('redWarn')}
    }
  }else if(m.mode==='track'){
    if(t<drum.track*.65 && live(w,'aim') && !g.p.hidden)m.high=g.p.y<191
    const speed=Math.min(1,dt*14/drum.track)
    m.pivot+=((m.high?163:211)-m.pivot)*speed
    m.angle+=((m.high?.089:0)-m.angle)*speed
    if(t>=drum.track){
      m.pivot=m.high?163:211
      m.angle=m.high?.089:0
      mode(w,'lock');play('redWarn')
    }
  }else if(m.mode==='lock' && t>=lockTime(m))recoil(g,w)
  if(m.mode!=='depart' && m.mode!=='gone' && !m.blown){
    g.watch.gunShield={x:w.left+gunApron(m.x),top:apronTop}
  }
  positionCrew(g,w)
}

// The cart has one barrel elevation. Never run a deck burst and a low
// burst together, even if both pushers are knocked out during the lift.
function newCart(){
  return {mode:'spin',at:0,x:350,y:226,cycle:0,next:0,flash:-1,
    latch:2,stalled:false,ice:false,casings:[],angle:0}
}
export const cartCooldown=1.45
export const spinTime=m=>m.cycle ? .73 : .84
const raiseTime=.86
function cart(g,w,dt){
  const m=w.machine,t=w.t-m.at,crew=count(w,'push')
  if(m.mode==='off')return
  if(!crew){
    mode(w,'off')
    play('steamRelease')
    return
  }
  m.angle+=dt*(m.mode==='spin'?t*24:m.mode==='fire'?30:Math.max(0,12-t*12))
  if(m.mode==='spin'){
    if(t<=dt+.0001)play('spinUp')
    m.y=mix(m.from||226,226,t/.61)
    if(t>=spinTime(m)){
      mode(w,'fire')
      m.high=false
      m.next=0
    }
  }else if(m.mode==='fire'){
    // Four full revolutions, then shift to the other level.
    if(t>=1.08-1e-6){
      if(!m.high){
        mode(w,'raise')
        m.aim=!g.p.hidden && g.p.y<148 ? 108 : 158
        play('latch')
      }else{
        m.cycle++
        mode(w,'vent')
        m.latch=2
        m.ice=m.stalled=false
        play('steamRelease')
      }
    }else if(t>=m.next*.045){
      m.flash=w.t
      m.next++
      m.casings.push({x:m.x+18,y:m.y,at:w.t})
      if(m.casings.length>28)m.casings.shift()
      g.shots.push({enemy:true,tracer:true,x:w.left+m.x-57,y:m.y+Math.sin(m.angle)*3,vx:-343,vy:0})
      if(m.next%3===1){
        g.shots.push({enemy:true,tracer:true,x:w.left+m.x-57,y:m.y-6,vx:-310,vy:0})
        play('deckGun')
      }
    }
  }else if(m.mode==='raise'){
    m.y=mix(226,m.aim,t/raiseTime)
    if(t>=raiseTime){
      mode(w,'fire')
      m.high=true
      m.next=0
    }
  }else if(m.mode==='vent' && t>=1.89){
    if(m.stalled){
      mode(w,'jam')
      play('rivet')
    }else{
      m.from=m.y
      mode(w,'spin')
    }
  }else if(m.mode==='jam' && t>=2.9){
    m.from=m.y
    mode(w,'spin')
  }
  const old=m.x
  if(m.mode==='spin' && m.cycle)m.x=Math.max(279,m.x-dt*crew*12)
  for(const e of w.crew)if(e.hp && e.role==='push'){
    e.x+=m.x-old
    e.stride=null
  }
}

function newMech(){
  return {mode:'aim',at:0,x:378,mark:114,swings:0,punches:0,belt:0,
    boxes:[2,2],locks:[2,2],extended:0,hit:false,turned:false,crash:-10,portAt:-10}
}

export const winches=[313,454]
export const latches=[{x:414,y:159},{x:442,y:231}]
export function sweepPosition(m,t){
  return mix(m.x+18,33,(t-.79)/.58)
}
function groundImpact(g,w,x){
  const m=w.machine
  m.crash=w.t
  m.hit=false
  m.extended=0
  m.punches++
  mode(w,'stuck')
  g.shake=4
  play('hammerHit')
  play('deckSlam',.04)
  g.burst(w.left+x,floor-3,17,'#96deff',26)
  for(const r of g.room.covers)if(r.hp && Math.abs(r.x-w.left-x)<39){
    r.hp=0
    r.flat=true
    g.burst(r.x,floor-13,9,'#ffc474')
  }
}
// Fire short, level bursts while the fist is raised. Both long fans are
// confined to recovery windows. The sweeping arm keeps its own lane.
export const shoulderBurst={
  aim:{delay:.4,rounds:5,level:true},
  stuck:{delay:.53,rounds:11,spread:-.02},
  lift:{delay:.38,rounds:6,level:true},
  recover:{delay:.4,rounds:11,spread:-.095}
}
export function shoulder(m,i){
  return {x:m.x+(i?27:-40),y:124+(m.mode==='stuck'?8:0)}
}
function shoulderFire(g,w,t){
  const m=w.machine
  const salvo=shoulderBurst[m.mode]
  if(!salvo || t<salvo.delay+m.belt*.078 || m.belt>=salvo.rounds)return
  const k=m.belt++
  for(const i of [0,1]){
    const port=shoulder(m,i)
    const pitch=salvo.level ? -.02+.019*k : salvo.spread+.021*(i?salvo.rounds-1-k:k)
    const speed=(m.mode==='lift' ? 314 : 212)+19*i
    g.shots.push({enemy:true,tracer:true,x:w.left+port.x-18,y:port.y,
      vx:-speed,vy:pitch*speed})
  }
  m.portAt=w.t
  if(k%2===0)play('deckGun')
}

function mech(g,w){
  const m=w.machine,p=g.p,x=p.x-w.left
  const t=w.t-m.at
  if(m.mode==='wreck')return
  if(m.mode==='eject'){
    if(t>=.93)mode(w,'wreck')
    return
  }
  for(const i of [0,1])if(!w.crew[i].hp)m.boxes[i]=0
  if(!m.turned && m.boxes.every(h=>!h)){
    m.turned=true
    play('chainRattle')
    // Tangled cables leave both locks accessible for the rest of the fight.
    m.turnAt=w.t
  }
  if(m.locks.every(h=>!h)){
    mode(w,'eject')
    m.ejected=w.t
    g.burst(w.left+m.x,128,24,'#ffe289',45)
    play('hatch')
    play('tireSkid',.52)
    return
  }
  shoulderFire(g,w,t)
  if(m.mode==='aim'){
    if(!p.hidden)m.mark=clamp(x,28,484)
    if(t>=.8){mode(w,'drop');play('redWarn')}
  }else if(m.mode==='drop'){
    if(t>=.35)groundImpact(g,w,m.mark)
  }else if(m.mode==='stuck'){
    const distance=Math.abs(x-m.mark)
    const fist=t<.17 && distance<25 && p.y>189
    const wave=t<=.48 && Math.abs(distance-t*175)<13 && p.y>floor-15
    if(!m.hit && (fist || wave)){
      m.hit=true
      g.hurt(p,{source:m})
    }
    if(t>=1.8+m.extended){mode(w,'lift');play('chainRattle')}
  }else if(m.mode==='lift'){
    if(t>=.89){
      m.y=!p.hidden && p.y<196 ? 155 : 227
      m.swings++
      m.hit=false
      mode(w,'sweep')
      play('redWarn')
    }
  }else if(m.mode==='sweep'){
    if(t>=.79 && t<1.4 && !m.hit && Math.abs(x-sweepPosition(m,t))<26 &&
      p.y>m.y-16 && p.y-(p.crouch?13:30)<m.y+16){
      m.hit=true
      g.hurt(p,{source:m})
    }
    if(t>=1.4){mode(w,'recover');play('cable')}
  }else if(m.mode==='recover' && t>=1.83){
    mode(w,'aim')
    play('latch')
  }
}

// The same list drives the outlined weak points and both weapon paths.
export function machineTargets(w){
  const m=w.machine
  if(!m || w.intro)return []
  if(w.number===2 && m.mode==='vent' && m.latch>0){
    return [{key:'vent',x:m.x-3,y:m.y,hp:m.latch}]
  }
  if(w.number===3 && !['eject','wreck'].includes(m.mode)){
    const points=[]
    for(const i of [0,1]){
      if(m.boxes[i])points.push({key:'box',i,x:winches[i],y:159,hp:m.boxes[i]})
      if((m.mode==='stuck' || m.turned) && m.locks[i])
        points.push({key:'lock',i,...latches[i],hp:m.locks[i]})
    }
    return points
  }
  if(w.number===4 && (m.mode==='load' || m.mode==='push' || m.mode==='douse')){
    return m.brakes.flatMap((hp,i)=>hp?[{key:'brake',i,x:m.x+brakePins[i],y:192,hp}]:[])
  }
  return []
}
function contact(g,w,part,ice){
  const m=w.machine
  const {x,y,i,key}=part
  if(key==='vent'){
    m.latch=ice ? 0 : m.latch-1
    m.stalled=!m.latch
    m.ice=ice
  }else if(key==='box'){
    m.boxes[i]=ice ? 0 : m.boxes[i]-1
  }else if(key==='lock'){
    if(ice){
      if(m.mode!=='stuck' || m.extended)return
      m.extended=1.35
    }else m.locks[i]--
  }else if(key==='brake'){
    if(ice){
      if(m.iced!==-1)return
      m.iced=i
      m.brakes[i]=0
      m.brakes[1-i]=Math.min(m.brakes[1-i],1)
    }else m.brakes[i]--
  }
  g.burst(w.left+x,y,7,ice?'#79faff':'#ffcb54',12)
  g.chargeHit(g.p)
  play(ice?'ice':'armorPing')
}
export function hitMachine(g,b){
  const w=g.watch.battle
  for(const part of machineTargets(w)){
    if(Math.abs(b.x-w.left-part.x)<=10 && Math.abs(b.y-part.y)<=11){
      contact(g,w,part,false)
      return true
    }
  }
  const shield=g.watch.gunShield
  if(shield && b.vx>0 && b.fromX<shield.x && b.x>=shield.x-5 && b.y>=shield.top){
    g.burst(shield.x-4,b.y,5,'#ffd880')
    if(!w.clang || w.t-w.clang>.23){play('armorPing');w.clang=w.t}
    return true
  }
  return false
}
export function chillMachine(g,cone){
  const w=g.watch.battle
  for(const part of machineTargets(w)){
    if(flameTouches(cone,w.left+part.x,part.y,9,9)){
      contact(g,w,part,true)
      return
    }
  }
}
export function createMachine(number){
  if(number===2)return newCart()
  if(number===3)return newMech()
  if(number===4)return newCannon()
}
export function stepMachine(g,w,dt){
  if(w.number===2)cart(g,w,dt)
  if(w.number===3)mech(g,w)
  if(w.number===4)cannon(g,w,dt)
}
