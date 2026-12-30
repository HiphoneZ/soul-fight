import { cartAction,guardAction } from './rail-combat.js'
import { deckY } from './dune-surface.js'
import { play } from './audio.js'
import { updateSoloUnit } from './solo-units.js'
import { updateDuoUnit } from './duo-units.js'
import { stagesById } from './campaign.js'
import { flameCone, flameTouches } from './weapons.js'

export const sniperSpeed = 225
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const grunt = { rank: 'grunt' }
const enemyRules = {
  railGuard:{rank:'elite',hp:65,w:23,h:30,armorRule:'environment_only'},
  railCart:{rank:'miniboss',hp:22,w:37,h:24},
  welder:{hp:4,w:14,h:17},glider:{hp:3,w:16,h:12},spider:{hp:4,w:17,h:14},
  lightblade:{hp:4,w:13,h:17},orbit:{hp:4,w:15,h:14},
  launcher:{rank:'miniboss',hp:18,w:31,h:26},nest:{rank:'miniboss',hp:18,w:31,h:36},
  turbine:{rank:'miniboss',hp:18,w:32,h:18},commander:{rank:'miniboss',hp:20,w:23,h:26},
  redTank:{rank:'miniboss',hp:20,w:35,h:30},
  scorpion:{rank:'elite',hp:60,w:35,h:32,armorRule:'environment_only'},
  symbiote:{rank:'elite',hp:60,w:34,h:43,armorRule:'environment_only'},
  maglev:{rank:'elite',hp:65,w:34,h:29,armorRule:'environment_only'},
  smelter:{rank:'elite',hp:65,w:33,h:31,armorRule:'environment_only'},
  archon:{rank:'elite',hp:2,w:33,h:33,armorRule:'environment_only'},
  captain:{hp:24,rank:'duelist'}, instructor:{hp:22,rank:'duelist'},
  scrapper:{hp:4}, baton:{hp:5}, wardenGuard:grunt, shade:{hp:4},
  arc:grunt, cryo:grunt, acid:grunt, air:{hp:4}, searchlight:grunt, mine:{hp:2},
  sentry:{rank:'miniboss',hp:12,w:28,h:22}, frostVan:{rank:'miniboss',hp:14,w:28,h:22},
  driller:{rank:'miniboss',hp:16,w:29,h:18}, tesla:{rank:'miniboss',hp:16,w:22,h:39},
  guardian:{rank:'elite',hp:35,w:32,h:30,armorRule:'guard_cycle'},
  magnet:{rank:'elite',hp:45,w:34,h:30,armorRule:'environment_only'},
  warden:{rank:'elite',hp:50,w:28,h:39,armorRule:'environment_only'},
  diver:{rank:'elite',hp:2,w:34,h:30,armorRule:'environment_only'},
  prism:{rank:'elite',hp:2,w:29,h:30,armorRule:'environment_only'},
  guard: grunt, tower: grunt, runner: grunt, sniper: grunt, lobber: grunt,
  drone: grunt, repair: grunt, escort: grunt, ambush: grunt,
  flamer: grunt, hammer: { rank: 'miniboss' },
  insulator: { rank: 'elite', armorRule: 'environment_only' },
  shield: { rank: 'grunt', armorRule: 'frontal_shield' },
  breaker: { rank: 'miniboss', armorRule: 'charge_armor' },
  battery: { rank: 'miniboss' },
  guardMech: { rank: 'elite', armorRule: 'attack_window' },
  boss: { rank: 'boss' }
}

