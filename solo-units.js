import { play } from './audio.js'
import { applyEnemyHit } from './combat.js'
import { guardian, warden } from './sentry-duels.js'

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const carriers = ['cryo','arc','air','acid']
const siege = ['sentry','frostVan','driller','tesla']
function fire(g,e,x,y,vx,vy,rules={}) {
  g.shots.push({x:e.x+e.face*x,y:e.y+y,vx:e.face*vx,vy,enemy:true,...rules})
  e.flash=0.11
}

function engineer(e,g,dt,dx) {
  const p=g.p
  if (p.hidden) return
  const distance=Math.abs(dx)
  e.face=Math.sign(dx)||e.face
  const gas=e.kind==='air'
  const cryo=e.kind==='cryo'
  const acid=e.kind==='acid'
  const range=acid?228:gas?148:cryo?136:191
  if (distance>range && e.cool>0.48) {
    const next=e.x+dt*e.face*37
    if (g.room.platforms.some(s=>s.ground && next>=s.x+15 && next<=s.x+s.w-15)) e.x=next
  }
  if (distance>range+45) return
  e.cool-=dt
  if (e.cool>0) return
  if (acid) {
    const vx=clamp((distance-15)/0.82,64,310)
    fire(g,e,18,-5,vx,-124,{gravity:380,venom:true})
    play('lob')
  } else if (gas) {
    fire(g,e,18,-3,196,0,{gust:true,life:0.84})
    play('rush')
  } else if (cryo) {
    fire(g,e,18,-3,96,0,{chill:true,life:1.7})
    play('ice')
  } else {
    fire(g,e,18,-5,167,clamp((p.y-15-e.y)*0.7,-80,55),{electric:true,arcHop:g.time,life:1.7})
    play('arcShot')
  }
  e.cool=2.65
}

function mini(e,g,dt) {
  const {p,room:r,time:t} = g
  const dx=p.x-e.x
  const direction = Math.sign(dx)||e.face
  const phase = e.cycle
  if (e.kind==='sentry' || e.kind==='frostVan') {
    const frost=e.kind==='frostVan'
    if (phase<1.5) {
      e.face=direction
      if (Math.abs(dx)>88) e.x+=direction*dt*36
    }
    e.aiming=phase>1.02 && phase<1.65
    if (phase>=1.65 && e.fired<4 && phase>=1.65+e.fired*0.18) {
      fire(g,e,27,-1,frost?120:197,frost && e.fired>1?-(e.fired-1)*64:0,frost?{chill:true}:{})
      e.fired++
      play(frost?'ice':'volley')
    }
    e.venting=phase>2.36
  } else if (e.kind==='driller') {
    if (phase<1.8) {
      e.face=direction
      e.y=157+Math.sin(t*3.3)*9
    }
    if (phase>=0.47 && phase<1.8 && e.fired<2 && phase>0.47+e.fired*0.37) {
      fire(g,e,19,5,102,36-e.fired*50,{bubble:true,hp:2,life:4})
      e.fired++
      play('bubble')
    }
    e.tell=phase>1.64 && phase<2.3 ? [[e.x,e.y,e.x+e.face*248,e.y]] : null
    if (phase>2.3 && phase<3.14) e.x=clamp(e.x+e.face*dt*319,r.x0+746,r.x1-52)
  } else {
    const y=e.round%2===0?229:160
    const beam=[[e.x-10,y,g.room.x0+8,y]]
    e.tell=phase>0.58 && phase<1.7?beam:null
    e.beams=phase>=1.7 && phase<2.45?beam:null
    if (e.beams && !e.fired) {e.fired++;play('beam')}
    e.x+=Math.sin(t*1.12)*dt*57
  }
  e.cycle+=dt
  if (e.cycle>=(e.kind==='tesla'?2.95:4.18)) {
    e.cycle=0
    e.round++
    e.fired=0
  }
}

