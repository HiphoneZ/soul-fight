import { play } from './audio.js'
import { floor } from './sectors.js'

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const periods={
  welder:2.75,glider:2.4,spider:2.25,lightblade:2.65,orbit:3.2,
  launcher:3.5,nest:4.35,turbine:3.6,commander:3.4,redTank:3.95,
  scorpion:3.7,symbiote:3.6,maglev:3.35,smelter:4.1,archon:3.85
}
function shot(g,e,dx,dy,vx,vy,features={}) {
  g.shots.push({x:e.x+dx*e.face,y:e.y+dy,vx:e.face*vx,vy,life:3,enemy:true,...features})
  e.flash=0.09
}
function groundWave(g,e,h,hotWave=false) {
  for (const vx of [-185,185]) shot(g,e,0,floor-e.y-h/2,vx,0,{sandWave:h,hotWave})
  play('stomp')
  g.burst(e.x,242,12,hotWave?'#fa5a23':'#ffcd83')
}
function volley(g,e,p,count,speed) {
  const a=Math.atan2(p.y-16-e.y,Math.max(30,Math.abs(p.x-e.x)))
  for(let i=0;i<count;i++) {
    const b=a+(i-(count-1)/2)*0.23
    shot(g,e,e.w,0,speed*Math.cos(b),speed*Math.sin(b),{electric:true})
  }
  play('volley')
}
function marks(g,e,p,t) {
  if (!e.landing) {
    const from=g.camera
    e.landing=[-83,0,83].map(x=>clamp(p.x+x,from+21,from+491))
  }
  if (e.fired<3 && t>=0.95+e.fired*0.24) {
    const dest=e.landing[e.fired++]
    const dx=dest-e.x-19*e.face
    const flight=1.16
    shot(g,e,19,-13,e.face*dx/flight,(floor-e.y+7)/flight-230*flight,{gravity:460,artillery:true})
    play('heavy')
  }
  if(t>2.78) e.landing=null
}
function glide(e,g,p,dt) {
  if (!e.path) {
    const x=clamp(e.origin-136,g.room.x0+37,g.room.x1-37)
    const deck=g.room.platforms.filter(s=>s.x<x+s.w && s.y>e.base+25)
      .sort((a,b)=>Math.abs(x-clamp(x,a.x,a.x+a.w))-Math.abs(x-clamp(x,b.x,b.x+b.w)) || a.y-b.y)[0]
    e.path={x:clamp(x,deck.x+12,deck.x+deck.w-12),y:deck.y-14,age:0}
  }
  const path=e.path
  path.age+=dt
  const k=Math.min(1,path.age/1.45)
  e.x=e.origin+(path.x-e.origin)*k
  e.y=e.base+(path.y-e.base)*k**1.55
  if (!e.fired && k>0.49) {
    e.fired=1
    volley(g,e,p,2,161)
  }
  if (k===1) {
    // Keep the guide id and loot of the glider after folding its wings.
    e.landed=true
    e.w=11
    e.h=14
    e.cool-=dt
    if(e.cool<=0) {
      volley(g,e,p,1,175)
      e.cool=1.95
    }
  }
}
function fieldUnit(e,g,p,t,dt) {
  const d=p.x-e.x
  const facing=Math.sign(d)||e.face
  if (e.kind==='glider') {
    e.face=facing
    glide(e,g,p,dt)
  } else if (e.kind==='spider') {
    e.x=e.origin+Math.sin(t*2.79)*44
    e.y=e.base+Math.sin(t*5.6)*3
    if (t>1.1 && !e.fired) {
      e.fired=1
      shot(g,e,0,12,clamp(d*e.face*0.76,-65,65),48,{gravity:205,slag:true})
      play('vent')
    }
  } else if (e.kind==='lightblade') {
    if(t<1.15) {
      e.face=facing
      if (Math.abs(d)>97) e.x+=e.face*dt*60
      if (t>0.62) e.lane=[e.x,e.x+e.face*134,28]
    } else if (t<1.46) {
      e.x+=e.face*dt*378
      e.beams=[[e.x,e.y,e.x+e.face*34,e.y]]
      if(!e.fired) {e.fired=1;play('blade')}
    }
    const base=g.room.platforms.find(s=>Math.abs(e.base+17-s.y)<6 && e.origin>=s.x && e.origin<=s.x+s.w)
    if (base) e.x=clamp(e.x,base.x+12,base.x+base.w-12)
  } else {
    const orbit=e.kind==='orbit'
    if (orbit) {
      e.x=e.origin+Math.sin(t*1.96)*30
      e.y=e.base+Math.cos(t*1.96)*13
    }
    if (t<0.74) {
      e.face=facing
      e.markX=p.x
      e.markY=p.y-16
    } else {
      const x=e.x+e.face*15
      const y=e.y-(orbit?0:3)
      const dx=orbit ? e.markX-x : e.face*425
      const dy=orbit ? e.markY-y : 0
      const m=orbit?415/Math.max(1,Math.hypot(dx,dy)):1
      const beam=[x,y,x+m*dx,y+m*dy]
      if(t<1.46) e.tell=[beam]
      else if (t<1.69) {
        if(!e.fired) { e.fired=1;play('beam') }
        e.beams=[beam]
      }
    }
  }
}

