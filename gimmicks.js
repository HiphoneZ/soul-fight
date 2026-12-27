import { play } from './audio.js'
import { applyEnemyHit } from './combat.js'
import { bossCore } from './bosses.js'
import { flameTouches, hasFuel } from './weapons.js'
import { reactorSprite } from './sprites.js'
import { prop } from './reactor-art.js'
import { glow, line, ramp, rect } from './render.js'

const transitions = {
  barrels: { y: 231, w: 23, h: 17, heat: 0.4 },
  kettle: { y: 238, w: 16, h: 10, heat: 0.8 },
  boiler: { y: 238, w: 22, h: 10, heat: 0.8 }
}

export function reactorEncounter(game) {
  const { room } = game
  const state = {
    objects: room.gimmicks.map((object) => ({ ...object, heat: 0, firedAt: -Infinity })),
    tracked: game.enemies.filter((unit) => unit.origin >= room.x0 && unit.origin < room.x1),
    resupplyAt: game.time + 9,
    resupplied: false,
    broughtFuel: hasFuel(game.p),
    started: false,
    calls: 0
  }
  if(room.id==='coreChamber')state.bridge=room.platforms.find(s=>s.crushable)
  return state
}

export function stopAtReactorBarrier(game, from, to, height) {
  for (const object of game.reactor.objects) {
    if (object.open) continue
    let left, right
    if (object.id === 'kettle') {
      left = game.room.x0 + object.door - 12
      right = left + 24
    } else if (object.id === 'barrels' && height > 215) {
      left = object.x - 34
      right = object.x + 34
    } else continue
    if (from <= left && to > left) return left
    if (from >= right && to < right) return right
  }
  return to
}

export function oilPath(pipe, boss) {
  const [x, y] = bossCore(boss)
  return [[pipe.x, 34], [pipe.x + (x - pipe.x) * 0.23, 104], [x, y]]
}

function backfire(game, pipe, cone) {
  const boss = game.reactor.tracked.find(({ kind }) => kind === 'boss')
  if (boss.combat.phase !== 'intake' || boss.combat.backfire || pipe.spent) return
  const [top, bend, mouth] = oilPath(pipe, boss)
  const touches = ([x, y]) => flameTouches(cone, x, y, 5)
  const runs = [[top, bend], [bend, mouth]]
  if (!runs.some(([[x0, y0], [x1, y1]]) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8)
    for (let i = 0; i <= steps; i++) {
      if (touches([x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps])) return true
    }
    return false
  })) return
  pipe.spent = true
  pipe.firedAt = game.time
  boss.combat.backfire = true
  const second = game.reactor.objects.every((object) => object.spent)
  if (second) {
    boss.combat = { phase: 'recovery', at: game.time, duration: 4.5 }
    boss.pose = { release: 1 }
    game.wind = null
    game.shots = game.shots.filter((shot) => !shot.bossShot)
  }
  game.shake = second ? 12 : 7
  for (const [x, y] of [top, bend, mouth]) game.burst(x, y, second ? 35 : 22, '#ff6131', second ? 51 : 38)
  play('backfire')
  game.message(second ? '二次回火 · 瞄准金环' : '废油回火 · −34 HP')
  game.emit('bossEgg', { boss, pipe })
  applyEnemyHit(game, boss, { kind: 'environment', egg: true, owner: game.p, damage: 34, x: mouth[0], y: mouth[1] })
}

export function reactorElement(game, element, cone, dt) {
  if (element !== 'fire') return
  for (const object of game.reactor.objects) {
    if (object.id === 'oil') {
      backfire(game, object, cone)
      continue
    }
    const box = transitions[object.id]
    if (!flameTouches(cone, object.x, box.y, box.w, box.h)) continue
    if (object.id === 'boiler' && !game.reactor.started) continue
    object.lastHeat = game.time
    if (object.firedAt >= 0) continue
    object.heat += dt
    if (object.heat + 1e-8 < box.heat) continue
    object.firedAt = game.time
    if (object.id === 'barrels') {
      play('barrelBurst')
      game.shake = 6
    } else {
      play('boil')
      if (object.id === 'boiler') {
        const elite = game.reactor.tracked[0]
        elite.moisture = 0
        game.emit('eliteBroken', { elite })
        game.say('insulator', '滋滋——怎么突然这么潮？！我的电容——别靠近我！！', elite, 2.7)
        game.stageMusic()
      }
    }
  }
}

