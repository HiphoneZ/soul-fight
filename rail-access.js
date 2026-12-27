import { line, rect, ramp, glow } from './render.js'
import { roof } from './rail-route.js'
import { floor } from './sectors.js'

const clamp=v=>Math.min(1,Math.max(0,v))
function ease(v) {
  const u=clamp(v)
  return u*u*(3-2*u)
}

// The port belongs to the room, so it can finish closing after the last
// soldier has stepped away or died. Do not create a new door on that frame.
function cycle(port,t) {
  if(port.usedAt===undefined)return 0
  const age=t-port.usedAt
  return ease((age-.04)/.33)*(1-ease((age-.76)/.39))
}

function well(c,x,y,dir,open,tone) {
  // Recessed rails and a pair of shutters. The frame never moves.
  c.save()
  c.translate(x,y)
  c.transform(1,0,-dir*3,1,0,0)
  rect(c,'#10131e',-18,-4.8,36,9.6)
  rect(c,'#ba8850',-17,-4.2,34,8.4)
  rect(c,'#0a121b',-16,-3.6,32,7.2)
  if(open>0) {
    for(const dx of [-6,5])rect(c,'#887052',dx,-2.8,1,5.6)
    for(let i=-2;i<=2;i+=2)rect(c,'#60534b',-5,i,11,.6)
  }
  const w=15.25*(1-open)
  for(const sign of [-1,1]){
    if(w>.01) {
      const u=sign<0?-15.6:15.6-w
      rect(c,ramp(c,0,-3,0,6,tone,'#443e43','#2f2c38'),u,-3.2,w,6.4)
      for(let j=1.6;j<w-.7;j+=3)rect(c,'#1b2029',u+j,-2,.8,4)
      rect(c,'#faac3f',u,2.1,w,.86)
    }
    rect(c,'#27202a',sign*15-1,-4,2,8)
    for(const v of [-3.2,2.6])rect(c,'#cbb78c',sign*15-.4,v,1,.7)
  }
  c.restore()
  line(c,'#151525',1.5,x-18-dir*13,y+4.6,x+18-dir*13,y+4.6)
  for(const dx of [-14,10])rect(c,'#d99942',x+dx-dir*13,y+4.2,4,1)
}

// A recessed step stays on the lower sill before and after a wave.
// Inside an armoured van the entire floor is hidden by the closed skin.
export function serviceHatches(c,r,t) {
  const armor=r.cars.find(car=>car.load==='armor')
  for(const p of r.spawnPorts) {
    if(p.type!=='sideDoor')continue
    if((p.id==='aft'||p.id==='fore') && !(armor.hold && armor.hold.inside))continue
    const x=p.x+p.direction*13
    c.save()
    c.translate(x,p.y+12)
    c.scale(.74,.52)
    well(c,0,0,-1,cycle(p,t),'#5d5a60')
    c.restore()
  }
}

// A lock always ends over steel, never above a gap. The beacon base is
// part of the platform. The post telescopes down as the last guard falls.
export function lockSignal(c,r,t,active) {
  if(!r.lock)return
  const x=r.x0+r.lock.right-4, y=r.cars.length?roof:floor
  const level=active?1:r.openedAt===undefined?0:1-ease((t-r.openedAt)/.36)
  const h=6+level*42
  c.save()
  c.translate(x,y)
  rect(c,'#100e1b',-9,-4,16,7)
  rect(c,'#70564b',-8,-3,14,4)
  line(c,'#f6c176',1,-7,-3,5,-3)
  rect(c,'#141622',-5,-h,10,h)
  rect(c,'#6d6265',-4,-h+1,3,h-3)
  for(let j=10;j<h-5;j+=7) {
    rect(c,'#211d2b',-4,-j,8,4)
    line(c,'#e89d53',1.9,-3,-j,2,-j+3)
  }
  const light=active?'#ff4a24':'#54f3ae'
  rect(c,'#181422',-7,-h-5,14,10)
  rect(c,'#9d7957',-6,-h-4,12,1.5)
  rect(c,light,-4,-h-1,8,3)
  glow(c,light,0,-h,14,9,.78)
  if(active) {
    for(let j=12;j<74;j+=12) {
      rect(c,'#ff58364d',-1,-h-j-3,2,7)
      rect(c,'#ff9271ac',-.5,-h-j-1,1,4)
    }
  }
  c.restore()
}

