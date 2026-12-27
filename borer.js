import { battleMix, battleSection, finishMusic, mechanicalSound, play, setMusic } from './audio.js'
import { hingedSpan, tiltSpan } from './hinge.js'
import { deckY } from './dune-surface.js'
import { floor } from './sectors.js'

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ease=n=>{const q=clamp(n);return q*q*(3-2*q)}
const mix=(a,b,u)=>a+(b-a)*u
const sequence=['wheels','breach','storm','breach']
const shaft=132

// The tooth tip, the exposed strip of hardened sand and the drill's
// contact area all follow the same telescoping mount.
function angleBit(e,angle,offset=0) {
  const a=e.auger
  a.angle=angle
  a.x=e.x-94-offset
  a.y=e.y+13
  a.ux=Math.cos(angle)
  a.uy=Math.sin(angle)
  a.tipX=a.x-a.ux*shaft
  a.tipY=a.y-a.uy*shaft
  e.buried=a.tipY>floor+8 && e.y-88>floor
}

export function prepareBorer(g) {
  const {challenge:s}=g,e=s.target
  s.span=hingedSpan(g.room)
  s.heave=s.span.rise=0
  s.fracture=s.span.x+s.span.length+20
  e.x=g.end+423
  e.y=191
  e.lift=103
  e.flash=e.coreHit=0
  e.auger={rotation:0,live:false,pitch:.12,ventHit:0,span:s.span}
  angleBit(e,-.12)
}

export function augerContact(e,x,y,h) {
  const {live,span}=e.auger
  if(!live || e.buried)return false
  // The intact bow hides the upper half of the first low thrust. Feet
  // on the deck are safe. After the breach the drill can reach the ramp.
  if(span.cut===undefined && e.combat.move==='wheels' &&
    x>=span.x-5 && x<=span.x+span.length+5 && y+h<=span.y)return false
  return insideAuger(e,x,y,6,h)
}

export function insideAuger(e,x,y,w,h) {
  const a=e.auger,dx=a.x-x,dy=a.y-y
  const reach=dx*a.ux+dy*a.uy
  if(reach< -w || reach>shaft+w)return false
  const radius=3+31*clamp(1-reach/shaft)
  return Math.abs(dx*a.uy-dy*a.ux)<radius+h
}

function next(g,e,phase,move,duration) {
  e.combat={phase,move,duration,at:g.time,x:e.x,y:e.y,angle:e.auger.angle,fired:0}
  e.auger.live=false
  e.lane=e.component=e.mound=g.wind=null
}
function plan(g,e,hero) {
  const hot=e.hp<e.max/2
  const move=sequence[e.round%sequence.length]
  const breach=move==='breach'
  next(g,e,'windup',move,breach?g.challenge.span.cut===undefined?2.17:1.57:hot ? .99 : 1.17)
  const c=e.combat
  c.aim=hero.hidden?g.end+132:hero.x
  if(move==='storm'){
    const split=e.hp<=e.info.hp*2?50:0
    c.burst=[c.aim,c.aim+split,c.aim-split,c.aim]
  }
  if(breach) {
    const s=g.challenge
    // An unused drum must have room to roll towards the breach.
    const left=s.triggered?g.end+92:s.devices[0].x+42
    c.mark=s.span.cut===undefined?s.fracture:clamp(c.aim+29,left,g.end+379)
    mechanicalSound('earth',.58)
  }
}
function breakHull(g) {
  const {span}=g.challenge
  if(span.cut!==undefined)return
  span.cut=g.time
  g.shake=5
  g.burst(g.challenge.fracture,span.y-10,35,'#ffdb86',70)
  mechanicalSound('ripHull',.17)
  battleSection(g.info.bossMusic,g.challenge.target.hp>g.info.hp?1:2)
}
function deckStep(g) {
  const s=g.challenge,span=s.span
  if(span.cut===undefined)return
  const t=g.time-span.cut
  if(t>=1.21)return
  const ramp=ease(t/.41)
  const bounce=t>.41?Math.sin((t-.41)*18)*.082*(1-ease((t-.41)/.74)):0
  tiltSpan(g,span,-.46*ramp-bounce,span.rise*(1-ease(t/.58)))
  s.heave=span.rise*(1-ease(t/.64))-4*Math.sin(t*17)*(1-ease(t/.94))
  if(!span.latched && t>=.51) {
    span.latched=true
    mechanicalSound('foot',-.08)
    battleMix(1)
  }
}

