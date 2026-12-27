import { flashSprite, surface, glow, rect, line, ramp } from './render.js'
import { floor } from './sectors.js'
import { loadAccessArt, planAccess, paintAccess } from './entry-art.js'

// Atlas rectangles exclude all neighbouring sprites, including transparent gutters.
const supplies = {
  H: [49, 55, 344, 323], G: [475, 37, 293, 355], S: [856, 50, 355, 330],
  R: [23, 507, 379, 226], tank: [431, 429, 371, 369], case: [843, 453, 371, 322],
  drum: [74, 820, 285, 398], kettle: [417, 845, 393, 351], wheel: [843, 832, 371, 370]
}
const hardware = {
  door: [86, 36, 383, 423], shutter: [566, 37, 410, 421], frame: [1062, 32, 420, 434],
  piston: [138, 507, 282, 464], nozzle: [628, 504, 282, 482], stove: [1031, 575, 460, 390]
}
const arms = { flamer: [117, 455, 1541, 432] }
const jets = Object.fromEntries([18, 322, 629, 935].map((y, i) => ['jet' + i, [25, y, 1210, 305]]))
const blasts = Object.fromEntries(Array.from({ length: 9 }, (_, i) =>
  ['blast' + i, [i % 3 * 418, Math.floor(i / 3) * 418, 418, 418]]))
const props = {}

export async function loadReactorScene(sharedOnly = false, fire = false) {
  const names = props.blast8 ? [] : ['props', 'hardware', 'arms', 'blast']
  if (!sharedOnly) names.push('rim','press','turbines','gate','heart','titan','ram','mandible')
  if ((!sharedOnly || fire) && !props.jet3) names.push('jet')
  const images = names.map(async (name) => {
    const image = new Image()
    image.src = 'art/reactor-' + name + '.webp'
    await image.decode()
    return [name, image]
  })
  const [scenery]=await Promise.all([Promise.all(images),!sharedOnly && loadAccessArt('reactor_core')])
  return Object.fromEntries(scenery)
}

export function prop(c, name, x, y, w, h) {
  c.drawImage(props[name], x - w / 2, y - h / 2, w, h)
}

export function slidingDoors(c, x, y, w, h, travel) {
  const sheet = props.door
  const half = sheet.width / 2
  const distance = travel * w / 2
  c.drawImage(sheet, 0, 0, half, sheet.height, x - w / 2 - distance, y, w / 2, h)
  c.drawImage(sheet, half, 0, half, sheet.height, x + distance, y, w / 2, h)
}

const iron = '#0b101c'
const steel = '#46546a'
const bronze = '#9b6646'

// The same blank and embossed heads are used on beams, deck modules and shutters.
function rivet(c, x, y) {
  rect(c, '#080d19', x - 1, y - 1, 2.5, 2.5)
  rect(c, '#766967', x - 0.5, y - 1, 1.5, 1.5)
  rect(c, '#f8ce95', x - 0.5, y - 1, 1, 0.5)
}

function chain(c, x, from, to) {
  for (let y = from; y < to; y += 7) {
    rect(c, iron, x - 1.5, y, 3.5, 6)
    rect(c, '#515260', x - 1.5, y + 0.5, 0.5, 4)
    rect(c, '#76584e', x + 1, y + 1, 0.5, 2)
    rect(c, '#0b0c16', x - 0.5, y + 4, 1.5, 4)
  }
}

function cable(c, x, y, w, bow, thick) {
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(x + w / 2, y + bow * 2, x + w, y)
  c.strokeStyle = '#080b18'
  c.lineWidth = thick
  c.stroke()
  c.strokeStyle = '#74585484'
  c.lineWidth = thick * 0.22
  c.stroke()
}

// The only repeating layer is transparent rigging. No mirrored background seams.
function rigging(c) {
  cable(c, 0, -6, 320, 46, 2.5)
  cable(c, 0, -10, 320, 64, 1.2)
  cable(c, 0, 0, 211, 34, 4)
  chain(c, 206, -2, 68)
  chain(c, 214, -7, 38)
  for (let i = 0; i < 3; i++) {
    const x = 88 + i * 23
    line(c, '#120f1b', 2, x, 31 + i * 2, x, 44 + i * 4)
  }
}

