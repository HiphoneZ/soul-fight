import { createEnemy } from './enemies.js'
import { play, battleMix } from './audio.js'
import { stepFeet, footCycle, gunScale } from './stride.js'
import { floor, supply } from './sectors.js'
import { clamp01, ease, mix, createMachine, stepMachine, cartCooldown } from './siege-machines.js'

// All distances here are local to the closed gate. An occupied seat counts
// as one pending combatant until the same pilot is ejected onto the deck.
const ground=floor, deck=176, high=124
export const walkways=[[12,deck,131],[178,high,88],[308,deck,204]]
const formation=[
  // Post, local x, foot y (optional). Order also determines the entry group.
  [['shield',177],['shield',233],['low',272],['rifle',318],['low',365],['rifle',410],
   ['rush',351],['rush',399],['rifle',344,deck],['rifle',439,deck]],
  [['push',414],['push',452],['shield',199],['shield',283],['rifle',349,deck],
   ['rifle',426,deck],['cryo',360],['cryo',438],['lobber',385],['lobber',466]],
  [['rigger',317,deck],['rigger',451,deck],['shield',184],['shield',289],['drone',209,99],
   ['drone',388,97],['sniper',337,deck],['sniper',451,deck],['pilot',346]],
  [['captain',189],['aim',369,deck],['brace',277],['brace',404],['load',319],['load',445],['brake',470]]
]
// Each reserve leaves the right-hand passage in person. Choose an open
// firing position on one of the two continuous lanes, not a stack of bodies.
const reinforcement=[
  [1.18,2.85,4.89],
  [.45,1.48,2.56,3.66,4.85,6.07],
  [.55,1.73,3.16,4.42,5.7,7.14,8.6,9.98,11.27],
  [.12,.73,1.54,2.46,3.41,4.39,5.36,6.28,7.29,8.6,9.84,11.12,
    12.53,14.02,15.68,17.34,19.23,21.05,22.9,25.1,27.24,29.35,31.06]
]
const highPosts=[327,369,413,459]
const gunDeck=[456,411,364]
const lowPosts=[207,254,304,350,395,444,479,155]
export const orders=formation.map((crew,i)=>[
  ...crew,...reinforcement[i].map((at,j)=>['reserve',0,j%2?ground:deck,at])
])

// Each rank reloads while the next one fires. The warning is part of the
// cooldown and survives the transition from marching to standing.
const rankPeriod=3.14, escortPeriod=2.42, aimTime=.4
const fireDrill=[
  {rounds:5,interval:.109,relief:2.95},
  {rounds:6,interval:.09,relief:2.05},
  {rounds:5,interval:.096,relief:2.2},
  {rounds:9,interval:.074,relief:1.46}
]
const uniforms={shield:'shield',cryo:'cryo',sniper:'sniper',drone:'drone',lobber:'lobber'}

function recruit(g,w,slot,post=orders[w.number-1][slot]){
  const s=g.watch
  const [role,x,y=ground]=post
  const e=createEnemy(w.left+x, y-14, uniforms[role]||'guard',g.info)
  Object.assign(e,{role,slot,deck:y,post:x-373,gateUnit:true,cool:.94+(slot%4)*.27})
  e.reserve=role==='reserve'
  if(e.reserve || w.number===1 && role==='rifle')e.cool=aimTime+.06*(slot%3)
  if(role==='drone')e.cool=slot%2 ? .4 : .21
  if(role==='captain'){
    e.captain=true
    e.hp=e.max=12
  }
  if(role==='low'){e.y=e.base=y-10;e.h=10}
  e.x=w.left+(role==='captain'?429:502)
  e.arrival=true
  e.entryTime=g.time
  w.crew.push(e)
  s.pending.splice(s.pending.indexOf(slot),1)
  g.enemies.push(e)
  g.gate.alive.add(e)
  play('stomp')
  return e
}
function send(g,w,slots){
  for(const i of slots)if(g.watch.pending.includes(i))recruit(g,w,i)
}
function march(e,dt,speed=112){
  const distance=Math.min(e.x-e.origin,dt*speed)
  e.x-=distance
  stepFeet(e,distance,19)
  if(e.x<=e.origin){
    e.arrival=false
    e.stride=null
  }
}
function setWave(g,number){
  const s=g.watch
  g.gate.next=number
  s.pending=orders[number-1].map((_,i)=>i)
  const w=s.battle={
    number,left:s.left,crew:[],t:0,nextReinforcement:0,intro:number!==1,started:g.time,fromX:g.p.x,fromY:g.p.y,
    length:[0,0,2.55,2.77,5][number],machine:createMachine(number),calls:0
  }
  if(number===3)g.items.push(supply(w.left+140,'H'))
  return w
}

