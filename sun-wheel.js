import { battleSection, battleMix, mechanicalSound, play } from './audio.js'
import { floor } from './sectors.js'

const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const ease=n=>{const t=clamp(n);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const energyY=96
const reach=127
const gunLength=89
const reaction=1.02
export const counterAim={first:.72,repeatAt:1.04,repeat:.63}
const attacks=['sweep','cross','fracture','lift','volley','cross','sweep','well']
const finishers=['return','cage','volley','well','cross']

// Each actor and its supply move with the same steel beam. A jammed arm
// can only extend the opening, never put a broken floor back into play.
function dislodge(g,b) {
  if(b.gone!==null)return
  b.gone=g.time
  b.bearing=g.challenge.target.sun.angle
  b.dropY=b.deck.y-19
  const {deck,item}=b
  for(const p of g.party){
    if(p.ground && p.y===deck.y && p.x>=deck.x-5 && p.x<=deck.x+deck.w+5) {
      p.ground=false
      p.vy=0
      p.jumps=1
    }
  }
  g.platforms=g.platforms.filter(d=>d!==deck)
  g.room.platforms=g.room.platforms.filter(d=>d!==deck)
  item.x=deck.x+deck.w/2
  item.y=b.dropY
}
function hoist(g,b,u) {
  const d=b.deck,x=b.x-51*u,y=b.y-74*u
  for(const p of g.party){
    if(p.hp && p.ground && p.y===d.y && p.x>=d.x-5 && p.x<=d.x+d.w+5){
      p.x+=x-d.x
      p.y=y
    }
  }
  d.x=x
  d.y=y
  b.item.x=x+b.along
  b.item.y=y-19
}
export function sunBoardsStop(g,b,dt) {
  if (!b.enemy || b.pressure)return false
  for(const board of g.sunBoards) {
    if(board.gone!==null)continue
    const {deck}=board
    if(b.x<deck.x || b.x>deck.x+deck.w)continue
    if((b.y<deck.y)===(b.y-b.vy*dt<board.lastY))continue
    g.burst(b.x,deck.y,5,'#ffeb9c')
    return true
  }
  return false
}
function placeBlade(e,x,y,angle) {
  const a=e.sun.blade
  a.x=x
  a.y=y
  a.angle=angle
  a.ex=x+reach*Math.cos(angle)
  a.ey=y+reach*Math.sin(angle)
}
function placeGun(e,x,y,angle) {
  const a=e.sun.gun
  a.x=x
  a.y=y
  a.angle=angle
  a.ex=x+gunLength*Math.cos(angle)
  a.ey=y+gunLength*Math.sin(angle)
}
function park(e) {
  placeBlade(e,e.x-117,e.y+83,-.11)
  placeGun(e,e.x-104,e.y-56,-.16)
}
export function prepareSun(g) {
  const e=g.challenge.target
  for(const p of g.party)p.grenadeAt=g.time
  e.x=g.end+390
  e.y=122
  e.flash=e.coreHit=0
  e.sun={blade:{},gun:{},lanes:new Map(),angle:0,open:0,torque:0,live:false,charged:g.bossForm===2}
  park(e)
  // Midpoint checkpoints enter through this same path, with no old boss.
  if(!g.sunBoards)g.sunBoards=g.room.platforms.filter(d=>d.sunDeck).map(deck=>{
    const {x,y,w}=deck
    const item=g.room.items.find(i=>i.x>=x && i.x<=x+w && i.y===y-19)
    return {deck,item,x,y,lastY:y,along:item.x-x,gone:null}
  })
  if(g.bossForm===2) {
    for(const b of g.sunBoards) {
      if(!g.firstFormWreck && b.deck.sunDeck==='lift')hoist(g,b,1)
      dislodge(g,b)
      if(!g.firstFormWreck){
        b.gone=-10
        b.item.y=floor-19
      }
    }
    if(g.firstFormWreck)settleSun(g,0)
  }
}
function looseSupplies(g){
  for(const b of g.sunBoards){
    if(b.gone!==null && b.item.y<floor-19){
      const elapsed=g.time-b.gone
      b.item.y=Math.min(floor-19,b.dropY+411*elapsed*elapsed)
    }
  }
}

export function settleSun(g,u){
  const e=g.challenge.target
  const past=g.firstFormWreck.sun
  const t=ease(u)
  park(e)
  const s=e.sun
  for(const name of ['blade','gun']){
    const prior=past[name],next=s[name]
    const place=name==='blade'?placeBlade:placeGun
    place(e,mix(prior.x,next.x,t),mix(prior.y,next.y,t),mix(prior.angle,next.angle,t))
  }
  s.angle=past.angle+.13*t
  s.open=past.open*(1-t)
  looseSupplies(g)
}

// The near face of the drum protrudes from the centre of the wheel.
export function solarEye(e){return [e.x-44,e.y]}
// A direct H can break the single outer clasp once per open cycle.
export function breakClasp(g,e){
  const c=e.combat
  if(c.breached || c.phase!=='recovery')return 0
  c.breached=g.time
  const [x,y]=solarCore(e)
  g.burst(x,y,12,'#ffd477',47)
  play('metalDoor')
  return 5
}
export function solarPorts(e) {
  const {gun}=e.sun
  return [[gun.x,gun.y],solarEye(e)]
}
export function solarCore(e) {
  const f=e.sun.open
  return [e.x-44-33*f,e.y+(floor-20-e.y)*f]
}
export function railPort(e){return [e.x-24,e.y+65]}

export function prismPosition(e,origin,i){
  const b=e.combat
  if(b.move==='well')return [b.mark,85]
  const first=clamp(b.mark-51,origin+17,origin+134)
  return [first+i*126,73+i*6]
}

function near(a,x,y,r,limit=1) {
  const dx=a.ex-a.x,dy=a.ey-a.y
  const u=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,limit)
  return Math.hypot(a.x+dx*u-x,a.y+dy*u-y)<r
}
export function sunContact(e,x,y,half) {
  const s=e.sun
  return s.live && near(s.blade,x,y,half+7,.62)
}
export function touchesSun(e,x,y,w,h) {
  const s=e.sun
  if(s.open){
    const [cx,cy]=solarCore(e)
    if(Math.hypot(x-cx,y-cy)<=17+Math.max(w,h))return true
  }
  return Math.hypot(x-e.x,y-e.y)<117+Math.max(w,h) ||
    near(s.blade,x,y,11+h) || near(s.gun,x,y,19+h)
}

