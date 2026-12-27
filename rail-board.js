import { play, mechanicalSound, battleMix, setTorch } from './audio.js'
import { floor } from './sectors.js'
import { perch, roof, inspectionSill } from './rail-route.js'
import { trainLength } from './rail-stock.js'

// Dialogue attaches to screen-space action points projected by the camera.
// The landing and award use the same transition at the last boarding pose.
const throwLine=[
  [.22,'lin','接着！',.63],[.88,'lu','漂亮！',.76],[6.18,'lu','下次记得买票。',1.02]
]
const ladderLine=[
  [.04,'lin','够不着！',.61],[.67,'lu','踩我！',.63],[4.04,'lin','陆骁！',.7],
  [6.57,'lin','还坐吗？',.44],[7.02,'lu','下次买票。',.77]
]
const grapplesFx=[[.44,'whip'],[.91,'snap'],[1.35,'grapple'],[1.46,'grapple'],[1.91,'snap'],
  [2.03,'snap'],[2.29,'winch'],[3.1,'pass'],[4.83,'lift'],[5.05,'boot'],[5.38,'boot'],[5.71,'foot']]
const ladderFx=[[1.27,'boot'],[1.72,'snap'],[2.2,'whip'],[3.07,'snap'],[3.46,'boot'],[3.89,'shear'],
  [4.37,'foot'],[4.85,'whip'],[5.41,'snap'],[5.57,'brake'],[5.83,'clasp'],[5.99,'winch'],[6.66,'boot'],[7.12,'foot']]
const point=()=>({x:0,y:0,lift:38})

export function startBoard(g) {
  const a=g.rail
  const grapples=a.parts.length===3
  // The last bit of platform extends past the right edge of the playable
  // room. The cinematic starts at the current camera and the actual tail.
  const cliff=g.room.x1+137
  const start={camera:g.camera+256-cliff,ladder:g.room.x0+a.engineX-trainLength(g)-cliff}
  for(const p of g.party)start[p.pilot]={x:p.x-cliff,y:p.y-floor}
  a.board={at:g.time,grapples,start,lu:point(),lin:point(),spoken:0,sound:0,length:grapples?7.2:7.8}
  g.director.bubbles.clear()
  g.director.transmission=null
  g.shots=[]
  g.effects=[]
  g.sparks=[]
  g.pressureHits=null
  g.readyTicks=0
  g.comboStartedAt=-Infinity
  g.skillCutIn=null
  g.shake=0
  for(const p of g.party) {
    p.weld=p.flame=null
    p.flameUntil=p.cool=p.flash=0
    p.throwQueued=p.crouch=false
  }
  setTorch(false)
  battleMix(.61)
}

export function boarding(g) {
  const a=g.rail,b=a.board
  const age=g.time-b.at
  if(age+1e-8>=b.length) {
    a.board=null
    g.director.bubbles.clear()
    g.enterRoom(g.rooms[5],g.room)
    g.emit('boarded',{grapples:b.grapples})
    g.until=g.time
    battleMix(1)
    return
  }
  const lines=b.grapples?throwLine:ladderLine
  if(b.spoken<lines.length && lines[b.spoken][0]<=age) {
    const [,id,line,len]=lines[b.spoken++]
    g.say(id,line,b[id],len)
  }
  const cues=b.grapples?grapplesFx:ladderFx
  if(b.sound<cues.length && age>=cues[b.sound][0]) {
    const [at,key]=cues[b.sound++]
    if(key==='clasp') {
      battleMix(.21)
      play('synchronize')
    }else {
      if(!b.grapples && at>6)battleMix(.64)
      mechanicalSound(key,Math.sin(at*8)*.32)
    }
  }
}

// Let the cab arrive slowly, then show each numbered wagon once. If the
// player stays to search the platform, the tail waits offscreen. When
// released, retain the current velocity and pull up alongside the gap.
function approachTravel(elapsed) {
  // The cab enters after the grapples are shown. Do not race the
  // material callout or the short camera release at the wave boundary.
  const t=Math.max(0,elapsed-3)
  const ramp=Math.min(1.65,t)
  return -525+222*elapsed+146*ramp*ramp+481.8*(t-ramp)
}

