import { play,mechanicalSound } from './audio.js'
import { flameTouches } from './weapons.js'
import { roof, antennaX, guardBase, guardStop, serviceDrop } from './rail-route.js'
import { floor } from './sectors.js'
import { bulkhead } from './rail-hold.js'

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const focus=g=>g.p.hidden && g.teammate.hp && !g.teammate.hidden?g.teammate:g.p

export function gunTruck(g,lane) {
  const {rail:a,time:t}=g
  const locked=g.room.kind==='boss'
  const p=focus(g)
  const reverse=locked && !p.hidden && p.x<g.end+69
  a.truck={x:g.camera-78,y:lane-18,at:t,hp:5,shots:0,angle:locked?-.48:0,locked,
    reverse,stop:reverse?162:30,rounds:locked?9:4,interval:locked?.4:.84}
  play('doorAlarm')
}
export function truckStep(g) {
  const {rail:a,time:t}=g,j=a.truck
  if(!j)return
  const age=t-j.at
  if(!j.exit && age>5.4)j.exit=t
  if(j.exit) {
    const u=t-j.exit
    j.x=g.camera+j.stop-(j.stop+92)*u*u
    if(u>1.1)a.truck=null
    return
  }
  j.x=g.camera+j.stop-(j.stop+78)*(1-clamp(age/1.28,0,1))**2
  if(j.locked) {
    // A broadside stays on the signalled deck even if the player drops
    // through a grate, switches character, or takes cover behind the box.
    j.angle=-.48*(1-clamp((age-.42)/.84,0,1))**2
  } else if(age<1.28 || age-1.75-j.shots*j.interval<-.22) {
    const p=focus(g)
    const angle=Math.atan2(p.y-16-j.y,Math.max(75,p.x-j.x))
    j.angle=p.hidden?0:clamp(angle,-.58,.58)
  }
  if(j.shots<j.rounds && age>=1.75+j.shots*j.interval) {
    j.shots++
    j.flash=t
    const dx=(j.reverse?-1:1)*Math.cos(j.angle),dy=Math.sin(j.angle)
    const speed=j.locked?205:159
    g.shots.push({x:j.x+34*dx,y:j.y+34*dy,vx:speed*dx,vy:speed*dy,enemy:true,
      bossShot:g.room.kind==='boss',rocket:true,missile:true,life:3.35})
    play('lob')
  }
}

export function hitTruck(g,b) {
  const j=g.rail.truck
  // Only the forward hub is exposed. A passing car should not die to
  // the player's existing stream of fire while the turret turns back.
  if(!j || j.exit || b.enemy || b.vx>=0 || j.x<g.camera ||
    Math.abs(j.x-b.x)>16 || Math.abs(j.y+5-b.y)>12)return false
  j.hp=Math.max(0,j.hp-(b.grenade?5:1))
  g.burst(j.x,j.y+4,j.hp?5:25,'#ff9734',j.hp?5:49)
  g.chargeHit(b.owner)
  if(!j.hp) {
    j.exit=g.time
    play('boom')
    g.score+=300
    g.emit('partBroken',{enemy:j})
    g.message('驱动轴破坏',1.08)
  } else play('armorPing')
  return true
}

export function setBeam(g,low=false,delay=1.8) {
  const guard=g.room.id==='relayCar'
  g.rail.beam={at:g.time,delay,x:g.camera+576,low,y:guard?146:low?139:101}
  play('doorAlarm')
}

// A high gate only shears the antenna and the fully extended pylon. During
// a low crossing, the steel beam moves through the visible upper lane.
export function stepBeam(g,dt) {
  const {rail:a,time:t,room:r,challenge:s}=g
  const b=a.beam
  if(!b)return
  const age=t-b.at
  if(age<b.delay)return
  const prev=b.x
  b.x-=dt*377
  if(!a.antennaCut && r.id==='serviceTail' && b.x<r.x0+antennaX) {
    a.antennaCut=t
    g.burst(r.x0+antennaX,99,13,'#ffffac')
    mechanicalSound('shear')
  }
  if(b.low)for(const hero of g.party) {
    if(hero.hp && hero.y<roof+25 && hero.x+7>=b.x-20 && hero.x-7<=prev+20)
      g.hurt(hero,{source:b})
  }
  if(s.railGuard && !s.broken && s.elevated && b.x<=s.railGuard.x+15 &&
      prev>s.railGuard.x+15) {
    s.railGuard.toppled=t
    s.railGuard.stunnedUntil=t+1.5
    mechanicalSound('shear')
    g.burst(b.x,b.y,25,'#9fffff',44)
    return true
  }
  if(b.x<g.camera-45)a.beam=null
}

