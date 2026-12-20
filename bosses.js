import { bossX } from './rooms.js'
import { play } from './audio.js'
import { hasFuel } from './weapons.js'

const floor = 248
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const mix = (start, end, t) => start + (end - start) * t
const ramp = (v) => {
  const t = clamp(v, 0, 1)
  return t * t * (3 - 2 * t)
}
const leftEdge = (e) => e.arena.x0
const rightEdge = (e) => e.arena.x1

// Telegraph, active time and end-of-round firing height. Ground-level fire must
// intersect a solid part during recovery, including the flying and suspended bosses.
const patterns = {
  guard:   { prepare: 0.83, duration: 1.8, restY: 212 },
  hunter:  { prepare: 0.91, duration: 1.96, restY: 219 },
  forge:   { prepare: 0.76, duration: 1.65, restY: 212 },
  warden:  { prepare: 0.82, duration: 1.28, restY: 216 },
  crab:    { prepare: 0.84, duration: 1.54, restY: 215 },
  kite:    { prepare: 0.93, duration: 1.31, restY: 220 },
  drill:   { prepare: 1.05, duration: 2.05, restY: 210 },
  hive:    { prepare: 0.82, duration: 1.85, restY: 198 },
  angel:   { prepare: 1.08, duration: 1.28, restY: 197 },
  welder:  { prepare: 0.97, duration: 1.88, restY: 210 },
  eclipse: { prepare: 0.96, duration: 1.42, restY: 195 },
  admiral: { prepare: 0.91, duration: 1.62, restY: 210 }
}

function enter(e, phase, time) {
  e.combat.phase = phase
  e.combat.at = time
  e.combat.x = e.x
  e.combat.y = e.y
}

function plan(e, time) {
  const at = (x) => bossX(e.arena, x)
  const target = e.target ?? { x: at(130), y: floor }
  const even = e.round % 2 === 1
  const side = target.x > at(275) ? 1 : -1
  const mirrored = (x) => at(side < 0 ? x : 512 - x)
  const across = (offset) => clamp(target.x - side * offset, at(112), at(400))
  const action = { even, direction: side, targetX: target.x, targetY: target.y - 16, fired: 0 }
  switch (e.info.model) {
    case 'guard':
      action.toX = mirrored(even ? 395 : 296)
      action.toY = 211
      break
    case 'hunter': {
      action.toX = mirrored(even ? 390 : 331)
      action.toY = even ? 207 : 127
      action.pass = mirrored(122)
      const heightsSwapped = e.hp <= e.info.hp && e.round % 4 === 3
      const nearY = heightsSwapped ? 203 : 239
      const farY = heightsSwapped ? 233 : 192
      action.links = [[mirrored(26), nearY, mirrored(215), nearY], [mirrored(262), farY, mirrored(482), farY]]
      action.componentHp = 4
      break
    }
    case 'forge':
      action.toX = mirrored(even ? 387 : 293)
      action.toY = 194
      break
    case 'warden':
      action.toX = across(even ? 240 : 85)
      action.toY = even ? 158 : 137
      break
    case 'crab':
      action.toX = mirrored(even ? 388 : 315)
      action.toY = 213
      action.pass = across(42)
      break
    case 'kite':
      action.toX = mirrored(even ? 333 : 243)
      action.toY = even ? 131 : 154
      break
    case 'drill':
      action.toX = even ? across(76) : mirrored(375)
      action.toY = even ? 286 : 210
      action.pass = mirrored(390)
      action.componentHp = 5
      break
    case 'hive':
      action.toX = mirrored(even ? 382 : 251)
      action.toY = even ? 149 : 136
      break
    case 'angel':
      action.toX = mirrored(even ? 385 : 276)
      action.toY = even ? 197 : 161
      action.lineY = even ? 239 : clamp(target.y - 25, 98, 223)
      break
    case 'welder':
      action.toX = even ? mirrored(370) : across(129)
      action.toY = 210
      action.componentHp = 5
      action.hotGap = clamp(target.x + side * (e.hp <= e.info.hp * 2 ? 85 : 58), at(70), at(442))
      action.secondGap = clamp(action.hotGap - 112 * side, at(70), at(442))
      break
    case 'eclipse':
      action.toX = mirrored(even ? 396 : 269)
      action.toY = even ? 159 : 143
      break
    case 'admiral': {
      const fromRight = e.x > at(256)
      action.direction = fromRight ? -1 : 1
      action.toX = at(fromRight ? 419 : 93)
      action.toY = 210
      action.pass = at(fromRight ? 81 : 431)
      break
    }
  }
  if (e.info.duo) {
    const beat=e.round%3
    const type=e.info.model
    action.pattern=beat
    action.special=beat===2 || (beat===1 && (type==='angel' || type==='eclipse' && e.info.bossSprite.arms))
    if (action.special && type==='drill') action.toY=208
    if (type==='eclipse' && e.info.bossSprite.arms && beat===1) action.componentHp=4
  }
  e.face = action.direction
  e.combat = action
  enter(e, 'windup', time)
}