function trainPosition(g,elapsed) {
  const length=trainLength(g)
  const x=approachTravel(elapsed)
  const brake=length-946
  const roll=x<brake?x:brake+522*(1-Math.exp(-(x-brake)/522))
  const a=g.rail
  if(!a.release || x<brake)return roll
  const past=x-Math.max(brake,a.release.mark)
  const speed=a.release.speed
  const drive=past*speed+(1-speed)*(past-389*(1-Math.exp(-past/389)))
  const tip=Math.max(brake,a.release.start)+drive-length
  const slow=Math.max(0,tip-303)
  return length+tip-slow+250*(1-Math.exp(-slow/250))
}

export function approaching(g) {
  const {rail:a,time:t,room:r,p}=g
  if(g.gate)return
  const pair=g.party.find(hero=>hero.pilot==='lin')
  if(!a.departAt) {
    a.departAt=t
    a.rescue=g.party.find(hero=>!hero.hp)
    g.shots=[]
    g.pressureHits=null
    mechanicalSound('whistle',-.72)
  }
  const elapsed=t-a.departAt
  a.engineX=trainPosition(g,elapsed)
  if(a.rescue && !a.revived) {
    if(elapsed<1.16)return
    const fallen=a.rescue
    fallen.x=p.x+28<r.x1-16?p.x+28:p.x-28
    fallen.y=p.y
    fallen.vy=fallen.jumps=0
    fallen.ground=p.ground
    fallen.hp=2
    fallen.safe=1
    fallen.dash=0
    a.revived=t
    g.aiAt=t
    g.burst(fallen.x,fallen.y-20,12,'#72ffae')
    g.message('检修柜急救　·　同伴恢复 2 HP',1.25)
    play('bonus')
    return
  }
  if(a.revived && t-a.revived<1.25 || a.recognized && t-a.recognized<.88 ||
    a.chase && t-a.chase<.5)return
  if(a.parts.length===3 && !a.assembled) {
    a.assembled=t
    g.say('lin','材料齐了！能焊出一对磁力飞爪！',pair,1.83)
    mechanicalSound('snap')
  }
  if(a.assembled && t-a.assembled<1.9)return
  if(!a.recognized && elapsed>=2.75) {
    g.say('lin','就是这列！',pair,.87)
    a.recognized=t
    return
  }
  if(!a.recognized)return
  if(!a.release) {
    if(p.x<r.x1-54)return
    const brake=trainLength(g)-946
    const start=a.engineX
    const speed=1-Math.max(0,start-brake)/522
    a.release={start,mark:approachTravel(elapsed),speed}
    return
  }
  if(a.engineX-trainLength(g)<132 || p.x<r.x1-54)return
  if(!a.chase) {
    a.chase=t
    g.say('lu','追！',g.party.find(hero=>hero.pilot==='lu'),.5)
    return
  }
  if(p.ground && p.y===floor)startBoard(g)
}

const arrivals=[
  [.14,'lin','还在冲！',1.14],
  [1.2,'foe','紧急……制动……',2.2],
  [6.13,'lu','准点到站。',1.1],
  [7.22,'lin','票钱呢？',.85],
  [8.12,'lu','让赫岚报销。',1.18]
]
const coastTime=.82,brakingTime=4.27,brakingPower=1.35

export function approachSpeed(b,t) {
  const progress=Math.max(0,Math.min(1,(t-b.at-coastTime)/brakingTime))
  return b.done?0:b.speed*(1-progress)**brakingPower
}

// Brace on the actual footing. Freeze these points before the actors are
// reassigned to the quay, before the closing dialogue.
function brakingSpots(g) {
  const a=g.rail
  const riders=g.party.filter(p=>p.hp).sort((u,v)=>u.x-v.x)
  const spots=riders.map(p=>{
    const x=p.stopX===undefined?p.x:p.stopX
    const span=g.room.platforms.filter(s=>s.y===p.stopY && (p.stopY!==roof || !a.torn ||
      (s.x<a.rip.x)===(x<a.rip.x)))
    const left=Math.min(...span.map(s=>s.x))-g.end+10
    const right=Math.max(...span.map(s=>s.x+s.w))-g.end-12
    const spot={x:Math.max(left,Math.min(x-g.end+6,right)),y:p.stopY,left,right}
    a.arrival[p.pilot].foot=spot
    return spot
  })
  if(spots.length===2 && spots[0].left===spots[1].left && spots[0].y===spots[1].y) {
    const [l,r]=spots
    const gap=Math.min(46,l.right-l.left)
    if(r.x-l.x<gap){
      l.x=Math.max(l.left,Math.min(l.right-gap,(l.x+r.x-gap)/2))
      r.x=l.x+gap
    }
  }
}