export function createEnemy(x, y, kind, info, rules = {}) {
  const defaults = enemyRules[kind]
  const { rank = defaults.rank || 'grunt', armorRule = defaults.armorRule, elementHooks } = rules
  const drone = ['drone', 'escort', 'repair'].includes(kind)
  const boss = kind === 'boss'
  const hp = defaults.hp || (boss ? info.hp * (info.bossBars ?? 1) : kind === 'tower' || kind === 'shield' ? 5 : drone ? 2 : 3)
  const unit = {
    x, y, origin: x, base: y, kind, rank, armorRule, elementHooks, hp, max: hp,
    info: kind==='guardMech' || (kind==='guardian' && info.duo) ? stagesById.get('jungle_outpost') : info,
    face: -1, hit: 0, round: 0,
    w: defaults.w || (drone ? 13 : 10), h: defaults.h || (drone ? 8 : 14),
    cool: 1 + (x % 7) / 10
  }
  if (kind === 'breaker' || kind === 'battery' || kind === 'guardMech') {
    unit.hp = unit.max = 15
    unit.w = kind === 'guardMech' ? 23 : 19
    unit.h = kind === 'guardMech' ? 19 : 13
    if (kind === 'guardMech') unit.combat = { phase: 'windup' }
  }
  if (kind === 'flamer') Object.assign(unit, { w: 14, h: 19 })
  if (kind === 'hammer') Object.assign(unit, { hp: 16, max: 16, w: 19, h: 29, cycle: 0, wakeAt: Infinity })
  if (kind === 'insulator') Object.assign(unit, { w: 22, h: 30, wakeAt: Infinity, cycle: 0, pingAt: 0 })
  return unit
}

export const guardMechScale = 0.58

export function enemyPort(e) {
  switch (e.kind) {
    case 'guardMech': return [e.x + e.face * 65 * guardMechScale, e.y - 41 * guardMechScale]
    case 'battery': return [e.x + e.face * 25, e.y - 9]
    case 'tower': return [e.x + e.face * 20, e.y - 1]
    case 'lobber': return [e.x + e.face * 22, e.y - 16]
    case 'sniper': return [e.x + e.face * 24, e.y - 2]
    case 'drone': return [e.x, e.y + 4]
    case 'flamer': return [e.x + e.face * 16, e.y - 3]
    default: return [e.x + e.face * 16, e.y - 1]
  }
}

const hostileFlame = { range: 81, spread: 13 }

function sprayFlame(e, game, target, dt) {
  const side = Math.sign(target.x - e.x) || e.face
  const reach = Math.abs(target.x - e.x)
  e.flame = null
  if (e.sprayAt === undefined && reach > 60 && reach < 255) {
    const to = e.x + side * 39 * dt
    if (game.platforms.some((p) => Math.abs(e.base + 14 - deckY(p,e.x)) <= 4 && to > p.x + 9 && to < p.x + p.w - 9)) e.x = to
  }
  e.cool -= dt
  if (e.sprayAt === undefined) {
    e.face = side
    if (e.cool <= 0 && reach < 108) {
      e.sprayAt = game.time
      play('torchWarn')
    }
    return
  }
  const age = game.time - e.sprayAt
  if (age < 0.47) return
  if (age >= 1.12) {
    delete e.sprayAt
    e.cool = 1.35
    return
  }
  const [x, y] = enemyPort(e)
  e.flame = flameCone(x, y, e.face > 0 ? 0 : Math.PI, hostileFlame)
  const low = target.crouch ? 7 : 17
  if (flameTouches(e.flame, target.x, target.y - low, 6, low - 2)) game.hurt(target, { source: e })
}

function hammerCycle(e, game, target, dt) {
  const phase = (e.cycle + dt) % 3.8
  e.cycle = phase
  if (phase < 1) {
    e.face = Math.sign(target.x - e.x) || e.face
    const distance = target.x - e.x
    if (Math.abs(distance) > 34) e.x += e.face * 56 * dt
    e.hammerPhase = 'advance'
  } else if (phase < 1.7) {
    if (e.hammerPhase !== 'lift') play('hammerWind')
    e.hammerPhase = 'lift'
  } else if (phase < 2.3) {
    if (e.hammerPhase === 'lift') {
      const x = e.x + e.face * 23
      for (const sign of [-1, 1]) game.shots.push({ x, y: 239, vx: sign * 185, vy: 0,
        enemy: true, sandWave: 18, hotWave: true, life: 3.6 })
      game.shake = 5
      game.burst(x, 245, 22, '#ff8a3c')
      play('hammerHit')
    }
    e.hammerPhase = 'strike'
  } else e.hammerPhase = 'stuck'
}

