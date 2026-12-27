import { play } from './audio.js'
import { floor } from './sectors.js'
import { deckY } from './dune-surface.js'
import { moorCrab } from './pincer.js'
import { applyEnemyHit } from './combat.js'
import { flameTouches } from './weapons.js'
import { triggerBossDevice } from './solo-boss.js'
export { soloBoss } from './solo-boss.js'

const eliteLines = {
  magnet:['十吨纯磁钢防弹壳，全港最硬！擦掉一块漆算我输！','？！把我的壳还给我！'],
  diver:['两千米海底都压不扁的顶盖。来，给我挠挠痒！','咕噜……怎么变矮了……'],
  prism:['全向镜盾！还有这门炮……威力大得我自己都怕！','等等，那是我自己打的？！']
}

const miniNames = {sentry:'履带机枪哨', breaker:'装甲破门机', frostVan:'冰雾镇暴车', driller:'深海钻航机', tesla:'磁暴移动塔'}
const need = {arc:1, cryo:2, acid:1, air:1}
function loaded(g) {
  const {captured}=g.p
  return captured && captured.id===g.info.tools[0] && captured.ammo>=need[captured.id]
}

export function enterSoloEncounter(g) {
  const r=g.room
  if (g.challenge && g.challenge.survey && !g.challenge.alarm) g.emit('undetected',{})
  const target = g.enemies.find(e => e.origin>=r.x0 && e.origin<r.x1 && e.rank!=='grunt')
  const state=g.challenge={
    target, at:g.time, supplyAt:g.time+8.5, readyAt:0, broken:false, beaten:false, prepared:false,
    survey:r.id==='survey', alarm:false, used:0, pools:[], resupplied:false,
    door:r.gimmicks.find(device=>device.door), devices:r.gimmicks
  }
  if (state.door) state.door.door+=r.x0
  if (r.id==='sluice')moorCrab(g,state)
  if (target && r.kind!=='boss') {
    target.waiting=true
    target.cycle=target.fired=0
    g.gate.alive=new Set([target])
    if (target.kind==='guardian') target.combat={phase:'windup',fired:0}
  }
  if (r.kind==='elite') {
    const create=(id,x,y)=>state.devices.push({id,x:r.x0+x,y})
    switch(target.kind) {
      case 'magnet': create('crane',171,218); create('magnetHook',315,72);break
      case 'warden': create('pipe',283,105);break
      case 'diver': create('weightChain',312,119);create('ballast',312,159);break
      case 'prism':
        create('reflector',222,218)
        state.mirror=state.devices[0]
        break
    }
  }
}

export function blockByDoor(g,from,to,radius) {
  const {door}=g.challenge
  if (door && !door.open && from<=door.door && to+radius>=door.door) return door.door-radius
  return to
}

function breakArmor(g,e) {
  const state=g.challenge
  if (state.broken) return
  state.broken=true
  e.armorRule='stripped'
  if(e.kind==='warden'){
    state.strippedAt=g.time
    if(state.replyAt)state.replyAt=Math.max(state.replyAt,g.time+2.3)
  }
  e.tell=e.beams=null
  g.shake=4
  g.burst(e.x,e.y,26,'#9dffff',38)
  if(e.kind==='warden'){
    state.crackReplyAt=Math.max(g.time,state.repliedUntil||g.time)
  }else g.say('foe',eliteLines[e.kind][1],e,2.2)
  if(e.kind!=='warden')g.message('永久破甲  ·  伤害 ×2.5',1.4)
  g.emit('eliteBroken',{enemy:e})
  g.stageMusic()
  play('shortCircuit')
}

