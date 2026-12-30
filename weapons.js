import { play } from './audio.js'
import { hivePort } from './hive.js'
import { bulkhead } from './rail-hold.js'
import { drivenOff } from './rail-traffic.js'
import { applyEnemyHit } from './combat.js'
import { enemyEntering } from './rooms.js'

import { equipment } from './equipment.js'

export const weapons = Object.fromEntries(Object.entries(equipment)
  .map(([id,spec]) => [id,{...spec,fire:id==='flamer'?fireFlamer:fireTool}]))

export function equipWeapon(hero, id, ammo = weapons[id].maxAmmo) {
  hero.captured = { id, ammo, maxAmmo: weapons[id].maxAmmo }
}

export function hasFuel(hero, minimum = 4) {
  return hero.captured?.id === 'flamer' && hero.captured.ammo + 1e-8 >= minimum
}

export function restoreWeapon(hero, { captured, useCaptured }) {
  hero.captured = null
  hero.useCaptured = false
  hero.flameUntil = hero.flameDamageAt = hero.flameChargeAt = 0
  if (!captured || !Object.hasOwn(weapons, captured.id) || !Number.isFinite(captured.ammo)) return
  if (captured.ammo <= 0) return
  equipWeapon(hero, captured.id, Math.min(weapons[captured.id].maxAmmo, captured.ammo))
  hero.useCaptured = useCaptured === true
}

export function dropWeapon(game, id, x, y, ammo = weapons[id].maxAmmo) {
  game.weaponDrops.push({ id, x, y, ammo })
}

export function collectWeapons(game, press) {
  const p = game.p
  const inReach = weapon =>
    Math.abs(weapon.x-p.x)<=20 && Math.abs(weapon.y-(p.y-15))<=24
  // Swap deliberately even if the previous gun lies under a refill.
  const swap = p.captured && press.has('e') && game.weaponDrops.find(w=>w.id!==p.captured.id && inReach(w))
  const drop = swap || game.weaponDrops.find(w=>(!p.captured || w.id===p.captured.id) && inReach(w))
  if (!drop) return
  game.weaponDrops.splice(game.weaponDrops.indexOf(drop), 1)
  const first = !p.captured
  if (!first && p.captured.id === drop.id) p.captured.ammo = p.captured.maxAmmo
  else {
    if (!first) dropWeapon(game, p.captured.id, drop.x, drop.y, p.captured.ammo)
    equipWeapon(p, drop.id, drop.ammo)
    p.useCaptured = false
    p.weld = null
    p.flameUntil = 0
  }
  if (first && game.room.id === 'flameFoundry') game.say('lu', 'Q 切武器 · J 喷火', p, 2)
  else if (game.gunRoute && (first || press.has('e')))
    game.say(p.pilot, weapons[drop.id].name + '  ·  Q 切换  J 使用',p,2)
  game.emit('weaponTaken',{id:drop.id})
  play('bonus')
}

export function flameCone(x, y, angle, spec = weapons.flamer) {
  return { x, y, dx: Math.cos(angle), dy: Math.sin(angle), spec }
}

export function flameTouches(cone, x, y, w = 0, h = w) {
  const { dx, dy, spec } = cone
  x -= cone.x
  y -= cone.y
  const along = x * dx + y * dy
  const across = Math.abs(y * dx - x * dy)
  const forward = Math.abs(dx) * w + Math.abs(dy) * h
  const lateral = Math.abs(dy) * w + Math.abs(dx) * h
  return along >= -forward && along <= spec.range + forward &&
    across <= lateral + 3 + Math.max(0, Math.min(spec.range, along)) * (spec.spread - 3) / spec.range
}

export function fireCaptured(game, hero, angle, dt, keys, press) {
  const spec = weapons[hero.captured.id]
  spec.fire(game, hero, angle, dt, keys, press, spec)
  // Resolve the last shot (including its device and hit events) before releasing the slot.
  if (hero.captured.ammo < 1e-8) {
    hero.captured = null
    hero.useCaptured = false
    hero.flameUntil = 0
  }
}

// A cutting ray can reach the nearer moving door before the small
// central hitbox. Keep one damage event even if both doors are in line.
function cutHatch(cone,e,active=false){
  const b=e.combat
  if(!b || b.phase!=='attack' && b.phase!=='windup')return 0
  const near=cone.x<=e.x?-1:1
  for(const side of [near,-near]) {
    if(active && b.phase==='attack'){
      if(b.special && b.fired)continue
      if(!b.special && !b.even && b.fired>=(side===-1?1:2))continue
      if(!b.special && b.even && (b.fired>=3 || b.fired===2 && side>0 && e.hp>2*e.info.hp))continue
    }
    const [x,y]=hivePort(e,side)
    if(flameTouches(cone,x,y,17,14))return side
  }
  return 0
}

