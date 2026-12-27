import { trainGaps } from './rail-gaps.js'
import { railTraffic } from './rail-traffic.js'
import { approaching,approachSpeed } from './rail-board.js'
import { armDragon } from './rail-boss.js'
import { setBeam,gunTruck,truckStep } from './rail-combat.js'
import { floor } from './sectors.js'
import { boardHold, holdStep } from './rail-hold.js'
import { components, expressLine, roof, perch } from './rail-route.js'
import { play,mechanicalSound } from './audio.js'
import { crateFlight } from './dune-surface.js'

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const spans=(s,x)=>x>=s.x && x<s.x+s.w
const atop=(room,x)=>room.platforms.find(s=>s.y===roof && spans(s,x))

export function newRailRun(snapshot,rooms) {
  const gaps=trainGaps(rooms)
  return {gaps,distance:0,speed:0,driveAngle:[0,0,0],parts:components.filter(id=>snapshot.parts && snapshot.parts.includes(id)),
    loose:[],joint:0,brake:null,board:null}
}

// Hatch troops move out ahead of the player. Late groups depend on
// distance along the train so that a careful player never gets a pile-up.
const escorts={
  serviceTail:[[77,'watch','escort'],[176,'edge','guard'],[357,'last','air']],
  relayCar:[[139,'lookout','drone']],
  fuelSpine:[[326,'firstWing','escort'],[790,'firstBox','lightblade'],
    [942,'escort','drone'],[1089,'secondBox','air'],[1233,'watch','escort']],
  escortGate:[[571,'squad','lightblade'],[741,'lastWing','escort']]
}

export function enterRail(g) {
  const {room:r,rail:a,challenge:s}=g
  a.loose=[]
  boardHold(g)
  a.escorts=escorts[r.id]
  a.crewIndex=0
  if(g.time===0 && r.cars.length && r.id!=='serviceTail' && r.kind!=='boss') {
    for(const p of g.party)p.y=roof
  }
  a.beam=null
  a.traffic=null
  a.truck=null
  a.beamAt=r.id==='relayCar'?g.time+4:0
  a.gunnerAt=r.id==='escortGate'?g.time+1:0
  if(r.id==='departure')g.director.radio(g,'qin','三号轨放行了！专列马上出站！',3.17)
  if(r.id==='serviceTail') {
    for(const p of g.party) {
      p.x=r.x0+(p.pilot==='lu'?34:82)
      p.y=roof
      p.ground=true
      p.jumps=p.vy=p.dash=0
      p.face=1
    }
    g.camera=r.x0
    g.spawnFromPort('tail','air')
  }
  if(r.id==='relayCar')s.pins=2
  if(r.id==='powerDeck') {
    a.coast=0
    armDragon(g,s.target)
  }
  if(r.cars.length && !a.speed)a.speed=r.id==='serviceTail'?116:306
}

// Train time advances independently of the scrolling camera and of the
// position of any individual hero. All moving scenery uses this odometer.
export function rollTrain(g,dt) {
  const {rail:a,room:r}=g
  if(!r.cars.length)return
  const speed=[314,332,390,383,343][r.index-5]
  if(g.result==='win')a.speed=approachSpeed(a.arrival,g.time)
  else if(a.brake)a.speed=Math.max(28,a.speed-dt*454)
  else a.speed=Math.min(speed,a.speed+dt*(a.coverOff?143:31))
  a.distance+=dt*a.speed
  // Do not multiply a lifetime rotation by the brake factor. Only this
  // step's angular travel slows, then the contact patch starts sliding.
  for(let i=0;i<3;i++) {
    const delay=(2-i)*.076
    const grip=a.brake?1-clamp((g.time-a.brake.at-.2-delay)/.17,0,1):
      g.result==='win'?1-clamp((g.time-a.arrival.at-1.3-delay)/3.62,0,1):1
    a.driveAngle[i]+=a.speed*grip*dt/9.9
  }
  if(a.speed>20 && a.distance>=a.joint) {
    a.joint=a.distance+168
    mechanicalSound(a.tunnel && !a.exit?'tunnel':'wheel',Math.cos(a.distance)*.18)
  }
  if(r.kind==='boss') {
    a.drive+=dt*(a.circuit?13:3.7)*a.speed/325
    const boss=g.challenge.target
    const end=.12+.88*(1-boss.hp/boss.max)
    if(!g.result)a.coast=Math.min(end,a.coast+a.speed*dt*(g.entering ? .00025 : .00056))
  }
}

export function downThrough(g,p) {
  const deck=atop(g.room,p.x)
  if(p.y===perch.y)return false
  if(deck && deck.grate) {
    p.dropLadder=true
    return true
  }
  if(p===g.p)g.message('移到黄色格栅　·　S + K 下穿',1)
  return false
}

export function steelCeiling(g,p,previous) {
  if(p.vy>=0 || p.y>roof+32 || previous<roof+32)return
  const deck=atop(g.room,p.x)
  if(!deck || deck.grate)return
  if(deck.tear && p.face>0 && p.moving && p.x>=deck.x+deck.w-8)return
  p.vy=0
  p.y=roof+32
  if(p===g.p)g.message('从黄格栅下方跳上车顶',1)
}