function insulatorCycle(e, game, target, dt) {
  if (game.time < e.wakeAt) return false
  e.stuttering = e.stutterAt !== undefined && (game.time - e.stutterAt) % 4 < 0.8
  if (e.stuttering) return false
  const phase = (e.cycle + dt) % 4.9
  e.cycle = phase
  e.face = Math.sign(target.x - e.x) || e.face
  if (phase < 1.32) {
    const index = Math.floor((phase - 0.6 + 1e-8) / 0.28)
    if (index >= 0 && index < 3 && e.electricShot !== index) {
      e.electricShot = index
      game.shots.push({ x: e.x + 23 * e.face, y: e.y + 12, vx: 171 * e.face, vy: 0, enemy: true, electric: true })
      play('arcShot')
    }
  } else if (phase < 2.3) {
    e.electricShot = -1
    e.markX = target.x
    e.x += Math.sign(target.x - e.x) * (Math.abs(target.x - e.x) > 105 ? 33 : 0) * dt
  } else if (phase < 3.05) e.thunder = clamp(e.markX, e.x - 148, e.x + 148)
  else if (phase < 3.19 && e.thunder !== undefined) {
    e.bolt = { x: e.thunder, until: game.time + 0.16 }
    if (Math.abs(target.x - e.thunder) <= 16) game.hurt(target, { source: e })
    delete e.thunder
    play('arcShot')
  }
  return true
}

function flank(e, hero, left, right, dt, active) {
  if (!active || e.retreat > 0) {
    e.retreat = Math.max(0, (e.retreat ?? 0) - dt)
    e.x += (clamp(e.origin, left + 25, right - 25) - e.x) * 4 * dt
    e.y += (Math.min(e.base, 136) - e.y) * 5 * dt
    e.flight = null
    return
  }
  if (!e.flight) {
    const side = e.side ?? -1
    const dest = clamp(hero.x + side * 86, left + 22, right - 22)
    e.flight = { age: 0, from: e.x, top: e.y, dest }
  }
  const f = e.flight
  f.age += dt
  if (f.age < 0.67) {
    const progress = f.age / 0.67
    e.x = f.from + (f.dest - f.from) * progress
    e.y = f.top + (111 - f.top) * progress - 42 * Math.sin(progress * Math.PI)
  } else if (f.age < 0.98) {
    if (!f.aim) {
      f.aim = { x: e.x + (hero.x - e.x) * 1.15, y: hero.y - 12 }
      play('hatch')
    }
    e.y = 111
  } else {
    const dive = clamp((f.age - 0.98) / 0.47, 0, 1)
    e.x = clamp(f.dest + (f.aim.x - f.dest) * dive, left + 16, right - 16)
    e.y = 111 + (f.aim.y - 111) * dive
    if (dive === 1) {
      e.retreat = 1.4
      e.flight = null
    }
  }
  e.face = hero.x < e.x ? -1 : 1
}

function selectTarget(e, leader, partner) {
  if (partner?.hp > 2 && !partner.hidden) {
    const toLeader = Math.hypot(leader.x - e.x, leader.y - 17 - e.y)
    const toPartner = Math.hypot(partner.x - e.x, partner.y - 17 - e.y)
    if (leader.hidden || toPartner + 50 < toLeader) return partner
  }
  return leader
}

// Deliberately stagger the opening bursts by post. A sniper owns a
// committed sight line; a rifle squad covers a lane until it reloads.
const patrolWeapons=new Set(['guard','tower','drone','sniper','lobber'])
const patrolDrills={
  recruit:{ready:.86,firstGap:.10,rounds:2,spacing:.19,cycle:2.65,speed:123},
  trained:{ready:.64,firstGap:.095,rounds:3,spacing:.16,cycle:2.36,speed:143},
  veteran:{ready:.54,firstGap:.086,rounds:4,spacing:.135,cycle:2.12,speed:162},
  assault:{ready:.46,firstGap:.079,rounds:5,spacing:.113,cycle:1.87,speed:179},
  flagship:{ready:.41,firstGap:.068,rounds:6,spacing:.102,cycle:1.68,speed:192}
}
function drillFor(g) {
  // The hammer's drone is timed to the first safe platform jump.
  if(g.watch || g.room.kind==='boss' || g.room.id==='hammerDeck')return
  if(g.info.duo){
    if(g.info.tier<4)return patrolDrills.veteran
    return g.info.finalBattle || g.info.model==='admiral' ? patrolDrills.flagship : patrolDrills.assault
  }
  if(g.stageId==='jungle_outpost')return g.room.index>=2 ? patrolDrills.recruit : undefined
  if(g.stageId==='neon_harbor')return g.room.index>=3 ? patrolDrills.recruit : undefined
  if(!g.room.index || !g.gunRoute && !g.isReactor)return
  return g.info.tier===2 || g.isReactor ? patrolDrills.trained : patrolDrills.veteran
}