function releaseBarrels(game, object, age) {
  if (!object.blast) {
    let affected = 0
    for (const enemy of game.reactor.tracked) {
      if (enemy.hp <= 0 || Math.hypot(enemy.x - object.x, enemy.y - 231) > 130) continue
      if (applyEnemyHit(game, enemy, { kind: 'barrel', element: 'fire', damage: 5,
        sourceX: object.x, x: enemy.x, y: enemy.y })) {
        affected++
        game.burst(enemy.x, enemy.y, 14, '#ff942c')
      }
    }
    game.emit('barrelBlast', { affected })
  }
  const blast = Math.min(3, 1 + Math.floor(age * 10))
  if (blast !== object.blast) {
    object.blast = blast
    game.burst(object.x + (blast - 2) * 16, 234 - blast * 6, 26, '#ff6728', 61)
  }
  if (age < 0.36 || object.open) return
  object.open = true
  game.items.push({ x: object.x - 13, y: 229, kind: 'H' }, { x: object.x + 13, y: 229, kind: 'G' })
}

function supply(game, needed) {
  const state = game.reactor
  if (!needed || hasFuel(game.p)) {
    state.resupplyAt = game.time + 9
    return
  }
  if (game.time + 1e-8 < state.resupplyAt || state.supply?.hp > 0) return
  const port = game.room.spawnPorts.find((port) => port.x >= game.camera + 18 && port.x <= game.camera + 494)
  if (!port) return
  state.supply = game.spawnFromPort(port.id, 'flamer')
  state.resupplied = true
  state.resupplyAt = game.time + 9
}

export function updateReactorEncounter(game, dt) {
  const state = game.reactor
  const gate = game.gate
  if (gate && (game.room.id === 'hammerDeck' || game.room.id === 'boilerArena') && game.p.x >= gate.trigger && !state.started) {
    state.started = true
    const defender = state.tracked[0]
    gate.alive = new Set([defender])
    defender.wakeAt = game.time
    play('metalDoor')
    if (game.room.id === 'boilerArena') {
      state.broughtFuel = hasFuel(game.p)
      defender.wakeAt = game.time + 1.8
      game.say('insulator', '黑潮最新三防绝缘装甲，刀枪不入！只要空气保持干燥，本机就天下无敌——最讨厌潮乎乎的雾气了！', defender, 3)
      game.stageMusic()
      state.resupplyAt = game.time + 9
    }
  }
  for (const object of state.objects) {
    const age = game.time - object.firedAt
    if (object.firedAt < 0 && game.time - object.lastHeat > 2) object.heat = Math.max(0, object.heat - 0.5 * dt)
    if (object.id === 'barrels' && object.firedAt >= 0) releaseBarrels(game, object, age)
    if (object.id === 'kettle') {
      if (object.firedAt >= 0 && age + 1e-8 >= 1.2 && !object.open) {
        object.open = true
        game.emit('toolSolved',{id:'flamer'})
        play('steamRelease')
        play('metalDoor', 0.14)
      }
      supply(game, !object.open)
    }
    if (object.id !== 'boiler' || !state.started) continue
    supply(game, object.firedAt < 0)
    if (object.firedAt < 0) continue
    const elite = state.tracked[0]
    if (elite.hp <= 0) continue
    // A full blast heats the vat's metal as well as the water. The extra heat
    // remains steady for 1.5s, then dissipates to the ordinary boiling rate.
    const sinceFire = game.time - object.lastHeat
    const superheat = object.lastHeat > object.firedAt ? Math.min(1, Math.max(0, (4.8 - sinceFire) / 3.3)) : 0
    elite.moisture += 5 * (1 + superheat) * dt
    if (elite.moisture >= 50 && !elite.stutterAt) elite.stutterAt = game.time
    if (elite.moisture + 1e-8 < 100) continue
    if (state.broughtFuel && !state.resupplied) {
      game.score += 1500
      game.say('lu', '战术智取  +1500', elite, 2.1, true)
    }
    game.shots = game.shots.filter((shot) => !shot.electric)
    game.burst(elite.x, elite.y, 65, '#7ddfff')
    game.shake = 9
    play('shortCircuit')
    game.emit('eliteDefeated', { elite, elapsed: age, superheated: object.lastHeat > object.firedAt,
      broughtFuel: state.broughtFuel, resupplied: state.resupplied })
    applyEnemyHit(game, elite, { kind: 'environment', damage: elite.hp, x: elite.x, y: elite.y })
  }
}

