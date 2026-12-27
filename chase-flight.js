import { gunships, passes, patrolLength } from './chase-course.js'

// The point just below the rotor shaft is the origin in all seven views.
// No part of this flight plan reads the player, lane or suspension.
const clamp=n=>Math.min(1,Math.max(n,0))
const ease=n=>n*n*(3-2*n)
const lerp=(a,b,k)=>a+(b-a)*k
const pose=(angle,f,squad)=>{
  const arc=Math.sin(f*Math.PI),sway=Math.sin(2*f*Math.PI)
  if(angle===1)return [28+f*12,22+arc*[6,-2,3][squad]+squad]
  if(angle===2)return [96+sway*[8,-10,10][squad],26+arc*[7,10,-3][squad]]
  return [300-f*31+arc*[2,-11,11][squad],39+arc*[9,-6,2][squad]]
}

export function mountFalcon(e){
  // Centre of the chin bearing in side view, before the helicopter banks.
  const dx=e.angle===1?34.6:-34.6,dy=16.4
  const co=Math.cos(e.bank),si=Math.sin(e.bank)
  return [e.x+dx*co-dy*si,e.y+dx*si+dy*co]
}

export function hitFalcon(e,dx,dy){
  const co=Math.cos(e.bank),si=Math.sin(e.bank)
  const x=(dx*co+dy*si)*(e.angle===1?-1:1)
  const y=dy*co-dx*si
  // Nose, cabin and tail boom. Both rotor discs and the long gun are clear.
  if(x>=-43 && x< -25)return y>2-(x+43)*.53 && y<14+(x+43)*.17
  if(x>=-25 && x<=27)return y>=-8 && y<=19
  return x>27 && x<61 && y>3 && y<11-(x-27)*.11
}

export const barrelReach=19
// Same five shots per group, same centre white core. The second flight
// rakes back, the third alternates the two bearings on successive groups.
export function sweepBearing(e,i) {
  const reverse=e.squad===1 || e.squad===2 && Math.floor(e.rounds/5)%2===0
  const slot=(reverse?2-i:i-2)
  return [Math.PI-.66,1.21,1.32][e.angle]+slot*[.176,.154,.163][e.angle]
}

// Depth is a continuous path across the causeway. No read of the lane
// being occupied or approached. Successive groups rake a different strip.
export function sweepDepth(e,i){
  const sweep=Math.floor(e.rounds/5)
  const arc=[.27,-.83,1.22][e.angle]+e.squad*2.04+sweep*2.48
  return 213+39*Math.sin(arc+(i-2)*.26)
}
export const crossesDeck=(b,y)=>Math.abs(b.depth-y)<=20

export function flyFalcon(e,m,frame){
  const d=m-e.m
  const squad=e.squad=gunships.indexOf(e.m)
  const pass=passes.find(p=>d>=p.start && d<p.end)
  const tilt=e.hp<e.maxHp/2?-.078:0
  if(!pass){
    const k=passes.findLastIndex(p=>p.end<=d)
    const a=passes[k],b=passes[k+1]
    const u=ease(clamp((d-a.end)/((b?b.start:patrolLength)-a.end)))
    const [x,y]=pose(a.angle,1,squad)
    const [tx,ty]=b?pose(b.angle,0,squad):[618,-19]
    e.x=lerp(x,tx,u)
    e.y=lerp(y,ty,u)-Math.sin(Math.PI*u)*(b?4:27)
    e.bank=tilt+Math.sin(Math.PI*u)*(k===1?.11:-.15)
    const swing=ease(clamp((u-.21)/.58))
    e.turn=k===0?swing:b?1:1-swing
    e.inRange=false
    e.cannon=lerp(e.lastBearing,b?[Math.PI-.66,1.21,1.32][b.angle]:.58,u)
    if(d>=patrolLength)e.escaped=true
    return
  }
  e.angle=pass.angle
  const f=(d-pass.start)/(pass.end-pass.start)
  const [x,y]=pose(e.angle,f,squad)
  const enter=clamp(1-d/23)
  e.x=x-105*enter*enter
  e.y=y
  e.turn=e.angle===1?0:1
  e.bank=(tilt+.045*Math.sin(f*Math.PI*2))*(e.angle===1?-1:1)
  e.inRange=enter<.61
  if(e.pass!==pass){
    e.pass=pass
    e.nextRound=frame
    e.rounds=0
    e.cannon=e.lastBearing=sweepBearing(e,0)
  }
  // Only between shots does the gun traverse. A launched round is ballistic.
  const span=e.rounds%5?9:84
  const blend=ease(clamp(1-(e.nextRound-frame)/span))
  e.cannon=lerp(e.lastBearing,sweepBearing(e,e.rounds%5),blend)
}
