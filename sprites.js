import { prepareWalker, walkFrame } from './walk-art.js'
import { prepareRunners, runLegs } from './footwork.js'
import { gunScale } from './stride.js'
import { drawBossArt } from './boss-art.js'
import { glow, lightSprite, flashSprite } from './render.js'
import { drawGear, drawVisorShield, shieldRipple } from './reactor-combat.js'
import { prepareGunPoses } from './gun-pose.js'
import { enemyPort, guardMechScale } from './enemies.js'
import { fighterFrame, piece } from './solo-art.js'
export { preloadBossSprite } from './boss-art.js'

const combatFrames = {
  landedGlider: 8, shield: 9, ambush: 12, ambushPod: 13,
  tower: 14, runner: 15, drone: 16, escort: 17, repair: 18, courier: 19, breaker: 20, battery: 21
}
const frameWidth = 216
const frameHeight = 192
const atlasColumns = 6
let combatArt
let reactorFrames
const reactorArt = {
  flamer: ['enemy-flamer', 39, 44],
  hammer: ['mini-hammer-mech', 42, 60],
  insulator: ['elite-insulator', 48, 62],
  boiler: ['prop-boiler-vat', 76, 59]
}
const reactorImages = new Map()

export async function preloadReactorArt() {
  await Promise.all(Object.entries(reactorArt).map(async ([key, [file]]) => {
    if (reactorImages.has(key)) return
    const image = new Image()
    image.src = 'art/' + file + '.webp'
    await image.decode()
    const normal = lightSprite(image)
    if (key==='flamer') prepareWalker(key,normal)
    reactorImages.set(key, { normal, hit: flashSprite(normal) })
  }))
}

export function reactorSprite(c, kind, hit = false) {
  const art = reactorImages.get(kind)
  const asset = hit ? art.hit : art.normal
  const [, w, h] = reactorArt[kind]
  c.drawImage(asset, 4, 4, asset.width - 8, asset.height - 8, -w / 2, -h, w, h)
}

export async function preloadCombatArt(hires = false) {
  if (!combatArt) {
    const image = new Image()
    image.src = 'art/combat-sprites.webp'
    await image.decode()
    combatArt = image
  }
  if (hires) await prepareRunners()
  if (hires && !reactorFrames) {
    const normal = lightSprite(combatArt)
    reactorFrames = { normal, hit: flashSprite(normal), guns:prepareGunPoses(normal) }
  }
}

function drawCombatFrame(c, index, x, y, art) {
  c.drawImage(art, (index % atlasColumns) * frameWidth, Math.floor(index / atlasColumns) * frameHeight,
    frameWidth, frameHeight, x - 35, y - 42, 72, 64)
}

// Each character is one pixel. The head is also used for the player badge.
const colors = {
  x: '#080f20',
  b: '#192942',
  d: '#33435e',
  s: '#68829a',
  w: '#eafaff',
  a: '#ffaa6d',
  h: '#ffe299',
  o: '#bf5334',
  r: '#ef3033',
  m: '#8c2039',
  t: '#157584',
  c: '#3ad7d5',
  y: '#ffb320',
  l: '#acbdd2',
  v: '#7044a6'
}

function sprite(lines) {
  const sheet = document.createElement('canvas')
  sheet.width = Math.max(...lines.map((line) => line.length))
  sheet.height = lines.length
  const ctx = sheet.getContext('2d')
  lines.forEach((line, y) =>
    [...line].forEach((pixel, x) => {
      if (pixel === '.') return
      ctx.fillStyle = colors[pixel]
      ctx.fillRect(x, y, 1, 1)
    })
  )
  return sheet
}

