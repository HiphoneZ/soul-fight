import { play } from './audio.js'
import { floor } from './sectors.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const unit=x=>clamp(x,0,1)
const ease=x=>unit(x)**2*(3-2*unit(x))

// The port is the same shoulder pivot and barrel used by the renderer.
// Local +x points forward. Neither the aim nor the shield follows a hero
// who vaults over the mech after its feet are planted.
export const mount={x:12,y:46,barrel:46}
function markGun(e,hero){
  if((hero.x-e.x)*e.face<0)return .16
  const dx=Math.max(24,(hero.x-e.x)*e.face-mount.x)
  const dy=hero.y-(hero.crouch?8:16)-(floor-mount.y)
  return clamp(Math.atan2(dy,dx),-.81,.69)
}

function volley(e,g,n){
  const strike=2.59+.51*e.fired
  if(e.fired===3 || n<strike-.41)return
  if(!e.aimMark){
    const angle=markGun(e,g.p)
    e.aimMark={angle,from:e.gunAngle,at:n,due:strike}
  }
  const a=e.aimMark
  e.gunAngle=a.from+(a.angle-a.from)*ease((n-a.at)/.15)
  if(n<strike)return
  const ux=e.face*Math.cos(a.angle),uy=Math.sin(a.angle)
  const x=e.x+e.face*mount.x+ux*mount.barrel
  const y=floor-mount.y+uy*mount.barrel
  g.shots.push({x,y,vx:188*ux,vy:188*uy,enemy:true,guardRound:true})
  e.flash=.13
  e.aimMark=null
  play('heavy')
  e.fired++
}

export function guardian(e,g,dt){
  const n=e.cycle,{p,room:r}=g
  const dx=p.x-e.x
  if(n<.82)e.face=Math.sign(dx)||e.face
  const gap=dx*e.face
  const before=e.x
  // At the shipyard this unit fights alongside a wave. Keep the independent
  // shield charge exclusive to its solo encounter.
  const solo=g.stageId==='jungle_outpost'
  if(n<.82){
    e.rush=null
    e.gunAngle=-.16
  }else if(solo && e.round && n<.95 && !e.rush && gap>65){
    const pass=clamp(e.x+e.face*Math.min(gap+69,240),r.x0+114,r.x1-64)
    const to=Math.abs(pass-p.x)<48?p.x-e.face*54:pass
    if((to-e.x)*e.face>32){
      e.rush={x:e.x,to}
      play('hammerWind')
    }
  }
  if(e.rush){
    const u=unit((n-1.48)/.50)
    e.x=e.rush.x+(e.rush.to-e.rush.x)*ease(u)
    if(u===1 && !e.rush.stopped){
      e.rush.stopped=true
      g.burst(e.x+e.face*26,floor-2,9,'#e3bb6d',31)
      play('stomp')
    }
  }else if(n<1.88 && gap>60){
    e.x+=e.face*36*dt
  }
  if(n<2 && !e.rush && gap>0 && gap<51 && p.y>212 && !p.hidden && !p.dash)
    p.x=clamp(p.x+e.face*dt*51,g.camera+13,r.x1-17)
  e.travel=(e.travel||0)+Math.abs(e.x-before)
  e.stepping=e.x!==before
  e.open=n>=2.16 && n<4.55
  if(e.open)volley(e,g,n)
  else if(n>4.55)e.gunAngle+=(-.16-e.gunAngle)*dt*10
  e.combat.phase=e.open?'attack':'windup'
  e.combat.fired=e.fired
  if(solo && e.hp<18 && !e.responded){
    g.say('foe','慢着、慢着！还没举好呢！',e,1.7)
    e.responded=true
  }
}

export const railY=58
export function warden(e,g,dt){
  const {p,room:r}=g
  const n=e.cycle
  const descent=unit((n-2.77)/.42)**2*ease((4.6-n)/.54)
  e.y=159+31*(1-ease((e.round+n)/.43))+47*descent
  e.combat={phase:n<2.77?'windup':'attack'}
  // Lock the carriage before arming its hooks. The second drop sets the
  // nearer claw across the hero's previous lane, instead of following a jump.
  if(n<2.14){
    const dx=p.x-e.x
    if(Math.abs(dx)>26 && n<1.8)e.face=Math.sign(dx)
    const offset=e.round%2?e.face*46:0
    const next=clamp(p.x-offset,r.x0+138,r.x0+421)
    e.x+=clamp(next-e.x,-90*dt,90*dt)
  }
  if(n>=.68 && !e.fired){
    const spacing=e.round%2?62:78
    const center=clamp(p.x,g.camera+spacing+13,r.x1-spacing-17)
    for(const side of [-1,0,1])g.shots.push({x:center+spacing*side,y:railY+6,
      wait:1.04,vy:286,vx:0,ice:true,enemy:true,hoarfrost:true})
    play('ice')
    e.fired=1
  }
  const wide=Boolean(e.round%2)
  const offset=wide?52:32
  const hooks=e.hooks={offset,down:descent,wind:unit((n-2.14)/.65)*ease((4.63-n)/.48)}
  if(n>=3.19 && e.fired===1){
    play('hammerHit')
    g.shake=3.5
    for(const side of [-1,1]){
      const x=e.x+side*offset
      g.burst(x,floor-1,10,'#c2ffff',41)
      g.shots.push({x,y:floor-5,vx:side*(wide?164:138),vy:0,enemy:true,sandWave:11,
        chill:true,life:1.58,frostFront:true})
    }
    e.fired++
  }
  if(n>=3.14 && n<3.37 && !p.hidden && p.y>floor-26 && Math.abs(Math.abs(p.x-e.x)-hooks.offset)<15)
    g.hurt(p,{source:e})
}