export function formRanks(g){
  const s=g.watch,left=s.left
  g.gate={left,right:left+512,cameraLimit:left,enemyLeft:left+11,engaged:true,
    trigger:left,waves:orders,next:0,alive:new Set()}
  g.room.covers=[113,218].map(x=>({x:left+x,y:floor,hp:5,hitAt:-1}))
  g.enemies=g.enemies.filter(e=>!s.guards.includes(e))
  setWave(g,1)
  play('deckSlam')
}
export function muster(g,dt){
  const w=g.watch.battle
  w.t=g.time-w.started
  if(w.crew.length<6 && w.t>=w.crew.length*.3)recruit(g,w,w.crew.length)
  for(const e of w.crew)if(e.arrival)march(e,dt,143)
}

export function openFire(g){
  const s=g.watch,w=s.battle
  // Catwalks unfold with the lockdown. The two possible alarm positions
  // have different terrain underneath, so restore the exact platforms on exit.
  g.enemies=g.enemies.filter(e=>!s.lamps.includes(e))
  s.ledges=g.platforms
  s.roomLedges=g.room.platforms
  g.platforms=g.platforms.filter(a=>a.ground||!g.room.platforms.includes(a))
  for(const [x,y,width] of walkways)g.platforms.push({x:s.left+x,y,w:width})
  g.room.platforms=g.room.platforms.filter(a=>a.ground).concat(g.platforms.slice(-walkways.length))
  w.started=g.time
  w.t=0
  for(const e of w.crew){
    e.face=-1
    e.cool=(e.role==='low' ? .62 : 1.17)+(e.slot>=4 ? .21 : 0)
  }
  s.held=true
}

function changeWave(g){
  const p=g.p
  g.shots=[]
  p.moving=p.crouch=false
  p.face=1
  p.dash=p.vy=p.angle=p.jumps=p.flash=0
  g.skillCutIn=null
  setWave(g,g.gate.next+1)
  g.until=g.time
  play('latch')
}

// Act out the repositioning. No warp, no movement, damage or firing input
// during the brief deployment, and no active cooldown is spent by the film.
function arrive(g,w,dt){
  const pace=g.watch.retry?1.22:1
  const p=g.p,t=(g.time-w.started)*pace
  dt*=pace
  w.t=t
  const home=w.left+Math.max(43,Math.min(149,w.fromX-w.left))
  const start=p.x
  p.x=mix(w.fromX,home,t/1.18)
  p.y=mix(w.fromY,floor,t/.68)
  p.ground=p.y===floor
  p.moving=Math.abs(p.x-start)>.001
  stepFeet(p,start-p.x,gunScale*footCycle)
  if(w.number===2){
    if(!w.calls){play('tireSkid',.42);play('rivet',.94);w.calls++}
    if(t>=1.04 && w.calls===1){play('cable');play('deckSlam',.87);w.calls++}
    const m=w.machine
    m.x=mix(558,506,t/.51)+7*ease((t-.63)/.17)-163*ease((t-1.03)/1.04)
    m.y=mix(206,226,(t-1.91)/.52)
    for(let i=0;i<2;i++){
      if(t>=.38+i*.22)send(g,w,[i])
      const e=w.crew.find(member=>member.slot===i)
      if(e){
        const x=w.left+m.x+47+i*36
        stepFeet(e,e.x-x,19)
        e.x=x
        e.arrival=false
      }
    }
    for(let i=2;i<4;i++)if(t>=.22+(i-2)*.39)send(g,w,[i])
    for(const e of w.crew)if(e.arrival)march(e,dt,160)
  }else if(w.number===3){
    if(!w.calls){battleMix(.72);play('craneStrain');play('chainRattle',.5);w.calls++}
    if(w.calls===1 && t>=1.43){play('rivet');play('cable',.23);w.calls++}
    if(w.calls===2 && t>=2.28){
      play('deckSlam')
      play('hammerHit',.09)
      g.shake=4
      w.calls++
    }
    if(t>=2.28)p.x-=mix(0,15,(t-2.28)/.38)
    for(let i=0;i<4;i++)if(t>=i*.21)send(g,w,[i])
    for(const e of w.crew)if(e.arrival)march(e,dt,159)
  }else if(w.number===4){
    if(t>.18 && w.calls===0){
      w.calls++
      battleMix(.54)
      play('hammerHit')
      play('hammerHit',.36)
      play('deckSlam',.72)
      play('gateTear',.76)
    }
    if(t>=1.15 && w.calls===1){w.calls++;play('tireBurst');play('duneBrake',.39);play('cable',.72)}
    if(t>=2.1 && w.calls===2){w.calls++;play('hatch');play('latch',.84);play('rivet',1.22)}
    if(t>=3.15 && w.calls===3){w.calls++;battleMix(.27)}
    if(t>=4.32 && w.calls===4){w.calls++;battleMix(.04)}
    // March the crew to their working positions while the barrel turns broadside.
    for(let i=0;i<7;i++)if(t>=(i===0?1.48:2.27+i*.18))send(g,w,[i])
    // The door, the foreshortened muzzle and the side-view barrel share one
    // world-space origin. Zoom the whole shot about the right jamb.
    g.watch.zoom=1+1.12*(ease((t-.38)/.91)-ease((t-1.57)/1.15))
    for(const e of w.crew)if(e.arrival)march(e,dt,171)
  }
  if(t<w.length)return true
  battleMix(1)
  w.intro=false
  w.started=g.time
  w.t=0
  p.moving=false
  for(const e of w.crew)e.stride=null
  return true
}