function underDeck(c) {
  cable(c, -72, 267, 172, 22, 7)
  cable(c, -72, 268, 172, 12, 3)
  cable(c, 248, 267, 172, 22, 7)
  cable(c, 248, 268, 172, 12, 3)
  cable(c, 93, 270, 166, 17, 4)
  for (const x of [91, 246]) {
    rect(c, '#080c17', x, 263, 19, 26)
    rect(c, '#191d2c', x - 3, 266, 25, 6)
    rect(c, '#8c5544', x - 2, 266, 22, 1)
    for (const u of [x, x + 16]) rivet(c, u, 269)
  }
}

function strut(c, x, y, h, w) {
  rect(c, iron, x, y, w, h)
  rect(c, ramp(c, x, 0, w, 0, bronze, '#463940', '#151a24', '#323346', '#71514b'), x + 1, y, w - 2, h)
  rect(c, '#100f1e', x + 3, y, 1, h)
  for (let top = y + 8; top < y + h - 6; top += 29) {
    rect(c, '#161522', x - 1, top, w + 2, 5)
    rect(c, '#705852', x - 1, top, w + 2, 1)
    rivet(c, x + w / 2, top + 2.5)
  }
}

function supports(c, s, room) {
  const { x, y, w } = s
  const suspended = room.pits.some((p) => p.x < x + w && p.x + p.w > x)
  const left = x + 9
  const right = x + w - 9
  if (suspended) {
    chain(c, left, -2, y)
    chain(c, right, -2, y)
    return
  }
  const base = Math.min(floor, y + 62)
  for (const [a, b] of [[left, right], [right, left]]) {
    line(c, '#0b101dbf', 5, a, y + 8, b, base)
    line(c, '#6559619c', 1, a, y + 7, b, base - 1)
  }
  for (const u of [left, right]) {
    strut(c, u - 3.5, y + 8, floor - y - 8, 7)
    rect(c, '#211f29', u - 7, floor - 10, 14, 5)
    rect(c, '#7a6660', u - 5, floor - 10, 10, 1)
  }
  if (w > 90) cable(c, left, y + 9, w - 18, 12, 2)
}

