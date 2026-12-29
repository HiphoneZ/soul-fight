// The pair shares a single horizontal track. Limit that track once at a
// wall, otherwise the victim would slide back through the attacker's feet.
import { floor } from './sectors.js'
import { kickStart, punchStart } from './martial-frames.js'

export const flurryCooldown=15
export const beats = [9,17,25,33,41,53]
// Contact times in 60 Hz animation frames. Keep the last beat and landing
// shared, but give the hands two quick pairs and a longer final wind-up.
export const handBeats=[9,16,24,31,40,53]
const kicks={button:'k',gap:30,beats,label:'凌空连环踢'}
const fists={button:'j',gap:29,beats:handBeats,label:'凌空连环拳'}
const palms={button:'j',gap:27,beats:handBeats,label:'凌空连环掌'}
export function flurryHit(button,count,last) {
  if(button==='k')return last?'boot':'flurry'+count
  return last?'punch':count%2?'fist':'hook'
}

export function flurryForm(button,lin) {
  return button==='k'?kicks:lin?palms:fists
}
export function flurryOpener(button,name) {
  return button==='k'?kickStart(name)||name==='air':punchStart(name)||name==='plunge'
}
const unit=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,u)=>a+(b-a)*u
const ease=u=>u*u*(3-2*u)

export function flurryInput(keys,press,dx) {
  if (!dx || keys.has('s') || !keys.has('w')) return ''
  const button=keys.has('k')?'k':keys.has('j')?'j':''
  return press.has('w') || press.has(button) || press.has(dx>0?'d':'a') ? button : ''
}

// Keep the attacker's height independent of the target's planted feet.
// Each pair of kicks drives a short shuffle followed by a longer back step.
export function kickLift(frame) {
  return 14+1.5*Math.sin(Math.PI*unit((frame-9)/44))
}
const shuffle=[0,.13,.38,.51,.76,1]
export function retreat(frame,times) {
  if(frame<times[0])return 0
  for(let i=1;i<times.length;i++)if(frame<times[i]){
    const u=unit((frame-times[i-1])/(times[i]-times[i-1]))
    return mix(shuffle[i-1],shuffle[i],1-(1-u)**2)
  }
  return 1
}

export function beginFlurry(g,keys,press,dx) {
  const {p,brawl:b,room:r,time:t}=g
  const button=flurryInput(keys,press,dx)
  if (t<b.flurryReadyAt || !button) return false
  if (b.attack && b.attack.lifted && b.attack.lifted.launch) return false
  // Let the three physical keys land a few ticks apart. No cancelling a
  // connected attack, a late jump, or another direction's normal attack.
  if (!p.ground && !(p.vy<0 && t-b.jumpAt<=0.105)) return false
  const a=b.attack
  if (a && !(a.face===dx && flurryOpener(button,a.name) && t-a.at<a.start)) return false
  let target, best=55
  const deck=p.ground?p.y:b.launchY
  for (const e of g.enemies) {
    const distance=(e.x-p.x)*dx
    if (!e.entry && !e.launch && !e.jump && e.hp>0 && !(t<e.downUntil) && distance>=0 && distance<best && Math.abs(e.y+14-deck)<4) {
      target=e
      best=distance
    }
  }
  if (!target) return false

  const shelf=deck<floor && r.platforms.find(a=>a.y===deck && p.x>=a.x && p.x<=a.x+a.w && target.x>=a.x && target.x<=a.x+a.w)
  if (deck<floor && !shelf) return false
  const left=shelf?shelf.x+4:r.x0+19, right=shelf?shelf.x+shelf.w-4:r.x1-19
  const wall=dx>0?right:left
  const form=flurryForm(button,b.lin), gap=form.gap
  const launch=Math.min((wall-p.x)*dx-gap, Math.max(0,best-gap))
  const travel=Math.max(0,Math.min(145,(wall-p.x)*dx-gap-launch))
  const guarded=target.blocking && target.stun<=0
  const percent=target.kind==='baton'||target.kind==='shade'?60:80
  b.flurry={
    at:t,dx,form,deck,target,guarded,travel,launch,wall,from:p.x,fromY:p.y,tx:target.x,
    initial:target.hp,damage:target.duelist?(guarded?2:4):target.max*percent/(guarded?200:100),count:0,frame:0,age:0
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
  const {target:e,dx,deck,form:{gap,beats:times}}=s
  const frame=s.frame=(t-s.at)*60
  const first=ease(unit(frame/9))
  const travel=dx*s.travel*retreat(frame,times)
  const x=s.from+dx*s.launch*first+travel
  p.safe=Math.max(p.safe,dt*2)
  e.hit-=dt

  if (!s.release) {
    p.x=x
    const lift=kickLift(frame)
    p.y=mix(s.fromY,deck-lift,first)
    e.x=mix(s.tx,s.from+dx*(s.launch+gap),first)+travel
    e.y=deck-14
    s.age=frame-(s.count?times[s.count-1]:0)
    if (frame+1e-7>=times[s.count]) {
      s.age=0
      s.count++
      // Resolve against original max HP, keeping fractional HP for small foes.
      // Use cumulative damage so the last hit cannot leave a rounding sliver.
      const left=Math.max(0,Math.round((s.initial-s.damage*s.count/times.length)*1e6)/1e6)
      landHit(e,e.hp-left,s.count===times.length)
      if (s.count===times.length || !e.hp) {
        s.release={at:frame,x:p.x,y:p.y}
      }
    }
    return
  }

  const out=s.release
  s.age=frame-out.at
  const k=unit(s.age/17)
  p.x=out.x
  p.y=mix(out.y,deck,k*k)-3*Math.sin(k*Math.PI)
  if (e.hp) {
    const away=(s.wall-e.x)*dx
    const amount=s.guarded?19:39
    e.x+=dx*Math.min(away,amount*60*dt/17)
    e.y=deck-14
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