function firePatrol(e,g,dt,target,drill) {
  const sniper=e.kind==='sniper',tower=e.kind==='tower',lob=e.kind==='lobber'
  const left=g.displayCamera,door=g.gunRoute && g.challenge.door
  if(!e.posted){
    e.posted=true
    const offset=Math.floor(e.origin/17)%5
    e.cool=drill.ready+offset*drill.firstGap+(sniper ? .32 : lob ? .23 : 0)
  }
  if(!e.salvo && !e.locked && !target.hidden)e.face=target.x<e.x?-1:1
  const [x,y]=enemyPort(e)
  // A post must be in view and on the visible side of a closed bulkhead.
  if(e.x<left || e.x>left+512 || x<left+1 || x>left+511 ||
    door && !door.open && e.x>door.door && target.x<door.door){
    e.salvo=null
    e.locked=false
    e.cool=Math.max(e.cool,sniper ? .74 : .39)
    return
  }
  if(!e.salvo && (target.hidden || e.locked && e.mark.hidden)){
    if(e.locked && e.mark===g.p)g.emit('cloakEvaded',{})
    e.locked=false
    e.cool=Math.max(e.cool,sniper ? .74 : .38)
    return
  }
  e.cool-=dt
  if(sniper && e.cool<=.65 && !e.locked && !e.salvo){
    e.locked=true
    e.mark=target
    e.aim=Math.atan2(target.y-17-y,target.x-x)
  }
  if(e.cool>0)return
  e.recoilUntil=g.time+.11
  if(lob){
    fire(e,target,g.shots)
    e.cool=drill.cycle+.28
    return
  }
  if(!e.salvo){
    const count=sniper ? (drill.rounds>=4 ? 2 : 1) : drill.rounds+(tower ? 1 : 0)
    const dx=target.x-x,dy=target.y-17-y
    let angle=sniper ? e.aim : Math.atan2(dy,dx)
    let step=sniper ? 0 : tower ? .024 : .014
    if(g.info.duo && !sniper && dy>36 && Math.abs(dx)>90){
      // Sweep from the spotted position towards the foot of the post.
      // Neither end of this arc follows the player after the first shot.
      const end=Math.sign(dx)*Math.max(Math.abs(dx)*.23,Math.abs(dx)-204)
      step=(Math.atan2(dy,end)-angle)/(count-1)
    }else angle-=(count-1)*step/2
    e.salvo={count,angle,step,index:0}
    e.locked=false
    e.round++
  }
  const s=e.salvo
  const speed=sniper ? sniperSpeed : drill.speed
  const angle=s.angle+s.index*s.step
  g.shots.push({enemy:true,tracer:true,x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle)})
  if(!s.index || s.index===3)play(tower?'deckGun':'shoot')
  const spacing=sniper ? .21 : drill.spacing
  if(++s.index<s.count)e.cool=spacing
  else{
    const cycle=tower && drill.rounds<=3 ? drill.cycle*.8 : drill.cycle
    e.cool=cycle+(sniper ? .42 : 0)-(s.count-1)*spacing
    e.salvo=null
  }
}

