import { dockJoints, plateBottom, plateStop } from './hoist.js'
import { admiralStep } from './admiral.js'
import { skyAttack } from './airfoil.js'
import { hivePort } from './hive.js'
import { barrelX, barrelReady, oilTarget, blastBorer, borerStep } from './borer.js'
import { applyEnemyHit } from './combat.js'
import { dragonHit, dragonStep, dragonSupply } from './rail-boss.js'
import { stepSun } from './sun-wheel.js'
import { updateBoss, bossCore } from './bosses.js'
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
function stamp(g,e,x=e.x) {
  e.pose.stomp=true
  e.cue='stomp'
  for(const dir of [-1,1])
    salvo(g,x,236,dir*196,0,{sandWave:24,hotWave:true})
}
function falling(g,e,t,charge) {
  const c=e.combat
  if (!c.marks) {
    const center=clamp(c.targetX,at(g,123),at(g,389))
    c.marks=[center,center+97,center-97]
  }
  const marks=c.marks
  e.tell=[]
  for (let i=0;i<marks.length;i++) {
    const x=marks[i]
    const age=t-0.18*i
    const stop=plateStop(g.room,x)
    if(charge || age<.19)e.tell.push([x,78,x,stop-3])
    if(!charge && age>.08 && age<.25) {
      const y=plateBottom(t,i,stop)
      e.beams ||= []
      for(const offset of [-12,0,12])e.beams.push([x+offset,y-19,x+offset,y-3])
      if(age>=.19 && c.fired===i) {
        c.fired++
        g.shake=3
        g.burst(x,stop-5,16,'#ff8d49',39)
        if(!i && stop===floor)stamp(g,e,x)
        else play('hammerHit')
      }
    }
  }
  if (!charge && !c.rain && t>=.22) {
    c.rain=true
    for (let i=-3;i<=3;i++)
      salvo(g,marks[0],plateStop(g.room,marks[0])-6,i*61,-126-Math.abs(i)*22,{gravity:377,slag:true})
  }
}
function special(g,e,t,charge,launch) {
  const c=e.combat
  const model=e.info.model
  if (model==='hive') {
    e.y=(charge?e.y:c.y)-(!charge?Math.sin(t*Math.PI)*28:0)
    const [hx,hy]=bossCore(e)
    if (charge) {
      c.burstAngle=e.hp<=e.info.hp?Math.PI/14:0
      return
    }
    if (t>.12 && !c.fired) {
      c.fired++
      c.source={x:hx,y:hy,at:g.time}
      for(let i=0;i<14;i++) {
        const a=i*twoPi/14+c.burstAngle
        salvo(g,hx,hy,Math.cos(a)*139,Math.sin(a)*139,{sonic:true})
      }
      for(const side of [-1,1])if(e.hive.lock!==side)launch(...hivePort(e,side),side)
      e.cue='hatch'
    }
  } else if (model==='angel') {
    skyAttack(g,e,t,charge)
  } else if (model==='welder') {
    falling(g,e,t,charge)
  }
}

function interrupt(g,e,tools,message) {
  const s=g.challenge
  if (s.triggered) return
  s.triggered=true
  s.interruptedAt=g.time
  g.shots=g.shots.filter(b=>!b.bossShot)
  e.mound=e.lane=e.tell=e.beams=e.component=e.hotFloor=e.welding=e.wind=null
  if(e.auger)blastBorer(g,e)
  else {
    e.buried=false
    e.y=210
    e.x=clamp(e.x,g.end+94,g.end+418)
    e.combat={phase:'recovery',at:g.time,x:e.x,y:e.y,interrupted:true,duration:4.5}
  }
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
  if (barrelReady(d,g.time) && Math.abs(b.x-d.x)<18 && Math.abs(b.y-d.y)<27) {
    detonate(g,d,false)
    return true
  }
  return false
}

