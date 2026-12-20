import { bossExposed, bossPorts } from './bosses.js'
import { glow as castLight, flashSprite, line, surface } from './render.js'
import { prop } from './reactor-art.js'

const sheets = new Map()

// Masks follow the seams of the original pixel art. They are cut once at load
// time so playback only moves rigid parts around their mechanical pivots.
const masks = {
  'boss-guardian-visor': {
    gun: [-69,-48, -18,-48, -12,-53, 1,-48, 0,-34, -34,-35, -69,-35],
    shield: [-48,38, -42,-25, -16,-39, -14,-36, -14,-20, -20,-19, -20,-6, -14,-4, -16,24, -24,38]
  },
  'boss-hunter-manta': {
    left: [-49,-5, -30,-14, -12,-45, 28,-46, 7,-23, 1,-13],
    right: [-42,9, 0,12, 33,27, 80,17, 81,46, -23,44]
  },
  'boss-forge-tripod': {
    left: [-74,39, -51,13, -33,8, -36,22, -46,38],
    right: [34,10, 55,9, 79,37, 46,39]
  },
  'boss-warden-hoist': {
    left: [-39,-11, -13,-20, -13,8, -7,36, -39,38],
    right: [11,-27, 20,-28, 28,18, 6,20, 11,-11]
  },
  'boss-pincer-bathyscaphe': {
    jaw: [-94,-46, -61,-46, -38,-17, -38,-9, -53,-9, -71,-17, -94,-14],
    right: [36,9, 61,10, 86,21, 88,38, 31,38]
  },
  'boss-kite-twinnodes': {
    left: [-88,-29, -14,-18, -14,12, -56,46, -88,46],
    right: [15,-46, 87,-46, 87,7, 15,19]
  },
  'boss-hive-trilobe': {
    left: [-67,-24, -8,-30, -5,-10, -14,14, -22,45, -67,38],
    right: [22,-26, 68,-10, 68,38, 41,41, 31,14]
  },
  'boss-sentinel-airfoil': {
    left: [-59,-42, -11,-40, -10,-14, -21,-4, -43,18, -59,28],
    right: [15,-41, 59,-42, 58,20, 23,-9, 13,-18]
  },
  'boss-welder-joint': {
    gun: [-106,-67, 38,-67, 39,-56, 24,-46, 25,-31, 34,-22, -20,-14, -32,16, -106,16]
  },
  'boss-eclipse-arms': {
    left: [-101,-67, -28,-67, -17,-21, -6,-13, -12,-5, -41,-14, -101,-17],
    right: [-101,15, -30,6, -7,0, -4,9, -20,23, -46,66, -101,66]
  },
  'boss-admiral-blade': {
    blade: [-67,-12, -33,-13, -19,-20, -15,-12, -28,-4, -67,16],
    gun: [18,-26, 32,-29, 44,-7, 45,6, 30,0, 23,-12],
    chest: [-67,-68, 66,-68, 66,34, 33,21, 16,-9, -15,-9, -30,-5, -67,-32]
  },
  'boss-admiral-overload': {
    blade: [-74,-6, -35,-18, -21,-19, -20,-12, -47,2, -74,10],
    gun: [21,-37, 40,-33, 60,-10, 59,-3, 43,-12, 32,-20],
    chest: [-74,-70, 72,-70, 72,2, 33,-13, 13,-8, -18,-9, -74,-24]
  }
}

function layer(box) {
  const canvas = document.createElement('canvas')
  canvas.width = box[2] * 3
  canvas.height = box[3] * 3
  const c = canvas.getContext('2d')
  c.scale(3, 3)
  c.translate(-box[0], -box[1])
  return c
}