function finishGroup(g,w){
  if(!w.exitAt){
    w.exitAt=w.t
    g.shots=[]
    g.p.flash=0
    g.p.moving=false
    g.until=g.time
    play('rivet')
  }
  const t=w.t-w.exitAt
  if(t>(g.watch.retry?1.14:1.28))changeWave(g)
  return true
}

function reservePost(w,y){
  const posts=y===ground ? lowPosts : w.number===4 ? gunDeck : highPosts
  return posts.find(x=>w.crew.every(e=>{
    if(!e.hp || e.deck!==y)return true
    const at=e.arrival?e.origin:e.x
    return Math.abs(at-(w.left+x))>=32
  }))
}

function reinforce(g,w){
  const start=formation[w.number-1].length
  const slot=g.watch.pending.find(i=>i>=start)
  if(slot===undefined || w.t<w.nextReinforcement)return
  const [,,lane,at]=orders[w.number-1][slot]
  const depleted=!g.gate.alive.size || w.machine?.mode==='gone' || w.machine?.mode==='wreck'
  if(!depleted && w.t<at)return
  let y=lane,x=reservePost(w,y)
  if(x===undefined){
    y=lane===ground?deck:ground
    x=reservePost(w,y)
  }
  if(x===undefined)return
  recruit(g,w,slot,['reserve',x,y])
  w.nextReinforcement=w.t+.49
}

function deploy(g,w){
  const m=w.machine,t=w.t
  if(w.number===1){
    for(let i=6;i<10;i++){
      const start=i<8 ? 1.56 : 2.54
      if(t>=start+(i%2)*.85 || !g.gate.alive.size)send(g,w,[i])
    }
  }else if(w.number===2){
    for(let i=4;i<8;i++)if(t>.18+(i-4)*.29 || m.mode==='off')send(g,w,[i])
    if(m.cycle || m.mode==='off')send(g,w,[8,9])
  }else if(w.number===3){
    const escaping=m.mode==='eject'||m.mode==='wreck'
    // Drones come in behind the descending fist. Snipers march in
    // as the arm lifts, ready to lock on after the sweep.
    if(m.mode==='drop' || m.punches || escaping)send(g,w,[4,5])
    if(m.mode==='lift'||m.swings||escaping)send(g,w,[6,7])
    if(escaping && g.watch.pending.includes(8)){
      const e=recruit(g,w,8)
      e.arrival=false
      e.x=w.left+m.x
      e.y=129
      e.arrives=g.time+.9
    }
    const pilot=w.crew.find(e=>e.role==='pilot')
    if(pilot && !pilot.loose){
      const u=clamp01((w.t-m.ejected)/.9)
      pilot.x=w.left+mix(m.x,242,u)
      pilot.y=mix(129,ground-14,u)-39*Math.sin(Math.PI*u)
      pilot.face=1
      if(u===1){pilot.loose=true;pilot.cool=1.25}
    }
  }
}

