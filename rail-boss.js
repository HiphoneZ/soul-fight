import { floor } from './sectors.js'
import { roof, perch, coreX, inspectionEnd, inspectionSill } from './rail-route.js'
import { remainingBars, applyEnemyHit } from './combat.js'
import { battleMix, battleSection, mechanicalSound, play } from './audio.js'
import { flameTouches } from './weapons.js'
import { gunTruck } from './rail-combat.js'

const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max))
const target=g=>g.p.hidden && g.teammate.hp && !g.teammate.hidden?g.teammate:g.p
const tier=p=>p.y>roof+17?floor:roof
const smooth=v=>{const u=clamp(v);return u*u*(3-2*u)}
export const rackX=383, rackY=127, hoistTime=.97
const overHole=(a,p)=>a.torn && !p.hidden && tier(p)===floor && Math.abs(p.x-a.rip.x-a.rip.w/2)<36
// Only the crane can pass an actual hole. The rear rail emitter and the
// pursuit car choose their own lanes; neither fires through the ceiling.
const arc=(g,y,fast)=>({y,x:g.end+334,warn:fast?1.12:1.23,at:g.time})
export const cargoWidth=61,cargoHeight=28
export const brakeDuration=1
// The sight stays in the rear armour. The gun slides out to the near
// running board and lifts clear of the step before the barrels extend.
export const gun={seatX:310,seatY:195,travel:42,x:331,y:187,lock:1.34,fire:[2.08,2.46,2.84],range:101,speed:225}

function laneTarget(g) {
  const visible=p=>p.hp>0 && !p.hidden && tier(p)===floor && p.x<=g.end+inspectionSill
  return visible(g.p)?g.p:g.party.find(visible)
}

export function gunPose(barrel,time) {
  const t=time-barrel.at,back=time-barrel.stowAt
  const open=smooth(t/.26)*(1-smooth((back-.81)/.2))
  const out=smooth((t-.13)/.54)*(1-smooth((back-.51)/.44))
  const lift=smooth((t-.36)/.48)*(1-smooth((back-.32)/.38))
  const slide=smooth((t-.66)/.46)*(1-smooth(back/.42))
  const sx=gun.seatX+gun.travel*out,sy=gun.seatY+gun.travel*out/3
  const x=sx+(gun.x-gun.seatX-gun.travel)*lift
  const y=sy+(gun.y-gun.seatY-gun.travel/3)*lift
  const angle=barrel.angle*smooth((t-.79)/(gun.lock-.79))*(1-smooth(back/.35))
  const reach=14+(Math.min(gun.range,barrel.distance-17)-14)*slide
  return {open,sx,sy,x,y,angle,slide,reach}
}
export const discharge={warn:1.24,live:.37}
export const dragonX=coreX

export function armDragon(g,e) {
  e.x=e.origin=g.end+dragonX
  e.y=e.base=gun.seatY
  e.face=-1
  e.coreHit=0
  e.combat={phase:'windup',at:g.time}
  const a=g.rail
  a.cargo=null
  a.returned=null
  a.lastMove=null
  a.shock=null
  a.perchReady=0
  a.barrel=null
  a.truck=null
  a.callTruck=false
  a.plateAt=null
  a.coverOff=false
  a.torn=false
  a.circuit=null
  a.drive=0
  a.rip=g.room.platforms.find(s=>s.tear)
}

// Breaking a bar changes the next attack. Never interrupt a telegraph,
// knock a player out of the brake opening or discard part of the convoy.
export function intensifyDragon(g,remaining) {
  const a=g.rail
  if(remaining===2)a.callTruck=true
  else a.plateAt=g.time
  g.say('foe',remaining===2?'调炮车，封锁下层！':'强拆车顶！',g.challenge.target,1.55)
  battleSection(g.info.bossMusic,3-remaining)
}

function next(g,e,phase,move,options) {
  e.combat={phase,move,at:g.time,...options}
}
function recover(g,e,length) {
  next(g,e,'recovery',e.combat.move,{length})
  play('steamRelease')
}

function liftCargo(g) {
  const d=g.rail.cargo
  if(d && d.deck)g.platforms=g.platforms.filter(p=>p!==d.deck)
  g.rail.cargo=null
}