function chief(e,g,p,t,dt) {
  if (e.kind==='commander') {
    e.braced=t<1.6
    if (t<0.82) {
      e.face=Math.sign(p.x-e.x)||e.face
      if (t>0.3) e.lane=[e.x,e.x+e.face*126,44]
    } else if (t<1.2) e.x+=e.face*dt*310
    else if (t>1.8 && !e.fired) {
      e.fired=1
      e.face=Math.sign(p.x-e.x)||e.face
      volley(g,e,p,3,200)
    }
    return
  }
  e.face=Math.sign(p.x-e.x)||e.face
  if (e.kind==='launcher') {
    if(e.fired<2 && t>=0.8+e.fired*0.47) {
      e.fired++
      shot(g,e,27,-14,133,-34,{missile:true,bubble:true,hp:2,life:3})
      play('heavy')
    } else if(e.fired>=2 && e.fired<6 && t>=2.2+(e.fired-2)*0.15) {
      e.fired++
      shot(g,e,23,12,199,0)
      play('volley')
    }
  } else if (e.kind==='nest') {
    if (e.fired<2 && t>0.8+0.54*e.fired) {
      e.fired++
      if (g.enemies.filter(a=>a.hatchling && a.hp).length<3) {
        const hatch=g.spawnFromPort('wing','escort')
        hatch.hatchling=true
        hatch.side=e.fired===1?-1:1
        play('hatch')
      }
    } else if (t>2.2 && e.fired===2) {
      e.fired++
      volley(g,e,p,4,168)
    }
  } else if (e.kind==='turbine') {
    const plane=e.round%2===0 ? 220 : 152
    e.y+=clamp(plane-e.y,-152*dt,152*dt)
    e.x=e.origin+Math.sin(t*1.74)*27
    const x=e.x+e.face*19,y=e.y+4
    if (t<0.55) e.markY=p.y-25
    const end=e.face<0?g.camera:g.camera+512
    const beam=[x,y,end,y+(e.markY-y)*Math.abs(end-x)/Math.max(55,Math.abs(p.x-x))]
    if (t>=0.55 && t<1.32 || t>=1.53 && t<2.14) e.tell=[beam]
    if (t>=1.32 && t<1.53 || t>=2.14 && t<2.35) {
      if (e.fired<(t<2?1:2)) {e.fired++;play('beam')}
      e.beams=[beam]
    }
  } else if (t<2.81) marks(g,e,p,t)
}