function pressButton(g,d) {
  if (d.open) return
  d.hits=(d.hits||0)+1
  g.burst(d.x,d.y,8,'#baecff')
  if (d.id==='heatValve' && d.hits<2) {play('ice');return}
  d.open=true
  d.at=g.time
  g.shake=2
  play('metalDoor')
  g.emit('toolSolved',{id:g.info.tools[0]})
  g.message('通路开启',1.2)
}
function useDevice(g,d,element) {
  const {challenge:s,room:r,time:t}=g
  if (d.open || d.spent) return
  if (r.kind==='boss') return triggerBossDevice(g,d,element)
  if (element==='electric') {
    if (d.id==='shutter') pressButton(g,d)
    if (d.id==='lift') {
      d.open=true
      const deck={x:r.x0+408,y:141,w:125}
      g.platforms.push(deck)
      r.platforms.push(deck)
      play('metalDoor')
    }
    if (d.id==='crane' && t>=s.readyAt && !s.broken) {
      s.readyAt=t+5
      s.liftUntil=t+1.45
      play('spark')
    }
  } else if (element==='ice') {
    if (d.id==='heatValve') pressButton(g,d)
    if (d.id==='iceBridge') {
      d.open=true
      d.at=t
      const deck={x:r.x0+681,y:floor,w:251,ground:true,ice:true}
      g.platforms.push(deck)
      r.platforms.push(deck)
      r.artifact={x:r.x0+815,y:227,id:'C03'}
      g.items.push({x:r.x0+740,y:227,kind:'H'})
      play('ice')
    }
    if (d.id==='pipe' && t>=s.readyAt && !s.broken) {
      s.readyAt=t+5
      s.pourUntil=t+1.7
      play('steamRelease')
    }
  } else if (element==='acid') {
    if (d.id==='chain') pressButton(g,d)
    if (d.id==='plate') {
      d.open=true
      d.at=t
      for(const enemy of g.enemies) {
        if (enemy.kind!=='tower' || Math.abs(enemy.x-d.x)>68 || enemy.hp<=0) continue
        applyEnemyHit(g,enemy,{kind:'environment',owner:g.p,damage:enemy.hp,x:enemy.x,y:enemy.y})
        g.emit('crush',{})
      }
      play('hammerHit')
    }
    if (d.id==='weightChain' && t>=s.readyAt) {
      s.fallAt=t
      s.impact=true
      s.readyAt=t+5
      play('metalDoor')
    }
  } else if (element==='air') {
    if (d.id==='mirror') pressButton(g,d)
    if (d.id==='box') {
      d.open=true
      d.at=t
      r.artifact={x:d.x+25,y:227,id:'C14'}
      play('metalDoor')
    }
    if (d.id==='reflector') {d.aligned=true;play('armorPing')}
  }
}

export function toolInteraction(g,element,cone) {
  const s=g.challenge
  for (const d of s.devices) {
    if (flameTouches(cone,d.x,d.y,15,d.id==='pipe'?27:19)) useDevice(g,d,element)
    if (g.result) return
  }
  if (element==='ice' && s.target && s.target.kind==='warden' && !s.broken &&
    flameTouches(cone,s.target.x,s.target.y,29,47)) {
    s.cold=(s.cold||0)+1
    if (s.cold>=3) breakArmor(g,s.target)
  }
}

export function hitScenery(g,shot) {
  for(const obj of g.room.props) {
    if(!obj.broken && obj.id==='weather' && Math.abs(shot.x-obj.x)<17 && Math.abs(shot.y-obj.y)<20) {
      obj.broken=true
      g.room.artifact={x:obj.x,y:obj.y,id:'C01'}
      g.burst(obj.x,obj.y,12,'#97e3ae')
      play('armorPing')
      return true
    }
  }
  return false
}

export function puddle(g,b,enemy) {
  const y=g.room.platforms.filter(s=>b.x>=s.x && b.x<=s.x+s.w && deckY(s,b.x)>=b.y-8)
    .reduce((min,s)=>Math.min(min,deckY(s,b.x)),floor)
  g.challenge.pools.push({x:b.x,y,enemy,owner:b.owner,until:g.time+(enemy?1.6:4),at:g.time})
  g.burst(b.x,b.y,11,enemy?'#ff9d47':'#c6ff40')
  play('bubble')
}

export function shotEffect(g,b,fragments) {
  if (b.arcHop) b.y+=Math.sin((g.time-b.arcHop)*19)*0.92
  if (b.venom && b.y>=floor-3) {
    puddle(g,b,true)
    return true
  }
  if (b.bomb && b.y>=floor-6) {
    for(const side of [-1,1]) fragments.push({x:b.x,y:240,vx:side*112,vy:0,life:0.95,enemy:true,bossShot:true})
    g.burst(b.x,238,17,'#ff9041',36)
    play('boom')
    return true
  }
  if (b.splitAt && g.time>=b.splitAt) {
    for(const dir of [-1,1]) fragments.push({x:b.x,y:b.y,vx:b.vx,vy:dir*98,life:1.85,enemy:true,bossShot:true,bubble:true,hp:1})
    return true
  }
  if (!b.acid) return false
  for (const d of g.challenge.devices) {
    if (d.spent || d.open || !['plate','weightChain','chain','sluice'].includes(d.id)) continue
    const chain=d.id==='weightChain'
    if (Math.abs(b.x-d.x)>20 || Math.abs(b.y-d.y)>(chain?37:32)) continue
    useDevice(g,d,'acid')
    puddle(g,b,false)
    return true
  }
  const enemy = g.enemies.find(e=> e.hp>0 && !e.entry && e.origin<g.room.x1 && Math.abs(b.x-e.x)<=e.w+7 && Math.abs(b.y-e.y)<=e.h+8)
  if (enemy) {
    if (applyEnemyHit(g,enemy,{kind:'tool',owner:b.owner,weapon:'acid',element:'acid',damage:2,x:b.x,y:b.y,sourceX:b.sourceX}))
      g.chargeHit(b.owner)
    puddle(g,b,false)
    return true
  }
  if (b.y>=floor-3 || b.vy>0 && g.room.platforms.some(s=>b.x>s.x && b.x<s.x+s.w && b.y>=deckY(s,b.x)-2 && b.y<deckY(s,b.x)+4)) {
    puddle(g,b,false)
    return true
  }
  return false
}