function phase(g,e,name,move,duration) {
  const s=e.sun
  const mark=name==='settle'?e.combat.mark:null
  e.combat={phase:name,mark,move,at:g.time,duration,fired:0,breached:0,
    blade:{...s.blade},gun:{...s.gun},open:s.open}
  s.live=false
  e.tell=e.beams=e.component=e.lane=g.gravityWell=null
}
function aim(g,e,hero) {
  const charged=e.sun.charged
  const move=charged?finishers[e.round%finishers.length]:
    attacks[e.round<attacks.length?e.round:4+(e.round-4)%4]
  const wait=move==='lift'?1.89:move==='fracture'?1.59:charged?.91:reaction
  phase(g,e,'windup',move,wait)
  const c=e.combat
  c.mark=clamp(hero.hidden?g.end+163:hero.x,g.end+42,g.end+296)
  c.height=hero.hidden?floor-16:hero.y-16
  const focused=e.firingSpot && g.time-e.firingSpot.since>=1.32
  // Start each attack with a separate group. On a cross the low port
  // already has the main beam, so the centre aperture fires instead.
  if(move!=='volley'||focused)sight(e,hero,move==='cross',.015,focused)
  if(move==='fracture'){
    battleMix(.62)
    mechanicalSound('tension',0)
  }
  if(move==='lift')mechanicalSound('lift',.1)
}
function fire(g,e,x,y,tx,ty,speed) {
  const a=Math.atan2(ty-y,tx-x)
  g.shots.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
    life:3.4,enemy:true,bossShot:true})
  e.flash=.09
}
// A free aperture answers while the other assembly is moving. Never
// follow a player after the warning has been drawn, even within a volley.
function sight(e,hero,eye,at,focused=false){
  const [x,y]=eye?solarEye(e):railPort(e)
  const tx=hero.hidden?e.combat.mark:hero.x
  const ty=hero.hidden?floor-18:hero.y-(hero.crouch?8:16)
  e.combat.cover={x,y,tx,ty,at,fired:0,rounds:focused?5:e.sun.charged?4:3}
}
function coverFire(g,e,t){
  const c=e.combat,b=c.cover
  if(!b)return
  if(g.pressureHits || c.componentHp===0){
    c.cover=null
    return
  }
  const age=t-b.at
  if(age<0)return
  const wait=e.sun.charged?.45:.54
  if(age<wait){
    if(!e.tell)e.tell=[]
    e.tell.push([b.x,b.y,b.tx,b.ty])
    return
  }
  if(b.fired<b.rounds && age>=wait+.102*b.fired){
    const step=[0,-1,1,-2,2][b.fired]
    const speed=e.sun.charged?290:253
    fire(g,e,b.x,b.y,b.tx,b.ty+step*15,speed+step*9)
    b.fired++
    b.flash=g.time
    if(b.fired%2)play('volley')
  }
}
function beams(g,e,paths,live) {
  if(!live)e.tell=paths
  else {
    e.beams=paths
    if(!e.combat.fired) {
      e.combat.fired++
      play('beam')
      g.shake=2
    }
  }
}