export async function preloadBossSprite(info) {
  const {art, box} = info.bossSprite
  if (sheets.has(art)) return
  const image = new Image()
  image.src = 'art/' + art + '.webp'
  await image.decode()
  const body = layer(box)
  if (info.model === 'forge') body.imageSmoothingQuality = 'high'
  body.drawImage(image, ...box)
  const parts = []
  for (const [key, points] of Object.entries(masks[art] ?? {})) {
    const path = new Path2D()
    path.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1])
    path.closePath()
    const piece = layer(box)
    piece.clip(path)
    piece.drawImage(body.canvas, ...box)
    parts.push({key, image: piece.canvas})
    body.save()
    body.clip(path)
    body.clearRect(...box)
    body.restore()
  }
  const shield = parts.find((part) => part.key === 'shield')
  const sheet = {body: body.canvas, parts: parts.filter((part) => part !== shield), shield}
  if (info.model === 'forge') {
    sheet.hit = flashSprite(sheet.body)
    for (const part of sheet.parts) part.hit = flashSprite(part.image)
    sheet.wreck = surface(box[2], box[3], 3, (c) => {
      c.filter = 'brightness(.53) saturate(.4)'
      c.imageSmoothingQuality = 'high'
      c.drawImage(image, 0, 0, box[2], box[3])
    })
  }
  sheets.set(art, sheet)
}

function stripe(c, color, width, x, y, tx, ty) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(tx, ty)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

function glow(c, x, y, size, color) {
  c.fillStyle = color + '48'
  c.fillRect(x - size, y - size, size * 2, size * 2)
  c.fillStyle = color
  c.fillRect(x - size + 1, y - 1, size * 2 - 2, 2)
  c.fillRect(x - 1, y - size + 1, 2, size * 2 - 2)
  c.fillStyle = '#fff8da'
  c.fillRect(x - 1, y - 1, 3, 3)
}

function joint(c, part) {
  if (!part) return
  c.translate(part.pivotX + (part.dx ?? 0), part.pivotY + (part.dy ?? 0))
  c.rotate(part.angle)
  c.translate(-part.pivotX, -part.pivotY)
}

