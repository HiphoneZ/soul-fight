import { applyEnemyHit } from './combat.js'
import { updateBoss, bossCore, bossPorts } from './bosses.js'
import { flameTouches } from './weapons.js'
import { createEnemy } from './enemies.js'
import { beginEnemyEntry } from './rooms.js'
import { floor } from './sectors.js'
import { play } from './audio.js'

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const at=(g,n)=>g.end+n
const twoPi=Math.PI*2

function salvo(g,x,y,vx,vy,traits) {
  g.shots.push({x,y,vx,vy,life:2.3,bossShot:true,enemy:true,...traits})
}
function stamp(g,e) {
  e.pose.stomp=true
  e.cue='stomp'
  for(const dir of [-1,1])
    salvo(g,e.x,236,dir*196,0,{sandWave:24,hotWave:true})
}
function falling(g,e,t,charge,intercept) {
  const c=e.combat
  if (!c.marks) {
    const center=clamp(c.targetX,at(g,115),at(g,397))
    c.marks=[center,center+97,center-97]
  }
  const power=e.info.model==='welder'
  const marks=c.marks
  e.tell=[]
  for (let i=0;i<marks.length;i++) {
    const x=marks[i]
    const age=t-0.18*i
    if (charge || age<0.19) e.tell.push([x,58,x,floor-3])
    else if (age<0.29) {
      e.beams ||= []
      e.beams.push([x,52,x,floor-4])
      if (c.fired===i) {
        c.fired++
        g.shake=3
        g.burst(x,241,13,'#ff8d49',39)
        if (power && !i) stamp(g,e)
        else play(intercept?'heavy':'hammerHit')
      }
    }
  }
  if (!charge && power && !c.rain && t>=0.43) {
    c.rain=true
    for (let i=-3;i<=3;i++)
      salvo(g,marks[0],228,i*61,-146-Math.abs(i)*24,{gravity:377,slag:true})
  }
}
function special(g,e,t,charge,launch) {
  const c=e.combat
  const model=e.info.model
  const side=c.direction
  const origin=g.end
  const edge=side<0?origin+9:origin+503
  const x=e.x, y=e.y
  if (model==='drill') {
    e.wind={x:origin,w:512,speed:-side*(charge?38:84)}
    if (charge) {
      e.lane=[x,edge,21]
      return
    }
    e.x=c.x+side*54*Math.sin(t*Math.PI)
    if (c.fired<4 && t>0.06+c.fired*0.21) {
      c.fired++
      const dx=clamp(Math.abs(x-c.targetX),110,326)
      salvo(g,x+side*65,y-13,side*dx*0.86,-235,{gravity:441,scrap:true})
      if (c.fired%2) salvo(g,x+side*48,floor-9,side*201,0,{sandWave:19})
      e.cue='heavy'
    }
  } else if (model==='hive') {
    e.y=(charge?e.y:c.y)-(!charge?Math.sin(t*Math.PI)*28:0)
    const lower=e.y+33
    if (charge) {
      e.tell=[[x-27,lower,x-88,232],[x+27,lower,x+88,232]]
      return
    }
    if (t>0.11 && !c.fired) {
      c.fired++
      for(let i=0;i<14;i++) {
        const a=i*twoPi/14
        salvo(g,x,lower,Math.cos(a)*139,Math.sin(a)*139,{sonic:true})
      }
      launch(x-29,lower,-1)
      launch(x+31,lower,1)
      e.cue='hatch'
    }
  } else if (model==='angel') {
    if (c.pattern===1) {
      if (charge) {
        e.tell=[[x,153,edge,153],[x,226,edge,226]]
        return
      }
      if(c.fired<2 && t>0.07+c.fired*0.32) {
        const altitude=c.fired++?151:220
        salvo(g,x+side*26,altitude,side*366,0,
          {wing:true,baseY:altitude-43,turn:-side*338,life:2.2})
        e.cue='blade'
      }
    } else {
      const paths=[67,186,316,442].map(n=>[origin+n,54,origin+n,247])
      if (charge) e.tell=paths
      else {
        e.y=c.y-Math.sin(t*Math.PI)*64
        const i=Math.floor(t*5)-1
        if(i<4) e.tell=paths.slice(i+1)
        if (i>=0 && i<4) {
          e.beams=[paths[i]]
          if (c.fired===i) {c.fired++;e.cue='beam';g.burst(paths[i][0],242,6,'#8afffd')}
        }
      }
    }
  } else if (model==='welder') {
    e.pose.gun.angle=charge?0.44*t:0.44-0.77*clamp(t*5,0,1)
    falling(g,e,t,charge,false)
  } else if (model==='eclipse') {
    if (!e.info.bossSprite.arms) {
      const center=clamp(c.targetX+35*side,origin+66,origin+446)
      const force=charge?25:68
      g.gravityWell={x:center,power:force}
      e.lane=[center-43,center+43,38]
      if (!charge && t>0.67 && t<0.94) {
        e.beams=[[center,75,center,floor],[center-38,234,center+38,234]]
        if(!c.fired) {c.fired++;g.burst(center,228,28,'#ff356f',95);e.cue='heavy'}
      } else e.tell=[[center,70,center,247]]
    } else if (c.pattern===1) {
      const [a,b]=bossPorts(e)
      const near=clamp(c.targetX-62,origin+22,origin+344)
      const paths=[[...a,near,71,near,248],[...b,near+123,66,near+123,248]]
      e.component=b
      if (charge) e.tell=paths
      else if (t<0.77) {
        e.beams=paths
        if(!c.fired) {c.fired++;e.cue='beam'}
      }
    } else {
      const [a,b]=bossPorts(e)
      const actual=c.direction===-1?a:b
      if (charge) e.tell=[a,b].map(pt=>[...pt,c.targetX,c.targetY])
      else if(c.fired<5 && t>0.04+c.fired*0.13) {
        const angle=Math.atan2(c.targetY-actual[1],c.targetX-actual[0])+(c.fired++-2)*0.065
        salvo(g,...actual,Math.cos(angle)*225,Math.sin(angle)*225)
        e.cue='volley'
      }
    }
  } else if (!e.info.overload) {
    falling(g,e,t,charge,true)
  } else {
    const spot=clamp(c.targetX,origin+85,origin+427)
    const cross=[[spot-71,111,spot+70,246],[spot+71,111,spot-70,246]]
    if (charge || t<0.41) e.tell=cross
    if (!charge) {
      const leap=clamp(t*1.57,0,1)
      e.x=c.x+(spot-c.x)*leap
      e.y=210-120*Math.sin(Math.PI*leap)
      e.pose.slash=t>0.35 && t<=0.66
      if (t>=0.41 && t<0.66) e.beams=cross
      if (t>0.62 && !c.fired) {c.fired++;stamp(g,e)}
    }
  }
}