const head = sprite([
  '.....xx...xx.....',
  '..xxxbbxxxbbxxx..',
  'xxxdbbbbdbbbbx.x.',
  '.xbbdbbdbbxxxxxx.',
  'xxbbxxxxxxxxxxxxx',
  '.xxxxxxrrrrrrrmx.',
  'xxrrrrrryyyyrrrx.',
  '.xmmrxxaaaaxhhx..',
  '.xxoxaxahhhaxax..',
  '..xoaaaoaaawxxx..',
  '..xxooaaahhhahax.',
  '...xxooaaaaaaax..',
  '....xaoooaaaxxx..',
  '...xxaaaooaaax...',
  '.....xxxoooxx....'
])
const body = sprite([
  '...xxxxxxmmxxxx...',
  '..xllstxrrrrrrmx..',
  '.xcctttxmmxxmxxx..',
  '.xtttbbxttltxttx..',
  'xxbbbxxxdtstxttx..',
  'xlxxxhaxbbbtxtbx..',
  'xsxahhaxxttbxbbx..',
  'xbxaaaoxbbbxbbx...',
  '.xxooxxxxbbxttx...',
  '..xxxbbxxdddxxx...',
  '...xoyyxooyyox....',
  '...xxxxxxxbbxx....'
])
const blaster = sprite([
  '......xxxxx..........',
  '...xxxlsslxxxxxx..xxx',
  'xxxxlslllllsdbbxxxxsx',
  'xdssbbrrrryydssddbbsx',
  'xbxxxxbbbbbbxxxxxxxmx',
  'xxdbx.xxxssx...xxx...',
  '.xxx.....xxx.........'
])
const linHead = sprite([
  '.....xxxxxxxx....',
  '...xxllwwwwllx...',
  '..xlwwwwwwwwllx..',
  '.xlwwwllwwwlwwlx.',
  '.xlwwllwwllxlwlx.',
  'xllwwlwwllxaxllx.',
  'xslwwlwlxaahhxwx.',
  'xsccsllxaahhhaa..',
  '.xtwclxaaahxxxx..',
  '.xstcxoaahhwctax.',
  '..xlxsoaaahhwahx.',
  '..xsllooaahhhax..',
  '...xslxaoaahhx...',
  '...xllxaaooxx....',
  '....xsxccctx.....'
])
const suit = sprite([
  '.....xxxcccxxx....',
  '...xxxtttcccttx...',
  '..xllsxbbtttttx...',
  '.xwwllxbbbcbbvlx..',
  '.xcccctxvlclvswx..',
  '.xvtvvxxblwlslsx..',
  '..xbbx.xbbcbddx...',
  '..xbvx.xvbcbbbx...',
  '..xccx..xbbvvx....',
  '...xx..xdxcxdx....',
  '......xtcwcctx....',
  '.....xxxxbbxxx....'
])
const pulse = sprite([
  '.......xxxxx.........',
  '...xxxxcwccxxxxx..xxx',
  'xxxsslllllwwwwwxxxxcx',
  'xdlwwwwcccccttttttwcx',
  'xbbbxxbbbbbbxxxxxxxvx',
  'xxvvx.xxxvvx...xxx...',
  '.xxx.....xxx.........'
])

export function portrait(canvas, pilot) {
  const c = canvas.getContext('2d')
  c.imageSmoothingEnabled = false
  c.clearRect(0, 0, canvas.width, canvas.height)
  if (combatArt) {
    const index = pilot === 'lin' ? 29 : 28
    c.drawImage(combatArt, (index % atlasColumns) * frameWidth + 105, Math.floor(index / atlasColumns) * frameHeight + 126,
      72, 60, 0, 1, 24, 20)
    return
  }
  c.drawImage(pilot === 'lin' ? suit : body, 1, 16, 22, 15)
  c.drawImage(pilot === 'lin' ? linHead : head, 1, 0, 22, 20)
}