function flash(g,e,x,y,vx,vy,data){
  e.flash=.13
  g.shots.push({x,y,vx,vy,life:2.45,bossShot:true,enemy:true,...data})
}

function wave(g,e,x,speed,height) {
  flash(g,e,x,floor-9,speed,0,{sandWave:height,sand:true})
  g.burst(x,floor-7,11,'#f5b250')
  play('heavy')
}

function showShell(e) {
  const a=e.auger
  e.component=[a.tipX+a.ux*14,a.tipY+a.uy*14]
}

function dive(g,e,c,u) {
  const s=g.challenge,span=s.span
  const drop=ease(u/.47)
  e.y=mix(c.y,395,drop)
  e.x=mix(c.x,c.mark+94,ease((u-.26)/.63))
  angleBit(e,mix(c.angle,Math.PI/2,ease((u-.39)/.39)))
  const progress=ease((u-.16)/.68)
  s.ridge=mix(c.x-71,c.mark,progress)
  if(u>.5)e.mound=c.mark
  if(span.cut===undefined) {
    s.heave=span.rise=15*ease((u-.25)/.64)
    tiltSpan(g,span,0,span.rise)
  }
  if(!c.fired && u>=.57){
    c.fired++
    battleMix(.58)
    mechanicalSound('tension',.15)
  }
}

function bore(g,e,c,t) {
  const first=g.challenge.span.cut===undefined
  const out=ease(t/.67),turn=ease((t-1.1)/.8)
  e.y=395-193*out-11*turn
  e.x=mix(c.mark+94,g.end+422,turn)
  angleBit(e,Math.PI/2*(1-turn)-turn*.1)
  e.auger.live=out>.12 && turn===0
  if(t<.25)e.mound=c.mark
  else e.mound=null
  if(!c.fired && e.auger.tipY<=184) {
    c.fired++
    if(first)breakHull(g)
    else {
      mechanicalSound('deckDrill',.1)
      battleMix(1)
    }
    g.challenge.ridge=null
    g.burst(c.mark,213,23,'#ffba52',49)
    g.shake=5
  }
  if(t>.5 && t<1.64)showShell(e)
  if(t>1.13 && c.fired===1) {
    c.fired++
    for(const sign of [-1,1])wave(g,e,c.mark,sign*218,e.hp<=e.info.hp?39:22)
  }
}

function grind(g,e,c,t,u) {
  const strike=Math.sin(Math.PI*u)**2
  e.x=423+g.end-94*strike
  e.y=191+Math.sin(Math.PI*u)*4
  angleBit(e,-.12,53*strike)
  e.auger.live=u>.13&&u<.81
  showShell(e)
  if(!c.fired && t>.23 || c.fired===1 && t>.98) {
    const height=c.fired?(e.hp<=e.info.hp?45:34):23
    c.fired++
    wave(g,e,e.auger.tipX,-223,height)
  }
}

// The barrel swivels around a fixed near-side bearing. The same trunnion,
// angle and muzzle offset drive the casting, preflash and live projectile.
const flight=1.2,gravity=430
const ballisticY=gravity*flight*(flight+1/120)*.5
function targetX(e,t) {
  const c=e.combat
  if(c.phase==='attack' && c.fired>0){
    const n=c.fired
    const after=t-c.at-.08-(n-1)*.49
    return mix(c.burst[n-1],c.burst[Math.min(3,n)],ease((after-.08)/.3))
  }
  return c.phase==='settle'?c.burst[3]:c.aim
}