// Rigid artwork joints and gameplay use the same pivots. Turning mirrors the
// already-articulated point, so a projectile starts on the visible socket.
export function jointPoint(x, y, joint) {
  if (!joint) return [x, y]
  const { pivotX, pivotY, angle, dx = 0, dy = 0 } = joint
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [pivotX + (x - pivotX) * cos - (y - pivotY) * sin + dx,
    pivotY + (x - pivotX) * sin + (y - pivotY) * cos + dy]
}

function socket(e, point, joint) {
  const [x, y] = jointPoint(point[0], point[1], e.pose?.[joint])
  return [e.x - e.face * x, e.y + y]
}

export function bossCore(e) {
  const {coreX = 0, coreY = 0} = e.info.bossSprite
  return socket(e, [coreX, coreY], 'chest')
}

export function bossExposed(e) {
  return e.kind === 'boss' && e.combat?.phase === (e.info.model === 'guard' ? 'attack' : 'recovery')
}

function muzzle(e) {
  const skin = e.info.bossSprite
  return socket(e, skin.muzzle ?? skin.drill, 'gun')
}

export function bossPorts(e) {
  const { arms, nodes } = e.info.bossSprite
  if (arms || nodes) return (arms ?? nodes).map((xy, i) => socket(e, xy, i ? 'right' : 'left'))
  return [muzzle(e), bossCore(e)]
}

export function touchesBoss(e, x, y, halfW, halfH) {
  if (e.buried) return false
  const localX = (e.x - x) * e.face
  const localY = y - e.y
  function inside(cx, cy, w, h) {
    return Math.abs(localX - cx) <= w + halfW && Math.abs(localY - cy) <= h + halfH
  }
  const skin = e.info.bossSprite
  for (const [cx, cy, w, h] of skin.body) {
    if (inside(cx, cy, w, h)) return true
  }
  if (e.info.model === 'guard' && !bossExposed(e)) {
    const [cx, cy] = jointPoint(-29, 4, e.pose?.shield)
    if (inside(cx, cy, 12, 29)) return true
  }
  if (e.info.model === 'hunter' && bossExposed(e)) {
    const [cx, cy] = jointPoint(10, -38, e.pose.left)
    if (inside(cx, cy, 6, 5)) return true
  }
  if (skin.arms || skin.nodes) {
    for (const [px, py] of bossPorts(e)) {
      if (Math.abs(x - px) <= halfW + 15 && Math.abs(y - py) <= halfH + 11) return true
    }
  }
  if (skin.claw) {
    const [cx, cy] = jointPoint(-76, -4, e.pose?.gun)
    if (inside(cx, cy, 23, 14)) return true
    const [midX, midY] = jointPoint(-18, -31, e.pose?.gun)
    if (inside(midX, midY, 35, 11)) return true
  }
  if (e.pose?.slash && inside(-42, -1, 22, 9)) return true
  return false
}

export function bossContact(e, x, y, halfHeight) {
  const {model, shortRecovery} = e.info
  const c = e.combat
  if (c.phase === 'recovery' || c.phase === 'counter') return false
  if (shortRecovery) {
    // Repositioning shells and arm mounts are safe. The arm's active path
    // handles its own damage separately from the stationary mount.
    if (c.phase !== 'attack' || model === 'welder' || (model === 'hunter' && !e.pose.rush)) return false
    if (model === 'hunter' && (x - e.x) * e.face < -8) return false
    if (model === 'drill' && !e.pose.rush) return false
  }
  return touchesBoss(e, x, y, 7, halfHeight)
}

export function bossDamage(e, shot) {
  if (!bossExposed(e)) {
    if (e.info.stageId === 'reactor_core') return shot.grenade ? 1.8 : 0.45
    if (e.info.model === 'guard') return 0
    if (e.info.shortRecovery) return shot.grenade ? 1.4 : shot.pellet ? 0.16 : 0.32
    if (shot.grenade) return 2
    return shot.pellet ? 0.375 : 0.75
  }
  // A round touches the shell first. Test the rest of its ray against the
  // exposed core instead of requiring a projectile to pass through the shell.
  const [cx, cy] = bossCore(e)
  const dx = cx - shot.x
  const dy = cy - shot.y
  const direct = dx * shot.vx + dy * shot.vy >= -12 * Math.hypot(shot.vx, shot.vy) &&
    Math.abs(dx * shot.vy - dy * shot.vx) <= 14 * Math.hypot(shot.vx, shot.vy)
  if (direct) e.coreHit = 0.1
  if (shot.grenade) return direct ? 5 : 3
  if (e.info.stageId === 'reactor_core') return direct ? 1.5 : 1
  return (shot.pellet ? 0.5 : 1) * (direct ? 1.5 : 1)
}