function block(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

function drawBoss(c, e, time) {
  if (!drawBossArt(c, e, time)) bossArmor(c, e.info, time)
}


function field(c, hidden, time, low) {
  const y = low ? -12 : -17
  if (hidden) {
    glow(c,'#07fff4',0,y,26,27,.32)
    for (let i = 0; i < 7; i++) {
      const offset = Math.floor((i * 7 + time * 41) % 39)
      const left = -18 - Math.round(Math.sin(time * 9 + i) * 5)
      const len=4 + (i % 4)*3
      const scan=offset+y-20
      glow(c,'#07fff4',left+len*.5,scan+.5,len,2.2,.72)
      glow(c,'#07fff4',10+len*.5,scan+.5,len,2.2,.72)
      block(c, i % 2 ? '#acffff' : '#28e6ff',left,scan,len,1)
      block(c, '#35fbef',10,scan,len-1,1)
    }
    block(c, '#77ffff', -10, 1, 21, 1)
    return
  }
  const r = (low ? 21 : 25) + Math.sin(time * 9)
  c.translate(0, y)
  c.scale(1.04, 1)
  c.shadowColor = '#ff8e00'
  c.shadowBlur = 5
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * (i + 0.5)) / 4
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  c.closePath()
  c.fillStyle = '#ffcd371f'
  c.fill()
  c.lineWidth = 1.5
  c.strokeStyle = '#ffdf56'
  c.stroke()
  c.strokeStyle = '#fffbcc'
  for (let i = 0; i < 3; i++) {
    const a = time * 4 + (i * Math.PI * 2) / 3
    c.beginPath()
    c.arc(0, 0, r + 2, a, a + 0.55)
    c.stroke()
  }
}

export function drawLeap(c,p) {
  c.save()
  c.scale(1.26,1.26)
  drawCombatFrame(c,p.pilot==='lin'?6:2,0,0,reactorFrames.normal)
  c.restore()
}

export function drawHero(c, p, time, hires = false, controlled = true) {
  const lin = p.pilot === 'lin'
  const run = p.ground && p.moving && p.stride != null
  const low = p.crouch || p.dash > 0
  const base = lin ? 4 : 0
  const runBase = lin ? 25 : 22
  const pose = low ? base + 3 : !p.ground ? base + 2 :
    run ? runBase : base
  c.save()
  c.translate(hires ? p.x : Math.round(p.x), hires ? p.y : Math.round(p.y))
  c.scale(p.face, 1)
  c.save()
  if (p.hidden) {
    c.globalAlpha = 0.53
    if (!hires) {
      c.shadowColor = '#5ffff3'
      c.shadowBlur = 4
    }
  } else if (!p.protected && p.safe > 0 && Math.floor(p.safe * 16) % 2 === 0 && p.dash <= 0) c.globalAlpha = hires ? 0.82 : 0.46
  const dx=p.dash>0?3:0
  const dy=hires && run && !low ? runLegs(c,p.pilot,p.stride,gunScale) : 0
  if (hires) {
    const stride=reactorFrames.guns[pose]
    const frame=Math.abs(p.angle)>1.1 && stride.upright?stride.upright:stride
    drawGear(c,p,time,controlled,reactorFrames.guns[p.pilot],frame,dx,dy,low)
  } else {
    if (combatArt) drawCombatFrame(c,pose,dx,dy,combatArt)
    c.translate(low ? 4 : 2, low ? -8 : -18)
    c.rotate(p.angle)
    if (p.useCaptured) {
      block(c, '#582b22', -8, -4, 11, 8)
      block(c, '#fbab54', -7, -3, 8, 3)
      block(c, '#241c26', 1, -3, 19, 6)
      block(c, '#b0674a', 4, -2, 15, 2)
      block(c, '#ff7850', 18, -3, 3, 5)
    } else {
      block(c, colors.x, -6, -2, 14, 6)
      block(c, lin ? colors.v : colors.a, -5, -1, 11, 4)
      block(c, lin ? colors.c : colors.h, -4, -1, 9, 1)
      c.drawImage(lin ? pulse : blaster, 2, -4)
      block(c, colors.s, 4, 1, 3, 3)
      block(c, lin ? colors.l : colors.a, 11, 1, 4, 2)
      if (p.flash > 0) {
        block(c, lin ? colors.c : '#ff841f', 22, -3, 7, 5)
        block(c, lin ? '#ceffff' : '#fff998', 22, -1, 12, 2)
      }
    }
  }
  c.restore()
  if (time < p.strikeUntil) {
    c.beginPath()
    c.ellipse(9, -18, 18, 13, -0.34, -1.02, 0.95)
    c.lineWidth = 0.58
    c.strokeStyle = '#fff0ac69'
    c.stroke()
  }
  if (p.protected) {
    if (p.hidden) field(c,true,time,low)
    else if (hires) drawVisorShield(c,time,low,p.deflectAt)
    else {
      field(c,false,time,low)
      shieldRipple(c,time-p.deflectAt)
    }
  }
  c.restore()
}