function ripRoof(g) {
  const {rail:a}=g
  g.room.platforms=g.room.platforms.filter(p=>p!==a.rip)
  g.platforms=g.platforms.filter(p=>p!==a.rip)
  a.torn=g.time
  g.shake=4
  g.burst(a.rip.x+29,roof,26,'#faba69',38)
  mechanicalSound('shear',.36)
}

function tear(g,e) {
  g.rail.lastMove='tear'
  next(g,e,'attack','tear')
  play('doorAlarm')
}

// The wrist, the strike and the red warning all use the center of the
// panel that was actually removed. The shock runs along the lower floor.
export const breach={warn:1.82,drop:2.92,impact:3.23,release:3.51,clear:4.17,finish:4.68}
export function breachTip(age) {
  const drop=clamp((age-breach.drop)/(breach.impact-breach.drop))
  const up=smooth((age-breach.release)/(breach.clear-breach.release))
  return 95+(floor-95)*drop*drop*(1-up)
}
export function waveDistance(age) {
  return Math.max(0,age-breach.impact)*215
}

function breachAttack(g,e,c,age) {
  const a=g.rail
  if(!a.torn && age>=1.18)ripRoof(g)
  if(age<breach.warn)return
  if(!c.warned) {
    c.warned=true
    mechanicalSound('winch',.18)
    play('doorAlarm')
  }
  const center=a.rip.x+a.rip.w/2
  if(age>=breach.impact && !c.impact){
    c.impact=true
    mechanicalSound('foot',.06)
    g.shake=5
    g.burst(center,floor-5,18,'#ffbc66',51)
  }
  if(age>=breach.drop){
    const tip=breachTip(age)
    const wave=waveDistance(age)
    for(const p of g.party){
      if(!p.hp)continue
      const dx=Math.abs(p.x-center)
      const slam=age<breach.release && dx<26 && p.y>=roof-4 && p.y-27<=tip
      const pulse=c.impact && Math.abs(dx-wave)<=15 && p.y>floor-24
      if(slam || pulse)g.hurt(p,{source:e})
    }
  }
  if(age>=breach.finish)recover(g,e,2.35)
}

function prepare(g,e) {
  const a=g.rail,bars=remainingBars(e)
  if(bars===1 && !a.torn)return tear(g,e)
  const p=target(g)
  const sight=laneTarget(g)
  const sequence=bars===3?['sweep','cannon','hook']:['hook','load','cannon','sweep']
  // Finish the telegraphed escape before starting a new attack. The
  // emergency brake and the ripped-panel follow-up both keep priority.
  let move=sequence[e.round%sequence.length]
  if(a.lastMove==='tear')move='cannon'
  else if(!a.gunShown && a.lastMove && sight)move='cannon'
  else if(bars<3 && !a.loadShown)move='load'
  else if(bars<3 && !a.flankShown)move='hook'
  else if(a.torn && a.lastMove==='hook') {
    // A break in the roof changes the next exchange, not just the artwork.
    if(!overHole(a,p))move=tier(p)===floor?'load':'sweep'
  }
  if(a.torn && a.lastMove==='load' && move==='load')move='sweep'
  // The ladder tread is above a low sweep. A pilot firing there can
  // still be sighted through the open side, never through the steel roof.
  const post=e.firingSpot
  if(post && post.y>roof && post.y<perch.y && g.time-post.since>=1.35 &&
    move!=='load' && a.lastMove!=='cannon')move='cannon'
  if(move==='hook' && a.lastMove==='hook')move='sweep'
  if(move==='cannon' && (!sight || a.truck || a.cargo || a.lastMove==='cannon'))
    move=a.lastMove==='sweep' && !a.cargo && !a.truck?'hook':'sweep'
  a.lastMove=move
  if(move==='cannon'){
    a.barrel={at:g.time,stowAt:g.time+3.04,angle:0,distance:199,fired:0}
    mechanicalSound('winch',.33)
    next(g,e,'attack',move)
    mechanicalSound('winch',.37)
  } else if(move==='hook') {
    const fast=bars===1
    a.cargo={x:g.end+rackX+177,y:rackY,base:roof,aim:g.end+178,hp:5,landed:0,fast,flank:bars<3}
    next(g,e,'attack',move,{fast,lockAt:fast?1.24:1.5})
    mechanicalSound('lift',.28)
  } else if(move==='sweep') {
    next(g,e,'attack',move,arc(g,p.hidden?roof:tier(p),bars===1))
    play('doorAlarm')
  } else {
    a.loadShown=true
    a.circuit=g.time
    // The first reinforcement pins the same lane as the vents. The roof
    // stays available. Cutting the shroud and pushing the core stops both.
    if(a.callTruck){
      a.callTruck=false
      gunTruck(g,floor)
    }
    const edge=inspectionSill-16
    const order=e.round%2===0?[edge-18,147,42]:[47,157,edge]
    const spot=e.firingSpot
    if(spot && spot.y>roof && g.time-spot.since>=1.35) {
      // Keep the three warning slots. A long stay in a seam shifts the
      // nearest vent, never the strike after a lamp has already lit up.
      const x=clamp(spot.x-g.end,42,edge)
      if(x<118)order.splice(0,3,x,Math.max(146,x+78),edge)
      else if(x>197)order.splice(0,3,x,Math.min(154,x-78),42)
      else order.splice(0,3,x,42,edge)
    }
    next(g,e,'attack',move,{vents:order.map((x,i)=>({x:g.end+x,step:i*.54+1.35}))})
    play('spark')
  }
  e.round++
}