function directHit(game,e,weapon,damage,element) {
  return applyEnemyHit(game,e,{kind:'tool',owner:game.p,weapon,element,
    x:e.x,y:e.y,sourceX:game.p.x,damage})
}

function discharge(game,cone,targets) {
  const links = [[cone.x,cone.y]]
  let target=targets[0], behindShield=false, landed=false
  const struck=new Set()
  while (target && struck.size<3) {
    struck.add(target)
    links.push([target.x,target.y])
    if (directHit(game,target,'arc',struck.size===1?2:1.5,'electric')) landed=true
    if (game.result) break
    const origin=target
    target=game.enemies.filter(e=>e.hp>0 && e.origin<game.room.x1 && !e.entry && !struck.has(e)
      && Math.hypot(e.x-origin.x,e.y-origin.y)<=100).sort((a,b)=>
      Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))[0]
    if (origin.kind==='shield' && target && (target.x-origin.x)*cone.dx>0) behindShield=true
  }
  if (struck.size===3 || behindShield) game.emit('chainHit',{})
  if (!struck.size) links.push([cone.x+cone.dx*cone.spec.range,cone.y+cone.dy*cone.spec.range])
  game.effects.push({kind:'arc',links,at:game.time,life:0.19})
  if (landed) game.chargeHit(game.p)
}

function blow(game,cone,targets) {
  let landed=false
  for (const shot of game.shots) {
    if (!shot.enemy || shot.pressure || shot.wait>0 || shot.geyser || shot.sandWave || shot.ice ||
      shot.slash || !flameTouches(cone,shot.x,shot.y,4)) continue
    shot.hp=0
    game.burst(shot.x,shot.y,5,'#beffff')
    game.emit('deflected',{})
  }
  for (const e of targets) {
    if (!directHit(game,e,'air',1,'air')) continue
    landed=true
    if (e.hp>0 && e.rank==='grunt') {
      const x=e.x
      const dest=Math.min(game.room.x1-16,Math.max(game.camera+12,x+cone.dx*116))
      if(game.rail && drivenOff(game,e,x,dest))continue
      const pit=game.room.pits.find(h=>e.y>207 && Math.max(x,dest)>h.x+6 && Math.min(x,dest)<h.x+h.w-6)
      if (pit) {
        e.x=pit.x+pit.w/2
        game.effects.push({kind:'fall',enemy:e,at:game.time,life:0.42})
        applyEnemyHit(game,e,{kind:'environment',owner:game.p,weapon:'air',damage:e.hp,x:e.x,y:e.y,sourceX:x})
        game.emit('pitKill',{})
      } else e.knockback={start:x,end:dest,at:game.time}
    }
  }
  if (landed) game.chargeHit(game.p)
}

function fireTool(game,hero,angle,dt,keys,press,spec) {
  if (hero.cool>0) return
  const {id}=hero.captured
  if (id==='welder') {
    if (!hero.weld) {
      hero.weld={at:game.time}
      play('spark')
      return
    }
    if (game.time-hero.weld.at+1e-8<spec.warmup) return
    hero.weld=null
  }
  // Start the test at the grip so a point-blank target cannot sit behind the muzzle.
  const cone=flameCone(hero.x+Math.cos(angle)*5,hero.y-(hero.crouch?8:18)+Math.sin(angle)*5,angle,spec)
  hero.cool=id==='welder' ? spec.interval-spec.warmup : spec.interval
  hero.flash=0.06
  hero.captured.ammo--
  game.emit('toolFired',{hero,weapon:id})
  const targets = game.enemies.filter(e=>e.hp>0 && e.origin<game.room.x1 && !enemyEntering(e,game.time) &&
    !screened(game,hero,e) &&
    (!game.rail || !bulkhead(game,hero.x,hero.y-17,e.x,e.y)) &&
    (id!=='welder' || e.x>=game.camera-e.w && e.x<=game.camera+512+e.w) &&
    (flameTouches(cone,e.x,e.y,e.w,e.h) || id==='welder' && e.hive && cutHatch(cone,e))).sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y))
  if (id==='acid') {
    game.shots.push({acid:true,owner:hero,enemy:false,x:cone.x,y:cone.y,vx:cone.dx*264,
      vy:cone.dy*264-91,gravity:352,sourceX:hero.x})
    play('lob')
    return
  }
  game.elementHit(spec.element,cone,dt)
  if (id==='welder') {
    let count=0
    let pierced=game.challenge.devices.some(d=>(d.id==='steelLock'||d.id==='core') &&
      flameTouches(cone,d.x,d.y,16,25))
    for (const enemy of targets) {
      const side=enemy.hive && !enemy.hive.lock && cutHatch(cone,enemy,true)
      if (!directHit(game,enemy,id,3,spec.element)) continue
      if(side && enemy.hp>0) {
        const [x,y]=hivePort(enemy,side)
        enemy.hive.lock=side
        enemy.hive.flash=.36
        game.burst(x,y,16,'#ffdf8c',31)
        game.message((side<0?'左舱':'右舱')+'熔封  ·  本轮停机',.94)
        play('metalDoor')
      }
      count++
      if (enemy.kind==='shield') pierced=true
      if (game.result || game.entering) break
    }
    if (count) game.chargeHit(hero)
    if (count>=2 && pierced) game.emit('pierced',{})
    game.effects.push({kind:id,cone,at:game.time,life:0.19})
    play('beam')
    return
  }
  if (id==='arc') {
    discharge(game,cone,targets)
    play('arcShot')
    return
  }
  game.effects.push({kind:id,cone,at:game.time,life:0.28})
  if (id==='cryo') {
    let landed=false
    for (const e of targets) {
      if (!directHit(game,e,id,1,'ice')) continue
      if (e.rank==='grunt') e.frozenUntil=game.time+3
      if (e.rank==='miniboss') e.slowUntil=game.time+2
      landed=true
    }
    if (landed) game.chargeHit(hero)
    play('ice')
  } else {
    blow(game,cone,targets)
    play('rush')
  }
}