function nextGrate(r,x) {
  let nearest,dist=Infinity
  for(const s of r.platforms) {
    if(!s.grate)continue
    const target=clamp(x,s.x+8,s.x+s.w-8)
    if(Math.abs(target-x)<dist) {
      nearest=target
      dist=Math.abs(target-x)
    }
  }
  return nearest
}

// A teammate can use the same two jumps and the same decks as the leader.
// Start before the train arrives. Stay on the deck until the last cab passes.
function avoidExpress(g,p,move,train) {
  const {time:t,p:leader}=g
  if(t<train.at+expressLine.warning-1.26 || t>=train.clearAt ||
     p.x<train.left-55 || p.x>train.right || p.x>train.x+expressLine.length+7)return
  const ahead=leader.moving && leader.face>0?91:0
  const aim=leader.x+ahead-35
  let best=Infinity,goal
  for(const s of g.room.platforms){
    if(s.ground || s.y>expressLine.roof)continue
    const on=p.ground && p.y===s.y && p.x>=s.x && p.x<=s.x+s.w
    const x=clamp(aim,s.x+15,s.x+s.w-15)
    const cost=on?-1:Math.abs(p.x-x)+Math.abs(aim-x)*.56
    if(cost<best){best=cost;goal=x}
  }
  move.dx=Math.abs(goal-p.x)<10?0:Math.sign(goal-p.x)
  move.crouch=false
  move.jump=p.ground?p.y>expressLine.roof:p.jumps===1 && p.vy> -106 && p.y>132
}

export function railIntent(g,p,move) {
  const {room:r,rail:a,p:leader}=g
  if(a.traffic)return avoidExpress(g,p,move,a.traffic)
  if(!r.cars.length)return
  if(p.y===perch.y && p.ground){
    move.dx=-1
    move.crouch=false
    move.jump=true
    return
  }
  const h=a.hold
  const overhead=a.beam && a.beam.low && a.beam.x>p.x-20 && a.beam.x<p.x+490
  const behind=leader.x-p.x>85
  if(!p.ground) {
    if(behind && p.jumps===1 && p.vy>-94 && p.y>roof && !overhead && !p.dropLadder)
      move.jump=true
    return
  }
  if(p.y===roof && (overhead || behind && leader.y>roof && !h)) {
    const goal=nextGrate(r,p.x)
    if(goal===undefined)return
    move.dx=Math.abs(goal-p.x)<9?0:Math.sign(goal-p.x)
    move.jump=!move.dx
    move.crouch=move.jump
  } else if(p.y>roof) {
    const plate=atop(r,p.x+move.dx*28)
    if(overhead || plate && !plate.grate)move.jump=false
    if(h && leader.x>h.front.x && p.x<h.front.x && h.front.hp && !h.rear.hp){
      // Go back through the open end and climb to the roof.
      move.dx=p.x>h.rear.x-28?-1:0
      move.crouch=false
      move.jump=!move.dx
    } else if(behind && leader.y<=roof && !overhead){
      const goal=nextGrate(r,p.x)
      if(goal!==undefined){
        move.dx=Math.abs(goal-p.x)<11?0:Math.sign(goal-p.x)
        move.crouch=false
        move.jump=!move.dx
      }
    }
  }
}

// Steel roofs are cover in both directions. The yellow meshes let rounds
// through. Pressure fire and the welder have their own resolution paths.
export function roofStops(g,b,dt) {
  if(!g.room.cars.length || !b.vy)return false
  const old=b.y-b.vy*dt
  if((old<roof)===(b.y<roof))return false
  const deck=atop(g.room,b.x)
  if(!deck || deck.grate)return false
  g.burst(b.x,roof,4,'#ffda83')
  return true
}

export function releasePart(g,box) {
  g.rail.loose.push({x:box.x,y:box.y-15,part:box.part,at:g.time})
}

export function railStep(g) {
  const {room:r,rail:a,time:t}=g
  holdStep(g)
  if(a.escorts && a.crewIndex<a.escorts.length) {
    const [at,port,kind]=a.escorts[a.crewIndex]
    if(g.p.x>=r.x0+at && (r.id!=='escortGate' || !g.gate)) {
      g.spawnFromPort(port,kind)
      a.crewIndex++
    }
  }
  if(r.id==='serviceTail' && !a.antennaCut && !a.beam && g.p.x>r.x0+144)setBeam(g,false,.62)
  if(r.id==='relayCar' && !a.beam && !g.challenge.broken && !g.challenge.railGuard.pushed && t>=a.beamAt) {
    setBeam(g,false,1)
    a.beamAt=t+5.8
  }
  if(r.id==='fuelSpine' && !a.beam && g.p.x>r.x0+38 && g.p.x<r.x0+329 && t>=a.beamAt) {
    setBeam(g,true,1.57)
    a.beamAt=t+6.22
  }
  if(r.id==='escortGate' && a.gunnerAt && t>=a.gunnerAt) {
    gunTruck(g,roof)
    a.gunnerAt=0
  }
  railTraffic(g)
  truckStep(g)
  for(const drop of a.loose) {
    if(drop.taken || t-drop.at<crateFlight)continue
    const p=g.party.find(p=>p.hp && Math.abs(p.x-drop.x)<22 && Math.abs(p.y-drop.y-15)<22)
    if(!p)continue
    drop.taken=true
    a.parts.push(drop.part)
    g.message('飞爪材料　'+a.parts.length+'/3',1.55)
    play('bonus')
  }
  if(r.id==='departure')approaching(g)
}