function salvo(g,e,age) {
  const barrel=g.rail.barrel
  const p=laneTarget(g)
  if(age<gun.lock) {
    barrel.tracking=Boolean(p)
    if(!p)return
    const dx=g.end+gun.x-p.x
    const dy=(p.ground?p.y:floor)-17-gun.y
    barrel.angle=-Math.atan2(dy,dx)
    barrel.distance=Math.hypot(dx,dy)
    return
  }
  // Never sweep a locked volley after a dodging player. If the lane
  // empties, stop the remaining rounds and fold the gun away.
  if(!p || !barrel.tracking) {
    barrel.stowAt=g.time
    recover(g,e,1.12)
    return
  }
  if(!barrel.locked) {
    barrel.locked=true
    play('latch')
  }
  if(barrel.fired<gun.fire.length && age>=gun.fire[barrel.fired]) {
    const {x,y,angle,reach}=gunPose(barrel,g.time)
    const dx=-Math.cos(angle),dy=-Math.sin(angle)
    g.rail.gunShown=true
    g.shots.push({x:g.end+x+dx*reach,y:y+dy*reach,
      vx:dx*gun.speed,vy:dy*gun.speed,enemy:true,bossShot:true,cannon:true,life:1.5})
    barrel.fired++
    mechanicalSound('autocannon',.09)
    g.shake=2.1
  }
  if(age>=gun.fire.at(-1)+.07)recover(g,e,1.93)
}

// Light up the actual contacts before discharging. A single visit starts
// one warning. Leaving after the warning never moves the hit to the hero.
function servicePerch(g,e){
  const {rail:a,time:t}=g
  const near=p=>p.hp && p.x>=g.end+perch.x-5 && p.x<=g.end+perch.x+perch.w+5
  const busy=e.combat.phase==='attack' && e.combat.move!=='cannon' || a.truck || a.brake
  if(!a.shock && !busy && t>=a.perchReady && g.party.some(p=>near(p) && p.ground && p.y===perch.y)){
    a.shock={at:t}
    play('doorAlarm')
  }
  if(!a.shock)return
  const age=t-a.shock.at-discharge.warn
  if(age<0)return
  if(age>=discharge.live) {
    a.shock=null
    a.perchReady=t+.65
    return
  }
  if(!a.shock.live){
    a.shock.live=true
    g.burst(g.end+perch.x+27,perch.y,13,'#6ccfff')
    play('arcShot')
  }
  for(const p of g.party)if(near(p) && p.y>=perch.y-14)g.hurt(p,{source:e})
}

function advanceArc(g,e,c,dt) {
  if(g.time-c.at<c.warn)return false
  if(!c.firing) {
    c.firing=true
    play('beam')
    g.shake=2
  }
  c.x-=dt*244
  for(const p of g.party) {
    if(!p.hp || Math.abs(p.x-c.x)>20 || p.y<c.y-29 || p.y>c.y+27)continue
    g.hurt(p,{source:e})
  }
  return c.x<g.end-21
}