export function updateReactorBoss(e, game, dt) {
  const { time, p, shots, reactor } = game
  const state = e.combat
  const age = time - state.at
  const attackIndex = e.round % 3
  const overloaded = e.hp <= 135
  const next = (phase, duration) => {
    e.combat = { phase, at: time, duration, marked: p.x }
  }
  e.coreHit = Math.max(0, (e.coreHit ?? 0) - dt)
  e.face = p.x < e.x ? -1 : 1
  const release = state.phase === 'recovery' ? Math.min(1, age * 8 + 0.15) : 0
  e.pose = { release, vent: state.phase === 'intake' ? 1 : (1 - release) * 0.54 }
  const raised = attackIndex !== 2 && (state.phase === 'windup' || state.phase === 'attack')
  e.y += ((raised ? 178 : 221) - e.y) * Math.min(1, dt * (raised ? 5 : 13))
  if (!reactor.supply?.hp && reactor.objects.some((pipe) => !pipe.spent) && !hasFuel(p) &&
    (overloaded && !reactor.calledAtOverload || e.round >= reactor.calls + 2)) {
    reactor.supply = game.spawnFromPort('supply', 'flamer')
    reactor.calls = e.round
    reactor.calledAtOverload = overloaded
  }
  if (state.phase === 'windup') {
    const dest = attackIndex === 2 ? 391 : e.round % 2 ? 287 : 397
    e.x += (bossX(e.arena, dest) - e.x) * Math.min(1, dt * 4)
    if (age + 1e-8 < state.duration) return
    if (attackIndex === 0) {
      const center = clamp(p.x, e.arena.x0 + 106, e.arena.x1 - 106)
      const vents = [center, center - 96, center + 96, center - 49, center + 49]
      // The closest outlet follows the player's last known position at a wall.
      vents[vents.reduce((best, x, i) => Math.abs(x - p.x) < Math.abs(vents[best] - p.x) ? i : best, 0)] = p.x
      const ordered = overloaded ? vents.sort((a, b) => Math.abs(b - p.x) - Math.abs(a - p.x)) : vents
      ordered.forEach((x, i) => projectile(shots, [x, floor - 2], -Math.PI / 2, 305,
        { wait: overloaded ? 0.38 + i * 0.23 : i < 3 ? 0.54 + i * 0.07 : 1.08 + (i - 3) * 0.07,
          geyser: true, life: 0.54 }))
      next('attack', 1.42)
      play('hammerWind')
    } else if (attackIndex === 1) {
      const [x, y] = muzzle(e)
      const flight = 0.83
      const gravity = 390
      shots.push({ x, y, vx: (p.x - x) / flight, vy: (floor - y) / flight - gravity * flight / 2,
        gravity, molten: true, bossShot: true, enemy: true })
      play('heavy')
      next('attack', 1.22)
    } else {
      next('intake', 1.2)
      play('intake')
    }
  } else if (state.phase === 'intake') {
    const [x] = bossCore(e)
    game.wind = { x: e.arena.x0, w: e.arena.width, speed: p.x < x ? 45 : -45 }
    if (age + 1e-8 < state.duration) return
    const left = e.arena.x0
    for (const [i, offset] of [0, -61, 66, 118].entries()) {
      const target = clamp(p.x + offset * -e.face, left + 14 + i * 13, e.arena.x1 - 14 - i * 13)
      projectile(shots, [target, 24], Math.PI / 2, 166, { wait: 0.35 + i * 0.13,
        life: 1.4, slag: true })
    }
    play('steamRelease')
    next('exhaust', 1.18)
  } else if (state.phase === 'exhaust') {
    if (age < 0.32) game.wind = { x: e.arena.x0, w: e.arena.width, speed: e.face * 118 }
    if (age + 1e-8 >= state.duration) next('recovery', 2)
  } else if (state.phase === 'attack') {
    if (age + 1e-8 >= state.duration) next('recovery', 2)
  } else if (age + 1e-8 >= state.duration) {
    e.round++
    next('windup', 0.61)
  }
}

function projectile(shots, [x, y], angle, speed, extra) {
  shots.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    enemy: true, bossShot: true, life: 2.12, ...extra })
}

function shock(shots, port, face, height, speed) {
  const waveY = floor - height
  projectile(shots, port, face < 0 ? Math.PI : 0, speed, { vy: (waveY - port[1]) / 0.21, waveY })
}

function sandWave(e, shots, face, height, speed) {
  const x = muzzle(e)[0]
  projectile(shots, [x, floor - height / 2], face > 0 ? 0 : Math.PI, speed, { sandWave: height })
}

function heatedFloor(e, gap = e.combat.hotGap) {
  const left = leftEdge(e)
  const y = floor - 5
  return [[left + 18, y, gap - 39, y], [gap + 39, y, rightEdge(e) - 18, y]]
}

function direction(port, x, y) {
  return Math.atan2(y - port[1], x - port[0])
}

function line(port, x, y) {
  return [port[0], port[1], x, y]
}

function signal(e, cue) {
  e.cue = cue
  e.flash = 0.12
}

function aimCannon(e, c, t) {
  const pivot = [-4, -41]
  const dx = Math.max(45, (c.targetX - e.x) * e.face - 4)
  const angle = -Math.atan2(c.targetY - e.y + 41, dx)
  const recoil = e.flash * 64
  e.pose.gun = { pivotX: pivot[0], pivotY: pivot[1], angle: clamp(angle, -0.61, 0.48) * t, dx: recoil }
}