export function mortar(e,t) {
  const b=e.combat
  const x=e.x-24,y=e.y-69
  let angle=.12,speed=0
  if(e.hp && b && b.move==='storm' && b.phase!=='recovery'){
    const until=b.phase==='windup'?ease((t-b.at)/.52):
      b.phase==='attack'?1:b.phase==='settle'?1-ease((t-b.at)/.4):0
    const dx=clamp(x-targetX(e,t),92,x-e.arena.x0-17)
    const dy=ballisticY-(floor-y)
    angle=mix(angle,Math.atan2(dy,dx),until)
    speed=(Math.hypot(dx,dy)-47)/flight
  }
  if(!e.hp && e.fall)angle=mix(e.fall.pitch,angle,ease((t-e.fall.at)/batteryTime))
  const reach=47
  return {x,y,angle,width:58,tipX:x-reach*Math.cos(angle),tipY:y-reach*Math.sin(angle),speed}
}

// The lifted plate intercepts a volley before it reaches the ground.
// Project the same fixed-step trajectory on that plate for the warning.
function landing(g,gun,vx,vy) {
  const {deck}=g.challenge.span
  for(let i=1;i<=144;i++) {
    const t=i/120,x=gun.tipX+vx*t
    if(x<deck.x || x>deck.x+deck.w)continue
    const y=gun.tipY+vy*t+gravity*t*(t+1/120)*.5
    if(y>=deckY(deck,x) && y-(vy+gravity*t)/120<deckY(deck,x-vx/120))return [x,deckY(deck,x)]
  }
  return [gun.tipX+vx*flight,floor]
}

export function sternGun(e) {
  const x=e.x+57,y=e.y+30,angle=.32
  return {x,y,angle,width:52,tipX:x-42*Math.cos(angle),tipY:y-42*Math.sin(angle)}
}

function storm(g,e,c,t) {
  g.wind={x:g.end,w:512,speed:67}
  angleBit(e,.71+.045*Math.sin(t*5))
  showShell(e)
  if(c.fired<4 && t>.08+c.fired*.49) {
    const gun=mortar(e,g.time)
    const vx=-gun.speed*Math.cos(gun.angle),vy=-gun.speed*Math.sin(gun.angle)
    flash(g,e,gun.tipX,gun.tipY,vx,vy,{gravity,scrap:true,bracket:landing(g,gun,vx,vy)})
    c.fired++
    if(c.fired%2)wave(g,e,e.x-98,-208,21)
    play('heavy')
  }
}

export function oilTarget(e) {
  if(!e.mound || e.combat.move!=='breach' || e.combat.phase==='counter')return null
  return e.mound
}

const rollTime=.31
export function barrelReady(d,t) {
  return d.armed && t-d.at>=rollTime
}
export function barrelX(d,t) {
  if(d.armed)return mix(d.from,d.x,ease((t-d.at)/rollTime))
  if(d.recoil)return mix(d.recoil.x,d.x,ease((t-d.recoil.at)/rollTime))
  return d.x
}

// The blast can end the battle while both tracks are under sand.
// Keep the point of impact and give the engine a real arc back to ground.
export function blastBorer(g,e) {
  if(g.challenge.span.cut===undefined)breakHull(g)
  g.challenge.ridge=null
  g.wind=null
  e.component=e.lane=e.mound=null
  e.buried=false
  e.auger.live=false
  next(g,e,'eject','breach',.36)
  e.combat.interrupted=true
  battleMix(1)
}

function resurface(g,e,c,u) {
  const v=ease(u)
  e.x=mix(c.x,g.end+410,v)
  e.y=mix(c.y,193,v)-38*Math.sin(Math.PI*u)
  angleBit(e,mix(c.angle,1.28,v))
  if(u===1){
    next(g,e,'recovery','breach',4.5)
    e.combat.interrupted=true
    mechanicalSound('foot',.24)
    g.shake=3
  }
}

export const batteryTime=.32
export function settleWreck(g,e,age){
  const {fall}=e
  const u=ease(age/batteryTime)
  e.x=mix(fall.x,g.end+412,u)
  e.y=mix(fall.y,197,u)-Math.sin(Math.PI*u)*(fall.y>255?34:7)
  angleBit(e,mix(fall.angle,-.05,u),fall.extension*(1-u))
  const s=g.challenge
  if(s.span.cut!==undefined)tiltSpan(g,s.span,mix(fall.tilt,-.46,u),fall.lift*(1-u))
  else tiltSpan(g,s.span,0,fall.lift*(1-u))
  s.heave=fall.lift*(1-u)
}