export function cutPins(g,element,cone) {
  const {challenge:s,time:t,room:r}=g
  const e=s.railGuard
  if(s.broken || e.waiting || e.pushed || t-s.at<.54)return
  if(bulkhead(g,cone.x,cone.y,e.x,e.y))return
  if(s.pins>0 && element==='laser' && flameTouches(cone,e.x+13,s.pins===2?232:216,10,15)) {
    s.pins--
    e.pinAt=t
    g.burst(e.x+13,s.pins?232:216,18,'#faff82')
    play('armorPing')
    if(s.pins===0) {
      g.say('foe','嗯？',e,1)
      g.message('从左侧用气动推枪推上斜坡',2)
    } else g.message('限位销　1 / 2',.88)
  }
  if(s.pins===0 && element==='air' && flameTouches(cone,e.x,e.y,24,30)) {
    if(cone.dx<.65 || cone.x>=e.x){
      g.message('站在左侧，向右推上斜坡',1.18)
      return
    }
    e.pushed={x:e.x,at:t,end:r.x0+guardBase+415}
    g.shots=g.shots.filter(b=>!b.guardArc)
    play('latch')
  }
}

export function guardAction(e,g,dt) {
  const {challenge:s,time:t,room:r}=g
  if(e.waiting)return false
  const age=t-s.at
  if(s.broken) {
    const u=clamp((t-e.toppled)/.66,0,1)
    e.x=r.x0+guardBase+415-111*u
    e.y=191+27*u-27*Math.sin(u*Math.PI)
    if(t<e.stunnedUntil)return false
  } else if(e.pushed) {
    const u=clamp((t-e.pushed.at)/.48,0,1)
    e.x=e.pushed.x+(e.pushed.end-e.pushed.x)*u
    e.y=218-27*clamp((e.x-r.x0-guardBase-373)/42,0,1)
    if(!s.elevated && u===1) {
      s.elevated=t
      g.say('foe','等、等一下——',e,1.63)
      setBeam(g,false,1.36)
    }
    return false
  }
  if(!e.slam && age>.4) {
    e.slam=true
    g.shake=3
    play('stomp')
    g.burst(e.x-24,floor,12,'#99ffff')
  }
  if(age<1.38)return false
  const target=focus(g)
  if(!s.broken && s.pins) {
    e.x=Math.max(r.x0+guardStop,e.x-dt*11.5)
    e.face=-1
  } else if(s.broken) {
    e.face=target.x>e.x?1:-1
    if(Math.abs(target.x-e.x)>85){
      const atDoor=g.weaponDrops.some(d=>d.x===r.x0+serviceDrop && d.y>roof)
      e.x=clamp(e.x+e.face*20*dt,r.x0+(atDoor?guardStop:343),r.x1-42)
    }
  }
  e.cycle+=dt
  if(e.cycle>4.15) {
    e.cycle-=4.15
    e.fired=0
    e.round++
  }
  e.charging=e.cycle<.86
  if(e.round%2===0) {
    if(!e.fired && e.cycle>=.86) {
      e.fired++
      g.shots.push({enemy:true,x:e.x-28,y:floor-9,vx:-117,vy:0,hotWave:true,sandWave:18,life:3.7,guardArc:true})
      play('hammerHit')
    }
  } else if(e.fired<3 && e.cycle>=.86+e.fired*.37) {
    e.fired++
    if(!target.hidden) {
      const angle=Math.atan2(target.y-16-e.y,target.x-e.x)
      g.shots.push({enemy:true,x:e.x,y:e.y,vx:Math.cos(angle)*124,vy:Math.sin(angle)*124,life:3.8,guardArc:true})
      play('shoot')
    }
  }
  return true
}

export function cartAction(e,g,dt) {
  if(e.waiting)return false
  const {x0}=g.room
  const target=focus(g)
  e.face=target.x<e.x?-1:1
  e.cycle+=dt
  const t=e.cycle
  if(t>=3.7) {
    e.cycle=e.fired=0
    e.round++
  } else if(t<1.2) {
    const x=x0+(e.round%2===0?486:310)
    e.x+=clamp(x-e.x,-dt*159,dt*159)
  } else if(e.fired<6 && t>2+e.fired*.166) {
    const angle=Math.atan2((target.hidden?231:target.y-16)-e.y,target.x-e.x)
    e.fired++
    g.shots.push({x:e.x,y:e.y,vx:Math.cos(angle)*140,vy:Math.sin(angle)*140,enemy:true,life:3.6})
    play('shoot')
  }
  e.buried=e.x>x0+359 && e.x<x0+441
  return !e.buried
}
