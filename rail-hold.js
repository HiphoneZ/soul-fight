import { play } from './audio.js'
import { gunPose } from './rail-boss.js'
import { armorFloor, locks, roof, perch, inspectionSill } from './rail-route.js'

// Only the two armoured vans have a passage. The latch and its state live
// on the run's wagon, never on the camera, active pilot or room definition.
export function boardHold(g) {
  const car=g.room.cars.find(c=>c.load==='armor')
  g.rail.hold=null
  if(!car)return
  const door=offset=>({x:car.x+offset,hp:3,at:-1})
  car.hold={rear:door(locks.rear),front:door(locks.front),inside:false,crew:[]}
  g.rail.hold=car.hold
}

const closed=(d,t)=>d.hp>0 || t-d.at<.27
const low=p=>p.y>roof+6

export function holdStep(g) {
  const a=g.rail,h=a.hold
  if(!h)return
  const {rear,front}=h
  // Enter at the ladder, leave past the sill. Dodging on the adjacent
  // battery car must not repeatedly peel off the armour behind the player.
  const porch=h.inside || (rear.hp && front.hp) ? 52 : 38
  const visitor=g.party.some(p=>p.hp && low(p) && p.x>=rear.x-porch && p.x<=front.x+porch)
  if(visitor && rear.hp && front.hp && !a.lockTip) {
    a.lockTip=true
    g.message('J 射击黄锁　·　两端独立开启',1.66)
  }
  if(rear.hp && front.hp)return
  // Restore the outer wall when both pilots leave. Survivors resume their
  // posts on re-entry and never count towards the mandatory roof waves.
  if(visitor===h.inside)return
  h.inside=visitor
  if(!visitor) {
    g.enemies=g.enemies.filter(e=>!h.crew.includes(e))
    g.shots=g.shots.filter(b=>!(b.y>roof && b.x>rear.x && b.x<front.x))
    return
  }
  if(!h.crew.length) {
    const fromAft=!rear.hp
    for(const id of ['aft','fore']) {
      const near=fromAft===(id==='aft')
      const e=g.spawnFromPort(id,near?'shield':'guard')
      e.face=fromAft?-1:1
      e.insideVan=true
      h.crew.push(e)
    }
  } else for(const e of h.crew)if(e.hp)g.enemies.push(e)
}

export function bulkhead(g,x,y,to,ty) {
  const h=g.rail.hold
  if(!h || Math.max(y,ty)<roof || x===to)return
  for(const d of [h.rear,h.front]) {
    if(!closed(d,g.time) || (x-d.x)*(to-d.x)>0)continue
    if(y+(ty-y)*(d.x-x)/(to-x)>roof)return d
  }
}

// The muzzle can start inside a lock at point-blank range. Include the
// radius of the brass bolt, never let friendly AI or an enemy open it.
export function lockImpact(g,b,start,dt) {
  const h=g.rail.hold
  if(!h || b.y<=roof)return false
  const dir=Math.sign(b.vx)
  const d=bulkhead(g,start-dir*9,b.y-b.vy*dt,b.x+dir*9,b.y)
  if(!d)return false
  const y=armorFloor-18
  if(d.hp && !b.enemy && b.owner===g.p && !b.grenade && !b.pellet && !b.acid && Math.abs(b.y-y)<12) {
    d.hp--
    d.at=g.time
    g.burst(d.x,y,d.hp?5:16,'#ffb84b',d.hp?6:23)
    play(d.hp?'armorPing':'metalDoor')
    if(!d.hp)holdStep(g)
  }else g.burst(d.x,b.y,3,'#ffc97e')
  return true
}

export function walkTrain(g,p,from,to) {
  if(p.missedCar) {
    const {gap}=p.missedCar
    const center=gap.x+gap.w/2
    return from<center?Math.min(center,from+1.2):Math.max(center,from-1.2)
  }
  if(!low(p))return to
  const {room:r,rail:a}=g
  // The inspection perch is a ledge, never a walk through the engine.
  if(r.kind==='boss') {
    if(p.y>perch.y) {
      // A short jump glances off the sloping rear armour. Slide back
      // onto the sill instead of snapping sideways to the lower deck.
      const sill=g.end+inspectionSill-5
      if(from>sill){
        p.vy=Math.min(p.vy,98)
        return Math.max(sill,from-2.9)
      }
      // The muzzle occupies the low run-up, not the air-dash corridor.
      if(a.barrel && p.y>184) {
        const {x,angle,reach,slide}=gunPose(a.barrel,g.time)
        if(slide>0) {
          const limit=g.end+x-Math.cos(angle)*reach-14
          return Math.min(sill,Math.max(limit,from),to)
        }
      }
      return Math.min(sill,to)
    }
    return to
  }
  if(a.hold) {
    const h=a.hold
    for(const d of [h.rear,h.front]){
      if(!closed(d,g.time))continue
      if(from<d.x)to=Math.min(to,d.x-18)
      else to=Math.max(to,d.x+18)
    }
  }
  return to
}