function load(g,e,c,t) {
  for(const v of c.vents) {
    const age=t-v.step
    if(age<0 || age>.43)continue
    if(!v.fired) {
      v.fired=true
      g.burst(v.x,floor-9,13,'#74edff')
      play('arcShot')
    }
    for(const p of g.party)if(p.hp && Math.abs(p.x-v.x)<43 && p.y>floor-48)
      g.hurt(p,{source:e})
  }
  if(t>=3.12) {
    g.rail.circuit=null
    recover(g,e,1.9)
  }
}

function placeCargo(g,d,c,age,dt) {
  const p=target(g)
  const rack=g.end+rackX
  if(age<.65) {
    d.x=rack+177*(1-smooth(age/.35))
    d.y=rackY-14*smooth((age-.43)/.22)
  } else if(!d.locked) {
    const u=smooth((age-.65)/(c.lockAt-.65))
    const lower=overHole(g.rail,p)
    const edge=(g.rail.torn?g.rail.rip.x:g.end+inspectionEnd)-cargoWidth/2-1
    const aim=lower?g.rail.rip.x+g.rail.rip.w/2:clamp(p.hidden?g.end+178:p.x,g.end+73,edge)
    // The trolley needs time to line up with the narrow opening.
    // Freeze that choice on final approach, before the red lock signal.
    if(age<c.lockAt-.13) {
      d.aim=aim
      d.base=lower?floor:roof
    }
    d.x+=clamp(rack+(d.aim-rack)*u-d.x,-dt*784,dt*784)
    d.y=rackY-14+(122-rackY+14)*u
    if(age>=c.lockAt) {
      d.locked=g.time
      play('latch')
    }
  }
}

function dropCargo(g,e,d) {
  d.landed=g.time
  d.y=d.base
  d.deck={x:d.x-cargoWidth/2,y:d.base-cargoHeight,w:cargoWidth,crate:true}
  g.platforms.unshift(d.deck)
  g.shake=5
  g.burst(d.x,d.base-3,23,'#ffbc5e',54)
  mechanicalSound('foot',.04)
  for(const p of g.party) {
    if(!p.hp || Math.abs(p.x-d.x)>cargoWidth/2+5 || p.y>d.base+23 || p.y<d.base-79)continue
    g.hurt(p,{source:e})
    if(p.hp && p.y>d.deck.y && p.y<=d.base) {
      p.y=d.deck.y
      p.vy=0
      p.ground=true
      p.jumps=0
    }
  }
}

export function cargoBlock(g,b) {
  const d=g.rail.cargo
  if(!d || !d.landed || d.lifting || !d.hp ||
    b.y<d.base-cargoHeight || b.y>d.base || Math.abs(b.x-d.x)>cargoWidth/2+1)return false
  // A player can fire out from the end of the shelter.
  if(!b.enemy && Math.abs(b.fromX-d.x)<cargoWidth/2 && (b.fromX-d.x)*b.vx>=0)return false
  g.burst(b.x,b.y,b.rocket?10:3,'#ffc46d')
  if(b.enemy) {
    d.hp--
    if(b.rocket)play('boom')
    if(!d.hp){
      g.burst(d.x,d.base-9,20,'#ddae78',41)
      liftCargo(g)
    }
  }
  return true
}