function hazards(e, shots) {
  const c = e.combat
  const forge = e.info.model === 'forge'
  const left = leftEdge(e)
  let center = clamp(c.targetX, left + 12, rightEdge(e) - 12)
  if (!forge) {
    // Near a wall the locked column becomes the outer one of the three.
    if (center < left + 86) center += 76
    if (center > rightEdge(e) - 86) center -= 76
  }
  const offsets = forge ? [0, -96, 96, -49, 49] : [-76, 0, 76]
  offsets.forEach((dx, i) => {
    const x = center + dx
    if (x < left + 10 || x > rightEdge(e) - 10) return
    if (forge) {
      projectile(shots, [x, floor - 2], -Math.PI / 2, 255,
        {wait: i < 3 ? 0.58 : 1.19, geyser: true, life: 0.76})
    } else {
      projectile(shots, [x, 48], Math.PI / 2, 282,
        {wait: 0.56 + (c.even ? 2 - i : i) * 0.09, ice: true})
    }
  })
}

function telegraph(e, t) {
  const c = e.combat
  const edge = e.face > 0 ? rightEdge(e) : leftEdge(e)
  const {model, bossSprite} = e.info
  e.pose.load = t
  switch (model) {
    case 'guard':
      aimCannon(e, c, ramp(t * 2))
      if (t > 0.38) e.tell = [line(muzzle(e), c.targetX, c.targetY)]
      break
    case 'hunter':
      if (c.even) e.lane = [c.toX, c.pass, 25]
      break
    case 'crab':
      if (c.even) e.lane = [c.toX, c.pass + e.face * 75, 24]
      break
    case 'kite':
      if (c.even) {
        c.anchor = [clamp(c.targetX, leftEdge(e) + 30, rightEdge(e) - 30), floor - 8]
        e.tell = [arc(e)]
      }
      break
    case 'drill':
      e.lane = [c.even ? c.toX + e.face * 55 : c.toX, c.even ? c.pass : edge, e.hp <= e.info.hp ? 41 : 29]
      if (c.even) {
        e.y = mix(c.y, c.toY, ramp(t * 2.5))
        e.x = mix(c.x, c.toX, ramp((t - 0.3) * 1.6))
        e.mound = c.toX + e.face * 70
      }
      break
    case 'angel':
      const reverse=e.hp<e.max*0.5 && e.round%2===1
      e.wind = { x: leftEdge(e) + 12, w: e.arena.width - 24, speed: (reverse?-1:1)*e.face * (c.even ? 69 : 56) }
      e.tell = [line([e.x + e.face * 32, c.lineY], edge, c.lineY)]
      break
    case 'welder':
      if (c.even) e.tell = heatedFloor(e)
      else {
        const claw = socket(e, bossSprite.claw, 'gun')
        const end = clamp(c.targetX + e.face * 40, leftEdge(e) + 18, rightEdge(e) - 18)
        e.lane = [claw[0], end, c.targetY < 191 ? 18 : 31]
        e.tell = [line(claw, end, clamp(c.targetY, 175, 237))]
      }
      break
    case 'eclipse':
      if (bossSprite.arms) e.tell = crossed(e, edge, c.even ? 1 : 0)
      else if (c.even) e.tell = [line(muzzle(e), edge, floor - 12)]
      break
    case 'admiral':
      e.lane = [c.toX, c.pass, 33]
      break
  }
}

function arc(e) {
  const [a, b] = bossPorts(e)
  return [...a, ...e.combat.anchor, ...b]
}

function crossed(e, edge, t) {
  const high = 84 + t * 158
  const low = floor - 6 - t * 158
  return bossPorts(e).map((port, i) => line(port, edge, i ? low : high))
}