// The leaves open into pockets in the fixed rear wall. Start each
// deployment from the actual position left by the previous group.
function gateLeaves(s,w,dt){
  const m=w.machine
  let open
  if(w.exitAt)open=w.number<3 && w.t-w.exitAt>.48
  else if(w.number===4)open=false
  else if(w.number===3)open=w.intro || s.pending.some(i=>i!==8) || m.mode==='aim' && m.punches<2
  else open=w.intro || s.pending.length>0
  if(!w.exitAt && w.number!==4 && w.crew.some(e=>e.hp && e.arrival))open=true
  const previous=s.aperture
  if(open && previous===0)play('metalDoor')
  if(!open && previous===1)play('latch')
  s.aperture=clamp01(previous+(open?dt:-dt)/.62)
}

export function siegeStep(g,dt){
  const s=g.watch,w=s.battle
  gateLeaves(s,w,dt)
  if(w.intro)return arrive(g,w,dt)
  w.t=g.time-w.started
  if(w.number!==4 && !s.pending.length && !g.gate.alive.size)return finishGroup(g,w)
  stepMachine(g,w,dt)
  if(s.pending.length || w.number===3 && w.machine.mode==='eject')deploy(g,w)
  if(s.pending.length)reinforce(g,w)
  return g.result==='lost'
}
export function allClear(g){
  const w=g.watch.battle
  return w.number===4 && !g.watch.pending.length && !g.gate.alive.size && w.machine.mode==='gone'
}

function pistol(g,e,dt,target=g.p){
  e.face=Math.sign(target.x-e.x)||e.face
  if(g.p.hidden){e.cool=Math.max(.43,e.cool);return false}
  e.cool-=dt
  if(e.cool>0)return false
  const x=e.x+e.face*14,y=e.y-6
  const a=Math.atan2(target.y-16-y,target.x-x)
  const spread=e.captain?[-.19,0,.19]:[0]
  const speed=e.captain?202:172
  for(const angle of spread)g.shots.push({enemy:true,x,y,vx:speed*Math.cos(a+angle),vy:speed*Math.sin(a+angle)})
  e.round++
  e.cool=e.captain ? 1.15 : e.round%2 ? .145 : .92
  e.recoilUntil=g.time+.12
  play(e.captain?'volley':'shoot')
  return true
}

// During a mechanical pause the crew aims at the last visible position.
// Each shooter fires once per pause. Going invisible cancels that shot.
function coverShot(g,w,e,dt){
  const m=w.machine
  // During reload, the spotter takes over only when the captain is down.
  const canAim=e.role==='rigger' ? m.mode==='stuck' && w.t-m.at>=.52+e.slot*.36
    : m.number && (m.mode==='load' || m.mode==='track')
  if(!canAim){
    e.burstTarget=null
    return
  }
  if(e.lastBurst!==m.at){
    e.lastBurst=m.at
    e.burstTarget={x:g.p.x,y:g.p.y}
    e.cool=.36
  }
  if(g.p.hidden)e.burstTarget=null
  if(e.burstTarget && pistol(g,e,dt,e.burstTarget))e.burstTarget=null
}

function stopBurst(e){
  e.rack=0
  e.sight=null
}

function volley(g,w,e,dt){
  // A cloak loses the target. Keep suppressing the last known lane.
  // A burst already in flight never steers towards the hidden player.
  e.cool-=dt
  if(!e.sight && !g.p.hidden)e.face=g.p.x<e.x?-1:1
  if(e.cool>aimTime)return
  if(!e.sight)e.sight=g.p.hidden ? {lane:true} : {x:g.p.x,y:g.p.y-18}
  if(e.cool>0)return
  const x=e.x+e.face*17,y=e.y+(e.role==='low'?5:-5)
  const {rounds:size,interval,relief}=fireDrill[w.number-1]
  if(!e.rack){
    // Commit to the last visible position once. Moving or cloaking after
    // that leaves the remainder of this burst on its original bearing.
    e.rack=size
    const aimed=e.reserve || (w.number===1 ? e.deck<ground : e.role==='rifle')
    e.bearing=aimed && !e.sight.lane ? Math.atan2(e.sight.y-y,e.sight.x-x) : e.face>0?0:Math.PI
    e.round++
  }
  const speed=163+17*w.number
  const lane=w.number===4 && (w.machine.mode==='lock' || w.machine.mode==='blast')
  const bearing=lane ? (e.face>0?0:Math.PI) : e.bearing
  const a=bearing+(lane || e.deck===ground&&!e.reserve ? 0 : .016*(e.rack-(size+1)/2))
  g.shots.push({enemy:true,tracer:true,x,y,vx:speed*Math.cos(a),vy:speed*Math.sin(a)})
  if(e.rack===size || e.rack===2)play('shoot')
  e.recoilUntil=g.time+.075
  e.cool=interval
  if(!--e.rack){
    e.sight=null
    const cycle=e.reserve ? relief : (w.number===1 ? rankPeriod : escortPeriod)
    e.cool=cycle-(size-1)*interval
  }
}

