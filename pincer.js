import { mechanicalSound, play, battleMix, battleSection } from './audio.js'
import { hingedSpan, tiltSpan } from './hinge.js'
import { floor } from './sectors.js'

const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
const curve=x=>{const p=clamp(x);return p*p*(3-2*p)}
const mix=(a,b,u)=>a+(b-a)*u
const shearAt=.46
const trip=[-103,0,103]
export const shellY=e=>Math.min(165,e.y)
const moves=['charge','bubble','pressure']

export function moorCrab(g,state) {
  const e=state.target
  state.span=hingedSpan(g.room)
  e.x=g.end+414
  e.y=162
  e.lift=96
  e.coreHit=e.flash=0
  e.claws={high:{},low:{}}
  pose(e,state.span,0,0,0)
}

function phase(g,e,name,move,duration) {
  e.combat={phase:name,move,duration,at:g.time,x:e.x,y:e.y,fired:0}
  e.lane=e.beams=e.tell=null
}

export function pincerRest(g,e,extended) {
  const old=e.combat
  if(extended) {
    battleMix(1)
    if(g.challenge.span.cut!==undefined)battleSection(e.info.bossMusic,1)
    mechanicalSound('sluice',.19)
  }
  phase(g,e,'recovery',old?old.move:'vent',extended?4.5:e.info.recovery)
  const {grab,lunge,level,spit}=e.claws
  Object.assign(e.combat,{grab,lunge,level,spit})
  // Flooding an already open belly extends its window without skipping
  // the next attack in the cycle.
  if(!old || old.phase!=='recovery')e.round++
  e.flash=0
  e.claws.danger=false
}

function ready(g,e) {
  const span=g.challenge.span
  const cut=e.round>0 && span.cut===undefined
  const move=cut?'shear':moves[e.round%3]
  const hot=e.hp<=e.info.hp
  phase(g,e,'windup',move,cut?1.48:hot?1.05:1.22)
  const c=e.combat
  if(move==='pressure') {
    const aim=clamp(g.p.x-g.end,60,430)
    c.vents=trip.map(d=>g.end+clamp(aim+d,22,490))
    mechanicalSound('headwater',-.18)
  }
  if(move==='charge') {
    // The first sweep always teaches the low attack. Only aim upward at
    // someone planted on a deck after the cable has been severed.
    c.level=span.latched && g.p.ground && g.p.y<=205?g.p.y-21:220
  }
}

// Two distinct wrists close at different heights. Both drawing and contact
// read these points. The near claw grips the beam, the high blade cuts the line.
function pose(e,span,grab,lunge,close,level=e.y+23,spit=0) {
  const {high,low}=e.claws
  e.claws.grab=grab
  Object.assign(e.claws,{lunge,level,spit})
  const pin=span.x+span.length-13
  const tipX=span.x+(span.length-41)*Math.cos(span.angle)
  const tipY=span.y+(span.length-41)*Math.sin(span.angle)
  high.x=mix(e.x-34,pin+55,grab)
  high.y=mix(e.y-32,span.y-42,grab)
  high.angle=mix(.29,.06,grab)
  high.open=.23+grab*.38-.68*close
  // The near jaw closes on a point 41 pixels in from the tip. Rotate
  // the 55-pixel wrist offset with the bridge, not with the camera.
  const ca=Math.cos(span.angle),sa=Math.sin(span.angle)
  const tuck=span.cut===undefined?0:1
  low.x=mix(mix(e.x-68+53*Math.max(tuck,spit),e.arena.x0+88,lunge),tipX+55*ca-5*sa,grab)
  low.y=mix(level+spit*35,tipY+55*sa+5*ca,grab)
  low.angle=mix(-.1*(1-lunge)-.27*spit,span.angle,grab)
  low.open=.14-.127*lunge+grab*.3-.5*close
}

export function pincerContact(e,x,y,h) {
  const {danger,low}=e.claws
  return danger && x>low.x-76 && x<low.x+18 && Math.abs(y-low.y)<20+h
}

function launch(g,x,y,vx,vy,data) {
  g.shots.push({x,y,vx,vy,enemy:true,bossShot:true,...data})
}