function fire(e, target, shots) {
  const [x, y] = enemyPort(e)
  const dx = target.x - x
  const dy = target.y - 17 - y
  e.round++
  if (e.kind === 'lobber') {
    const gravity = 365
    const flight = 1.12
    shots.push({ enemy: true, x, y, vx: dx / flight, vy: (dy - 0.5 * gravity * flight ** 2) / flight, gravity })
    e.cool = 2.9
    play('lob')
    return
  }
  const sniper = e.kind === 'sniper'
  const speed = sniper ? sniperSpeed : e.captain ? 155 : 91 + e.info.tier * 10
  const angle = sniper ? e.aim : Math.atan2(dy, dx)
  shots.push({enemy: true, x, y, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle)})
  if(e.captain){
    for(const offset of [-.21,.21]){
      shots.push({enemy:true,x,y,vx:speed*Math.cos(angle+offset),vy:speed*Math.sin(angle+offset)})
    }
    play('volley')
  }
  e.cool = sniper ? 2.6 : e.kind === 'tower' ? 1.65 : 2.65 - e.info.tier * 0.23
  e.locked = false
}

function driveBreaker(e, target, game, dt) {
  let drive = e.drive
  const distance = target.x - e.x
  if (!drive) {
    if (target.hidden || Math.abs(distance) > 245) return
    e.face = Math.sign(distance) || e.face
    drive = e.drive = { phase: 'aim', time: 0 }
  }
  drive.time += dt
  if (drive.phase === 'aim') {
    e.lane = [e.x, e.x + e.face * 124, 19]
    if (drive.time >= 0.57) {
      drive.phase = 'rush'
      drive.time = 0
      e.lane = null
      play('rush')
    }
  } else if (drive.phase === 'rush') {
    const x = e.x + e.face * 218 * dt
    if (drive.time < 0.55 && game.platforms.some((s) => s.ground && x >= s.x + 18 && x <= s.x + s.w - 18)) {
      e.x = x
    } else {
      drive.phase = 'stall'
      drive.time = 0
    }
  } else if (drive.time >= 1.32) {
    e.drive = null
  }
}

function fireMounted(e, game, phase, target, dt) {
  const mech = e.kind === 'guardMech'
  e.flash = Math.max(0, (e.flash ?? 0) - dt)
  if (!e.burstLeft && !target.hidden) e.face = target.x < e.x ? -1 : 1
  e.cool -= dt
  if (e.cool <= 0 && !target.hidden) {
    const [x, y] = enemyPort(e)
    if (!e.burstLeft) {
      e.burstLeft = mech ? 2 : 3
      e.aim = Math.atan2(target.y - 16 - y, target.x - x)
    }
    game.shots.push({ x, y, vx: 209 * Math.cos(e.aim), vy: 209 * Math.sin(e.aim), enemy: true })
    e.burstLeft--
    e.cool = e.burstLeft ? 0.31 : 2.45 + Math.sin(phase) * 0.2
    e.flash = 0.12
    e.exposedUntil = game.time + (mech ? 1.02 : 0.35)
    play(mech ? 'heavy' : 'volley')
  }
  if (mech) {
    const open = game.time < e.exposedUntil
    e.combat.phase = open ? 'attack' : 'windup'
    e.pose = { shield: { pivotX: -16, pivotY: -12, angle: open ? -0.46 : 0, dx: open ? 79 : 0, dy: open ? -12 : 0 } }
  }
}