function deck(c, { x, y, w, ground }, cold) {
  const rim = cold ? '#c3fff0' : '#ffe7ab'
  const light = cold ? '#41e2ee' : '#ff8936'
  const top = y - (ground ? 6 : 4)
  const bottom = y + (ground ? 40 : 11)
  c.save()
  c.beginPath()
  c.rect(x, top - 1, w, bottom - top + 1)
  c.clip()
  rect(c, '#090d19', x, top - 1, w, bottom - top + 1)
  // Foreshortened walkable plane, a raised wear strip and a darker fascia.
  const plate = ramp(c, 0, top, 0, y + 4 - top, '#2d3846', cold ? '#57757d' : '#8e6954', '#303143', '#171b2a')
  rect(c, plate, x, top, w, y + 4 - top)
  rect(c, '#a1b5c58c', x, top, w, 0.5)
  for (let i = 0; i < w; i += 32) {
    const u = x + i
    line(c, '#121523', 1, u + 5, top, u, y + 4)
    line(c, '#d6ddde6b', 0.5, u + 6, top, u + 1, y + 4)
    for (let j = 0; j < 6; j++) {
      const offset = (i * 13 + j * j * 17 + x) % 27
      rect(c, j % 3 ? '#050e244a' : '#ffdeaf7a', u + offset, top + 1 + j % 4, 1 + j % 5, 0.5)
    }
  }
  rect(c, rim, x, y - 0.5, w, 1)
  rect(c, light + '70', x, y + 0.5, w, 1)
  rect(c, '#111522', x, y + 3, w, 1)
  rect(c, ramp(c, 0, y + 4, 0, 7, '#727181', '#333343', '#222334', '#0e121e'), x, y + 4, w, 7)
  for (let u = x; u < x + w; u += 48) {
    rivet(c, u + 3, y + 7)
    rivet(c, u + 44, y + 7)
    rect(c, '#111523', u + 7, y + 5, 33, 4.5)
    for (let j = 0; j < 5; j++)
      line(c, cold ? '#65b9be' : '#df9b38', 2.5, u + 9 + j * 6, y + 9, u + 12 + j * 6, y + 5.5)
    rect(c, '#988b7a', u + 7, y + 9.5, 33, 0.5)
  }
  if (ground) {
    rect(c, ramp(c, 0, y + 14, 0, 23, '#161623', '#0e1323', '#352632', '#151423'), x, y + 14, w, 23)
    for (let row = y + 17; row <= y + 31; row += 12)
      rect(c, ramp(c, 0, row, 0, 8, '#2d2026', '#bb7650', '#5b3835', '#17111e'), x, row, w, 8)
    for (let u = x; u < x + w; u += 64) {
      strut(c, u + 1, y + 12, 27, 11)
      rect(c, '#140f1c', u + 26, y + 15, 24, 11)
      rect(c, light, u + 28, y + 17, 20, 5)
      rect(c, rim, u + 28, y + 18, 20, 1)
      for (let j = 0; j < 4; j++) rect(c, iron, u + 31 + j * 5, y + 16, 2, 8)
      glow(c, light, u + 37, y + 21, 24, 12, 0.4)
    }
  }
  for (const end of [x, x + w - 5]) {
    rect(c, '#101522', end, y, 5, 11)
    rect(c, light, end + 0.5, y, 4, 4)
    rect(c, rim, end + 0.5, y, 4, 1.5)
    rivet(c, end + 2, y + 7)
  }
  c.restore()
}

function buildRoom(c, room, layout) {
  const { x0, width, platforms, pits, index } = room
  const cold = index === 4 || index === 5
  const ink = cold ? '#061327' : '#120e24'
  c.translate(-x0, 0)
  const shade = ramp(c, 0, 0, 0, 260, ink + '62', ink + '12', ink + (index < 2 ? '29' : '69'), ink + '8e', ink + 'bf')
  rect(c, shade, x0, 0, width, 288)
  if (index > 1 && index !== 5) {
    // Abutting rooms meet behind a bulkhead, including when both are visible.
    strut(c, x0, 0, floor, 13)
    rect(c, '#0a0d19', x0 + 13, 0, 4, floor)
    rect(c, cold ? '#4ebdc1' : '#f09155', x0 + 13, 89, 1.5, 31)
    glow(c, cold ? '#56c6ef' : '#ed5431', x0 + 14, 103, 9, 35, 0.44)
  }
  for (const {x, y, w, ground} of platforms) {
    if (ground) {
      // A waist-high safety rail sits behind the actors.
      rect(c, '#101524', x, y - 22, w, 3)
      rect(c, cold ? '#658899' : '#916456', x, y - 22, w, 0.8)
      rect(c, '#101626', x, y - 13, w, 1.5)
      for (let u = x; u < x + w - 4; u += 41) {
        rect(c, '#161928', u, y - 22, 4, 19)
        rect(c, steel, u + 0.5, y - 21, 0.7, 17)
        rivet(c, u + 1.5, y - 19)
      }
    }
  }
  for (const s of platforms) if (!s.ground && !s.crushable) supports(c, s, room)
  for (const { x, w } of pits) {
    rect(c, ramp(c, 0, 205, 0, 82, '#ff642100', '#ff521628', '#d32f16be', '#ffbb27'), x, 205, w, 83)
    for (const edge of [x, x + w]) {
      const dir = edge === x ? 1 : -1
      line(c, '#271e25', 6, edge, 249, edge + dir * 12, 266, edge + dir * 12, 288)
      line(c, '#fa793b', 1.5, edge, 246, edge + dir * 14, 265, edge + dir * 14, 288)
      glow(c, '#ff5217', edge, 276, 43, 40, 0.64)
    }
  }
  for (const s of platforms) if(!s.crushable)deck(c, s, cold)
  paintAccess(c,layout)
}