export function insulatorReflect(game, elite, hit) {
  const shot = hit.shot
  if (elite.moisture > 0 && shot && !shot.grenade && Math.abs(shot.y - elite.y) <= 17) {
    elite.moisture += 1.5
    elite.leakHit = game.time
    play('shortCircuit')
  } else {
    elite.reflectAt = game.time
    if (game.time >= elite.pingAt) {
      elite.pingAt = game.time + 0.12
      play('armorPing')
    }
  }
}

export function drawPressureGauge(c, x, y, r, pressure) {
  c.fillStyle = '#a97e4d'
  c.beginPath()
  c.arc(x, y, r + 2, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#242e35'
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 11; i++) {
    const a = 0.78 * Math.PI + i * Math.PI * 0.144
    c.strokeStyle = i < 7 ? '#9ce89e' : '#ff6651'
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2))
    c.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5))
    c.stroke()
  }
  const angle = Math.PI * (0.78 + Math.min(1, pressure) * 1.44)
  c.strokeStyle = '#fff5d0'
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + Math.cos(angle) * (r - 3), y + Math.sin(angle) * (r - 3))
  c.stroke()
  c.fillStyle = '#e1ba68'
  c.fillRect(x - 2, y - 2, 4, 4)
}

export function drawReactorGimmicks(c, game) {
  const { time, reactor } = game
  for (const object of reactor.objects) {
    const { id, x, firedAt } = object
    const age = time - firedAt
    if (id === 'barrels' && !object.open) {
      glow(c, '#0b0c16', x, 248, 38, 4, 0.88)
      for (const [i, dx] of [-19, 0, 18].entries()) {
        if (object.blast > i) continue
        const h = i === 1 ? 34 : 28
        prop(c, 'drum', x + dx, 248 - h / 2, h * 0.71, h)
      }
      if (object.heat > 0) glow(c, '#ff5021', x, 228, 41, 27, 0.46)
    }
    if (id === 'kettle') drawKettle(c, game, object, age)
    if (id === 'boiler') drawBoiler(c, game, object, age)
    if (id === 'oil') drawOil(c, reactor.tracked[0], object, time)
  }
}