function attack(e, hero, age, t, shots, spawnEscort) {
  const c = e.combat
  const { model, bossSprite, overload } = e.info
  const edge = c.direction > 0 ? rightEdge(e) : leftEdge(e)
  const face = c.direction
  const pulse = Math.sin(t * Math.PI)
  // Fire individual beats once, even when several simulation ticks run in one frame.
  function beat(index, after, cue) {
    if (c.fired !== index || age < after) return false
    c.fired++
    signal(e, cue)
    return true
  }
  switch (model) {
    case 'guard': {
      aimCannon(e, c, 1)
      e.x = c.x - face * (9 * pulse + 52 * e.flash)
      if (c.fired < 3 && beat(c.fired, c.fired * 0.56, 'heavy')) {
        const port = muzzle(e)
        projectile(shots, port, direction(port, c.targetX, c.targetY), 257, {cannon: true})
      }
      break
    }
    case 'hunter':
      if (c.even) {
        e.x = mix(c.x, c.pass, ramp(t / 0.48) - ramp((t - 0.52) / 0.48))
        e.y = c.y + 6 * pulse - 46 * Math.sin(Math.PI * clamp((t - 0.5) * 2, 0, 1))
        e.pose.rush = t < 0.48
        if (beat(0, 0, 'rush')) e.lane = [c.x, c.pass, 25]
        if (age >= 0.68) {
          e.electrodes = c.links
          e.component = [e.x + 49 * face, e.y - 13]
          if (age < 1.31) e.tell = c.links
          else {
            beat(1, 1.31, 'spark')
            e.beams = c.links
          }
        }
      } else {
        e.x = c.x - face * 68 * ramp(t)
        e.y = c.y + 38 * pulse
        if (beat(0, 0.12, 'volley')) {
          const port = muzzle(e)
          const aim = direction(port, c.targetX, c.targetY)
          for (const offset of [-0.23, 0, 0.23]) projectile(shots, port, aim + offset, 226)
        }
      }
      if (!c.even && e.hp <= e.info.hp && beat(1, 0.99, 'heavy')) {
        const port = muzzle(e)
        projectile(shots, port, direction(port, c.targetX, c.targetY), 233)
      }
      break
    case 'forge':
      e.y = c.y + 17 * ramp(t * 6) - 6 * pulse
      e.x = c.x + 29 * face * pulse
      if (beat(0, 0.11, 'stomp')) hazards(e, shots)
      if (beat(1, 0.69, 'vent') || beat(2, 1.3, 'vent')) e.pose.stomp = true
      if (age >= 0.98 && age < 1.46) e.tell = [line(muzzle(e), c.targetX, c.targetY)]
      if (beat(3, 1.46, 'heavy')) {
        const port = muzzle(e)
        projectile(shots, port, direction(port, c.targetX, c.targetY), 215, {cannon: true})
      }
      break
    case 'warden':
      e.x = c.x - face * 52 * pulse
      e.y = c.y - 16 * pulse
      if (beat(0, 0, 'ice')) hazards(e, shots)
      break
    case 'crab':
      if (c.even) {
        e.x = mix(c.x, c.pass, ramp(t / 0.43) - ramp((t - 0.52) / 0.48))
        e.y = c.y - Math.sin(t * Math.PI * 2) * 5
        e.pose.rush = t < 0.5
      } else {
        e.x = c.x - face * 78 * ramp(t)
        e.y = c.y - 22 * pulse
      }
      if (beat(0, c.even ? 0.89 : 0.04, 'bubble')) {
        const port = muzzle(e)
        const aim = direction(port, c.targetX, c.targetY)
        for (const offset of [-0.38, 0.24]) {
          projectile(shots, port, aim + offset, 138, {bubble: true, hp: 2, life: 2.72})
        }
      }
      break
    case 'kite':
      e.x = c.x + face * 63 * pulse
      e.y = c.y + (c.even ? 18 : -12) * pulse
      if (c.even) {
        if (t < 0.7) e.beams = [arc(e)]
        beat(0, 0, 'spark')
      } else if (c.fired < 2 && beat(c.fired, c.fired * 0.39, 'spark')) {
        const port = bossPorts(e)[c.fired - 1]
        const aim = direction(port, c.targetX, c.targetY)
        projectile(shots, port, aim, 231)
        projectile(shots, port, aim - face * 0.28, 205)
      }
      break
    case 'drill':
      if (c.even) {
        e.y = 286 - 102 * ramp(t * 4.3) + 26 * ramp((t - 0.25) * 3)
        e.x = mix(c.toX, c.pass, ramp((t - 0.37) * 1.59))
        e.pose.rush = t > 0.41 && t < 0.77
        if (t < 0.16) e.mound = c.toX + face * 70
        if (beat(0, 0.13, 'stomp')) e.pose.stomp = true
        if (age > 0.68) e.component = [muzzle(e)[0] - face * 14, e.y + 11]
        if (beat(1, 1.08, 'heavy')) sandWave(e, shots, face, 25, 257)
        if (beat(2, 1.66, 'heavy')) sandWave(e, shots, e.hp <= e.info.hp ? face : -face, 42, 218)
      } else {
        e.x = c.x + face * 58 * pulse
        e.y = c.y + 2 * Math.sin(t * 16)
        e.component = [muzzle(e)[0] - face * 14, e.y + 11]
        if (beat(0, 0.3, 'heavy')) sandWave(e, shots, face, 27, 235)
        if (beat(1, 0.91, 'stomp')) sandWave(e, shots, face, e.hp <= e.info.hp ? 46 : 35, 272)
      }
      break
    case 'hive':
      e.x = c.x + (c.even ? 1 : -1) * face * 96 * ramp(t)
      e.y = c.y + pulse * 28
      if (!c.even) {
        if (c.fired < 2 && beat(c.fired, (c.fired * 0.37) + 0.08, 'hatch')) {
          const port = socket(e, c.fired === 1 ? [-24, 32] : [39, 34])
          spawnEscort(port[0], port[1], c.fired === 1 ? -1 : 1)
        }
      } else if (c.fired < 3 && beat(c.fired, 0.1 + c.fired * 0.32, 'volley')) {
        const port = socket(e,c.fired%2?[-28,31]:[38,34],c.fired%2?'left':'right')
        const aim = direction(port, c.targetX, c.targetY)
        for (const offset of [-0.16, 0.16]) projectile(shots, port, aim + offset, 204)
      }
      break
    case 'angel':
      e.x = c.x + face * 87 * ramp(t)
      e.y = c.y - 16 * pulse
      if (t < 0.76) {
        e.beams = [line([e.x + face * 32, c.lineY], edge, c.lineY)]
        beat(0, 0, 'beam')
      }
      break
    case 'welder':
      e.component = socket(e, [-67, -10], 'gun')
      if (c.even) {
        e.x = c.x + face * 42 * pulse
        const heat = heatedFloor(e)
        if (age < 0.46) {
          e.tell = heat
          e.welding = line(muzzle(e), heat[0][2], floor - 4)
        } else if (e.hp <= e.info.hp * 2 && age > 0.96 && age < 1.38) {
          e.tell = heatedFloor(e, c.secondGap)
        } else if (age < 1.65) {
          e.beams = e.hp <= e.info.hp * 2 && age >= 1.38 ? heatedFloor(e, c.secondGap) : heat
          e.hotFloor = true
          beat(0, 0.46, 'vent')
          if (e.hp <= e.info.hp * 2) beat(1, 1.38, 'vent')
        }
      } else {
        const claw = socket(e, bossSprite.claw, 'gun')
        const end = clamp(c.targetX + face * 40, leftEdge(e) + 18, rightEdge(e) - 18)
        if (age >= 0.32 && age <= 1.25) {
          const path = [line(claw, mix(claw[0], end, ramp((age - 0.32) / 0.39)), clamp(c.targetY, 175, 237))]
          e.beams = path
          e.clawSweep = true
          if (beat(0, 0.34, 'stomp')) e.pose.stomp = true
        } else if (age < 0.32) e.tell = [line(claw, end, clamp(c.targetY, 175, 237))]
      }
      break
    case 'eclipse': {
      const sweep = ramp(t / 0.82)
      e.x = c.x + (c.even ? 1 : -1) * face * 68 * ramp(t)
      e.y = c.y + 16 * pulse
      if (bossSprite.arms) {
        if (t < 0.83) {
          const spread = c.even ? 1 - sweep : sweep
          e.beams = crossed(e, edge, spread)
          beat(0, 0, 'beam')
        }
      } else if (c.even) {
        if (t < 0.82) {
          e.beams = [line(muzzle(e), edge, floor - 12 - 145 * sweep)]
          beat(0, 0, 'beam')
        }
      } else if (beat(0, 0.1, 'volley')) {
        const port = muzzle(e)
        const gap = direction(port, c.targetX, c.targetY) + (e.round % 4 === 1 ? 1 : -1) * 0.45
        for (let i = 2; i <= 22; i++) {
          const angle = gap + i * Math.PI / 12
          const rim = [port[0] + 32 * Math.cos(angle), port[1] + 32 * Math.sin(angle)]
          projectile(shots, rim, angle, 183)
        }
      }
      break
    }
    case 'admiral': {
      const back = overload && age >= 0.72
      const amount = back ? 1 - ramp((age - 0.72) / 0.49) : ramp(age / (overload ? 0.5 : 0.66))
      e.x = mix(c.x, c.pass, amount)
      e.pose.slash = age < (overload ? 0.5 : 0.66) || (back && age < 1.21)
      if (back) e.face = -face
      if (beat(0, 0, 'rush')) e.pose.slash = true
      if (overload) {
        if (age > 0.5 && !back) e.lane = [c.pass, c.x, 28]
        if (beat(1, 0.66, 'blade')) {
          const tip = socket(e, bossSprite.blade, 'blade')
          shock(shots, tip, face, 7, 245)
          shock(shots, tip, -face, 7, 227)
        }
        // Each second pass plants the blade for a delayed riposte. Its travel
        // breaks the five-second loop without reading the players' cooldowns.
        if (c.even && age >= 1.21) {
          e.face = face
          const tip = socket(e, bossSprite.blade, 'blade')
          if (age < 1.54) e.tell = [line(tip, edge, floor - 7)]
          if (beat(2, 1.54, 'blade')) shock(shots, tip, face, 7, 195)
        }
      } else if (age >= 0.71) {
        const target = hero.hidden ? c : {targetX: hero.x, targetY: hero.y - 16}
        e.face = target.targetX < e.x ? -1 : 1
        if (c.fired <= 3 && beat(c.fired, 0.75 + (c.fired - 1) * 0.18, 'volley')) {
          const port = muzzle(e)
          projectile(shots, port, direction(port, target.targetX, target.targetY), 262)
        }
      }
      break
    }
  }
}