function interrupt(g,e,tools,message) {
  const s=g.challenge
  if (s.triggered) return
  s.triggered=true
  s.interruptedAt=g.time
  g.shots=g.shots.filter(b=>!b.bossShot)
  e.buried=false
  e.y=210
  e.x=clamp(e.x,g.end+94,g.end+418)
  e.mound=e.lane=e.tell=e.beams=e.component=e.hotFloor=e.welding=e.wind=null
  e.combat={phase:'recovery',at:g.time,x:e.x,y:e.y,interrupted:true}
  g.shake=6
  g.burst(e.x,e.y,34,'#ffbe59',110)
  g.emit('bossEgg',{enemy:e,tools})
  play('boom')
  g.message(message+'　·　弱点 4.5 秒',1.55)
  applyEnemyHit(g,e,{kind:'environment',owner:g.p,egg:true,damage:e.info.hp/2,x:e.x,y:e.y})
}

function detonate(g,d,flame) {
  const s=g.challenge
  d.spent=true
  d.at=g.time
  g.burst(d.x,d.y,38,'#ff9443',94)
  const nearby=g.enemies.filter(e=>e.hp && e!==s.target && !e.entry && Math.hypot(e.x-d.x,e.y-d.y)<140)
  for(const e of nearby) applyEnemyHit(g,e,{kind:'environment',owner:g.p,damage:5,x:e.x,y:e.y})
  g.emit('barrelBlast',{affected:nearby.length+1})
  interrupt(g,s.target,flame?['air','flamer']:['air'],'重油引爆')
}

export function bossBullet(g,b) {
  const s=g.challenge
  if (g.info.model!=='drill' || s.triggered || b.owner!==g.p) return false
  const [d]=s.devices
  if (d.armed && Math.abs(b.x-d.x)<18 && Math.abs(b.y-d.y)<27) {
    detonate(g,d,false)
    return true
  }
  return false
}