function arc(c, x, y, radius, start, end, color, width) {
  c.beginPath()
  c.arc(x, y, radius, start, end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function exhaust(c, x, y, time, color, count, speed) {
  c.save()
  const alpha = c.globalAlpha
  for (let i = 0; i < count; i++) {
    const age = (time * speed + i / count) % 1
    c.globalAlpha = alpha * (1 - age) * 0.78
    c.fillStyle = i % 2 ? '#fff1b0' : color
    const w = 2 + Math.floor(age * 5)
    c.fillRect(Math.round(x + Math.sin(i * 3.1 + age * 4) * 8 * age), Math.round(y - age * 28), w, w)
  }
  c.restore()
}

function mounts(c, e, time, pose) {
  const { model, color, bossSprite: skin } = e.info
  const active = e.combat?.phase === 'attack'
  const charge = e.combat?.phase === 'windup'
  const ground = 248 - e.y
  if (model === 'warden') {
    const top = 37 - e.y
    c.fillStyle = '#101938'
    c.fillRect(-512, top, 1024, 8)
    c.fillStyle = '#739dbd'
    c.fillRect(-512, top + 3, 1024, 2)
    for (const x of [-14, 14]) {
      stripe(c, '#10142b', 5, x, top + 4, x, -66)
      stripe(c, '#98d6ee', 1, x, top + 4, x, -66)
    }
    c.fillStyle = '#20375a'
    c.fillRect(-23, top - 2, 46, 13)
    c.fillStyle = '#83daf6'
    c.fillRect(-18, top + 3, 36, 3)
  }
  if (model === 'angel' && (charge || e.beams)) {
    const y = e.combat.lineY - e.y
    stripe(c, '#0d1834', 7, -5, 2, -22, y)
    stripe(c, '#c7bc80', 3, -5, 2, -22, y)
    stripe(c, '#18192d', 9, -21, y, -32, y)
    stripe(c, '#f7da88', 3, -21, y, -32, y)
    glow(c, -32, y, active ? 8 : 4, color)
  }
  if (model === 'kite') {
    for (const [x, y] of bossPorts(e)) {
      const dx = (e.x - x) * e.face
      const dy = y - e.y
      stripe(c, '#532fa8', 4, 0, 2, dx, dy)
      stripe(c, '#cfa5ff', 1, 0, 2, dx, dy)
      const midY = dy / 2 + 4 * Math.sin(time * 32)
      stripe(c, '#ffc7ff', 1, 0, 2, dx / 2, midY)
      stripe(c, '#ffc7ff', 1, dx / 2, midY, dx, dy)
    }
  }
  if (model === 'hive') {
    stripe(c, '#16142a', 11, -29, 17, 39, 17)
    stripe(c, '#d3ef56', 2, -29, 17, 39, 17)
  }
  if (model === 'guard' && !active) {
    const grip = -29 + (pose?.shield.dx ?? 0)
    stripe(c, '#15171d', 9, grip, -9, -9, -13)
    stripe(c, '#9ca15a', 3, grip, -10, -9, -14)
  }
  if (model === 'forge' && ground > 40) {
    for (const x of [-53, 5, 57]) {
      castLight(c, '#090717', x, ground, 17, 3, 0.94)
      prop(c, 'piston', x, (ground + 19) / 2, 22, ground - 18)
      castLight(c, '#ff7841', x, ground - 1, 12, 3, active ? 0.65 : 0.27)
    }
  }
  if (model === 'welder') {
    stripe(c, '#242030', 7, -18, 37, 89, 37)
    stripe(c, '#ea8831', 2, -15, 34, 85, 34)
    if (active && !e.combat.even && e.flash > 0) glow(c, -86, ground - 3, 12, '#ffbf61')
  }
  if (skin.jets) {
    if (pose?.release) {
      stripe(c, '#0f1737', 12, -22, -12, -6, -12 - 12 * pose.release)
      stripe(c, '#5279ac', 6, -22, -13, -6, -13 - 12 * pose.release)
      stripe(c, '#48f3ff', 2, -22, -13, -6, -13 - 12 * pose.release)
    }
    for (const [x, y] of skin.jets) {
      const length = (pose?.rush ? 58 : 24) + Math.sin(time * 45 + y) * 6
      stripe(c, '#087bdf9e', 9, x - 5, y, x + length * 0.55, y)
      stripe(c, '#49daffcf', 3, x, y, x + length * 0.72, y - 1)
      stripe(c, '#e0ffff', 1, x, y, x + length, y - 2)
    }
  }
  if (pose?.slash) {
    for (let n = 0; n < 9; n++) {
      const y = -51 + 10 * n
      const length = 37 + Math.sin(4 * n + time * 46) * 22
      stripe(c, n % 2 ? '#ff305886' : '#ffb05389', 3, 8, y, 76 + length, y - 3)
    }
  }
  if (model === 'drill' && e.y > 221) {
    c.fillStyle = '#c68345'
    for (let n = -7; n < 7; n++) {
      const h = Math.round(3 + (7 - Math.abs(n)) * (1 + Math.sin(n + time * 23)))
      c.fillRect(n * 11 - 30, ground - h, 12, h)
    }
  }
}

// The forge's vulnerable intake is below the main furnace. Both the oil
// stream and the guns aim here, so mount the hatch on that same socket.
function forgeIntake(c, e, time) {
  const { coreX, coreY } = e.info.bossSprite
  const exposed = bossExposed(e)
  const drawingOil = e.combat && e.combat.phase === 'intake'
  const aperture = exposed ? e.pose.release : drawingOil ? 0.7 : 0
  const flare = e.coreHit > 0 ? 1 : 0.72 + Math.sin(time * 15) * 0.1
  c.save()
  c.translate(coreX, coreY)
  c.lineCap = 'round'
  line(c, '#190f1e', 7, 4, -2, 12, -6, 15, -6)
  line(c, '#ae5e36', 4.5, 4, -2, 12, -6, 15, -6)
  line(c, exposed ? '#ffe47b' : '#532233', 1.8, 4, -2, 12, -6, 15, -6)
  arc(c, 0, 0, 6.5, 0, 2 * Math.PI, '#170c1b', 6)
  arc(c, 0, 0, 7.1, 0, 2 * Math.PI, '#9a4b32', 2.8)
  arc(c, 0, 0, 7.8, 3.3, 5.9, '#ffd07a', 1.1)
  arc(c, 0, 0, 6.2, 0.28, 2.92, '#f58340', 0.9)
  c.fillStyle = '#260f1a'
  c.beginPath()
  c.arc(0, 0, 5.8, 0, Math.PI * 2)
  c.fill()
  if (exposed) {
    castLight(c, '#ff520a', 0, 0, 24, 19, flare)
    castLight(c, '#ffd029', 0, 0, 13, 13, flare)
    arc(c, 0, 0, 4.4, 0, Math.PI * 2, '#ffe268', 1.4)
    line(c, '#fffcd1', 3.8 * flare, -2.2, 0, 2.2, 0)
    line(c, '#fffad2', 1, 0, -4, 0, 4)
  }
  for (const side of [-1, 1]) {
    const offset = side * (2.55 + aperture * 6.3)
    line(c, '#311b29', 5, offset, -3, offset, 3)
    line(c, '#865145', 3.3, offset, -3, offset, 2.5)
    line(c, '#f4a356', 1, offset - 1, -3, offset + 1, -3)
    line(c, drawingOil ? '#ffac54' : '#411922', 1.1, offset, -0.9, offset, 1.6)
  }
  c.restore()
}

function details(c, e, time, pose) {
  const {model, color, bossSprite: skin} = e.info
  const {coreX = 0, coreY = 0} = skin
  const active = e.combat?.phase === 'attack'
  if (model === 'hunter' && pose?.release > 0.5) {
    c.save()
    joint(c, pose.left)
    glow(c, 10, -38, 4, '#ffdd77')
    c.restore()
  }
  if (model === 'guard' && !active) {
    c.save()
    joint(c, pose?.shield)
    stripe(c, '#42cfff88', 6, -41, -18, -45, 34)
    stripe(c, '#acfaff', 2, -41, -18, -45, 34)
    stripe(c, '#acfaff', 2, -41, -18, -20, -32)
    const t = (time * 1.2) % 1
    glow(c, -41 - t * 4, -18 + t * 52, 4, '#72edff')
    c.restore()
  }
  if (model === 'forge') {
    for (const [x, y] of [[41,-53], [55,-48], [68,-39]]) {
      const heat = active ? 1 : 0.47
      castLight(c, '#ff601b', x, y, 10, 10, heat)
      for (let i = 0; i < 6; i++) {
        const f = (time * (0.75 + heat * 0.8) + i / 6 + x * 0.18) % 1
        const u = x + Math.sin(i + f * 4) * 8 * f
        const v = y - f * (17 + heat * 20)
        castLight(c, '#c29179', u, v, 4 + f * 8, 6 + f * 6, (1 - f) * 0.38)
        if (i % 2) line(c, '#ffbd66', 0.9, u, v, u - 0.7, v + 2)
      }
    }
    for (let i = -2; i <= 2; i++) {
      c.fillStyle = '#45202f'
      const open = Math.round((pose?.release ?? 0) * 10)
      c.fillRect(-13 - open, i * 4 - 1, 12, 2)
      c.fillRect(2 + open, i * 4 - 1, 12, 2)
    }
    castLight(c, '#ff4e15', 0, 0, 32, 25, active ? 0.68 : 0.22 + 0.08 * Math.sin(time * 7))
    if (active) castLight(c, '#fff59a', 0, 0, 9 + 3 * pose.vent, 7, 0.88)
    forgeIntake(c, e, time)
  }
  if (skin.drill) {
    for (let i = 1; i <= 7; i++) {
      const r = 2 + i * 1.65
      const a = time * 29 + i * 1.45
      const x = Math.round(-112 + i * 8 + Math.cos(a) * 2)
      const y = Math.round(11 + Math.sin(a) * r)
      stripe(c, i % 2 ? '#f89847' : '#fff4b1', 2, x - 2, y - 2, x + 1, y + 1)
    }
    for (let i = 0; i < 11; i++) {
      c.fillStyle = '#9c7455'
      c.fillRect(-61 + (i * 10 + Math.floor(e.x / 2)) % 110, 32, 5, 2)
    }
  }
  if (model === 'admiral' && pose?.slash) {
    arc(c, -11, -11, 52, 2.37, 4.28, '#ff2332aa', 10)
    arc(c, -11, -11, 57, 2.18, 4.12, '#ffde7b', 2)
    stripe(c, '#fff6ba', 2, -66, 7, -22, -15)
  }
  if (model === 'eclipse' && !skin.arms) {
    for (let n = 0; n < 4; n++) {
      const a = time * -0.86 + n * Math.PI / 2
      arc(c, coreX, coreY, 32, a, a + 0.71, '#ee534889', 2)
    }
  }
  if (model === 'hive' && (active || pose?.release)) {
    for (const x of [-22, 38]) {
      c.fillStyle = '#0a1123'
      c.fillRect(x - 6, 24, 12, 12)
      c.fillStyle = '#cdf450'
      c.fillRect(x - 5, 26 + Math.floor(time * 18) % 7, 10, 2)
    }
  }
  if (e.combat?.phase === 'counter') {
    for (const [x, y] of e.tell ?? []) {
      glow(c, (e.x - x) * e.face, y - e.y, 7 - Math.round(e.cool * 6), '#ffbb4d')
    }
  } else if (e.flash > 0 && (['guard','hunter','crab','kite','admiral'].includes(model) ||
      (model === 'forge' && e.combat.fired === 4)) && !pose.slash) {
    const ports = bossPorts(e)
    const [x,y] = ports[skin.nodes && e.combat.fired === 2 ? 1 : 0]
    glow(c, (e.x - x) * e.face, y - e.y, Math.ceil(e.flash * 64), '#ffbb4d')
  }
  const damage = 1 - e.hp / e.max
  if (damage >= 0.25) {
    const marks = Math.floor(damage * 4)
    for (let n = 0; n < marks; n++) {
      const [x,y] = skin.body[n % skin.body.length]
      const offset = 5 + n * 3
      stripe(c, '#2a1523', 3, x + offset, y - 4, x + offset - 3, y + 1)
      stripe(c, '#ff9653', 1, x + offset - 3, y + 1, x + offset, y + 5)
    }
    if (damage >= 0.5) exhaust(c, coreX + 12, coreY - 8, time, '#402d44', 5, 1.57)
  }
  if (bossExposed(e) || (model === 'guard' && active)) {
    c.save()
    joint(c, pose.chest)
    const rupture = e.info.stageId === 'reactor_core' && e.combat.duration === 4.5
    // The lower edge of the intake sits only 17 px above the deck.
    const r = rupture ? 15.5 + Math.sin(time * 8) * 0.5 : 12 + Math.round(Math.sin(time * 8) * 1.5)
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5
      arc(c, coreX, coreY, r, a + 0.22, a + 1.35, '#301740', 4)
      arc(c, coreX, coreY, r, a + 0.22, a + 1.35, '#ffed90', 2)
    }
    if (model !== 'forge') glow(c, coreX, coreY, e.coreHit > 0 ? 11 : 6, '#ffcc55')
    if (e.info.overload || model === 'welder') exhaust(c, coreX, coreY, time, color, 6, 2)
    c.restore()
  }
}

export function drawBossArt(c, e, time) {
  const skin = e.info.bossSprite
  const sheet = sheets.get(skin?.art)
  if (!sheet) return false
  if (sheet.wreck && e.combat && e.combat.phase === 'wreck') {
    c.drawImage(sheet.wreck, ...skin.box)
    castLight(c, '#ff5f24', 0, 0, 20, 14, 0.21 + 0.08 * Math.sin(time * 5))
    return true
  }
  const pose = e.pose
  c.save()
  mounts(c, e, time, pose)
  if (sheet.shield) {
    c.save()
    joint(c, pose?.shield)
    c.drawImage(sheet.shield.image, ...skin.box)
    c.restore()
  }
  c.save()
  if (pose?.spin) {
    c.translate(skin.coreX, skin.coreY)
    c.rotate(pose.spin)
    c.translate(-skin.coreX, -skin.coreY)
  }
  const hot = e.info.model === 'forge' && e.hit > 0.025
  c.drawImage(hot ? sheet.hit : sheet.body, ...skin.box)
  c.restore()
  for (const part of sheet.parts) {
    c.save()
    joint(c, pose?.[part.key])
    c.drawImage(hot ? part.hit : part.image, ...skin.box)
    c.restore()
  }
  details(c, e, time, pose)
  c.restore()
  return true
}
