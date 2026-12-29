import { play, setMusic, rewindSound, stopRewind } from './audio.js'
import { createEnemy } from './enemies.js'
import { stepFeet, gunScale, footCycle } from './stride.js'
import { applyEnemyHit } from './combat.js'
import { restoreWeapon } from './weapons.js'
import { floor, supply } from './sectors.js'
import { formRanks, muster, openFire, siegeStep, siegeUnit, allClear } from './prison-siege.js'

const leg=6.1
const clamp=n=>Math.min(1,Math.max(0,n))
const ease=n=>{const u=clamp(n);return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*ease(t)
function phase(g,name){
  const s=g.watch
  if(name==='open'||name==='quiet'||name==='slip')s.history=null
  s.phase=name
  s.at=g.time
  s.cue=0
  g.until=g.time
}

export function enterWatch(g,retry,learned){
  const {room:r,p}=g
  const units=g.enemies.filter(e=>e.origin<r.x1)
  const guards=units.filter(e=>e.kind==='guard')
  const lamps=units.filter(e=>e.kind==='searchlight')
  // The player learned to cloak in the cell block. The watch post only recharges it.
  g.primeSkill()
  const center=r.x0+440
  const exit=r.platforms.find(s=>!s.ground && s.x>r.x0+800)
  // The pressure floor begins beyond the outer sentry's turnaround.
  // Both routes have a safe stretch at the far end of the last ice shelf.
  const plate={left:lamps[1].x+20,right:exit.x+exit.w-48}
  g.watch={guards,lamps,center,retry,plate,landingX:plate.right+24,landingY:exit.y,
    fromCam:g.camera,fromX:p.x,fromY:p.y,
    base:r.x0,bay:r.x0+108,aperture:0,walkways:0,wait:learned ? .8 : 1.2,held:true,used:false,fallen:[]}
  for(const [i,e] of guards.entries()){
    e.patrol=true
    e.face=i?-1:1
  }
  for(const lamp of lamps)lamp.angle=0
  p.dash=p.flash=p.angle=p.vy=p.jumps=0
  p.ground=true
  p.moving=false
  p.face=1
  g.shots=[]
  phase(g,'observe')
}

function patrol(s,clock,dt){
  // Walk the entire distance, pause to exchange a glance, turn only at the lamps.
  const age=clock%leg
  const side=Math.floor(clock/leg)%2?-1:1
  const d=age<1.85 ? 200-90*age : Math.max(-200,33.5-90*Math.max(0,age-2.7))
  for(const [i,e] of s.guards.entries()){
    if(!e.hp)continue
    const last=e.x
    e.face=i?-side:side
    e.x=s.center-e.face*d
    e.nod=age>1.85 && age<2.7 ? Math.sin((age-1.85)*Math.PI/.85):0
    stepFeet(e,Math.min(100*dt,Math.abs(last-e.x)),19)
  }
}
function walk(p,x){
  stepFeet(p,x-p.x,gunScale*footCycle)
  p.moving=Math.abs(x-p.x)>.001
  p.x=x
}
// Only the opening conversation lengthens the stop. Hold the same phase
// of the walk for both guards until the last line has finished.
const exchange=[
  [1.97,3.24,0,'听说七号逃出来了？'],
  [3.24,4.59,1,'怕什么，就她一个人。'],
  [4.59,5.41,0,'也是。']
]
const aside=[
  [.89,2.19,0,'刚才是不是有什么东西过去了？'],
  [2.19,2.85,1,'风吧。']
]
function speak(s,lines,t){
  s.dialogue=lines.find(([begin,end])=>t>=begin && t<end)
  if(s.dialogue){
    const [begin,,speaker]=s.dialogue
    s.guards[speaker].nod=Math.sin(Math.PI*clamp((t-begin)/.47))
  }
}
function observe(g,s,p,t,dt,press){
  if(s.retry && t>.22 && (press.has('j')||press.has('k')||press.has('confirm')))t=9
  walk(p,mix(s.fromX,s.base+52,t/.63))
  p.y=mix(s.fromY,floor,t/.56)
  p.crouch=t>.65 && t<7.58
  const resume=exchange.at(-1)[1]+.14
  const pan=ease((t-resume)/.64)
  const home=ease((t-6.88)/.81)
  const plateView=(s.plate.left+s.plate.right)/2-256
  const sentries=mix(s.fromCam,s.base,t/.86)+184*ease((t-.84)/1.08)
  g.camera=sentries+(plateView-sentries)*pan+(s.base-plateView)*home
  s.zoom=1+.42*(ease((t-1.61)/.84)-ease((t-5.39)/.6))
  patrol(s,t<resume?Math.min(t,1.85):Math.min(leg,2.7+t-resume),dt)
  speak(s,exchange,t)
  if(t>=9)ready(g,s)
}

function ready(g,s){
  const p=g.p
  phase(g,'patrol')
  p.crouch=p.moving=false
  p.safe=0
  s.started=g.time-leg
  s.history=[]
  s.sampleAt=g.time
  s.entry={hp:p.hp,power:p.power,timer:p.timer,score:g.score,time:g.time}
  play('ready')
}

// Store render data, not framebuffers or input callbacks. Replaying a pose must
// never call the simulation, emit another kill or touch the player's save.
function capture(g,s){
  const {history,...watch}=s
  const p={...g.p,captured:g.p.captured && {...g.p.captured}}
  const clone=e=>({...e})
  watch.guards=s.guards.map(clone)
  watch.lamps=s.lamps.map(clone)
  watch.fallen=s.fallen.map(f=>({...f,e:clone(f.e)}))
  for(const key of ['first','second','target','caller'])if(s[key])watch[key]=clone(s[key])
  const frame=Object.assign(Object.create(Object.getPrototypeOf(g)),g,{
    p,party:[p],watch,room:{...g.room,covers:g.room.covers.map(clone)},
    challenge:{...g.challenge},enemies:g.enemies.filter(e=>e.origin<g.room.x1).map(clone),
    shots:g.shots.map(clone),effects:g.effects.slice(),sparks:g.sparks.map(clone),blasts:g.blasts.slice()
  })
  // Preserve the opening and all subsequent action even after a long wait.
  // Thin only the oldest interval, keeping the most recent 12 seconds dense.
  if(history.length>=960)history.splice(0,480,...history.slice(0,480).filter((_,i)=>i%2===0))
  history.push(frame)
  s.sampleAt=g.time+1/40
}

export function watchClock(g,dt){
  const s=g.watch,r=s.rewind
  if(r){
    r.elapsed+=dt
    if(r.elapsed>=r.duration){
      stopRewind()
      restoreEntry(g,s)
      g.watch.slow=1.5
      g.stageMusic()
      play('synchronize')
    }else{
      rewindSound(r.elapsed,r.duration)
      const u=r.elapsed/r.duration
      // Ease into reverse, then brake into the first playable frame.
      const progress=u*.62+ease(u)*.38
      r.index=Math.round((s.history.length-1)*(1-progress))
    }
    return 0
  }
  if(s.history && g.time+1e-8>=s.sampleAt)capture(g,s)
  if(s.slow>0){
    s.slow=Math.max(0,s.slow-dt)
    return dt*(.5+.5*ease((1.5-s.slow)/1.5))
  }
  return dt
}

// The rewind keeps the campaign run, its checkpoint and permanent archive intact.
export function chooseSiege(g,stand){
  const s=g.watch
  if(!s.awaiting)return
  s.awaiting=false
  if(stand){
    s.cue=3
    s.history=null
    play('volley')
    return
  }
  capture(g,s)
  const span=g.time-s.entry.time
  const speed=Math.min(10,Math.max(5,span/2.6))
  s.rewind={index:s.history.length-1,elapsed:0,duration:Math.min(4.5,span/speed)}
}

function restoreEntry(g,s){
  const {room:r,p}=g
  g.gate=null
  r.covers=[]
  g.challenge.alarm=false
  g.enemies=r.enemies.map(e=>createEnemy(e.x,e.y,e.kind,g.info)).concat(g.enemies.filter(e=>e.origin>=r.x1))
  g.shake=0
  g.blasts=[]
  g.sparks=[]
  g.effects=[]
  g.time=s.entry.time
  g.score=s.entry.score
  g.camera=r.x0
  Object.assign(p,{x:r.x0+52,y:floor,hp:s.entry.hp,power:s.entry.power,timer:s.entry.timer,
    cool:0,recharge:0,stride:null,strikeUntil:0})
  restoreWeapon(p,g.snapshot)
  enterWatch(g,false,g.hooks.watchLearned)
  g.watch.zoom=1
  patrol(g.watch,leg,0)
  ready(g,g.watch)
  g.message('时光倒流  ·  重新选择路线',.92)
}
function alarm(g,s){
  g.challenge.alarm=true
  s.target=null
  for(const e of s.guards){
    e.patrol=false
    e.origin=e.x
    e.cool=.92
  }
  phase(g,'alert')
  play('doorAlarm')
  g.message('警报！  ·  警卫开始搜查',1.35)
}

export function watchHit(g,enemy,silent){
  const s=g.watch
  if(silent || !s.guards.includes(enemy) && !s.lamps.includes(enemy))return
  if(s.phase==='patrol')alarm(g,s)
  if(!enemy.hp && s.guards.includes(enemy) && s.phase==='alert')s.flare=true
}

function silentHit(g,e){
  applyEnemyHit(g,e,{kind:'environment',owner:g.p,damage:e.hp,x:e.x,y:e.y,silent:true})
  g.watch.fallen.push({e,at:g.time})
  g.enemies=g.enemies.filter(unit=>unit!==e)
  play('slash')
  play('latch',.24)
}

function startCut(g,s){
  g.p.cooldown=0
  s.first=s.target
  s.second=s.guards.find(e=>e!==s.first)
  s.target=null
  s.fromX=g.p.x
  s.dir=Math.sign(s.second.x-s.first.x)||1
  // At the instant of crossing, give the second soldier room to recoil.
  s.recoil=s.second.x
  g.p.face=s.dir
  g.p.crouch=g.p.moving=false
  g.p.dash=g.p.flash=0
  g.shots=[]
  g.skillCutIn=null
  phase(g,'cut')
}
function blade(g,s,p,t,press){
  const dir=s.dir
  if(s.phase==='cut'){
    s.zoom=1+.5*ease(t/.5)
    p.x=mix(s.fromX,s.first.x-dir*13,t/.27)
    s.second.x=mix(s.recoil,s.first.x+dir*Math.max(52,Math.abs(s.recoil-s.first.x)),t/.58)
    if(t>=.32 && s.first.hp)silentHit(g,s.first)
    if(t>=.48)s.second.face=-dir
    if(t>=.87){phase(g,'follow');play('redWarn')}
  }else if(s.phase==='follow'){
    if(t>s.wait+1e-8)signal(g,s)
    else if(press.has('j')){
      phase(g,'cross')
      g.emit('watchPrompt',{})
      s.fromX=p.x
      play('dash')
    }
  }else if(s.phase==='cross'){
    p.x=mix(s.fromX,s.second.x-dir*15,t/.30)
    if(t>=.32 && s.second.hp)silentHit(g,s.second)
    if(t>=.66){
      p.face=1
      s.angle=s.lamps[1].angle;phase(g,'jump')
      play('redWarn')
    }
  }else if(s.phase==='jump'){
    if(t>.8+1e-8)signal(g,s)
    else if(press.has('k')){
      s.fromX=p.x
      s.fromCam=g.camera
      s.sweepAngle=s.lamps[1].angle
      phase(g,'leap')
      play('jump')
    }
  }else if(s.phase==='leap'){
    const u=clamp(t/1.16)
    p.ground=u===1
    p.x=mix(s.fromX,s.landingX,u)
    p.y=floor+(s.landingY-floor)*u-4*u*(1-u)*82
    p.crouch=u===1
    s.zoom=1+.5*(1-ease(u))
    g.camera=mix(s.fromCam,s.landingX-185,u)
    if(u===1){
      p.cooldown=0
      phase(g,'quiet')
      play('stomp')
      g.emit('undetected',{})
    }
  }
  if(['cut','follow','cross','jump'].includes(s.phase)){
    const focus=(p.x+s.second.x)/2
    g.camera=mix(g.camera,focus-256,.18)
  }
}

function signal(g,s){
  s.flare=false
  s.caller=s.pressX ? null : s.guards.find(e=>e.hp>0)
  s.flareX=s.pressX || (s.caller?s.caller.x+8:s.lamps[1].x)
  s.signalCam=s.caller ? Math.max(s.base,Math.min(s.base+544,s.flareX-303)) : g.camera
  g.challenge.alarm=true
  const p=g.p
  s.fromCam=g.camera
  s.fromX=p.x
  s.fromY=p.y
  // The rear gate is built between the ice shelves at local x 507 and 659.
  // Frame the same door for a shot at the entrance or a missed jump at the lamps.
  s.left=s.bay
  s.startZoom=s.zoom
  p.dash=p.flash=p.jumps=p.vy=p.angle=0
  p.face=1
  p.crouch=p.moving=false
  g.shots=[]
  g.skillCutIn=null
  if(s.caller){
    s.caller.face=1
    s.caller.locked=false
    s.caller.frozenUntil=0
    s.caller.nod=0
  }
  phase(g,'signal')
  play('redWarn')
  if(s.caller)play('lob',.45)
  else play('doorAlarm',.15)
  play('doorAlarm',.83)
  play('metalDoor',1.12)
}
export function watchRobot(e,g,dt){
  if(e.patrol || e.kind==='searchlight')return true
  return e.role && siegeUnit(g,e,dt)
}
function rally(g,s,p,t,dt){
  const l=s.left
  s.zoom=mix(s.startZoom,1,t/.48)
  g.camera=mix(mix(s.fromCam,s.signalCam,t/.42),l,(t-.97)/.97)
  p.y=mix(s.fromY,floor,t/.7)
  p.ground=p.y===floor
  s.aperture=clamp((t-1.12)/.76)
  s.walkways=ease((t-1.96)/1.07)
  if(t>7.22 && !s.awaiting){
    for(const lamp of s.lamps)lamp.y=mix(lamp.base,-24,(t-7.22)/.64)
  }
  const runBack=s.fromX>l+60
  p.face=runBack && t<2.04?-1:1
  walk(p,mix(s.fromX,l+46,(t-.35)/1.69)+35*ease((t-4.06)/.72))
  if(s.pressX && !g.gate){
    // Both sentries converge on the open barracks when the circuit trips.
    g.camera=Math.min(g.camera,p.x-62)
    for(const [i,e] of s.guards.entries()){
      if(!e.hp)continue
      if(t<=.42){e.face=1;e.stride=null;continue}
      const x=e.x
      // Separate entrances on either side of the opening, then recede inside.
      e.x=mix(e.rallyFrom,l+475+(i===s.leftSentry?-22:22),(t-.42)/1.23)
      e.barracksDepth=ease((t-1.6)/.35)
      e.face=Math.sign(e.x-x)||e.face
      e.nod=0
      stepFeet(e,Math.abs(e.x-x),19)
    }
  }else if(s.caller && t>.88 && !g.gate){
    s.caller.x+=dt*235
    stepFeet(s.caller,235*dt,19)
  }
  if(t>=1.96 && !g.gate)formRanks(g)
  if(g.gate)muster(g,dt)
  if(t>=4.84 && s.cue===0){
    setMusic(null)
    s.cue=1
  }
  if(t>=6.42 && s.cue===1){
    for(const e of g.gate.alive)if(e.kind==='shield')e.face=1
    s.cue=2
  }
  if(t>=7.22 && s.cue===2){
    s.awaiting=true
    return
  }
  if(t>=7.94){
    openFire(g)
    phase(g,'fight')
    g.stageMusic()
  }
}
function finale(g,s,won){
  phase(g,won?'won':'down')
  g.shots=[]
  g.p.moving=false
  g.p.flash=0
  g.p.face=1
  g.p.cooldown=0
  g.p.dash=0
  s.fromY=g.p.y
  g.emit('siegeEnded',{won})
  setMusic(null)
  if(won)play('latch',.45)
  else {
    g.delay=4.1
    for(const e of g.gate.alive){
      e.face=Math.sign(g.p.x-e.x)||-1
      e.stride=null
      if(e.tumble || e.role==='rush' && e.run && !e.landedRush || e.role==='pilot' && !e.loose){
        e.landFrom=e.y
        e.loose=true
        e.tumble=0
      }
    }
  }
}
export function resolveWatch(g){
  const s=g.watch
  if(g.result && s.phase!=='fight')return
  if(s.flare)signal(g,s)
  if(s.phase==='fight'){
    if(g.result==='lost')finale(g,s,false)
    else if(allClear(g))finale(g,s,true)
  }
}
function finishScene(g,s){
  phase(g,'open')
  s.held=true
  g.p.crouch=false
  g.p.ground=true
  g.p.vy=g.p.jumps=0
  g.stageMusic()
}
function light(g,s,t){
  for(const [i,e] of s.lamps.entries()){
    if(!e.hp)continue
    const dx=g.p.x-e.x
    const base=Math.sin(g.time*1.54+e.origin)*.59
    if(s.phase==='jump' && i===1)e.angle=mix(s.angle,Math.atan(dx/148),t/.8)
    else if(s.phase==='leap' && i===1)e.angle=mix(s.sweepAngle,.58,t/.94)
    else if(g.challenge.alarm)e.angle=Math.atan(dx/148)
    else e.angle=base
  }
}

export function stepWatch(g,dt,keys,press){
  const s=g.watch,p=g.p,t=g.time-s.at
  light(g,s,t)
  switch(s.phase){
    case 'observe': observe(g,s,p,t,dt,press);return true
    case 'patrol': {
      patrol(s,g.time-s.started,dt)
      if(s.target && press.has('e') && p.hidden){startCut(g,s);return true}
      if(!p.hidden && !p.ready && p.x<s.base+165)g.primeSkill()
      break
    }
    case 'cut': case 'follow': case 'cross': case 'jump': case 'leap':
      blade(g,s,p,t,press);return true
    case 'quiet':
      if(t>=1.12)finishScene(g,s)
      return true
    case 'signal': rally(g,s,p,t,dt);return true
    case 'fight':
      if(siegeStep(g,dt)){
        if(g.result)resolveWatch(g)
        return true
      }
      break
    case 'down':
      p.y=mix(s.fromY,floor,t/.31)
      for(const e of g.gate.alive){
        if(e.landFrom!==undefined)e.y=mix(e.landFrom,e.deck-14,t/.28)
        // Only free ground troops can close in. The catwalk ends above a gap.
        if(e.deck<floor || e.role==='push' ||
          s.battle.number===4 && !e.reserve && !e.loose && !e.captain)continue
        const dx=p.x-e.x
        const move=Math.sign(dx)*Math.min(68*dt,Math.max(0,Math.abs(dx)-45-e.origin%57))
        e.x+=move
        stepFeet(e,Math.abs(move),19)
      }
      return false
    case 'won':
      s.walkways=1-ease((t-2.9)/.9)
      p.y=mix(s.fromY,floor,t/.38)
      if(t>=3.8){
        p.y=floor
        g.gate=null
        g.platforms=s.ledges
        g.room.platforms=s.roomLedges
        for(const e of s.lamps)if(e.hp){
          e.y=e.base
          g.enemies.push(e)
        }
        s.breached=true
        s.battle=null
        g.room.covers=[]
        g.items.push(supply(Math.min(s.left+480,p.x+52),'H'))
        finishScene(g,s)
        play('metalDoor')
      }
      return true
    case 'slip':
      g.camera=mix(s.fromCam,s.center-256,ease(t/.8)-ease((t-2.85)/.69))
      for(const [i,e] of s.guards.entries()){
        const last=e.x
        e.x=mix(s.lookFrom[i],s.center-e.face*33.5,t/.83)
        e.nod=0
        stepFeet(e,Math.abs(e.x-last),19)
      }
      speak(s,aside,t)
      if(t>=3.55){
        s.started=g.time-(s.guards[0].face===1?0:leg)-2.7
        g.emit('undetected',{})
        finishScene(g,s)
      }
      return true
    case 'open':
      if(s.lookFrom)patrol(s,g.time-s.started,dt)
      break
  }
  if(s.held && (!keys.has('j') || press.has('j')))s.held=false
  return false
}

// Check actual positions after movement. Fire can alert both sentries in the same step.
export function surveySight(g){
  const s=g.watch,p=g.p
  if(s.phase!=='patrol' && s.phase!=='alert')return
  // A cloak fools the lamps, but a boot still depresses a switch. Airborne
  // crossings and all of the raised walkways remain physically clear.
  if(p.y>=floor && p.x>=s.plate.left && p.x<=s.plate.right){
    s.pressX=p.x
    s.target=null
    s.leftSentry=s.guards[0].x<=s.guards[1].x?0:1
    for(const e of s.guards)e.rallyFrom=e.x
    s.flare=true
    return
  }
  if(s.phase!=='patrol')return
  const [a,b]=s.guards
  s.target=null
  if(p.hidden){
    s.used=true
    const near=Math.abs(p.x-a.x)<=Math.abs(p.x-b.x)?a:b
    if(p.ground && p.y===floor && Math.abs(a.x-b.x)<=99 && Math.abs(p.x-near.x)<=41)s.target=near
  }else{
    const lit=s.lamps.some(e=>e.hp && p.y>e.y && Math.abs(p.x-e.x-(p.y-e.y-14)*Math.tan(e.angle))<8+(p.y-e.y)*.19)
    const seen=s.guards.some(e=>p.y>e.y-23 && (p.x-e.x)*e.face>=-10 && (p.x-e.x)*e.face<82)
    if(lit||seen){alarm(g,s);return}
  }
  if(p.x>s.plate.right && (p.ground || p.x>=g.room.x1)){
    // A long jump can carry Lin into the next room without touching the
    // last shelf. Credit the crossing before enterRoom clears the watch.
    if(s.used || s.shots || !p.ground){
      if(!s.used && !s.shots)g.emit('undetected',{})
      phase(g,'open')
    }else{
      s.fromCam=g.camera
      g.shots=[]
      p.moving=false
      a.face=a.x<=b.x?1:-1
      b.face=-a.face
      s.lookFrom=s.guards.map(e=>e.x)
      phase(g,'slip')
    }
  }
}