export function updateMinion(e, game, dt, bossPhase) {
  const t = game.time
  if (t < e.frozenUntil) return false
  if (t < e.slowUntil) dt *= 0.38
  if (e.knockback) {
    const { start, end: destination, at } = e.knockback
    // Terrain kills have already resolved. Keep surviving wave units in reach:
    // the endpoint becomes their patrol origin, also used for offscreen culling.
    const end = e.gateUnit
      ? clamp(destination, Math.max(game.gate.enemyLeft, game.camera + 16),
          Math.min(game.gate.right - 25, game.camera + 512 - 16))
      : destination
    const progress = Math.min(1, (t - at) / 0.16)
    e.x = end + (start - end) * (1 - progress) ** 2
    if(e.knockback.down)e.y=e.base=e.knockback.base+(e.knockback.down-e.knockback.base)*progress*progress
    if (progress === 1) {
      e.origin = end
      delete e.knockback
    }
    return false
  }
  if (e.kind==='railGuard')return guardAction(e,game,dt)
  if (e.kind==='railCart')return cartAction(e,game,dt)
  if (game.info.duo && updateDuoUnit(e,game,dt)) return !e.noContact
  if (game.gunRoute && updateSoloUnit(e,game,dt)) return !e.noContact
  if (game.gunRoute && game.challenge.alarm && e.cool > 0) e.cool -= dt * 0.85
  const phase = t - (e.enteredAt ?? -e.origin)
  const target = selectTarget(e, game.p, game.teammate)
  if (e.kind === 'flamer') {
    sprayFlame(e, game, target, dt)
    return true
  }
  if (e.kind === 'hammer') {
    hammerCycle(e, game, target, dt)
    return true
  }
  if (e.kind === 'insulator') return insulatorCycle(e, game, target, dt)
  const active = !e.bossSupport || bossPhase === 'attack'
  if (e.courier) {
    const descent = Math.min(1, (t - (e.enteredAt ?? e.courier)) / 0.62)
    e.y = e.base + (231 - e.base) * descent + Math.sin(phase * 4) * 3
    return false
  }
  if (e.kind === 'breaker') {
    driveBreaker(e, target, game, dt)
    return true
  }
  if (e.kind === 'battery' || e.kind === 'guardMech') {
    fireMounted(e, game, phase, target, dt)
    return true
  }
  if (e.kind === 'escort') {
    flank(e, target, game.camera, game.camera + 512, dt, active && !target.hidden)
    return active && e.flight?.age >= 0.98
  }
  if (e.kind === 'drone' || e.kind === 'repair') {
    e.x = e.origin + Math.sin(phase * 2) * 40
    e.y = e.base + Math.sin(phase * 2.7) * 36
  }
  if (e.kind === 'repair') {
    const inReach = (other) => other !== e && other.hp > 0 && other.hp < other.max &&
      other.kind !== 'boss' && Math.hypot(other.x - e.x, other.y - e.y) < 112
    e.repairTarget = game.enemies.find((other) => other.kind === 'battery' && inReach(other)) || game.enemies.find(inReach)
    if (e.repairTarget && (e.repairAt ?? 0) <= t) {
      e.repairTarget.hp++
      e.repairAt = t + 0.86
      play('repair')
    }
    return active
  }
  if (e.kind === 'runner') {
    e.x -= (68 + e.info.tier * 9) * dt
    e.y = e.base - Math.max(0, Math.sin(phase * 5)) * 17
    return true
  }
  if (e.kind === 'ambush') {
    if (!e.wake && !target.hidden && target.x > e.x - 150) {
      e.wake = t + 0.53
      e.face = target.x < e.x ? -1 : 1
      play('crawl')
    }
    if (!e.wake || t < e.wake) return false
    const leap = clamp((t - e.wake) / 0.68, 0, 1)
    e.x = e.origin + e.face * leap * 107
    e.y = e.base - Math.sin(leap * Math.PI) * 53
    return true
  }
  if (e.kind === 'guard' || e.kind === 'shield') e.x = e.origin + Math.sin(phase * 1.6) * 18
  const drill=drillFor(game)
  if(drill && patrolWeapons.has(e.kind)){
    firePatrol(e,game,dt,target,drill)
    return true
  }
  if (e.locked && e.mark.hidden) {
    if (e.kind==='sniper' && e.mark===game.p) game.emit('cloakEvaded',{})
    e.locked = false
    e.cool = 0.75
  }
  if (target.hidden) {
    e.cool = Math.max(0.35, e.cool)
    return true
  }
  const side = target.x > e.x ? 1 : -1
  if (e.kind === 'shield') {
    e.turn = side === e.face ? 0 : (e.turn ?? 0) + dt
    if (e.turn >= 0.54) e.face = side
    return true
  }
  if (!e.locked) e.face = side
  e.cool -= dt
  if (e.kind === 'sniper' && e.cool <= 0.65 && !e.locked) {
    const [x, y] = enemyPort(e)
    e.aim = Math.atan2(target.y - 17 - y, target.x - x)
    e.mark = target
    e.locked = true
  }
  if (e.cool <= 0) {
    fire(e, target, game.shots)
    e.recoilUntil = t + 0.11
  }
  return true
}
