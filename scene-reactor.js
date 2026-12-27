import { drawReactorGimmicks } from './gimmicks.js'
import { entryProgress } from './rooms.js'
import { signalEntry } from './entry-art.js'
import { crateFlight } from './dune-surface.js'
import { floor } from './sectors.js'
import { glow, line, rect } from './render.js'
import { prop } from './reactor-art.js'
import { drawMainGun } from './solo-art.js'

const W = 512

export function drawReactorDistance(c, game, cam, time) {
  for (const { start, end, image } of game.image.plates) {
    if (cam + W <= start || cam >= end) continue
    const left = Math.max(0, start - cam)
    const width = Math.min(end - cam, W) - left
    const ratio = image.height / 288
    const range = image.width / ratio - W
    // Follow the whole visible span, including the approach to each steel
    // doorframe. The core chamber is still centred on the stationary boss.
    const first=Math.max(0,start-W),last=Math.min(end,game.end)
    const parallax=Math.min(.15,range/(last-first))
    const center=start===game.end?last:(first+last)/2
    const offset=range/2+(cam-center)*parallax
    c.drawImage(image, (left + offset) * ratio, 0, width * ratio, image.height, left, 0, width, 288)
  }
  const cooling=game.image.cooling
  if (game.room.id === 'coreChamber') {
    if (game.result === 'win') rect(c, '#0b18328f', 0, 0, W, 288)
    else glow(c, '#ff5316', 256, 107, 154, 129, 0.18 + Math.sin(time * 3) * 0.09)
  }
  c.globalAlpha = 0.77
  for (let x = -(cam * 0.45) % 320; x < W; x += 320) c.drawImage(game.image.rig, x, 0, 320, 80)
  c.globalAlpha = 1
  // Ambient particles stay behind platforms and use game time, even on pause.
  for (let i = 0; i < 39; i++) {
    const x = (4096 + i * 97 + time * (3 + i % 4) - cam * 0.25) % 536 - 12
    const t = (time * (0.08 + i % 6 * 0.016) + i * 0.31) % 1
    const cold=cam+x>=cooling.start && cam+x<cooling.end
    const y = cold ? 42 + t * t * 215 : 271 - t * (i % 3 ? 128 : 207)
    if (i % 4 === 0) glow(c, cold ? '#88fff8' : '#ff621c', x, y, 5, 5, 0.58)
    rect(c, cold ? '#affff594' : i % 4 ? '#ffa95d9a' : '#ffdf8f', x, y, 0.7 + i % 2, 0.8 + i % 3)
  }
}

export function portAssembly(c, site, port, entry, time) {
  if (site.kind==='bay') {
    const { x,y,building }=site
    const width=building==='block'?48:building==='cargo'?57:52
    const h=building==='cargo'?47:44
    const top=y-2-h
    const travel=entry?entryProgress(time-entry.startedAt):0
    c.save()
    c.beginPath()
    c.rect(x-width/2,top,width,h)
    c.clip()
    rect(c,'#090f19',x-width/2,top,width,h)
    prop(c,'shutter',x,top+h*(.5-travel),width,h)
    c.restore()
  }
  signalEntry(c,site,port,entry,time)
}

export function drawReactorRoom(c, game, cam, time) {
  for (const room of game.rooms) {
    if (room.x1 <= cam || room.x0 >= cam + W) continue
    c.drawImage(game.image.walls[room.index], room.x0, 0, room.width, 288)
    for (const { x, w } of room.pits) {
      if (x + w < cam || x > cam + W) continue
      glow(c, '#ff6018', x + w / 2, 282, w * 0.72, 57 + Math.sin(time * 3) * 5, 0.6)
      for (let i = 0; i < 22; i++) {
        const f = (time * (0.38 + i % 4 * 0.05) + i * 0.18) % 1
        const px = x + 6 + (i * 23 % (w - 20))
        const py = 285 - f * (21 + i % 4 * 13)
        rect(c, i % 3 ? '#ff7f26bb' : '#ffdd82', px, py, f < 0.4 ? 9 : 1.6, 1.5)
      }
    }
    for (const port of room.spawnPorts) {
      if (port.x < cam - 36 || port.x > cam + W + 36) continue
      const enemy = game.enemies.find((unit) => unit.entry && unit.entry.port === port)
      portAssembly(c,game.image.access[room.index].ports[port.id],port,enemy && enemy.entry,time)
    }
  }
  const gate = game.gate
  if (gate && gate.engaged) {
    for (const center of [gate.trigger - 52, gate.right]) {
      c.drawImage(game.image.gate, center - 8, 0, 16, floor)
      glow(c, '#ff2417', center, floor, 20, 4, 0.54)
    }
  }
}