// Lock once at the end of a punish window. The marked spot never follows
// a jump, a switch or a dodge. Each boss uses its own existing emitter.
const lockTime = 0.6
function counter(e, age, shots) {
  const { model, bossSprite, overload } = e.info
  const c = e.combat
  const [x, y] = c.mark
  e.cool = lockTime - age
  e.x = mix(c.x, clamp(c.x - e.face * 22, bossX(e.arena, 114), bossX(e.arena, 398)), ramp(age / lockTime))
  const charging = age < lockTime
  const fire = !charging && !c.released
  if (fire) c.released = true
  if (overload) e.pose.blade.angle = 0.8 * ramp(age / 0.4) - 1.08 * ramp((age - 0.44) / 0.16)
  if (model === 'warden' || model === 'drill') {
    const ice = model === 'warden'
    if (charging) {
      e.tell = [ice ? [x, 48, x, floor - 2] : [x, floor - 2, x, 48]]
      if (!ice) e.mound = x
    } else if (fire) {
      signal(e, ice ? 'ice' : 'stomp')
      projectile(shots, [x, ice ? 48 : floor - 2], ice ? Math.PI / 2 : -Math.PI / 2,
        325, ice ? { ice: true } : { geyser: true, sand: true })
    }
    return
  }
  if (model === 'kite' || model === 'angel' || model === 'welder' || model === 'eclipse') {
    const ports = bossSprite.nodes || bossSprite.arms ? bossPorts(e) : [muzzle(e)]
    const paths = ports.map((port) => line(port, x, y))
    if (charging) e.tell = paths
    else {
      e.beams = paths
      if (fire) signal(e, model === 'kite' ? 'spark' : 'beam')
    }
    return
  }
  const ports = model === 'hive'
    ? [socket(e, [-24, 32], 'left'), socket(e, [39, 34], 'right')]
    : [overload ? socket(e, bossSprite.blade, 'blade') : muzzle(e)]
  if (charging) e.tell = ports.map((port) => line(port, x, y))
  else if (fire) {
    signal(e, overload ? 'blade' : model === 'crab' ? 'heavy' : 'volley')
    for (const port of ports) {
      const distance = Math.hypot(x - port[0], y - port[1])
      const speed = Math.max(312, distance / 0.76)
      projectile(shots, port, direction(port, x, y), speed, {life: distance / speed + 0.14, slash: overload})
    }
  }
}