function drawKettle(c, game, object, age) {
  const { x, door } = object
  const { time, room } = game
  const hot = object.firedAt >= 0
  const right = room.x0 + door
  const raise = object.open ? Math.min(1, (age - 1.2) * 3.4) : 0
  c.beginPath()
  c.moveTo(x, 218)
  c.lineTo(x, 133)
  c.lineTo(right, 133)
  c.lineTo(right, 174)
  c.lineJoin = 'round'
  c.strokeStyle = '#151522'
  c.lineWidth = 12
  c.stroke()
  c.strokeStyle = ramp(c, x - 4, 0, 8, 0, '#45343d', '#bc7553', '#ffda88', '#a55e40', '#352835')
  c.lineWidth = 8
  c.stroke()
  rect(c, ramp(c, 0, 129, 0, 8, '#4e3133', '#d28f5a', '#ffe6a4', '#8a4e36', '#3a2633'), x, 129, right - x, 8)
  for (let u = x + 10; u < right - 8; u += 28) {
    rect(c, '#201e2b', u, 126, 7, 14)
    rect(c, ramp(c, 0, 126, 0, 14, '#415264', '#cda673', '#4e4b4d', '#121421'), u + 1, 126, 5, 14)
  }
  c.strokeStyle = hot && !object.open ? '#e4faf8' : '#a28064'
  c.lineWidth = 2
  if (hot && !object.open) {
    c.setLineDash([8, 6])
    c.lineDashOffset = -time * 76
  }
  c.stroke()
  c.setLineDash([])
  for (const y of [152, 187]) {
    rect(c, '#1c1826', x - 7, y, 14, 6)
    rect(c, '#c39167', x - 6, y + 1, 12, 1.5)
  }
  c.save()
  c.translate(x, 157)
  if (hot) c.rotate(Math.min(1.2, age) * 4)
  prop(c, 'wheel', 0, 0, 22, 22)
  c.restore()
  prop(c, 'stove', x, 235, 43, 28)
  glow(c, '#ffb63a', x, 218, 28, 21, hot ? 0.65 : 0.22)
  prop(c, 'kettle', x, 210, 35, 30)
  if (hot) {
    furnace(c, x, 242, 9, time)
    if (age < 1.85) steam(c, x - 15, 205, time, 38, 0.52 * Math.min(1, (1.85 - age) * 2))
    if (object.open && age < 1.82) steam(c, right, 156, time, 27, (1.82 - age) * 0.7)
  } else drawIgnition(c, x, 243, object, time)
  for (const dx of [-1, 1]) {
    const rail = right + dx * 17
    rect(c,'#140f1d',rail-4,0,8,105)
    rect(c,'#865543',rail-2,0,3,101)
    line(c,'#1b1c27',6,rail,91,rail+dx*24,58,rail+dx*24,0)
    line(c,'#a66c55',1.5,rail,91,rail+dx*24,58,rail+dx*24,0)
    rect(c, '#070d19', rail - 4, 100, 8, 148)
    rect(c, ramp(c, rail - 3, 0, 6, 0, '#5d4143', '#e4b779', '#79494a', '#292333'), rail - 3, 100, 6, 148)
    for (let y = 112; y < 248; y += 22) {
      rect(c, '#101527', rail - 4, y, 8, 6)
      rect(c, '#bc9575', rail - 2, y + 1, 4, 1)
    }
  }
  rect(c,'#181522',right-20,72,40,33)
  for (let y=76;y<98;y+=5) rect(c,'#50404a',right-16,y,32,2)
  prop(c, 'door', right, 104, 44, 12)
  glow(c, object.open ? '#2bffba' : '#ff4326', right, 104, 19, 6, 0.82)
  c.save()
  c.beginPath()
  c.rect(right - 15, 102, 30, 146)
  c.clip()
  const y = 102 - raise * 146
  for (let i = 0; i < 3; i++) prop(c, 'shutter', right, y + 24.5 + i * 49, 31, 50)
  drawPressureGauge(c, right, y + 65, 13, hot ? age / 1.2 : 0)
  c.strokeStyle = '#f7d5af'
  c.lineWidth = 1.5
  c.beginPath()
  for (const dx of [-5, 0, 5]) {
    c.moveTo(right + dx - 1, y + 99)
    c.bezierCurveTo(right + dx + 4, y + 95, right + dx - 4, y + 94, right + dx + 1, y + 89)
  }
  c.stroke()
  c.restore()
}

// Match the flame on the fuel sign. Each lit segment is one minimum burst.
function drawIgnition(c, x, foot, object, time) {
  const units = Math.floor(4 * object.heat / transitions[object.id].heat + 1e-8)
  c.save()
  c.translate(x, foot)
  c.fillStyle = Math.sin(time * 5) > 0 ? '#ffbf62' : '#f08341'
  c.beginPath()
  c.moveTo(-4, -5)
  c.lineTo(-3, -9)
  c.lineTo(-2, -7)
  c.lineTo(0, -12)
  c.lineTo(4, -6)
  c.lineTo(3, -3)
  c.lineTo(1, -3)
  c.lineTo(0, -7)
  c.lineTo(-1, -3)
  c.lineTo(-3, -3)
  c.fill()
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i < units ? '#ffe17d' : '#744531'
    c.fillRect(-9 + i * 5, -1, 4, 2)
  }
  c.restore()
}

function furnace(c, x, foot, width, time) {
  glow(c, '#ff5322', x, foot - 4, width * 2.6, 20, 0.77)
  glow(c, '#ff9f38', x, 248, width * 2, 3, 0.59)
  for (let i = -4; i <= 4; i++) {
    const h = (1 - Math.abs(i) * 0.15) * (9 + Math.sin(time * 24 + i * 1.8) * 3)
    const u = x + i * width / 5
    const bend = Math.sin(time * 14 + i) * 2
    line(c, '#f55019', 3, u, foot, u + bend, foot - h)
    line(c, '#ffbb37', 2.2, u, foot, u - bend * 0.6, foot - h * 0.8)
    line(c, '#fff9b8', 1.5, u, foot, u, foot - h * 0.48)
  }
}

function steam(c, x, y, time, height, opacity) {
  for (let i = 0; i < 15; i++) {
    const f = (i / 15 + time * 0.87) % 1
    const r = 3 + f * 12
    const px = x + Math.sin(f * 8 + i) * (1 + f * 9)
    const py = y - f * height
    glow(c, '#e1ffff', px, py, r, r * 1.5, opacity * (1 - f * f))
  }
}