export function drawReactorMarker(c, x, text, active) {
  const color = active ? '#75ffdf' : '#ffbc57'
  rect(c, '#070d19', x, 192, 4, 56)
  rect(c, '#7a7976', x + 0.5, 193, 1, 53)
  rect(c, '#161524', x - 3, 242, 10, 6)
  rect(c, '#aa7954', x - 2, 243, 8, 1)
  rect(c, '#071323', x - 1, 192, 24, 16)
  rect(c, color, x - 1, 192, 24, 1)
  rect(c, color, x + 21, 193, 2, 14)
  c.font = 'bold 11px monospace'
  c.fillStyle = color
  c.fillText(text, x + 4, 204)
  glow(c, color, x + 22, 195, 10, 9, 0.52)
}

export const pickupPalette = { S: '#ffb32c', R: '#57e8ff', H: '#69ff98', G: '#d1ff72' }
const pickupSize = { H: [20, 19], G: [16, 20], S: [21, 19], R: [23, 14], tank: [23, 23] }
export function drawPickup(c, kind, x, base, tint, time, reducedMotion, fromCrate) {
  const [w, h] = pickupSize[kind]
  if(fromCrate && time-fromCrate.at<crateFlight) {
    const u=Math.max(0,(time-fromCrate.at)/crateFlight)
    const land=Math.min(1,u*1.5), bounce=3*Math.max(0,u-2/3)
    const lift=reducedMotion?0:4*(19*land*(1-land)+4*bounce*(1-bounce))
    const px=fromCrate.x+(x-fromCrate.x)*(1-(1-u)**2)
    const py=fromCrate.y+(base-fromCrate.y)*land-lift
    glow(c,tint,px,py,15,14,.52)
    prop(c,kind,px,py,w,h)
    return
  }
  const y = base + (reducedMotion ? 0 : 2 * Math.sin(time * 4))
  glow(c, tint, x, base + 11, 17, 3, 0.75)
  glow(c, tint, x, y, 20, 19, 0.49)
  prop(c, kind, x, y, w, h)
  if (kind !== 'tank') {
    rect(c, '#061324', x + 4, y + 1, 10, 11)
    rect(c, tint, x + 4, y + 11, 10, 1)
    c.fillStyle = tint
    c.font = 'bold 9px monospace'
    c.fillText(kind, x + 6.2, y + 9.5)
  }
  const flash = reducedMotion ? 0 : Math.max(0, Math.sin(time * 4 + x))
  if (flash > 0) {
    rect(c, '#fffacd', x - 8 - flash * 3, y - h / 2 + 1, flash * 6, 0.9)
    rect(c, '#fffacd', x - 8, y - h / 2 + 1 - flash * 3, 0.9, flash * 6)
  }
}

function contact(c, x, y, w) {
  glow(c, '#020617', x, y, w * 1.32, 4, 0.9)
  c.beginPath()
  c.ellipse(x, y - 0.35, w * 0.82, 1.65, 0, 0, Math.PI * 2)
  c.fillStyle = '#08081bc9'
  c.fill()
}

function flame(c, cone, time, reducedMotion) {
  c.save()
  c.translate(cone.x, cone.y)
  c.rotate(Math.atan2(cone.dy, cone.dx))
  const { range, spread } = cone.spec
  glow(c, '#ff630a', range * 0.55, 0, range * 0.68, spread * 1.6, 0.66)
  const frame = reducedMotion ? 1 : Math.floor(time * 18) % 4
  prop(c, 'jet' + frame, range / 2, -1, range, spread * 2.15)
  if (!reducedMotion) {
    for (let i = 0; i < 18; i++) {
      const f = (i / 18 + time * (1.95 + i % 3 * 0.6)) % 1
      const y = Math.sin(i * 86) * (2 + spread * f) - f * f * 4
      rect(c, i % 4 ? '#ffb65e' : '#fff7c8', range * f, y, Math.max(1, 4 - f * 4), 1)
    }
  }
  c.restore()
}

export function drawBlasts(c, game, time, reducedMotion) {
  for (const { x, y, size, at } of game.blasts) {
    const f = (time - at) / 0.45
    const extent = reducedMotion ? size * 0.72 : size
    const radius = extent * (0.52 + f)
    const strength = Math.max(0, 1 - f * 1.6)
    const height = Math.min(y, floor - 6) - f * extent * 0.42
    glow(c, '#ff5117', x, height, radius, radius, strength)
    if (y > 170) glow(c, '#ff771a', x, floor, radius, 6, strength)
    c.globalAlpha = f < 0.52 ? 0.94 : Math.max(0, 1 - f) * 1.75
    prop(c, 'blast' + Math.floor(f * 9), x, height, extent, extent)
    c.globalAlpha = 1
  }
}

