// The pair shares a single horizontal track. Limit that track once at a
// wall, otherwise the victim would slide back through the attacker's feet.
import { floor } from './sectors.js'
import { kickStart } from './martial-frames.js'

export const flurryCooldown=15
export const beats = [9,17,25,33,41,53]
const gap = 38
const unit=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,u)=>a+(b-a)*u
const ease=u=>u*u*(3-2*u)

export function flurryInput(keys,press,dx) {
  return dx && !keys.has('s') && keys.has('w') && keys.has('k') &&
    (press.has('w') || press.has('k') || press.has(dx>0?'d':'a'))
}

export function kickLift(frame,rise) {
  return 14+18*rise+8*Math.sin(Math.PI*unit((frame-9)/44))
}

export function beginFlurry(g,keys,press,dx) {
  const {p,brawl:b,room:r,time:t}=g
  if (t<b.flurryReadyAt || !flurryInput(keys,press,dx)) return false
  // Let the three physical keys land a few ticks apart. No cancelling a
  // connected attack, a late jump, or another direction's normal attack.
  if (!p.ground && !(p.vy<0 && t-b.jumpAt<=0.105)) return false
  const a=b.attack
  if (a && !(a.face===dx && (kickStart(a.name) || a.name==='air') && t-a.at<a.start)) return false
  let target, best=55
  const deck=p.ground?p.y:b.launchY
  for (const e of g.enemies) {
    const distance=(e.x-p.x)*dx
    if (!e.entry && !e.launch && e.hp>0 && !(t<e.downUntil) && distance>=0 && distance<best && Math.abs(e.y+14-deck)<33) {
      target=e
      best=distance
    }
  }
  if (!target) return false

  const wall=dx>0?r.x1-19:r.x0+19
  const launch=Math.min((wall-p.x)*dx-gap, Math.max(0,best-gap))
  const travel=Math.max(0,Math.min(145,(wall-p.x)*dx-gap-launch))
  const guarded=target.blocking && target.stun<=0
  const percent=target.kind==='baton'||target.kind==='shade'?60:80
  b.flurry={
    at:t,dx,deck,target,guarded,travel,launch,from:p.x,fromY:p.y,tx:target.x,ty:target.y,
    initial:target.hp,damage:target.max*percent/(guarded?200:100),count:0,frame:0,age:0
  }
  b.attack=b.buffer=null
  b.previous=''
  p.face=dx
  p.guard=p.crouch=p.ground=p.moving=false
  p.vy=p.dash=0
  target.face=-dx
  target.swing=target.jump=null
  target.hidden=target.charging=false
  target.stun=target.slide=0
  target.struckAt=-1
  return true
}

export function advanceFlurry(g,dt,landHit) {
  const {brawl:b,time:t,p}=g
  const s=b.flurry
  const {target:e,dx,deck}=s
  const frame=s.frame=(t-s.at)*60
  const first=ease(unit(frame/9))
  const travel=dx*s.travel*unit((frame-9)/44)
  const x=s.from+dx*s.launch*first+travel
  p.safe=Math.max(p.safe,dt*2)
  e.hit-=dt

  if (!s.release) {
    p.x=x
    const rise=ease(unit((frame-9)/7))
    const lift=kickLift(frame,rise)
    p.y=mix(s.fromY,deck-lift,first)
    e.x=mix(s.tx,s.from+dx*(s.launch+gap),first)+travel
    e.y=mix(s.ty,deck-lift-14,rise)
    s.age=frame-(s.count?beats[s.count-1]:0)
    if (frame+1e-7>=beats[s.count]) {
      s.age=0
      s.count++
      // Resolve against original max HP, keeping fractional HP for small foes.
      // Use cumulative damage so the last hit cannot leave a rounding sliver.
      const left=Math.max(0,Math.round((s.initial-s.damage*s.count/beats.length)*1e6)/1e6)
      landHit(e,e.hp-left,s.count===beats.length)
      if (s.count===beats.length || !e.hp) {
        const landing=g.platforms.find(a=>p.x>=a.x && p.x<=a.x+a.w && a.y===deck)
        s.release={at:frame,x:p.x,y:p.y,ty:e.y,landing:landing?deck:floor}
      }
    }
    return
  }

  const out=s.release
  s.age=frame-out.at
  const k=unit(s.age/17)
  p.x=out.x
  p.y=mix(out.y,out.landing,k*k)
  if (e.hp) {
    const away=dx>0?g.room.x1-18-e.x:e.x-g.room.x0-18
    const amount=s.guarded?19:39
    e.x+=dx*Math.min(away,amount*60*dt/17)
    e.y=mix(out.ty,floor-14,k*k)-9*Math.sin(k*Math.PI)
  }
  if (k<1) return
  p.ground=true
  p.safe=Math.max(p.safe,0.1)
  b.nextSwing=t+0.08
  if (e.hp) {
    e.stun=s.guarded?0.12:0.3
    e.blocking=e.crouchBlock=false
    e.kicks=0
    e.readyAt=t+e.stun+0.23
    e.enteredAt=Math.min(e.enteredAt,t-0.81)
  }
  b.flurryReadyAt=t+flurryCooldown
  b.flurry=null
}