export function arriveAtCliff(g) {
  const {rail:a,challenge:s,time:t,party}=g
  const lu=party.find(p=>p.pilot==='lu'),lin=party.find(p=>p.pilot==='lin')
  const pair=lu.hp && lin.hp
  const cues=pair?arrivals:arrivals.slice(lin.hp?0:1,3).map(([at,id,text,len])=>
    [at,id==='lu'?g.p.pilot:id,text,len])
  a.arrival={at:t,speed:a.speed,spoken:0,lu:point(),lin:point(),foe:point(),cues,paired:Boolean(pair),
    length:pair?9.55:7.6,
    terminalAt:a.distance+a.speed*(coastTime+brakingTime/(1+brakingPower))}
  a.cargo=a.truck=a.circuit=a.brake=a.barrel=a.shock=null
  s.target.combat={phase:'wreck',at:t}
  s.target.coreHit=0
  g.comboStartedAt=-Infinity
  g.skillCutIn=null
  for(const p of g.party) {
    p.cooldown=p.safe=p.flash=p.dash=p.angle=0
    p.crouch=false
    p.weld=null
    p.vy=Math.max(p.vy,0)
    const surface=g.room.platforms.find(s=>!s.ground && p.x>=s.x-5 && p.x<=s.x+s.w+5 && p.y<=s.y)
    p.stopY=surface?surface.y:floor
    // A last bullet may hit while the pilot is still between the car and
    // the locomotive. Carry that short landing through the start of braking.
    if(!surface && p.x>g.end+inspectionSill) {
      const step=p.x>=g.end+330 && p.y<=perch.y
      p.stopY=step?perch.y:floor
      p.stopX=g.end+(step?perch.x+5:inspectionSill-8)
      p.vy=Math.min(p.vy,48)
    }
  }
  brakingSpots(g)
  mechanicalSound('out',.57)
}

export function approachStation(g,press,dt) {
  const {rail:a,time:t,director:d}=g
  const b=a.arrival,age=t-b.at
  for(const p of g.party)if(p.hp && (p.y<p.stopY || p.stopX!==undefined)) {
    if(p.stopX!==undefined){
      const shift=p.stopX-p.x
      p.x+=Math.sign(shift)*Math.min(Math.abs(shift),dt*246)
      if(p.x===p.stopX)delete p.stopX
    }
    p.vy+=dt*650
    p.y=Math.min(p.stopY,p.y+p.vy*dt)
    p.ground=p.y===p.stopY
    if(p.ground)p.vy=0
  }
  // The train must stop and both landings must finish before the banter.
  const skip=age>=6.5 && ['confirm','j','k'].some(key=>press.has(key))
  if(age>=b.length || skip) {
    a.speed=0
    b.done=true
    d.bubbles.clear()
    d.clearAt=t
    d.skipCount=false
    for(const hero of g.party)if(hero.hp) {
      hero.x=g.end+(hero.pilot==='lu'?116:173)
      hero.y=239
      hero.ground=true
      hero.vy=0
    }
    if(!skip) {
      const prelude=b.paired?'你们还真把黑潮的专列开过来了？':''
      d.radio(g,'qin',prelude+'护卫舰过来了。我去引开它们，登舱口见！',b.paired?5.6:3.8)
    }
    return
  }
  if(b.spoken<b.cues.length && age>=b.cues[b.spoken][0]) {
    const [,id,line,len]=b.cues[b.spoken++]
    g.say(id,line,b[id],len)
  }
  if(!b.applying && age>=.95) {
    b.applying=true
    mechanicalSound('brake',.47)
    g.shake=3
  }
  if(!b.locked && age>=2.32) {
    b.locked=true
    mechanicalSound('brake',-.4)
  }
  if(!b.drag && age>=3.24) {
    b.drag=true
    mechanicalSound('stop',-.07)
  }
  if(!b.halt && age>=5.1) {
    b.halt=true
    g.shake=4
    mechanicalSound('foot')
    mechanicalSound('surf',-.35)
  }
  if(!b.boot && age>=5.91) {
    b.boot=true
    mechanicalSound('boot')
  }
}