// Local coordinates face left. Boots sit at +14; braced poses put the
// barrel ends on the original enemyPort positions without changing aim.
function drawInfantry(c,e,time,warning) {
  const hit=e.hit>0.025
  const recoil=time<e.recoilUntil
  const shift=recoil?(e.recoilUntil-time)*10:0
  if (e.kind==='lobber') {
    piece(c,'tube0',-4.8+shift,-2.1,37,32.5,hit)
  } else if (warning || recoil) {
    if (e.kind==='sniper') piece(c,'fire1',-7.4+shift,2.65,34,23,hit)
    else piece(c,'fire0',-2.65+shift,0.8,27.5,27,hit)
  } else if (e.kind==='sniper') {
    fighterFrame(c,'line1',0,14.4,32,.67,hit)
  } else {
    fighterFrame(c,'line0',0,14.4,32,.54,hit,e.stride)
  }
}

export function drawRobot(c, e, time, hires = false) {
  if (Object.hasOwn(reactorArt, e.kind)) return drawReactorRobot(c, e, time)
  c.save()
  c.translate(hires ? e.x : Math.round(e.x), hires ? e.y : Math.round(e.y))
  if (e.face === 1) c.scale(-1, 1)
  if (!hires && e.hit > 0.025) c.filter = e.kind === 'boss' ? 'brightness(1.28)' : 'brightness(2)'
  if (e.kind === 'guardMech' || e.kind === 'boss') {
    if (e.kind === 'guardMech') c.scale(guardMechScale, guardMechScale)
    else {
      c.beginPath()
      c.rect(-512, -300, 1024, 300 + e.base + 38 - e.y)
      c.clip()
    }
    drawBoss(c, e, time)
  } else if (combatArt) {
    const folded = e.kind === 'ambush' && (!e.wake || time < e.wake)
    const key = e.courier ? 'courier' : folded ? 'ambushPod' : e.landed ? 'landedGlider' : e.kind
    const warning = e.kind === 'sniper' ? e.locked :
      e.kind === 'battery' ? e.flash > 0 : ['guard', 'tower', 'lobber', 'drone', 'landedGlider'].includes(key) && e.cool < 0.3
    if (e.kind === 'runner') c.rotate(-time * 11)
    const recoil = e.kind === 'battery' && e.flash > 0 ? 1 : 0
    const art = hires ? (e.hit > 0.025 ? reactorFrames.hit : reactorFrames.normal) : combatArt
    if (e.landed) {
      block(c, '#102a4a', 6, -12, 7, 22)
      block(c, '#83dfff', 10, -12, 2, 17)
      block(c, '#f4bf6b', 8, -7, 5, 2)
    }
    if (key==='guard' || key==='sniper' || key==='lobber') drawInfantry(c,e,time,warning)
    else drawCombatFrame(c, combatFrames[key], recoil, 0, art)
    if (e.kind === 'repair' && e.repairTarget) {
      c.beginPath()
      c.moveTo(0, 6)
      c.lineTo((e.repairTarget.x - e.x) * -e.face, e.repairTarget.y - e.y)
      c.strokeStyle = '#93ff81ae'
      c.lineWidth = 2
      c.stroke()
    }
    if (folded && e.wake && Math.floor(time * 16) % 2) block(c, '#ffc56b', -12, 4, 13, 2)
    if (e.kind === 'breaker' && e.drive?.phase === 'stall') block(c, '#fff174', 11, -8, 5, 3)
    if (!e.courier && warning) {
      const [px, py] = enemyPort(e)
      const x = (e.x - px) * e.face
      const y = py - e.y
      if (hires) glow(c, '#ff3b1e', x, y, 12, 11, 0.8)
      block(c, '#ff693a', x - 2, y - 2, 5, 5)
      block(c, '#fff2b8', x - 1, y - 1, 3, 3)
    }
  }
  c.restore()
  if (e.kind === 'breaker' || e.kind === 'battery' || e.kind === 'guardMech') {
    block(c, '#121a30', e.x - 16, e.y - 32, 32, 4)
    block(c, '#ffca61', e.x - 15, e.y - 31, Math.ceil(e.hp / e.max * 30), 2)
  }
}