function supportFire(g,w,e,dt){
  const m=w.machine
  // Allow the primary weapon's safe lane to clear before it fires.
  if(w.number===2 && (m.mode==='raise' || m.mode==='fire' && m.high) ||
    w.number===3 && (m.mode==='drop' || m.mode==='lift' || m.mode==='sweep' && w.t-m.at<1.04) ||
    w.number===4 && (m.mode==='rupture' ||
      (m.mode==='lock'||m.mode==='blast') && (e.deck===deck)!==m.high)){
    stopBurst(e)
    const delay=w.number===3 ? .44+.18*(e.slot%5) : .42+.07*(e.slot%3)
    e.cool=Math.max(delay,e.cool)
    return
  }
  volley(g,w,e,dt)
}

function charge(g,w,e,dt){
  if(!e.run){
    const target=g.p.hidden?68:g.p.x-w.left
    e.run={x:e.x,to:w.left+Math.max(27,Math.min(479,target+(e.slot===6?-16:28))),t:0}
    play('rush')
  }
  const r=e.run
  r.t+=dt
  const u=clamp01(r.t/.94)
  const old=e.x
  e.x=r.x+(r.to-r.x)*u
  e.face=Math.sign(r.to-r.x)||-1
  e.y=e.base-58*Math.sin(Math.PI*u)
  stepFeet(e,Math.abs(old-e.x),19)
  if(!r.struck && Math.abs(g.p.x-e.x)<17 && Math.abs(g.p.y-16-e.y)<22){
    r.struck=true
    g.hurt(g.p,{source:e})
  }
  if(u>=1){
    e.origin=e.x
    e.stride=null
    e.cool=aimTime+.04
    e.landedRush=true
  }
}

function lob(g,e,dt){
  if(g.p.hidden)return
  e.cool-=dt
  if(e.cool>0)return
  e.cool=escortPeriod
  e.face=g.p.x<e.x?-1:1
  const x=e.x+e.face*19,y=e.y-16,flight=1.03,gravity=365
  const dropX=g.p.x,dropY=g.p.y<200?176:ground
  g.shots.push({enemy:true,x,y,dropX,dropY,vx:(dropX-x)/flight,
    vy:(dropY-11-y)/flight-gravity*flight*.5,gravity})
  e.recoilUntil=g.time+.12
  play('lob')
}

// Shieldmen step back towards their squad during the reload. Return
// them to their post before resuming the standard shield patrol.
function regroupShields(g,w,e,dt){
  const turning=w.number===1 ? w.t%rankPeriod>=1.88
    : w.machine.mode==='vent' || w.machine.mode==='jam'
  if(!turning && !e.returning)return false
  const target=e.origin+(turning?21:0)
  const dx=target-e.x
  const travel=Math.sign(dx)*Math.min(Math.abs(dx),dt*48)
  e.x+=travel
  e.face=turning?1:-1
  e.turn=0
  e.returning=turning || e.x!==e.origin
  // Start the normal sinusoidal patrol at the same x, without a snap.
  if(!e.returning)e.enteredAt=g.time
  stepFeet(e,travel,19)
  return true
}

function cartEscort(g,w,e,dt){
  const m=w.machine,age=w.t-m.at
  if(e.role==='push')return true
  if(m.mode==='off'){
    if(!e.regroup){
      e.regroup=true
      stopBurst(e)
      e.cool=aimTime+.09*(e.slot%3)
    }
    const elapsed=age-cartCooldown
    if(elapsed<0)return true
    // Cryo guns advance and fire in short shifts, using the normal
    // engineer attack. Leave the last part of each cycle clear.
    if(e.role==='cryo')return elapsed%escortPeriod>1.98
    if(e.role==='lobber')lob(g,e,dt)
    else volley(g,w,e,dt)
    return true
  }

  // Riflemen cover spin-up, lobbers use alternate vent cycles. No new
  // volley starts as the barrel swings up.
  if(e.role==='cryo')return m.mode!=='vent' || age<.97
  const rifle=e.role==='rifle'
  if(rifle){
    if(m.mode!=='spin'){
      stopBurst(e)
      e.cool=.62
      return true
    }
  }else{
    if(m.mode!=='vent' || m.cycle%2)return true
  }
  if(e.volley!==m.cycle){
    e.volley=m.cycle
    e.cool=rifle ? .41+.1*(e.slot%2) : .49
  }
  if(rifle)volley(g,w,e,dt)
  else lob(g,e,dt)
  return true
}