function vignette(color) {
  return surface(512, 288, 1, (c) => {
    const edge = c.createRadialGradient(256, 142, 99, 256, 142, 278)
    edge.addColorStop(0, '#26081900')
    edge.addColorStop(1, color)
    rect(c, edge, 0, 0, 512, 288)
  })
}

function gate(c) {
  strut(c, 2, 0, floor, 12)
  for (let y = 15; y < floor; y += 34) {
    rect(c, iron, 0, y, 16, 13)
    rect(c, '#654c4b', 1, y, 14, 1)
    rect(c, '#ff3729', 4, y + 4, 8, 5)
    rect(c, '#fff4ab', 5, y + 5, 6, 1)
    glow(c, '#ff331f', 8, y + 6, 8, 9, 0.68)
  }
}

function unpack(image, frames, height) {
  for (const [name, [x, y, w, h]] of Object.entries(frames)) {
    const width = 2 * Math.round(height * w / h / 2)
    props[name] = surface(width, height, 1, (c) => {
      c.imageSmoothingQuality = 'high'
      c.drawImage(image, x, y, w, h, 0, 0, width, height)
    })
  }
}

export function prepareProps(scenery) {
  // Keep sprite-sized copies. The source atlases can be released after loading.
  if (scenery.props) {
    unpack(scenery.props, supplies, 112)
    unpack(scenery.hardware, hardware, 192)
    unpack(scenery.arms, arms, 36)
    unpack(scenery.blast, blasts, 180)
  }
  if (scenery.jet) unpack(scenery.jet,jets,108)
}

function prepareFurnace(hull,parts,cast){
  const crop=(image,w,h,box)=>surface(w,h,3,c=>{
    c.imageSmoothingQuality='high'
    c.drawImage(image,...box,0,0,w,h)
  })
  const shell=crop(hull,356,162,[0,0,hull.width,hull.height])
  const boot=crop(cast,92,66,[13,650,626,512])
  const jaw=crop(cast,116,44,[43,96,1183,446])
  const arm=crop(parts,142,36,[782,98,953,244])
  const cannon=crop(cast,69,46,[655,697,587,399])
  const valve=crop(parts,58,42,[958,389,653,475])
  const dark=image=>surface(image.width,image.height,1,c=>{
    c.filter='brightness(.53) saturate(.38)'
    c.drawImage(image,0,0)
  })
  return {shell,jaw,coldJaw:dark(jaw),boot,arm,cannon,valve,spent:dark(shell),rear:dark(boot),
    valveHit:flashSprite(valve),bootHit:flashSprite(boot)}
}

export function prepareReactorBackdrop(foundry, scenery, rooms) {
  const { rim, press, turbines, gate: shutter, heart } = scenery
  prepareProps(scenery)
  const access=rooms.map(r=>planAccess('reactor_core',r))
  const plates = [[0, 1, rim], [2, 2, foundry], [3, 3, press], [4, 5, turbines], [6, 6, shutter], [7, 7, heart]]
    .map(([a, b, image]) => ({ start: rooms[a].x0, end: rooms[b].x1, image }))
  return {
    plates,
    cooling:plates.find(p=>p.image===turbines),
    forge:prepareFurnace(scenery.titan,scenery.ram,scenery.mandible),
    alarm: vignette('#7e171fd4'),
    clear: vignette('#180917c2'),
    rig: surface(320, 80, 2, rigging),
    cables: surface(320, 28, 2, (c) => { c.translate(0, -260); underDeck(c) }),
    gate: surface(16, floor, 2, gate),
    access,
    walls: rooms.map((room) => surface(room.width, 288, 2, (c) => buildRoom(c, room, access[room.index])))
  }
}