function electricArc(c, x, y, toX, toY, time, phase) {
  c.beginPath()
  c.moveTo(x, y)
  for (let i = 1; i <= 6; i++) {
    const f = i / 6
    c.lineTo(x + (toX - x) * f, y + (toY - y) * f + Math.sin(i * 24 + time * 75 + phase) * 4)
  }
  c.strokeStyle = '#4dbfff'
  c.lineWidth = 2.4
  c.stroke()
  c.strokeStyle = '#e1feff'
  c.lineWidth = 0.75
  c.stroke()
}

function hammerArt(c, e, time) {
  const lift = e.hammerPhase === 'lift' ? Math.min(1, (e.cycle - 1) / 0.22) : 0
  const down = e.hammerPhase === 'strike' || e.hammerPhase === 'stuck'
  const hammer = new Path2D()
  hammer.moveTo(-21, -60)
  for (const [x, y] of [[0, -60], [0, -44], [-9, -45], [-14, -20], [-21, -20]]) hammer.lineTo(x, y)
  hammer.closePath()
  const chassis = new Path2D(hammer)
  chassis.rect(-23, -62, 48, 64)
  c.save()
  c.clip(chassis, 'evenodd')
  reactorSprite(c, 'hammer', e.hit > 0.025)
  c.restore()
  c.save()
  c.translate(-12, -32)
  c.rotate(lift * 0.57 - Number(down) * 0.92)
  c.translate(12, 32)
  c.clip(hammer)
  reactorSprite(c, 'hammer', e.hit > 0.025)
  if (lift > 0) {
    c.globalCompositeOperation = 'source-atop'
    block(c, Math.sin(time * 32) > 0 ? '#ff9e4255' : '#ff5a2244', -24, -61, 25, 15)
  }
  c.restore()
  if (e.hammerPhase === 'stuck') {
    c.shadowColor = '#ff3118'
    c.shadowBlur = 5 + Math.sin(time * 23) * 3
    block(c, '#ff874a', -5, -34, 3, 5)
    block(c, '#ffdf83', -4, -34, 1, 4)
  }
  if (e.guardLane?.hits >= 4) {
    c.save()
    c.scale(e.x > e.guardLane.x ? -e.face : e.face, 1)
    const pulse = Math.sin(time * 14) > 0
    polygon(c, '#56c4ff4d', -16, -52, -25, -42, -25, -11, -16, -4)
    block(c, pulse ? '#cbffff' : '#66ccff', -26, -42, 2, 31)
    for (let i = 0; i < 4; i++) block(c, '#70f2ff', -23, -39 + i * 7, 4, 3)
    c.restore()
  }
}

function drawReactorRobot(c, e, time) {
  const hammer = e.kind === 'hammer'
  const elite = e.kind === 'insulator'
  const foot = Math.round(e.y + (hammer || elite ? 31 - Number(hammer) : 14))
  c.save()
  c.translate(Math.round(e.x), foot)
  c.scale(-e.face, 1)
  const twitch = e.stuttering ? Math.sin(time * 86) * 2 : 0
  c.translate(twitch, 0)
  c.scale(1 + (hammer && e.hammerPhase === 'strike' ? 0.13 : 0), 1 + Math.sin(time * 11 + e.origin) * 0.02)
  if (hammer && time < e.wakeAt) c.filter = 'brightness(.52) saturate(.65)'
  if (hammer) hammerArt(c, e, time)
  else if (e.kind==='flamer' && e.stride!=null && e.hit<=.025)
    walkFrame(c,'flamer',e.stride,0,0,39,44)
  else reactorSprite(c, e.kind, e.hit > 0.025)
  c.filter = 'none'
  if (e.sprayAt !== undefined && !e.flame) {
    ring(c, -18, -17, 3 + Math.sin(time * 24), '#ffb453', 1.6)
    block(c, '#fff5a4', -20, -18, 4, 2)
  }
  if (elite) {
    for (const x of [-11, 19]) {
      if (e.moisture || Math.sin(time * 18 + x) > 0.2)
        electricArc(c, x, -51, x + Math.sin(time * 15 + x) * 7, -63, time, x)
    }
    if (e.moisture) electricArc(c, -10, -48, 13, -22, time, 4)
    if (time - e.leakHit < 0.14) electricArc(c, -18, -30, 16, -43, time, 18)
    if (time - e.reflectAt < 0.23) {
      c.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (i / 3 + 1 / 6)
        c.lineTo(Math.cos(a) * 28, -31 + Math.sin(a) * 32)
      }
      c.closePath()
      c.fillStyle = '#459fff36'
      c.fill()
      c.strokeStyle = '#adf3ff'
      c.lineWidth = 1.5
      c.stroke()
    }
  }
  c.restore()
  if (hammer || elite && e.moisture > 0) {
    const y = foot - (elite ? 77 : 72)
    const ratio = elite ? Math.min(1, e.moisture / 100) : e.hp / e.max
    block(c, '#131d27', e.x - 22, y, 44, 9)
    block(c, elite ? '#76e5ff' : '#ff9e57', e.x - 20, y + 2, ratio * 40, 5)
    if (elite) {
      c.fillStyle = '#d6faff'
      c.font = 'bold 9px "Microsoft YaHei", sans-serif'
      c.textAlign = 'center'
      c.fillText('受潮短路', e.x, y - 3)
      c.textAlign = 'start'
    }
  }
}