function pose(e, time, t) {
  const c = e.combat
  const preparing = c.phase === 'windup'
  const attacking = c.phase === 'attack'
  const open = c.phase === 'recovery'
  const loading = preparing ? ramp(t * 1.9) : attacking ? 1 - ramp(t * 2.8) : 0
  const release = open ? ramp(t * 6) * ramp((1 - t) * 5) : 0
  const breathe = Math.sin(time * 4)
  const p = { release, load: loading }
  switch (e.info.model) {
    case 'hunter':
      // Lift the cooling fin into the low deck's firing lane while the hull
      // remains low enough to hit from the floor.
      p.left = {pivotX: -28, pivotY: -12, angle: loading * 0.15 + breathe * 0.055 - release * 0.55}
      p.right = {pivotX: -12, pivotY: 11, angle: -0.28 * ramp((e.y - 184) / 30) - breathe * 0.035}
      break
    case 'forge':
      p.vent = (1 - release) * (0.7 + 0.3 * breathe)
      p.left = {pivotX: -41, pivotY: 14, angle: preparing ? Math.sin(t * 13) * 0.32 : 0}
      p.right = {pivotX: 44, pivotY: 12, angle: preparing ? -Math.sin(t * 13) * 0.32 : 0}
      break
    case 'warden':
      p.left = {pivotX: -18, pivotY: -12, angle: 0.47 * loading + breathe * 0.16}
      p.right = {pivotX: 13, pivotY: -20, angle: -0.78 * loading - breathe * 0.25}
      break
    case 'crab':
      p.jaw = {pivotX: -41, pivotY: -10, angle: 0.39 * loading - 0.13 * release + 0.05 * breathe}
      p.right = {pivotX: 46, pivotY: 12, angle: Math.sin(time * (attacking ? 26 : 6)) * 0.19}
      break
    case 'kite': {
      const spread = preparing ? ramp(t * 1.7) : attacking ? 1 - ramp((t - 0.68) * 3) : 0
      const lift = (c.even ? 1 : -1) * (21 * spread + 4 * breathe) - 16 * ramp((e.y - 183) / 30)
      p.left = {pivotX: -20, pivotY: 3, angle: 0.19 * spread, dy: lift}
      p.right = {pivotX: 27, pivotY: 3, angle: -0.19 * spread, dy: -lift}
      break
    }
    case 'hive': {
      const doors = release + loading + (attacking ? Math.sin(Math.PI * t) : 0)
      p.left = {pivotX: -8, pivotY: -20, angle: 0.28 * doors}
      p.right = {pivotX: 24, pivotY: -20, angle: -0.28 * doors}
      break
    }
    case 'angel': {
      const tilt = loading * 0.44 + breathe * 0.12
      p.left = {pivotX: -13, pivotY: -25, angle: tilt}
      p.right = {pivotX: 18, pivotY: -25, angle: -tilt}
      break
    }
    case 'welder': {
      const swing = attacking ? ramp(t / 0.236) : 0
      let angle = preparing ? 0.51 * ramp(t) : attacking ? 0.51 - swing * 0.695 : -0.18 * release
      if (c.even) angle = preparing ? ramp(t) * 0.18 : attacking ? 0.18 - ramp(t / 0.8) * 0.36 : 0
      p.gun = {pivotX: 43, pivotY: -40, angle,
        dx: attacking && !c.even ? -38 * ramp(t / 0.45) * ramp((1 - t) / 0.39) : 0}
      break
    }
    case 'eclipse':
      if (e.info.bossSprite.arms) {
        const lift = (c.even ? -1 : 1) * (attacking ? 0.26 - ramp(t / 0.82) * 0.52 : 0.26 * loading)
        p.left = {pivotX: -7, pivotY: -11, angle: lift}
        p.right = {pivotX: -8, pivotY: 4, angle: -lift}
      } else p.spin = time * 0.52
      break
    case 'admiral': {
      const kneel = release * (e.info.overload ? 1 : 0.5)
      p.chest = {pivotX: 0, pivotY: -5, angle: -0.12 * kneel, dy: 10 * kneel}
      p.blade = {pivotX: -23, pivotY: -14, angle: loading * 0.88 - kneel * 0.18, dy: 6 * kneel}
      p.gun = {pivotX: 18, pivotY: -24, angle: !e.info.overload && attacking && t > 0.42 ? 0.21 : 0, dy: 9 * kneel}
      break
    }
  }
  return p
}