export function bossInteraction(g,element,cone) {
  const s=g.challenge
  const e=s.target
  if (s.triggered || !e.hp || !e.combat) return
  const [d,cable]=s.devices
  if (e.info.model==='drill') {
    if (!flameTouches(cone,d.x,d.y,22,21)) return
    if (element==='air' && e.mound && !d.armed) {
      d.from=d.x
      d.x=clamp(e.mound,g.end+28,g.end+484)
      d.armed=true
      d.at=g.time
      g.burst(d.x,234,14,'#ffad56')
      play('metalDoor')
    } else if (element==='fire' && d.armed) detonate(g,d,true)
  } else if (e.info.model==='welder') {
    const c=e.combat
    if(element==='ice' && c.even && !c.special && ['windup','attack'].includes(c.phase) &&
        (flameTouches(cone,d.x,d.y,16,25)||flameTouches(cone,e.x,e.y,45,34))) {
      d.clean=true
      d.at=g.time
      e.hotFloor=e.beams=e.tell=null
      g.burst(d.x,d.y,24,'#b9fcff')
      play('ice')
    }
    if (element==='laser' && d.clean && flameTouches(cone,cable.x,cable.y,19,51)) {
      cable.spent=true
      cable.at=g.time
      interrupt(g,e,['cryo','welder'],'配重砸落')
    }
  } else if(e.info.model==='angel' && element==='electric') {
    for(const b of g.shots) if(b.wing && b.hp!==0 && flameTouches(cone,b.x,b.y,15,9)) {
      b.hp=0
      g.effects.push({kind:'arc',at:g.time,life:0.21,links:[[cone.x,cone.y],[b.x,b.y],bossCore(e)]})
      applyEnemyHit(g,e,{kind:'tool',owner:g.p,weapon:'arc',damage:17,element:'electric',x:e.x,y:e.y})
      play('arcShot')
      if(!g.result) g.message('翼刃逆流',0.92)
      break
    }
  } else if (e.info.model==='angel' && element==='fire' && e.wind && cone.dx*e.wind.speed>0) {
    if (!s.fireWall || s.fireWall.until<g.time) {
      s.fireWall={x:cone.x,y:cone.y,step:cone.dx,until:g.time+1,at:g.time}
      g.message('借风引燃',0.85)
    }
  }
}
export function neededForBoss(g) {
  const s=g.challenge
  if (!g.info.bossEgg || s.triggered || g.finale) return
  const d=s.devices[0]
  if (g.info.model==='drill') return d.armed ? null : 'air'
  return d.clean?'welder':'cryo'
}

export function updateDuoBoss(g,e,dt) {
  const {challenge:s,p,time:t,teammate:ally}=g
  const watched=p.hidden && ally.hp && !ally.hidden ? ally : p
  if (p.ground && !p.hidden && p.cool>0 && g.readyTicks<1200) {
    const spot=e.firingSpot
    if (!spot || spot.pilot!==p.pilot || Math.abs(spot.x-p.x)>20 || spot.y!==p.y)
      e.firingSpot={pilot:p.pilot,x:p.x,y:p.y,since:t}
  } else e.firingSpot=null

  const count=()=>g.enemies.filter(unit=>unit.bossSupport && unit.hp).length
  function launch(x,y,side) {
    if(count()>=3) return
    const healer=e.hp<=e.max/2 && side>0
    const a=createEnemy(x,y,healer?'repair':'escort',g.info)
    a.side=side
    a.bossSupport=true
    if(e.round===1) a.drop=side<0?'G':'H'
    else if(e.round===3 && side<0) a.drop='R'
    beginEnemyEntry(a,{id:'hangar',type:'bgShutter',x:e.x+side*19,y:e.y+15},t)
    g.enemies.push(a)
  }
  const previous=e.combat && e.combat.phase
  const before=e.x
  g.gravityWell=null
  updateBoss(e,watched,dt,t,g.shots,launch,Boolean(g.pressureHits),(u,warn)=>special(g,e,u,warn,launch))
  if (e.cue) play(e.cue)
  if (e.pose.stomp) {
    g.shake=3
    g.burst(e.clawSweep && e.beams ? e.beams[0][0] : e.x,244,15,e.info.color)
  }
  g.wind=e.wind
  if (previous!=='attack' && e.combat.phase==='attack' && e.supportWaves && e.supportWaves.length) {
    const wave=e.supportWaves[0]
    if(count()+wave.length<=3) {
      e.supportWaves.shift()
      wave.forEach(([kind,drop],i)=>{
        const a=g.spawnFromPort(i?'wing':'support',kind,{drop})
        a.bossSupport=true
        a.side=i?1:-1
      })
    }
  }
  const d=s.devices[0]
  if(e.info.model==='drill') {
    if (Math.abs(e.x-before)>0.35 && Math.floor(t*24)!==Math.floor((t-dt)*24))
      g.burst(e.x+Math.sign(before-e.x)*32,243,3,'#efb669')
    if(d.armed && !d.spent && t-d.at>1.72) {
      d.armed=false
      d.x=d.from
      g.burst(d.x,d.y,9,'#ffbb54')
    }
  }
  if(e.info.model==='welder' && d.clean && t-d.at<2.8) e.hotFloor=e.welding=e.beams=e.tell=null
  if (s.fireWall && t<s.fireWall.until) {
    const f=s.fireWall
    f.x+=f.step*245*dt
    if (t>=f.at && Math.abs(e.x-f.x)<66 && Math.abs(e.y-f.y)<90) {
      f.at=t+0.2
      applyEnemyHit(g,e,{kind:'tool',owner:p,weapon:'flamer',element:'fire',damage:5,x:e.x,y:e.y})
    }
  }
}