function coil(g,e,c,u) {
  const {blade,gun,move}=c
  const z=ease(u)
  const strike=move==='sweep'||move==='return'||move==='fracture'
  if(strike) {
    // Helan lifts the blade through the same angle on the bridge.
    const high=move==='fracture'
    const a=-.11+z*(high?1.16:1.25)
    const ex=mix(blade.ex,e.x-(high?126:31),z)
    const ey=mix(blade.ey,high?145:172,z)
    placeBlade(e,ex-reach*Math.cos(a),ey-reach*Math.sin(a),a)
    if(!high)e.lane=[g.end+27,e.x-19,37]
  }
  if(move==='cross' || move==='cage'){
    placeGun(e,mix(gun.x,e.x-137,z),mix(gun.y,74,z),mix(gun.angle,move==='cage'?0:-.5,z))
  }
  if(move==='volley') {
    const a=Math.atan2(gun.y-c.height,gun.x-c.mark)
    placeGun(e,gun.x,gun.y,mix(gun.angle,clamp(a,-1.1,0),z))
  }
}
function sweep(g,e,c,t) {
  const {blade,move}=c
  const slash=ease(t/.31)
  const back=move==='return' ? ease((t-1.07)/.53) : 0
  const extend=ease((t-.26)/.52)-back
  const x=mix(blade.x,e.x-159,slash)-205*extend
  const y=mix(blade.y,231,slash)-Math.sin(extend*Math.PI)*3
  placeBlade(e,x,y,mix(blade.angle,-.096,slash))
  e.sun.live=t>=.26 && (t<=.86 || t>=1.07 && t<1.62)
  if(t>.24&&!c.fired || back>0 && c.fired===1) {
    c.fired++
    play('slash')
    mechanicalSound('whip',back>0?-.6:.3)
  }
}
function fracture(g,e,c,t) {
  const b=g.sunBoards[0]
  const x=b.x+b.deck.w/2
  const strike=ease(t/.43)
  const {blade}=c
  placeBlade(e,mix(blade.x,x,strike),mix(blade.y,209,strike),mix(blade.angle,-.89,strike))
  e.sun.live=e.sun.blade.y>=b.y-8 && t<.61
  if(e.sun.blade.y>=b.y-2 && b.gone===null) {
    dislodge(g,b)
    mechanicalSound('ripHull',-.24)
    mechanicalSound('foot',-.25)
    g.burst(x,170,38,'#fffca0',64)
    g.shake=6
    battleMix(.38)
  }
  if(t>.73&&!c.fired) {
    c.fired++
    battleSection(e.info.bossMusic,1)
    battleMix(1)
  }
}
function lift(g,e,c,t) {
  const b=g.sunBoards[1]
  if(!b.gone){
    hoist(g,b,ease(t/1.76))
    if(t>=3.98) {
      dislodge(g,b)
      mechanicalSound('shear',.14)
      g.burst(b.deck.x+27,b.deck.y,12,'#ffec97')
    }
  }
  if(!c.fired && t>=4.71) {
    c.fired++
    mechanicalSound('snap',.52)
    g.burst(e.x-72,e.y-28,22,'#ffab57')
  }
  if(t>1.12 && t<4.38 && c.componentHp>0)e.component=[e.x-122,energyY]
}
function cross(g,e,c,live,t) {
  const cage=c.move==='cage'
  const {gun}=e.sun
  const left=g.end+8
  if(!live || t<.68) {
    let paths
    if(cage){
      const [x,y]=prismPosition(e,g.end,0)
      const [u,v]=prismPosition(e,g.end,1)
      paths=[[gun.x,gun.y,x,y,x,246],[...solarEye(e),u,v,u,246]]
      if(c.componentHp>0)e.component=[gun.x,gun.y+12]
      if(!c.componentHp && live)return
    }else{
      const u=ease(t/.68)
      paths=[[gun.x,gun.y,left,244-u*33],[...railPort(e),left,61+u*33]]
    }
    beams(g,e,paths,live)
  }
}
function well(g,e,c,live,t) {
  g.gravityWell={x:c.mark,power:live?61:22}
  const x=c.mark
  if(!live||t<.51)beams(g,e,[[...solarEye(e),...prismPosition(e,g.end,0),x,246]],live)
  if(live && t>.73 && c.fired===1){
    c.fired++
    g.burst(x,238,24,'#ff5cba',55)
    for(let i=-1;i<=1;i+=2)fire(g,e,x,234,x+i*143,214,168)
    play('heavy')
  }
}
function volley(g,e,c,t) {
  const {gun}=e.sun
  if(c.fired>=4 || t<.388*c.fired)return
  const gap=c.fired%2?3:1
  for(let j=0;j<=5;j++){
    if(j===gap || j===gap+1)continue
    const [x,y]=c.fired%2?solarEye(e):[gun.x,gun.y]
    fire(g,e,x,y,g.end+7,39+j*44,e.sun.charged?275:228)
  }
  c.fired++
  play('volley')
}
function retract(e,c,u) {
  const {blade,gun}=c
  const z=ease(u)
  placeBlade(e,mix(blade.x,e.x-117,z),mix(blade.y,e.y+83,z),mix(blade.angle,-.11,z))
  placeGun(e,mix(gun.x,e.x-104,z),mix(gun.y,e.y-56,z),mix(gun.angle,-.16,z))
  e.sun.open=c.linking?0:ease((u-.26)/.74)
}
const duration={sweep:1.13,return:1.83,fracture:1.05,lift:5.01,cross:.95,cage:1.1,volley:1.33,well:1.03}
export function stepSun(g,e,hero,dt) {
  const s=e.sun
  for(const b of g.sunBoards)b.lastY=b.deck.y
  looseSupplies(g)
  if(!e.combat)aim(g,e,hero)
  const c=e.combat,{move}=c
  const t=g.time-c.at,u=clamp(t/c.duration)
  e.coreHit=Math.max(0,e.coreHit-dt)
  e.flash=Math.max(0,e.flash-dt)
  e.beams=e.tell=e.component=null
  s.live=false
  s.torque=c.phase==='recovery'?0:c.phase==='settle'?1-u:c.phase==='attack'?1.68:1
  s.angle+=dt*s.torque*(s.charged ? .88 : .53)
  if(c.phase==='windup') {
    s.open=c.open*(1-ease(t/.32))
    coil(g,e,c,u)
    if(move==='cross'||move==='cage')cross(g,e,c,false,0)
    if(move==='well')well(g,e,c,false,0)
    coverFire(g,e,t)
    if(u>=1 && !g.pressureHits){
      phase(g,e,'attack',move,duration[move])
      Object.assign(e.combat,{mark:c.mark,height:c.height,componentHp:move==='lift'?6:move==='cage'?4:null})
      e.round++
    }
  }else if(c.phase==='attack'){
    if(move==='sweep'||move==='return')sweep(g,e,c,t)
    if(move==='fracture')fracture(g,e,c,t)
    if(move==='lift'){
      lift(g,e,c,t)
      // Leave the actual landing and the entire broken-coupler
      // reward clear. Either relay can be stopped by a timely break.
      if(c.componentHp>0 && (!c.cover || t>1.82 && c.cover.at<1))
        sight(e,hero,!c.cover,t)
    }
    if((move==='sweep'||move==='return') && !c.cover)sight(e,hero,true,.18)
    coverFire(g,e,t)
    if(move==='cross'||move==='cage')cross(g,e,c,true,t)
    if(move==='well')well(g,e,c,true,t)
    if(move==='volley')volley(g,e,c,t)
    if(u>=1 || move==='cage' && c.componentHp===0){
      phase(g,e,'settle',move,.52)
      e.combat.jammed=c.componentHp===0
      // A badly damaged wheel grabs replacement armour as it retracts
      // the blade. The lift keeps its full warning and boarding interval.
      e.combat.linking=move==='fracture' && e.hp<=e.info.hp*2
    }
  }else if(c.phase==='settle'){
    retract(e,c,u)
    if(c.linking && u>=1){
      aim(g,e,hero)
      return
    }
    if(u>=1){
      phase(g,e,'recovery',move,c.jammed?e.info.recovery+.85:s.charged?1.05:1.34)
      e.combat.jammed=c.jammed
      play('metalDoor')
    }
  }else if(c.phase==='recovery'){
    // Holding one firing position through an entire attack lets the
    // spindle close early. A broken node always gives its full window.
    if(t>=.55 && !c.jammed && !c.breached && e.firingSpot && g.time-e.firingSpot.since>1.58) {
      phase(g,e,'counter','counter',1.23)
      e.combat.mark=hero.x
      e.combat.height=hero.y-16
    }else if(u>=1)aim(g,e,hero)
  }else if(c.phase==='counter'){
    s.open=1-ease(t/.31)
    const a=s.gun
    // Retract the exposed port behind a shutter and sight the last firing
    // position. Once committed, this line never tracks a dodging player.
    const focused=e.firingSpot
    if(t<counterAim.repeatAt)beams(g,e,[[a.x,a.y,c.mark,c.height,c.mark,247]],t>counterAim.first)
    else if(!c.checked){
      c.checked=true
      if(focused && g.time-focused.since>=3.1 && Math.abs(focused.x-c.mark)<21){
        // Still firing at the burnt spot after the first beam. Rotate
        // the other aperture into that original mark, never a moving one.
        c.repeat=true
        c.duration=2.09
        c.fired=0
      }
    }
    if(c.repeat && t<1.99)beams(g,e,[[...railPort(e),c.mark,c.height,c.mark,247]],t>=counterAim.repeatAt+counterAim.repeat)
    if(t>=c.duration)aim(g,e,hero)
  }
}