export function updateBoss(e, hero, dt, time, shots, spawnEscort, pressure, signature) {
  if (!hero.hidden) e.target = { x: hero.x, y: hero.y }
  if (!e.combat) plan(e, time)
  const {model, recovery, shortRecovery} = e.info
  const pattern = patterns[model]
  const c = e.combat
  if (pressure && c.phase !== 'pressure') enter(e, 'pressure', time)
  if (!pressure && c.phase === 'pressure') enter(e, 'settle', time)
  const age = time - c.at
  const preparing = c.phase === 'windup'
  const attacking = c.phase === 'attack'
  const prepare = pattern.prepare - (shortRecovery && e.hp <= e.max / 2 ? 0.14 : 0)
  const attackTime = c.special ? 2.04 : model === 'hunter' && !c.even ? 1.48 : pattern.duration
  const opening = c.interrupted ? 4.5 : c.componentHp === 0 ? recovery + 0.48 :
    shortRecovery && e.round % 2 === 0 ? shortRecovery : recovery
  const duration = preparing ? prepare : attacking ? attackTime : opening
  const t = clamp(age / duration, 0, 1)
  e.pose = pose(e, time, t)
  e.cool = preparing ? prepare - age : 1
  e.flash = Math.max(0, (e.flash ?? 0) - dt)
  e.coreHit = Math.max(0, (e.coreHit ?? 0) - dt)
  e.cue = e.lane = e.mound = e.tell = e.beams = e.wind = null
  e.component = e.electrodes = e.hotFloor = e.welding = e.clawSweep = null
  if (preparing) {
    e.x = mix(c.x, c.toX, ramp(t * 1.24))
    e.y = mix(c.y, c.toY, ramp(t * 1.24))
    if (model === 'guard' || model === 'forge') e.y -= 5 * Math.abs(Math.sin(3 * Math.PI * t))
    if (c.special) signature(t,true)
    else telegraph(e, t)
    if (t >= 1) {
      e.round++
      enter(e, 'attack', time)
      if (model === 'guard') {
        e.tell = null
        attack(e, hero, 0, 0, shots, spawnEscort)
      }
    }
  } else if (attacking) {
    if (c.componentHp !== 0) {
      if (c.special) signature(t,false)
      else attack(e, hero, age, t, shots, spawnEscort)
    }
    if (t >= 1 || c.componentHp === 0) enter(e, 'settle', time)
  } else if (c.phase === 'counter') {
    counter(e, age, shots)
    if (age >= lockTime + 0.16) plan(e, time)
  } else if (c.phase === 'settle') {
    const land = ramp(age / 0.38)
    e.y = mix(c.y, pattern.restY, land)
    const retreat = model === 'admiral' && e.info.overload ? 49 : 24
    e.x = mix(c.x, clamp(c.x - e.face * retreat, bossX(e.arena, 104), bossX(e.arena, 406)), land)
    if (land === 1 && !shots.some((b) => b.bossShot)) enter(e, 'recovery', time)
  } else {
    const float = pattern.restY < 205 || model === 'warden'
    const drift = Math.sin(Math.PI * (c.phase === 'pressure' ? age * 0.58 : t))
    e.x = c.x + e.face * drift * (float ? 24 : 9)
    e.y = c.y + (float ? 3 : 1.5) * drift
    if (c.phase === 'recovery') {
      if (age >= 1.55 && !c.interrupted && c.componentHp !== 0 && e.firingSpot && time - e.firingSpot.since >= 2.25) {
        e.face = hero.x < e.x ? -1 : 1
        c.mark = [hero.x, hero.y - (hero.crouch ? 8 : 16)]
        enter(e, 'counter', time)
      } else if (t >= 1) plan(e, time)
    }
  }
  if (model === 'guard') {
    // Resolve the hinge after phase changes so the shield and hit test agree on the same tick.
    const open = bossExposed(e)
    const lift = ramp((time - e.combat.at) / 0.14)
    e.pose.shield = {pivotX: -16, pivotY: -12, angle: open ? -0.46 * lift : 0.08 * e.pose.load,
      dx: open ? 40 + 39 * lift : -7 * e.pose.load, dy: open ? -12 : 0}
  }
  e.buried = model === 'drill' && e.y > floor + 24
}

export function beamHits(beam, hero) {
  const cy = hero.y - (hero.crouch ? 7 : 16)
  for (let i = 0; i < beam.length - 2; i += 2) {
    const x = beam[i]
    const y = beam[i + 1]
    const dx = beam[i + 2] - x
    const dy = beam[i + 3] - y
    const along = clamp(((hero.x - x) * dx + (cy - y) * dy) / (dx * dx + dy * dy), 0, 1)
    if (Math.hypot(hero.x - x - along * dx, cy - y - along * dy) < 12) return true
  }
  return false
}