function polygon(c, fill, ...points) {
  c.fillStyle = fill
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}

function ring(c, x, y, r, color, width) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}

function bossArmor(c, { model, color }, time) {
  const pulse = Math.round(Math.sin(time * 5) * 3)
  const hovering = ['hunter', 'kite', 'angel', 'hive'].includes(model)
  if (model === 'eclipse') {
    c.save()
    c.rotate(time * 0.8)
    ring(c, 0, 0, 36, colors.x, 7)
    ring(c, 0, 0, 36, color, 1)
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      polygon(c, colors.x, -8, -30, 0, -51 - pulse, 8, -30)
      polygon(c, color, -4, -36, 0, -46 - pulse, 5, -36)
    }
    c.restore()
    ring(c, 0, 0, 18, colors.x, 31)
    ring(c, 0, 0, 28, '#723452', 3)
    ring(c, 0, 0, 25, color, 1)
    polygon(c, color, -31, 0, -6, -14, 26, -3, 2, 13)
    ring(c, -5, -1, 7, '#fff7c4', 9)
    block(c, colors.x, -8, -9, 6, 16)
    return
  }
  if (model === 'admiral') {
    for (let i = 0; i < 59; i += 3) {
      const tail = Math.round((Math.sin(time * 5 - i * 0.1) * 5 * i) / 59)
      block(c, i % 9 ? '#a10d30' : '#641731', i, -24 + tail + i / 2, 3, 58 - i / 2)
      block(c, '#ffc340', i, 28 + tail, 3, 2)
    }
  }
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    if (model === 'kite' || model === 'angel') {
      c.save()
      c.rotate(-0.12 + Math.sin(time * 4) * 0.14)
      for (let i = 0; i < 4; i++) {
        const end = 71 - i * 6,
          y = i * 11 - 47
        polygon(c, colors.x, 14, y + 24, end, y, end - 14, y + 22, 25, y + 35)
        polygon(
          c,
          model === 'kite' ? '#594395' : '#d3ddfe',
          18,
          y + 25,
          end - 6,
          y + 4,
          end - 15,
          y + 19,
          25,
          y + 31
        )
        polygon(c, color, 25, y + 24, end - 6, y + 4, end - 16, y + 15)
      }
      c.restore()
    }
    if (model === 'hive') {
      c.save()
      c.rotate(Math.sin(time * 26) * 0.23)
      for (let i = 0; i < 2; i++) {
        c.rotate(i * 0.75)
        polygon(c, '#d8ffbdad', 19, -16, 50, -52, 66, -46, 62, -31, 23, 0)
        polygon(c, color, 23, -15, 62, -46, 45, -25, 26, -9)
      }
      c.restore()
    }
    if (model === 'warden') {
      for (let i = 0; i < 3; i++) {
        const x = 12 + i * 10
        polygon(c, '#266a9a', x - 8, -14, x + 6, -58 + i * 7, x + 11, -14)
        polygon(c, '#cffcff', x - 5, -15, x + 6, -58 + i * 7, x + 4, -16)
      }
    }
    if (model === 'crab') {
      for (let i = 0; i < 3; i++) {
        const x = 18 + i * 12
        const lift = Math.round(Math.max(0, Math.sin(time * 7 + i * 2)) * 7)
        polygon(c, colors.x, x - 9, 8, x + 9, 9, x + 17, 38 - lift, x, 27 - lift)
        polygon(c, color, x, 9, x + 7, 11, x + 13, 32 - lift, x + 4, 23 - lift)
      }
    } else if (hovering) {
      armor(c, 9, 12, 24, 16, color)
      for (let i = 0; i < 4; i++) {
        const jet = 7 + Math.round(Math.sin(time * 42 + i) * 4)
        block(c, color, 12 + i * 4, 28, 4, jet)
        block(c, colors.w, 13 + i * 4, 28, 2, Math.floor(jet / 2))
      }
    } else {
      armor(c, 12, 6, 22, 25, color)
      armor(c, 6, 25, 32, 13, color)
    }
    if (model === 'guard' || model === 'hunter' || model === 'forge') armor(c, 14, -35, 17, 24, color)
    if (model === 'hunter') armor(c, 32, -22, 24, 18, color)
    if (model === 'admiral') {
      polygon(c, '#ffc14d', 8, -22, 22, -43, 46, -22)
      block(c, '#e19c38', 16, -17, 24, 6)
    }
    c.restore()
  }
  if (model === 'forge') for (let i = -1; i <= 1; i++) armor(c, -6 + i * 14, -44, 12, 24, color)
  if (model === 'angel') {
    c.beginPath()
    c.ellipse(0, -47 + pulse, 25, 6, 0, 0, 2 * Math.PI)
    c.lineWidth = 3
    c.strokeStyle = color
    c.stroke()
  }
  armor(c, -33, -25, 66, 48, color)
  armor(c, -21, -31, 42, 20, color)
  if (model === 'admiral') {
    polygon(c, colors.x, -28, -36, -18, -51, 23, -51, 17, -30, -12, -27)
    block(c, '#eab548', -29, -34, 48, 3)
    polygon(c, '#ff4747', -10, -48, -3, -42, -10, -36, -17, -42)
    block(c, colors.x, -18, -20, 33, 38)
    block(c, '#ffc15e', -17, -16, 30, 2)
  }
  block(c, colors.x, -18, -26, 32, 8)
  block(c, '#ff3934', -17, -25, 19, 5)
  block(c, '#ffeda6', -16, -25, 11, 2)
  for (let i = 0; i < 4; i++) block(c, colors.x, 12 + i * 4, -5, 2, 13)
  if (model === 'crab') {
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.translate(39, -6)
      armor(c, -11, -9, 22, 25, color)
      for (const dir of [-1, 1]) {
        c.save()
        c.scale(1, dir)
        c.rotate(pulse * 0.06)
        polygon(c, colors.x, 2, 0, 8, -18, 22, -23, 32, -9, 21, -12, 13, 0)
        polygon(c, color, 5, -2, 9, -16, 21, -19, 27, -12, 19, -15, 10, -2)
        c.restore()
      }
      c.restore()
    }
  } else if (model === 'drill') {
    for (let i = 0; i < 7; i++) {
      block(c, colors.x, -72 + i * 7, -i * 3 - 3, 8, 6 + i * 6)
      block(c, (Math.floor(time * 16) + i) % 3 ? colors.s : color, -71 + i * 7, -i * 3, 6, 4 + i * 6)
      block(c, colors.w, -71 + i * 7, -i * 2, 5, 2)
    }
  } else if (model === 'welder') {
    c.save()
    c.translate(27, -9)
    c.rotate(pulse * 0.045)
    armor(c, -6, -37, 19, 48, color)
    armor(c, -68, -45, 75, 15, color)
    armor(c, -85, -41, 28, 39, color)
    block(c, '#ff9424', -80, -3, 17, 9)
    block(c, '#fff69d', -77, 6, 10, 6 + pulse)
    c.restore()
  } else if (model === 'hive') {
    for (let i = 0; i < 3; i++) {
      block(c, colors.x, -33, 6 + i * 5, 65, 4)
      block(c, color, -33, 6 + i * 5, 65, 2)
    }
  } else {
    armor(c, -49, -10, 33, 19, color)
    block(c, colors.x, -52, -8, 7, 15)
    block(c, color, -51, -6, 4, 11)
  }
  for (let i = 0; i < 4; i++) {
    const size = 14 - i * 3
    block(c, [colors.x, color, '#ffec86', '#fff'][i], -4 - size, -size + 4, size * 2, size * 2)
  }
}