export function drawReactorEffects(c, game, cam, time, reducedMotion) {
  drawBlasts(c, game, time, reducedMotion)
  for (const owner of [game.p, ...game.enemies]) {
    if (!owner.flame || owner.x < cam - 110 || owner.x > cam + W + 110) continue
    const cone = owner.flame
    for (const distance of [20, 50, 80]) {
      const x = cone.x + cone.dx * distance
      const y = cone.y + cone.dy * distance
      if (y > 154) glow(c, '#ff792a', x, floor, 34, 9, 0.54 + Math.sin(time * 31 + x) * 0.09)
    }
    flame(c, cone, time, reducedMotion)
  }
  for (const e of game.enemies) {
    if (e.ignitedAt !== undefined && time - e.ignitedAt < 0.36) {
      const f = (time - e.ignitedAt) / 0.36
      const x = e.x - e.w * 0.65
      glow(c, '#ff691f', x, e.y, 20, 21, 0.86 * (1 - f))
      c.globalAlpha = 1 - f
      prop(c, 'blast' + (4 + Math.floor(f * 4)), x, e.y - 8 - f * 16, 17, 24)
      c.globalAlpha = 1
    }
    if (e.kind !== 'insulator') continue
    const x = e.thunder
    if (x !== undefined) {
      glow(c, '#ff1544', x, 244, 27, 10, 0.86)
      rect(c, '#e82456bc', x - 15, 246, 30, 2)
      line(c, '#ffe2c3', 1, x - 14, 244, x - 14, 235, x + 14, 235, x + 14, 244)
    }
    if (e.bolt && time < e.bolt.until) {
      const x = e.bolt.x
      const path = [x, 32, x - 8, 89, x + 6, 112, x - 4, 171, x + 3, 195, x, floor]
      line(c, '#36baff8e', 10, ...path)
      line(c, '#d4fbff', 2.2, ...path)
      line(c, '#a3ebff', 0.9, x - 4, 171, x - 15, 184, x - 12, 192, x - 19, 208)
      glow(c, '#48ceff', x, 161, 25, 135, 0.52)
      glow(c, '#92f7ff', x, floor, 38, 9, 0.94)
    }
  }
  if (game.p.ground) contact(c, game.p.x, game.p.y, 13)
  for (const e of game.enemies) {
    if (e.x < cam - 30 || e.x > cam + W + 30 || e.entry || !e.hp || e.kind === 'boss' && game.entering) continue
    const sole = e.y + (e.kind === 'hammer' ? 30 : e.kind === 'insulator' ? 31 : 14)
    if (game.platforms.some(({ x, y, w }) => e.x >= x && e.x < x + w && Math.abs(y - sole) < 5))
      contact(c, e.x, sole, e.w + 1)
  }
  if (game.info.duo) return
  const boiler = game.reactor.objects.find((prop) => prop.id === 'boiler')
  if (boiler) {
    contact(c, boiler.x, floor, 35)
    if (boiler.firedAt >= 0) glow(c, '#ff7229', boiler.x, floor, 43, 10, 0.7)
  }
  drawReactorGimmicks(c, game)
  for (const drop of game.weaponDrops)
    drawPickup(c, 'tank', drop.x, drop.y, '#ff922d', time, reducedMotion)
}

export function drawReactorForeground(c, game, cam, time) {
  for (let x = -(cam * 1.08) % 320; x < W; x += 320) c.drawImage(game.image.cables, x, 260, 320, 28)
  if (game.entering || game.result === 'win') {
    if (game.entering && !game.director.silent(game)) c.globalAlpha = 0.61
    c.drawImage(game.result ? game.image.clear : game.image.alarm, 0, 0)
    c.globalAlpha = 1
  }
  if (game.result === 'win') {
    const phase = (time - game.director.clearAt) % 1.65
    if (phase < 0.12 || phase > 0.24 && phase < 0.36 || phase > 0.51 && phase < 0.84) {
      glow(c, '#86fff4', game.p.x - cam + game.p.face * 6, game.p.y - 15, 13, 13, 0.72)
      rect(c, '#bafff2', game.p.x - cam + game.p.face * 6, game.p.y - 15, 2, 2)
    }
  }
}

export function drawWeaponBadge(c, hero, y, time) {
  const ammo = hero.captured
  const active = hero.useCaptured
  const low = ammo && ammo.ammo < ammo.maxAmmo / 4
  const tint = active ? '#ffb26f' : '#a3e7fd'
  rect(c, '#1c1625ee', 8, y, 115, 23)
  rect(c, tint, 8, y, 2, 23)
  if (active) prop(c, 'tank', 19, y + 9, 14, 14)
  else drawMainGun(c,hero.pilot,19,y+10,16)
  c.fillStyle = tint
  c.font = 'bold 10px "Microsoft YaHei", sans-serif'
  c.fillText(active ? '喷火枪' : '主枪', 29, y + 13)
  if (ammo) {
    rect(c, '#484659', 11, y + 18, 109, 3)
    rect(c, low ? Math.sin(time * 17) > 0 ? '#ff453a' : '#a73d40' : '#f7a052', 11, y + 18, 109 * ammo.ammo / ammo.maxAmmo, 3)
    rect(c, '#423a49', 103, y + 3, 15, 13)
    c.fillStyle = '#f9e5d3'
    c.font = 'bold 10px monospace'
    c.fillText('Q', 107, y + 13)
    c.font = 'bold 9px monospace'
    c.fillText(String(Math.ceil(ammo.ammo - 1e-8)) + '/30', 70, y + 12)
  }
}