function drawBoiler(c, { time, room }, object, age) {
  const { x, firedAt, lastHeat } = object
  const hot = firedAt >= 0
  c.save()
  c.translate(x, 248)
  reactorSprite(c, 'boiler')
  c.restore()
  const pulse = Math.sin(time * 7) * 0.08
  drawPressureGauge(c, x - 21.5, 211, 4.1, hot ? 0.62 + pulse + (time - lastHeat < 0.1 ? 0.25 : 0) : 0.08)
  if (!hot) return drawIgnition(c, x - 2, 239, object, time)
  furnace(c, x - 2, 239, 10, time)
  for (let i = 0; i < 12; i++) {
    const f = (time * (1.6 + i * 0.21) + i / 12) % 1
    c.strokeStyle = f < 0.5 ? '#99f7ff' : '#c2f9f58f'
    c.strokeRect(x - 26 + i * 4.6 + f * 3, 194 - f * 3 + Math.sin(i * 11) * 2, 2 + f * 2, 1)
  }
  const opacity = Math.min(1, age / 2.5)
  const haze = c.createLinearGradient(0, 49, 0, 244)
  haze.addColorStop(0, '#d1eeee00')
  haze.addColorStop(0.37, '#d1eeee20')
  haze.addColorStop(0.76, '#d1eeee27')
  haze.addColorStop(1, '#d1eeee00')
  c.save()
  c.globalAlpha = opacity
  c.fillStyle = haze
  c.fillRect(room.x0, 49, room.width, 195)
  steam(c, x, 193, time, 70, 0.1)
  c.restore()
}

// Keep the shimmering edges inside the two segments used by backfire().
function oilSegment(c, [x, y], [tx, ty], time, spent, burn) {
  const length = Math.hypot(tx - x, ty - y)
  const fade = spent ? 1 - burn / 0.46 : 1
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(ty - y, tx - x))
  c.lineCap = 'round'
  c.globalAlpha *= Math.min(1, fade * 3)
  const width = spent ? 3 + fade * 5 : 4.6
  line(c, spent ? '#ff4e117e' : '#be682c', width + 1.3, 0, 0, length, 0)
  line(c, spent ? '#ff6b0f' : '#130f1f', width, 0, 0, length, 0)
  line(c, spent ? '#ffdf5f' : '#49324c', 1.5, 0, -1, length, -1)
  const speed = spent ? 270 : 115
  for (let i = 0; i < Math.ceil(length / 15); i++) {
    const u = (time * speed + i * 15) % length
    const v = Math.sin(u * 0.11 - time * 15) * 1.5
    const end = Math.min(length, u + (i % 3 === 0 ? 9 : 3))
    line(c, spent ? '#ff9918' : '#20162e', 3.1, u, v, end, v)
    line(c, spent ? '#fff8be' : i % 2 ? '#f8ba74' : '#94739a', 1.2, u, v - 0.8, end, v - 1)
    if (spent) {
      glow(c, '#ff5d14', u, v, 19, 13, fade * 0.86)
      rect(c, '#ffec8d', u, v + Math.sin(i * 17) * (13 - fade * 9), 1.7, 1.2)
    }
  }
  c.restore()
}

function drawOil(c, boss, pipe, time) {
  const { x, spent, firedAt } = pipe
  prop(c, 'nozzle', x + 3, 15, 24, 38)
  const intake = boss.combat?.phase === 'intake' && !spent
  if (!spent) glow(c, '#ff8835', x, 32, 11, 5, intake ? 0.87 : 0.3)
  const burn = time - firedAt
  if (intake || burn < 0.46) {
    const [top, bend, intakePoint] = oilPath(pipe, boss)
    oilSegment(c, top, bend, time, spent, burn)
    oilSegment(c, bend, intakePoint, time, spent, burn)
  } else if (!spent) {
    for (let i = 0; i < 3; i++) {
      const f = (time * 0.66 + i * 0.39) % 1
      const y = 33 + f * f * 110
      c.beginPath()
      c.moveTo(x, y - 3)
      c.bezierCurveTo(x + 8, y + 9, x - 8, y + 9, x, y - 3)
      c.fillStyle = '#190f1c'
      c.fill()
      c.strokeStyle = '#e28f46'
      c.lineWidth = 0.65
      c.stroke()
      rect(c, '#e9bc89', x - 1, y + 2, 1, 1.8)
    }
  }
}