export function drawEntrance(c, e, time) {
  const { entrance, color } = e.info
  const swoop = entrance === 'swoop'
  const rise = entrance === 'rise'
  const t = Math.min(1, time / 1.05)
  const impact = Math.max(0, time - 1.05)
  const zoom = Math.min(1, impact * 3)
  c.save()
  c.beginPath()
  c.rect(e.x - 200, 0, 400, e.base + 38)
  c.clip()
  c.translate(e.x, e.y)
  const dx = (swoop ? 210 * (1 - t) ** 2 : 0) - (e.info.bossSprite ? 54 : 39) * zoom
  const dy = rise ? (1 - t) ** 2 * 128 : swoop ? -Math.sin(t * Math.PI) * 138 : -293 * (1 - t * t)
  if (impact > 0 && impact < 0.7) {
    c.save()
    c.globalAlpha = 1 - impact / 0.7
    ring(c, 0, 30, impact * 226, color, 3)
    for (let i = 0; i < 26; i++) {
      const x = (i % 2 ? -1 : 1) * impact * (80 + i * 10)
      const y = 35 + impact * (370 * impact - 75 - (i % 7) * 41)
      block(c, i % 3 ? color : '#ffefa6', x, y, 8, 3)
    }
    c.restore()
  }
  const scale = 1 + zoom * (e.info.bossSprite ? 0.39 : 0.55)
  const lift = e.info.bossSprite?.drill ? 38 * (scale - 1) : 23 * zoom
  c.translate(Math.round(dx), Math.round(dy - lift))
  c.scale(scale, scale)
  if (swoop) c.rotate(0.55 * Math.sin(t * Math.PI))
  drawBoss(c, e, time)
  c.restore()
}