// Use this from the passing train, the boarding shot and the live rooms.
export function roofHatches(c,r,t,dir,offset) {
  for(const port of r.spawnPorts)if(port.type==='bgShutter')
    well(c,port.x-offset,roof,dir,cycle(port,t),'#867367')
}

function ladder(c,x,top) {
  for(const u of [x-8,x+8]){
    line(c,'#111320',4,u,floor,u,top-8)
    line(c,'#ac7542',1.9,u,floor,u,top-8)
    line(c,'#f7c676',1,u-.5,top-8,u-.5,top+6)
    rect(c,'#191727',u-3,floor-3,6,3)
  }
  for(let h=top+1;h<floor-5;h+=7) {
    line(c,'#111320',3.3,x-8,h,x+8,h)
    line(c,'#e2a753',1.35,x-7,h-.4,x+7,h-.4)
  }
  rect(c,'#27222a',x-12,top,24,5)
  for(let k=-11;k<11;k+=6)line(c,'#e5a942',2.4,x+k,top+4,x+k+3,top+1)
}

// An open pier cannot hide a door standing in thin air. Lower guards use
// recessed service stairs. The sniper climbs the high landing's bolted ladder.
export function stationAccess(c,r,t) {
  for(const p of r.spawnPorts){
    if(p.type==='upperSlide') {
      ladder(c,p.x,p.y+14)
      continue
    }
    const x=p.x
    for(const sign of [-1,1]){
      const a=x+sign*21
      line(c,'#151322',3,a,floor-4,a,floor-16,a-5,floor-16)
      line(c,'#dfa34c',1.3,a,floor-4,a,floor-16,a-5,floor-16)
      rect(c,'#302435',a-3,floor-6,6,5)
    }
    well(c,x,floor-4.5,1,cycle(p,t),'#9a7456')
  }
}

export function approachLights(c,g) {
  const room=g.room
  for(const port of room.spawnPorts){
    if(port.usedAt===undefined)continue
    const age=g.time-port.usedAt
    if(age>=.75)continue
    const x=port.x, y=port.y
    const power=1-ease((age-.32)/.42)
    if(port.type==='topRail') {
      // These reinforcements fly in. No unsupported overhead winch.
      for(const sign of [-1,1])line(c,'#ffac55',1.3,x+sign*5,y-7,x,y-2)
      glow(c,'#ff8523',x,y-5,13,8,.4*power)
    } else {
      const feet=y+(port.type==='bgShutter'?18:14)
      glow(c,'#ff521f',x,feet-4,22,12,.75*power)
      if(room.id==='signalBox')continue
      for(const dx of [-11,8])rect(c,'#ffd373',x+dx,feet-4,3,1.4)
    }
  }
}

export function emerge(c,g,e,u) {
  const {port}=e.entry
  const {room:r}=g
  // The warning always starts at the same physical fitting. Only the
  // traversal pose changes. At u=1 it lands on the normal combat sprite.
  if(port.type==='topRail') {
    c.translate(0,-(port.y+41)*(1-u)**2)
    return
  }
  if(r.id==='signalBox') {
    c.translate(0,-45*(1-ease(u)))
    return
  }
  const feet=port.y+(port.type==='bgShutter'?18:14)
  const rise=1-ease(u)
  c.beginPath()
  c.rect(port.x-74,-48,148,feet+48)
  c.clip()
  c.translate((port.x-e.x)*rise,38*rise)
}