function turtle(e,g,dt) {
  const diver=e.kind==='diver'
  const t=e.cycle
  if (g.challenge.broken) {
    e.y=226
    e.x+=Math.sin(g.time*3)*dt*62
    return
  }
  if (t<1.25) {
    e.face=e.x-g.room.x0>310?-1:1
    e.x+=e.face*dt*43
  }
  e.rolling=t>=1.74 && t<2.98
  e.tell=t>=1.25 && t<1.74?[[e.x,e.y+10,e.x+e.face*176,e.y+10]]:null
  if (e.rolling) e.x+=e.face*dt*(diver?112:159)
  e.x=clamp(e.x,g.room.x0+119,g.room.x1-76)
  if (t>=3.38 && e.fired===0) {
    e.face=Math.sign(g.p.x-e.x)||e.face
    e.fired++
    if (diver) {
      for (const vy of [-29,20]) fire(g,e,29,-2,91,vy,{bubble:true,life:3.6,hp:1,chill:true})
      play('bubble')
    } else {
      for (const vy of [-86,-29,7]) fire(g,e,29,-4,154,vy,{life:1.65})
      play('volley')
    }
  }
}

function prism(e,g) {
  const t=e.cycle
  const mirror=g.challenge.mirror
  e.face=-1
  const lane=[[e.x-22,e.y-3,g.room.x0+3,224]]
  e.tell=t>0.9 && t<2.58?lane:null
  if (t>=2.58 && !e.fired) {
    e.fired=1
    play('beam')
    e.reflected=mirror.aligned
    if (e.reflected) {
      mirror.aligned=false
      mirror.reflectedAt=g.time
      g.challenge.reflection=[[e.x-15,219,mirror.x,215,e.x,195]]
      g.shake=4
      if (e.hp===1) g.emit('eliteBroken',{enemy:e})
      applyEnemyHit(g,e,{kind:'environment',damage:1,owner:g.p,weapon:'air'})
      if (e.hp) g.say('foe','咳咳……这炮怎么这么狠！',e,1.6)
    }
  }
  e.beams=t>=2.58 && t<3.15 && !e.reflected?lane:null
  if (t>=3.1) g.challenge.reflection=null
}

function elite(e,g,dt) {
  if (e.kind==='guardian') guardian(e,g,dt)
  else if (e.kind==='warden') warden(e,g,dt)
  else if (e.kind==='prism') prism(e,g)
  else turtle(e,g,dt)
  e.cycle+=dt
  if (e.cycle>=4.82) { e.cycle=0; e.fired=0; e.round++ }
}

export function updateSoloUnit(e,g,dt) {
  const {p,time:t,room:r}=g
  const dx=p.x-e.x
  e.flash=Math.max(0,(e.flash||0)-dt)
  if (e.kind==='searchlight') {
    e.noContact=true
    e.angle=Math.sin(t*1.54+e.origin)*0.59
    if (!p.hidden && p.y>e.y && Math.abs(dx-(p.y-e.y-14)*Math.tan(e.angle))<8+(p.y-e.y)*0.19) {
      if (!g.challenge.alarm) {
        g.challenge.alarm=true
        g.message('警报！  ·  警卫加速开火',1.6)
        play('doorAlarm')
      }
    }
  } else if (e.kind==='mine') {
    e.noContact=true
    if (!p.hidden && !e.fuse) {
      e.face=Math.sign(dx)||e.face
      if (Math.abs(dx)>34) e.x+=dt*e.face*51
      if (Math.hypot(dx,p.y-14-e.y)<70) {
        e.fuse=t+0.6
        play('redWarn')
      }
    }
    if (e.fuse && t>=e.fuse) {
      if (Math.hypot(dx,p.y-14-e.y)<79) g.hurt(p,{source:e})
      e.hp=0
      g.burst(e.x,e.y,18,'#ff5739',68)
      play('boom')
      if(g.gate && g.gate.alive) g.gate.alive.delete(e)
    }
  } else if (carriers.includes(e.kind)) engineer(e,g,dt,dx)
  else if (siege.includes(e.kind) || e.kind==='guardian' || !g.info.duo && e.rank==='elite') {
    if (!g.gate || !g.gate.engaged) { e.noContact=true;return true }
    e.noContact=false
    if (e.rank==='elite') elite(e,g,dt)
    else mini(e,g,dt)
    if (e.kind!=='driller') e.x=clamp(e.x,r.x0+57,r.x1-58)
  } else return false
  return true
}