function armor(c, x, y, w, h, accent) {
  block(c, colors.x, x, y, w, h)
  block(c, colors.d, x + 2, y + 2, w - 4, h - 4)
  block(c, colors.s, x + 2, y + 2, w - 4, 4)
  block(c, colors.l, x + 3, y + 2, w - 7, 1)
  block(c, colors.b, x + 3, y + h - 6, w - 6, 4)
  block(c, accent, x + 3, y + 4, 4, h - 9)
  block(c, colors.x, x + w - 6, y + 4, 3, 3)
}

export function platform(c, x, y, w, { edge, trim, art }, ground) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, ground ? 44 : 16)
  c.clip()
  block(c, '#071121', x, y, w, 44)
  for (let i = x; i < x + w; i += 32) {
    if (ground) {
      armor(c, i, y + 13, 32, 26, '#263b4b')
      for (let j = 0; j < 4; j++) block(c, colors.x, i + 11 + j * 4, y + 20, 2, 12)
      block(c, '#172133', i, y + 36, 31, 6)
    }
    block(c, trim, i, y, 31, 6)
    block(c, edge, i, y, 32, 2)
    block(c, '#d2ecba', i + 2, y, 13, 1)
    block(c, '#3a4f63', i + 1, y + 7, 30, 5)
    block(c, '#192836', i + 2, y + 10, 28, 2)
    block(c, edge, i + 5, y + 8, 4, 2)
    if (art === 'vista' || art === 'grove') {
      for (let j = 0; j < 6; j++) {
        const h = (i * 17 + 13 * j) % 8
        block(c, '#11483c', i + 5 * j, y + 3, 5, 4 + h)
        block(c, j % 2 ? trim : '#54b64c', i + 5 * j, y + 2, 4, h)
      }
    }
  }
  c.restore()
}