export function bossInteraction(g,element,cone) {
  if(g.rail)return dragonHit(g,element,cone)
  const s=g.challenge
  const e=s.target
  if (s.triggered || !e.hp || !e.combat) return
  const [d,cable]=s.devices
  if (e.info.model==='drill') {
    if (!flameTouches(cone,barrelX(d,g.time),d.y,22,21)) return
    const target=oilTarget(e)
    if (element==='air' && target && !d.armed) {
      d.from=d.x
      d.x=target
      d.armed=true
      d.at=g.time
      g.burst(d.from,234,14,'#ffad56')
      play('metalDoor')
    } else if (element==='fire' && barrelReady(d,g.time)) detonate(g,d,true)
  } else if (e.info.model==='welder') {
    const c=e.combat
    if(cable.spent)return
    if(element==='ice' && !d.clean && c.even && !c.special && ['windup','attack'].includes(c.phase) &&
        (flameTouches(cone,d.x,d.y,16,25)||flameTouches(cone,e.x,e.y,45,34))) {
      d.clean=true
      d.at=g.time
      e.hotFloor=e.beams=e.tell=null
      g.burst(d.x,d.y,24,'#b9fcff')
      play('ice')
    }
    if (element==='laser' && d.clean && flameTouches(cone,cable.x,cable.y-2,17,41)) {
      cable.spent=true
      cable.at=g.time
      const along=(cable.x-cone.x)*cone.dx+(cable.y-cone.y)*cone.dy
      cable.cut=clamp(cone.y+cone.dy*along,88,170)
      g.burst(cable.x-(cable.cut>111?15:0),cable.cut,9,'#ffbd5e')
      play('metalDoor')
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
  if (g.rail)return dragonSupply(g)
  const d=s.devices[0]
  if (g.info.model==='drill') return d.armed ? null : 'air'
  return d.clean?'welder':'cryo'
}

export function updateDuoBoss(g,e,dt) {
  const {challenge:s,p,time:t,teammate:ally}=g
  const watched=p.hidden && ally.hp && !ally.hidden ? ally : p
  // The train completes its whole attack before the combo barrage.
  // Keep the actual firing post while the vents or crane can still answer.
  if (p.ground && !p.hidden && p.cool>0 && (g.rail || g.readyTicks<1200)) {
    const spot=e.firingSpot
    if (!spot || spot.pilot!==p.pilot || Math.abs(spot.x-p.x)>20 || spot.y!==p.y)
      e.firingSpot={pilot:p.pilot,x:p.x,y:p.y,since:t}
  } else e.firingSpot=null

  if(g.rail)return dragonStep(g,e,dt)
  if(e.auger)return borerStep(g,e,dt,watched)
  if(e.hoist && s.devices[1].spent && !s.triggered){
    const cable=s.devices[1]
    e.tell=e.beams=e.welding=e.component=e.hotFloor=null
    if(t-cable.at>=.31){
      g.burst(cable.x,173,26,'#ffbf56',75)
      interrupt(g,e,['cryo','welder'],'配重砸落')
    }
    return
  }
  const count=()=>g.enemies.filter(unit=>unit.bossSupport && unit.hp).length
  function launch(x,y,side) {
    if(count()>=3) return
    const healer=e.hp<=e.max/2 && side>0
    const a=createEnemy(x,y,healer?'repair':'escort',g.info)
    a.side=side
    a.bossSupport=true
    if(e.round===1) {
      if(side<0 && g.grenades<=5 && !g.hasBossSupply('G'))a.drop='G'
      if(side>0 && g.party.some(p=>p.hp && p.hp<p.maxHp) && !g.hasBossSupply('H'))a.drop='H'
    }else if(e.round===3 && side<0 && !g.hasBossSupply('R'))a.drop='R'
    if(e.hive)beginEnemyEntry(a,{id:'hangar',type:'hive',side,x,y},t)
    else beginEnemyEntry(a,{id:'hangar',type:'bgShutter',x:e.x+side*19,y:e.y+15},t)
    g.enemies.push(a)
  }
  const previous=e.combat && e.combat.phase
  g.gravityWell=null
  if(e.sun)stepSun(g,e,watched,dt)
  else if(e.suit)admiralStep(g,e,watched,dt)
  else {
    updateBoss(e,watched,dt,t,g.shots,launch,Boolean(g.pressureHits),(u,warn)=>special(g,e,u,warn,launch))
    if (e.cue) play(e.cue)
    if (e.pose.stomp) {
      g.shake=3
      if(e.clawSweep){
        const {tooth,y}=dockJoints(e)
        g.burst(tooth,y,12,e.info.color)
      }else if(!e.hoist)g.burst(e.x,244,15,e.info.color)
    }
    g.wind=e.wind
  }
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
  if(e.hoist && d.clean && t-d.at<2.8 && e.combat.even && !e.combat.special) e.hotFloor=e.welding=e.beams=e.tell=null
  if (s.fireWall && t<s.fireWall.until) {
    const f=s.fireWall
    f.x+=f.step*245*dt
    if (t>=f.at && Math.abs(e.x-f.x)<66 && Math.abs(e.y-f.y)<90) {
      f.at=t+0.2
      applyEnemyHit(g,e,{kind:'tool',owner:p,weapon:'flamer',element:'fire',damage:5,x:e.x,y:e.y})
    }
  }
}