// The rider has his own cues. The battery only fires once the old
// rig has settled, even when the last hit broke the drill underground.
export function wreckBorer(g,e) {
  const s=g.challenge
  e.fall={x:e.x,y:e.y,at:g.time,pitch:e.auger.pitch,angle:e.auger.angle,extension:e.x-94-e.auger.x,tilt:s.span.angle,lift:s.heave}
  s.ridge=g.wind=e.component=e.mound=e.lane=null
  e.auger.live=false
  battleMix(.81)
  finishMusic()
  setMusic(null)
}

export function borerStep(g,e,dt,hero) {
  const t=g.time,s=g.challenge,d=s.devices[0]
  if(!e.combat)plan(g,e,hero)
  const c=e.combat,age=t-c.at,u=clamp(age/c.duration)
  const {move}=c
  e.coreHit=Math.max(0,e.coreHit-dt)
  e.auger.ventHit=Math.max(0,e.auger.ventHit-dt)
  e.flash=Math.max(0,e.flash-dt)
  e.auger.rotation+=dt*(c.phase==='attack'?6.1:c.phase==='recovery'?1:3.3)
  e.auger.live=false
  e.component=null
  if(d.recoil && t-d.recoil.at>=rollTime)d.recoil=null
  if(d.armed && !d.spent && t-d.at>1.72) {
    d.recoil={x:d.x,at:t}
    d.armed=false
    d.x=d.from
    g.burst(d.recoil.x,d.y,9,'#ffbb54')
  }
  if(e.hp<=e.info.hp&&!s.redline) {
    s.redline=true
    battleSection(e.info.bossMusic,2)
  }
  e.auger.pitch=mortar(e,t).angle
  deckStep(g)
  if(c.phase==='eject')return resurface(g,e,c,u)
  if(c.phase==='windup') {
    if(move==='breach')dive(g,e,c,u)
    else {
      e.x=mix(c.x,g.end+423,ease(u))
      e.y=mix(c.y,191,ease(u))
      angleBit(e,mix(c.angle,move==='storm' ? .71 : -.12,ease(u)))
      e.lane=[e.auger.tipX,g.end+11,move==='wheels'?36:22]
      if(move==='storm')g.wind={x:g.end,w:512,speed:38}
    }
    if(u===1){
      next(g,e,'attack',move,move==='breach'?2.26:2.05)
      Object.assign(e.combat,{aim:c.aim,mark:c.mark,componentHp:5,burst:c.burst})
      e.round++
      mechanicalSound('deckDrill',.56)
    }
  } else if(c.phase==='attack'){
    if(c.componentHp>0) {
      if(move==='breach')bore(g,e,c,age)
      else if(move==='wheels')grind(g,e,c,age,u)
      else storm(g,e,c,age)
    }
    if(!c.componentHp || u===1){
      next(g,e,'settle',move,.46)
      e.combat.jammed=!c.componentHp
      e.combat.aim=c.aim
      e.combat.burst=c.burst
    }
  } else if(c.phase==='settle') {
    const v=ease(u)
    e.x=mix(c.x,g.end+414,v)
    e.y=mix(c.y,193,v)
    angleBit(e,mix(c.angle,.19,v))
    if(u===1&&!g.shots.some(b=>b.bossShot)) {
      next(g,e,'recovery',move,c.jammed?e.info.recovery+.48:e.round%2?e.info.recovery:e.info.shortRecovery)
      e.combat.jammed=c.jammed
    }
  } else if(c.phase==='counter'){
    e.mound=c.aim
    if(age>=.6 && !c.fired){
      c.fired++
      flash(g,e,c.aim,246,0,-325,{geyser:true,sand:true})
      mechanicalSound('earth',-.34)
    }
    if(age>=.76)plan(g,e,hero)
  } else if(c.phase==='recovery') {
    e.y=193+1.5*Math.sin(Math.PI*u)
    angleBit(e,c.interrupted?mix(1.28,.19,ease(age/.61)):.19)
    if(!c.interrupted && !c.jammed && age>=1.55 && e.firingSpot && t-e.firingSpot.since>=2.25) {
      next(g,e,'counter',move,.76)
      e.combat.aim=hero.x
    } else if(u>=1)plan(g,e,hero)
  }
}