function overwatch(g,w,e,dt){
  const m=w.machine,free=m.mode==='wreck'
  const drone=e.role==='drone',p=g.p
  if(drone){
    e.x=e.origin+Math.cos(w.t*2+e.slot)*32
    e.y=e.base+Math.sin(w.t*3+e.slot)*9
  }
  if(!e.locked)e.face=g.p.x<e.x?-1:1
  if(p.hidden){
    if(e.locked)g.emit('cloakEvaded',{})
    e.locked=false
    e.cool=Math.max(.48,e.cool)
    return
  }
  if(drone){
    // Start after the ice wave has passed. No new shots during a sweep.
    if(!free && m.mode!=='lift' && m.mode!=='recover' &&
      !(m.mode==='stuck' && w.t-m.at>.54))return
    // First pass covers the catwalk. Later passes can target either level.
    if(!free && m.punches===1 && p.y>=ground)return
    e.cool-=dt
    if(e.cool>0)return
    const a=Math.atan2(p.y-16-e.y,p.x-e.x)
    g.shots.push({enemy:true,x:e.x,y:e.y+4,vx:169*Math.cos(a),vy:169*Math.sin(a)})
    e.cool=++e.round%3 ? .14 : .88
    play('shoot')
    return
  }
  if(!free && (m.mode!=='recover' || w.t-m.at<.48)){
    e.locked=false
    e.cool=.65
    return
  }
  if(!e.locked && w.crew.some(other=>other.hp && other.locked))return
  if(!free && m.lastShot===m.swings)return
  e.cool-=dt
  const x=e.x+e.face*22,y=e.y-2
  if(!e.locked && e.cool<=.65){
    e.locked=true
    e.mark=p
    e.aim=Math.atan2(p.y-16-y,p.x-x)
    play('redWarn')
  }
  if(e.cool>0)return
  g.shots.push({enemy:true,x,y,vx:225*Math.cos(e.aim),vy:225*Math.sin(e.aim)})
  e.locked=false
  e.cool=1.35
  m.lastShot=m.swings
  e.recoilUntil=g.time+.12
  play('shoot')
}

export function siegeUnit(g,e,dt){
  const w=g.watch.battle
  if(g.time<e.frozenUntil){
    if(e.role==='shield' && e.enteredAt!==undefined)e.enteredAt+=dt
    return true
  }
  if(e.knockback){
    if(e.role==='shield')e.enteredAt=g.time
    return false
  }
  if(e.arrival){
    march(e,dt,e.role==='drone'?252:e.role==='rush'?200:133)
    // Only raise a rifle once the whole sprite and muzzle are in the yard.
    // Reaching the post must not cancel an already telegraphed burst.
    if(e.x>w.left+462 || !e.reserve && e.role!=='rifle')return true
  }
  if(e.reserve){supportFire(g,w,e,dt);return true}
  if(e.role==='shield'){
    if(e.enteredAt===undefined)e.enteredAt=g.time
    return w.number<3 && regroupShields(g,w,e,dt)
  }
  if(w.number===1){
    if(e.role==='rush' && !e.landedRush)charge(g,w,e,dt)
    else volley(g,w,e,dt)
    return true
  }
  if(w.number===2)return cartEscort(g,w,e,dt)
  if(w.number===3){
    if(e.role==='pilot'){
      if(e.loose && e.cool>1)e.cool-=dt
      else if(e.loose)pistol(g,e,dt)
    }else if(e.role==='rigger'){
      if(w.machine.mode==='wreck')pistol(g,e,dt)
      // Riggers defend their own platform and the area behind the arm.
      else if(e.burstTarget || g.p.y<205 || g.p.x>w.left+300)coverShot(g,w,e,dt)
    }else overwatch(g,w,e,dt)
    return true
  }
  if(w.number===4){
    if(e.loose)pistol(g,e,dt)
    else if(e.role==='brake'||e.slot===3){
      const m=w.machine
      const flank=g.p.x>w.left+m.x-69 && ['load','track','lock','blast'].includes(m.mode)
      if(flank){
        if(!e.flank)e.cool=e.role==='brake'?.52:.76
        pistol(g,e,dt)
      }
      e.flank=flank
    }
    else if(e.captain || e.role==='aim' && !w.crew[0].hp)coverShot(g,w,e,dt)
    return true
  }
  return false
}