function fireFlamer(game, hero, angle, dt, keys, press, spec) {
  const { captured } = hero
  if (press.has('j')) hero.flameUntil = game.time + spec.tapTime
  if (!keys.has('j') && game.time >= hero.flameUntil - 1e-8) return
  const x = hero.x + Math.cos(angle) * 10
  const y = hero.y - 17 + Math.sin(angle) * 8
  const cone = flameCone(x, y, angle, spec)
  hero.flame = cone
  const step = Math.min(dt, captured.ammo / spec.fuelPerSecond)
  captured.ammo = Math.max(0, captured.ammo - step * spec.fuelPerSecond)
  game.emit('toolFired', { hero, weapon: captured.id })
  game.elementHit(spec.element, cone, step)
  if (game.time >= hero.flameDamageAt) {
    hero.flameDamageAt = game.time + spec.hitInterval - dt * 0.5
    let landed = false
    for (const enemy of game.enemies) {
      if (enemy.origin >= game.room.x1 || enemy.hp <= 0 || enemyEntering(enemy, game.time) ||
        !flameTouches(cone, enemy.x, enemy.y, enemy.w, enemy.h)) continue
      if (applyEnemyHit(game, enemy, { kind: 'tool', owner: hero, weapon: captured.id, element: spec.element, damage: 1,
        x: enemy.x, y: enemy.y, sourceX: x })) {
        landed = true
        enemy.ignitedAt = game.time
      }
      if (game.result) break
    }
    if (landed && game.time >= hero.flameChargeAt) {
      hero.flameChargeAt = game.time + spec.chargeInterval
      game.chargeHit(hero)
    }
  }
}

// The short-range cone and the knife cannot reach through the
// forward apron. The gun deck and the open rear remain accessible.
function screened(game,hero,enemy) {
  const plate=game.watch?.gunShield
  if(!plate || hero.x>=plate.x || enemy.x<=plate.x)return false
  const y=hero.y-17
  return y+(enemy.y-y)*(plate.x-hero.x)/(enemy.x-hero.x)>=plate.top
}

export function closeStrike(game, hero) {
  const y = hero.y - 17
  let target
  let distance = 28
  for (const enemy of game.enemies) {
    if (enemy.rank !== 'grunt' || enemy.hp <= 0 || enemy.buried || enemy.origin >= game.room.x1 ||
      enemyEntering(enemy, game.time) || screened(game,hero,enemy)) continue
    if (enemy.armorRule === 'frontal_shield' && (hero.x - enemy.x) * enemy.face > 0 && y >= enemy.y - 8) continue
    if(game.rail && bulkhead(game,hero.x,y,enemy.x,enemy.y))continue
    const next = Math.hypot(hero.x - enemy.x, y - enemy.y)
    if (next > distance) continue
    distance = next
    target = enemy
  }
  if (!target) return false
  hero.face = target.x < hero.x ? -1 : 1
  hero.strikeUntil = game.time + 0.18
  const landed = applyEnemyHit(game, target, { kind: 'melee', damage: 3, x: target.x, y, sourceX: hero.x, owner: hero })
  if (!landed) return false
  game.chargeHit(hero)
  if (target.hp > 0) {
    const support = game.room.platforms.find((s) => target.x >= s.x && target.x <= s.x + s.w &&
      Math.abs(s.y - target.y - 14) <= 4)
    if (support) {
      const left = Math.max(support.x + target.w, game.camera + target.w)
      const right = Math.min(support.x + support.w - target.w, game.gate ? game.gate.right - 25 : game.room.x1 - target.w)
      const end = hero.face > 0 ? Math.min(right, target.x + 32) : Math.max(left, target.x - 32)
      if ((end - target.x) * hero.face > 0) target.knockback = { start: target.x, end, at: game.time }
    }
  }
  game.burst(target.x, y, 7, '#ffdbac')
  play('heavy')
  return true
}