function elite(e,g,p,t,dt) {
  const left=g.room.x0
  if (e.cracked && e.kind!=='scorpion') {
    e.noContact=true
    if (e.kind==='maglev') {
      const age=g.time-e.liftedAt
      e.y=age<0.35 ? 153-age*223 : Math.min(220,75+(age-0.35)**2*491)
    }
    if (e.kind==='smelter') e.rolling=false
    return
  }
  if (e.kind==='scorpion') {
    if (e.cracked) {e.x+=Math.sin(g.time*24)*dt*32;return}
    if (t<0.9) {
      e.face=Math.sign(p.x-e.x)||e.face
      e.lane=[e.x,e.x+e.face*150,33]
    } else if (t<1.49) e.x+=e.face*dt*243
    else if (t>2.51 && !e.fired) {e.fired++;groundWave(g,e,23)}
  } else if (e.kind==='symbiote') {
    const edge=e.x-22
    if (t<0.82) e.tell=[[edge,190,left+37,238],[edge,190,left+37,95]]
    else if (t<1.69) e.beams=[[edge,190,left+37,235-(t-0.82)*157]]
    else if (t>2.29 && !e.fired) {
      e.fired++
      shot(g,e,22,-14,128,-27,{bubble:true,electric:true,hp:2})
      play('arcShot')
    }
  } else if (e.kind==='maglev') {
    e.face=Math.sign(p.x-e.x)||e.face
    e.y=152+Math.sin(2*t)*19
    if (t<1.44) g.wind={x:left+10,w:553,speed:e.face*58}
    if (t>=1.45 && !e.fired) {e.fired++;volley(g,e,p,3,179)}
  } else if (e.kind==='smelter') {
    e.rolling=t>1.34 && t<2.44
    if (t<0.88) e.face=Math.sign(p.x-e.x)||e.face
    if (t>=0.74 && !e.fired) {e.fired++;groundWave(g,e,30,true)}
    if (t>0.98 && t<1.34) e.lane=[e.x,e.x+e.face*295,42]
    if (e.rolling) e.x+=e.face*dt*251
    if (t>=2.44) e.x+=clamp(left+308-e.x,-126*dt,126*dt)
  } else if (e.kind==='archon') {
    // Covers both ends of the main deck. The raised ledges stay clear.
    // A calibrated mirror intercepts at muzzle time, before contact checks
    // on this tick. Machinery handles the reflected hit on the following tick.
    if (!e.deck) e.deck=[211,225,239].map(y=>[left,y,g.room.x1,y])
    if (t<1.7) e.tell=e.deck
    else if (t<2.18 && e.reflectedRound!==e.round) {
      e.firing=true
      if (!g.challenge.devices.some(d=>d.id==='siegeMirror' && d.aligned)) e.beams=e.deck
      if (!e.fired) { e.fired++;play('beam') }
    } else if (t>2.66 && e.fired<2) {
      e.fired=2
      e.x=left+(e.round%2?482:361)
      g.burst(e.x,e.y,10,'#7adfff')
      shot(g,e,25,-19,110,-47,{bubble:true,hp:1})
    }
  }
}
export function updateDuoUnit(e,g,dt) {
  if (!Object.hasOwn(periods,e.kind)) return false
  e.lane=e.beams=e.tell=null
  e.firing=false
  e.flash=Math.max(0,(e.flash||0)-dt)
  e.noContact=e.waiting || g.time<e.stunnedUntil
  if (e.noContact) return true
  const p=g.p.hidden && g.teammate.hp && !g.teammate.hidden?g.teammate:g.p
  if (p.hidden && !e.cycle && e.rank==='grunt') return true
  const period=periods[e.kind]
  e.cycle=(e.cycle||0)+dt
  if (e.cycle>period) {
    e.round++
    e.cycle-=period
    e.fired=0
  }
  if (e.rank==='grunt') fieldUnit(e,g,p,e.cycle,dt)
  else if (e.rank==='miniboss') chief(e,g,p,e.cycle,dt)
  else elite(e,g,p,e.cycle,dt)
  if (e.kind!=='glider') e.x=clamp(e.x,g.room.x0+e.w,g.room.x1-e.w)
  return true
}
