import { floor } from './sectors.js'

const unit=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const u=unit(x);return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t
const columnX=[67,186,316,442]
const columnY=[89,69,69,101]

export function sendSentry(g){
  const e=g.challenge.target
  e.x=g.end+352
  e.y=158
  e.lift=74
  e.vane={x:-31,y:6,angle:0,spread:0,wheel:0,up:0,down:0}
}

export function sentryCore(e) {
  return [e.x-10,e.y+4]
}

export function skyPod(e,i) {
  return [e.arena.x0+columnX[i],columnY[i]]
}

export function bladeSeat(e,high) {
  return [e.x+e.face*29,e.y+(high?-35:21)]
}

export function windMuzzle(e){
  const {x,y,angle}=e.vane
  return [e.x+x-26*Math.cos(angle),e.y+y-26*Math.sin(angle)]
}

export function sentryPorts(e) {
  return [windMuzzle(e),bladeSeat(e,true)]
}

// One telescoping carriage lowers the fan. Resolve it in world space after
// moving the hull, before creating either the preview line or the hit beam.
export function sight(e,t) {
  const a=e.vane,c=e.combat
  const u=ease(t/.72)
  a.x=mix(c.mount.x,e.face*29,u)
  a.y=mix(c.mount.y,c.lineY-e.y,u)
  const target=(e.face===1?Math.PI:0)-c.mount.angle
  a.angle=c.mount.angle+u*Math.atan2(Math.sin(target),Math.cos(target))
  return windMuzzle(e)
}

export function counterSight(e,x,y,t){
  const a=e.vane
  const target=Math.atan2(e.y+a.y-y,e.x+a.x-x)
  const d=target-a.angle
  a.angle+=Math.atan2(Math.sin(d),Math.cos(d))*ease(t)
  return windMuzzle(e)
}

export function driftSentry(e,dt) {
  const a=e.vane,c=e.combat
  const active=c.phase==='attack' || c.phase==='windup'
  const k=Math.min(1,dt*8)
  a.spread=mix(a.spread,active?(c.special?.83:1):.18,k)
  a.wheel=(a.wheel+dt*(active?17:4))%6.283185
  for(const key of ['up','down'])a[key]=Math.max(0,a[key]-dt)
  if(!(active && !c.special) && c.phase!=='counter'){
    const side=c.phase==='recovery'?-1:e.face
    a.x=mix(a.x,side*31,k)
    a.y=mix(a.y,6,k)
    const d=(side<0?0:Math.PI)-a.angle
    a.angle+=Math.atan2(Math.sin(d),Math.cos(d))*k
  }
}

export function fanFlow(e,live){
  const b=e.combat
  const reverse=e.hp<e.max*.5 && b.even
  e.wind={ x:e.arena.x0+12,w:e.arena.width-24,speed:(reverse?-1:1)*e.face*(b.even?69:56)*(live?.76:1) }
}

function bladeFlight(g,e,upper) {
  const [x,y]=bladeSeat(e,upper)
  const side=e.face
  const tip=g.end+(side>0?491:21)
  const glide=upper?2.21:2.13
  const b={x,y,vx:0,vy:0,life:glide+.16,glide,enemy:true,bossShot:true,wing:true,
    startX:x,startY:y,turnX:tip,high:upper,side,age:0}
  e.vane[upper?'up':'down']=glide
  g.shots.push(b)
  e.cue='blade'
}

// The outbound and inbound arcs join with a vertical tangent at the far
// edge. The return follows the socket back into the moving aircraft.
export function stepBlade(g,b,dt){
  b.age+=dt
  const u=unit(b.age/b.glide)
  const [x,y]=bladeSeat(g.challenge.target,b.high)
  const back=ease((u-.55)/.45)
  const angle=Math.PI*u
  b.x=mix(mix(b.startX,x,back),b.turnX,Math.sin(angle))
  const lane=b.high?158:222
  b.y=mix(b.startY,y,back)+Math.sin(angle)*(lane-b.startY)
    +Math.sin(2*angle)*(b.high?-19:14)
  return u>=1
}

export function skyAttack(g,e,t,charge){
  const c=e.combat
  if(c.pattern===1){
    if(charge){
      const edge=g.end+(e.face<0?21:491)
      e.tell=[true,false].map(high=>[...bladeSeat(e,high),edge,high?158:222])
    }else if(c.fired<2 && t>.07+c.fired*.32)bladeFlight(g,e,c.fired++!==0)
    return
  }
  const paths=columnX.map((_,i)=>{
    const [x,y]=skyPod(e,i)
    return [x,y,x,floor-1]
  })
  if(e.hp<=e.info.hp*2)paths.reverse()
  if(charge){
    if(t>.5)e.tell=paths
    return
  }
  e.y=c.y-Math.sin(t*Math.PI)*39
  const i=Math.floor(t*5)-1
  if(i<4)e.tell=paths.slice(i+1)
  if(i>=0 && i<4){
    e.beams=[paths[i]]
    if(c.fired===i){
      c.fired++
      e.cue='beam'
      g.burst(paths[i][0],242,8,'#8afffd')
    }
  }
}