function hook(g,e,c,age,dt) {
  const {rail:a}=g,d=a.cargo
  const dropAt=c.lockAt+.65,impact=dropAt+.35
  if(d && !d.landed) {
    placeCargo(g,d,c,age,dt)
    if(age<dropAt)return
    const u=clamp((age-dropAt)/.35)
    d.y=122+(d.base-122)*u*u
    if(age>=impact)dropCargo(g,e,d)
    return
  }
  const hold=age-impact
  if(d && d.flank && !c.flanked && hold>.18) {
    c.flanked=a.flankShown=true
    const p=target(g)
    gunTruck(g,p.hidden?d.base:tier(p))
  }
  const spot=e.firingSpot
  if(d && !c.flanked && !c.answered && hold>.18 && hold<.83 &&
     d.base===roof && spot && spot.y===floor && g.time-spot.since>=1.35) {
    c.answered=true
    c.arc=arc(g,floor,false)
    play('doorAlarm')
  }
  if(c.arc && advanceArc(g,e,c.arc,dt))c.arc=null
  const left=(c.flanked?5.56:4.05)-hold
  if(d && left<hoistTime) {
    if(!d.lifting) {
      d.lifting=g.time
      d.pickX=d.x
      g.platforms=g.platforms.filter(p=>p!==d.deck)
      mechanicalSound('lift')
    }
    const t=hoistTime-left
    const up=smooth(t/.42),back=smooth((t-.4)/.57)
    d.x=d.pickX+(g.end+rackX-d.pickX)*back
    d.y=d.base+(102-d.base)*up+(rackY-102)*back
  }
  if(left>0)return
  if(d)a.returned={at:g.time,hp:d.hp}
  liftCargo(g)
  if(!a.torn && remainingBars(e)===1)tear(g,e)
  else recover(g,e,1.82)
}

export function dragonHit(g,element,cone) {
  const {rail:a,time:t,challenge:s}=g,e=s.target
  if(s.triggered || e.hp<=0 || !flameTouches(cone,g.end+323,225,15,18))return
  if(element==='laser' && a.circuit && !a.coverOff) {
    a.coverOff=t
    mechanicalSound('shear',.33)
    g.burst(g.end+325,224,19,'#ffda6f',38)
    g.message('防爆罩脱落　·　从车内把磁芯推回',1.56)
    return
  }
  if(element!=='air' || !a.coverOff || cone.dx<.62)return
  s.triggered=true
  s.interruptedAt=t
  if(a.truck) {
    g.burst(a.truck.x,a.truck.y,18,'#8ffffa',40)
    mechanicalSound('shear',-.75)
    a.truck=null
  }
  a.circuit=a.barrel=a.shock=null
  liftCargo(g)
  g.shots=[]
  g.pressureHits=null
  g.readyTicks=0
  g.shake=4
  g.burst(g.end+328,229,22,'#5df6ff',62)
  g.emit('bossEgg',{enemy:e,tools:['welder','air']})
  mechanicalSound('snap',.35)
  applyEnemyHit(g,e,{kind:'environment',owner:g.p,egg:true,damage:80,x:e.x,y:e.y})
  if(g.result)return
  e.buried=true
  a.brake={at:t}
  next(g,e,'brake','brake')
  battleMix(.045)
}

export function reverseBrake(g) {
  const {rail:a,time:t}=g
  const elapsed=t-a.brake.at
  if(elapsed>.18 && !a.brake.arc) {
    play('shortCircuit')
    a.brake.arc=true
  }
  if(elapsed>.55 && !a.brake.hit) {
    g.shake=5
    a.brake.hit=true
    mechanicalSound('foot',-.2)
  }
  if(elapsed+1e-8<brakeDuration)return
  a.brake=null
  const e=g.challenge.target
  e.buried=false
  next(g,e,'recovery','brake',{length:4.5,interrupted:true})
  g.message('电磁逆流急刹　·　弱点 4.5 秒',1.35)
  battleMix(1)
}

export function dragonStep(g,e,dt) {
  const {time:t,rail:a}=g,c=e.combat,age=t-c.at
  e.coreHit=Math.max(0,e.coreHit-dt)
  if(a.barrel && t-a.barrel.stowAt>=1.01)a.barrel=null
  if(c.move!=='brake')servicePerch(g,e)
  if(c.phase==='windup') {
    if(g.pressureHits || a.shock)c.at=t
    else if(age>.46)prepare(g,e)
  } else if(c.phase==='recovery') {
    if(age>=c.length)next(g,e,'windup')
  } else if(c.move==='sweep') {
    if(advanceArc(g,e,c,dt))recover(g,e,2)
  }
  else if(c.move==='cannon')salvo(g,e,age)
  else if(c.move==='load')load(g,e,c,age)
  else if(c.move==='hook')hook(g,e,c,age,dt)
  else if(c.move==='tear')breachAttack(g,e,c,age)
}

export function dragonSupply(g) {
  const {rail:a}=g
  if(a.coverOff)return 'air'
  if(g.challenge.target.hp<=320)return 'welder'
}