export function updatePools(g) {
  const s=g.challenge
  s.pools=s.pools.filter(pool=>pool.until>g.time)
  for (const pool of s.pools) {
    if (g.time<pool.at) continue
    pool.at+=0.4
    const inside=(x,y)=>Math.abs(pool.x-x)<34 && Math.abs(pool.y-y)<29
    if (pool.enemy) {
      if (inside(g.p.x,g.p.y)) g.hurt(g.p,{source:pool})
    } else for(const e of g.enemies) {
      if (e.hp>0 && !e.entry && e.origin<g.room.x1 && inside(e.x,e.y+e.h))
        applyEnemyHit(g,e,{kind:'tool',owner:pool.owner,weapon:'acid',element:'acid',pool:true,damage:1,x:e.x,y:e.y,sourceX:pool.x})
      if (g.result) return
    }
  }
}

function updateMachinery(g) {
  const {challenge:s,room:r,time:t}=g
  const e=s.target
  if (s.broken || s.beaten) return
  const x=e.x-r.x0
  if (e.kind==='magnet' && t<s.liftUntil && Math.abs(x-315)<67) {
    s.strippedAt=t
    s.stripX=e.x
    breakArmor(g,e)
  }
  if (e.kind==='warden' && t<s.pourUntil && Math.abs(x-304)<71) breakArmor(g,e)
  if (e.kind==='diver' && s.impact && t>=s.fallAt+0.36) {
    s.impact=false
    g.shake=5
    play('hammerHit')
    g.burst(r.x0+312,232,17,'#ffb343')
    if (Math.abs(x-312)<=74) {
      if (e.hp===1) g.emit('eliteBroken',{enemy:e})
      applyEnemyHit(g,e,{kind:'environment',owner:g.p,weapon:'acid',damage:1})
      if (e.hp) g.say('foe',eliteLines.diver[1],e,1.75)
    }
  }
}

function supply(g) {
  const {challenge:s,room:r,time:t} = g
  const kind=g.info.tools[0]
  if (!kind) return
  const missing = r.kind==='boss' ? s.devices.some(d=>!d.spent) :
    r.kind==='elite' ? !s.broken && !s.beaten : s.door && !s.door.open
  if (!missing || loaded(g) || t<s.supplyAt || g.entering) return
  const needed = need[kind]
  const bound = s.door && !s.door.open ? s.door.door : r.x1
  const reachable=x=>x>=g.camera+6 && x<bound
  if (g.enemies.some(e=>e.kind===kind && e.hp>0 && reachable(e.x)) ||
      g.weaponDrops.some(d=>d.id===kind && d.ammo>=needed && reachable(d.x))) return
  g.spawnFromPort('supply',kind)
  s.supplyAt=t+8.5
  s.resupplied=true
}

export function stepSoloEncounter(g,dt) {
  const {p,time:t,room:r,challenge:s,gate}=g
  const e=s.target
  g.effects=g.effects.filter(f=>t-f.at<f.life)
  if (r.id==='seaWindow' && p.x-r.x0>105 && !s.signalAt) {
    s.signalAt=t
    g.director.radio(g,'qin','两短一长。逃生艇已经接上，沿排水线往东走。',3.2)
  }
  if (gate && gate.engaged && e && e.waiting) {
    e.waiting=false
    s.at=t
    if (r.kind==='elite') {
      s.prepared=Boolean(loaded(g))
      if(g.info.mode==='elite') {
        if(e.kind==='warden')g.until=t
        const duration=e.kind==='guardian'?3.4:2.7
        g.say('foe',g.info.lines[0],e,duration)
        s.replyAt=t+duration
      } else g.say('foe',eliteLines[e.kind][0],e,2.28)
      g.stageMusic()
    } else g.message(miniNames[e.kind],1.15)
  }
  if (s.replyAt && t>=s.replyAt) {
    s.replyAt=0
    s.repliedUntil=t+2.5
    g.say(p.pilot,g.info.lines[1],p,2.5)
  }
  if (r.kind==='elite') updateMachinery(g)
  if(s.crackReplyAt && t>=s.crackReplyAt && e.hp>0){
    s.crackReplyAt=0
    g.say('foe','阿嚏……谁把我的甲冻碎了？！',e,2.2)
  }
  updatePools(g)
  if (!g.result && r.spawnPorts.length) supply(g)
}