export function pincerStep(g,e,dt) {
  const t=g.time,span=g.challenge.span
  if(!e.combat)ready(g,e)
  const c=e.combat,age=t-c.at,u=clamp(age/c.duration)
  const wind=c.phase==='windup'
  const hot=e.hp<=e.info.hp
  e.flash=Math.max(0,e.flash-dt)
  e.coreHit=Math.max(0,e.coreHit-dt)
  e.claws.danger=false
  if(span.cut!==undefined) {
    const v=(t-span.cut)/.82
    if(v<1.4) {
      const swing=v<1?v*v:1-.087*Math.sin(clamp((v-1)/.35)*Math.PI)
      tiltSpan(g,span,swing*.49)
    }
    if(v>=1 && !span.latched) {
      span.latched=true
      mechanicalSound('foot',.24)
      g.shake=2.25
    }
  }
  if(c.phase==='recovery') {
    const back=curve(age/.51)
    e.x=mix(c.x,g.end+414,back)
    e.y=mix(c.y,186,back)
    const held=c.grab*(1-curve((age-.29)/.59))
    pose(e,span,held,c.lunge*(1-back),held,mix(c.level,e.y+23,back),c.spit*(1-back))
    if(u===1)ready(g,e)
    return
  }
  if(c.move==='charge') {
    const thrust=wind?0:curve(u/.48)*(1-curve((u-.58)/.42))
    e.x=wind?mix(c.x,g.end+426,curve(u)):g.end+426-108*thrust
    e.y=wind?mix(c.y,159,curve(u)):159+6*Math.sin(u*Math.PI)
    const level=wind?mix(c.y+23,c.level,curve(u*2)):c.level
    pose(e,span,0,thrust,0,level)
    e.claws.danger=!wind && u>.035 && u<.91
    if(!wind && !c.fired) {
      c.fired++
      e.lane=null
      mechanicalSound('pass',-.55)
    }
  } else if(c.move==='shear') {
    const close=wind?0:curve((age-.19)/.27)
    e.y=wind?mix(c.y,154,curve(u)):154+9*curve((age-shearAt)/.75)
    pose(e,span,wind?curve(u):1,0,close)
    if(wind && !c.fired && age>.54){
      c.fired++
      mechanicalSound('tension',.2)
      battleMix(.61)
    }
    if(!wind && !c.fired && age>=shearAt){
      c.fired++
      span.cut=t
      battleMix(.29)
      mechanicalSound('shear',.22)
      g.shake=4
      const x=span.x+span.length-13
      g.burst(x,span.y-42,26,'#fff4c4',61)
      g.burst(x-28,span.y,12,'#86e4ff')
      const p=g.p
      if(p.x>=x-57 && p.x<=x+15 && p.y>span.y-36 && p.y<span.y+24)
        g.hurt(p,{source:e})
    }
    if(!wind && c.fired===1 && age>=shearAt+.35) {
      c.fired++
      battleSection(e.info.bossMusic,1)
      battleMix(1)
    }
  } else if(c.move==='bubble') {
    e.y=wind?mix(c.y,153,curve(u)):153-16*Math.sin(u*Math.PI)
    pose(e,span,0,0,0,e.y+23,wind?curve(u):1)
    if(!wind && c.fired<3 && u>=.04+c.fired*.31){
      launch(g,e.x-79,e.y+16,-93,34-c.fired*45,{bubble:true,hp:2,life:4.3,splitAt:hot?t+1.17:0})
      play('bubble')
      e.flash=.12
      c.fired++
    }
  } else {
    e.y=wind?mix(c.y,160,curve(u)):160+5*Math.sin(Math.PI*u)
    pose(e,span,0,0,0)
    if(!wind&&!c.fired){
      for(const x of c.vents) {
        // The visible crest rises and falls. A hit on the beam removes
        // that crest entirely, including the return through the same lane.
        launch(g,x,246,0,-506,{wait:.12,geyser:true,tide:true,gravity:660})
      }
      g.shake=3
      mechanicalSound('sluice',-.26)
      c.fired++
    }
  }
  if(u<1 || g.result)return
  if(!wind) return pincerRest(g,e,false)
  phase(g,e,'attack',c.move,c.move==='shear'?1.97:c.move==='charge'?1.92:2.16)
  e.combat.vents=c.vents
  if(c.move==='charge')e.combat.level=c.level
  if(c.move!=='pressure')play('rush')
}
