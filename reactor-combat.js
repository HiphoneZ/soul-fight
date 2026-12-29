import { rect, line, glow } from './render.js'
import { floor } from './sectors.js'
import { prop } from './reactor-art.js'
import { drawMainGun, piece } from './solo-art.js'
import { equipment } from './equipment.js'
import { drawDuoShot } from './duo-art.js'
import { drawIceVolley } from './sentry-art.js'
import { impactMark } from './flight-art.js'
import { reach } from './gun-pose.js'

export function drawGear(c,p,time,controlled,arms,frame,dx,dy,low) {
  const tool=controlled && p.useCaptured
  const flame=tool && p.captured.id==='flamer'
  const lin=p.pilot==='lin',pistol=!tool && lin
  const kick = flame ? 0 : Math.max(0, p.flash / 0.06)
  const tip = 22 - kick * 1.6
  const firing = flame ? p.flame : kick > 0
  const cos=Math.cos(p.angle),sin=Math.sin(p.angle)
  const sx=frame.x+dx,sy=frame.y+dy
  const x0=(low?4:2)+Math.abs(sin)**4*4.6
  const y0=low?-8:-18.7
  const grip=tip-(pistol?16.8:flame?23:21),rest=tip-(pistol?12.8:9)
  const gripY=pistol?4.7:2.5
  const radius=lin?2.05:2.65
  // The crouched pose already plants one palm on the ground.
  if (!low) reach(c,arms,sx+(lin?3.5:5.2),sy+.45,x0+rest*cos-2*sin,y0+rest*sin+2*cos,radius*.86)
  c.drawImage(p.hidden?frame.cloak:frame.body,dx-35,dy-42,72,64)
  reach(c,arms,sx,sy,x0+grip*cos-gripY*sin,y0+grip*sin+gripY*cos,radius)
  c.drawImage(arms[2],sx-3.7,sy-3.5,7.8,5.9)
  c.translate(x0,y0)
  c.rotate(p.angle)
  if (firing) {
    glow(c, pistol?'#17cfff':'#ff6d19', tip, 0, 20, 13, 0.65)
    glow(c, pistol?'#76edff':'#ff993c', 2, -2, 17, 13, 0.23)
  }
  if (tool && !flame) {
    piece(c,p.captured.id+'Gun',tip-14,0,32,13)
    glow(c,equipment[p.captured.id].tint,tip,0,10,8,0.35+0.18*Math.sin(time*16))
  } else if (flame) prop(c,'flamer',tip-14,0,28,8.5)
  else if (pistol) drawMainGun(c,p.pilot,tip-10,2.6,20)
  else drawMainGun(c,p.pilot,tip-14.5,0.2,29)
  // Fingerless gloves over the trigger and the barrel guard.
  c.lineJoin='round'
  c.lineCap='round'
  for (const x of low?[grip]:[grip,rest]) {
    const y=x===grip?gripY:2.15
    line(c, '#100e1c', 3.5, x-1,y-.35,x,y+.45,x+1.8,y-.35)
    line(c, '#4a4253', 2.2, x-1,y-.4,x,y+.28,x+1.8,y-.48)
    for (let i=0;i<3;i++) rect(c, '#f0b073', x-.2+i,y-.92-i*.23,.75,1.14)
  }
  c.lineCap='butt'
  if (!firing) return
  c.translate(tip, 0)
  if (flame) {
    glow(c, '#ffb32f', 3, 0, 11, 8, 0.76)
    line(c, '#fff5ba', 2, 0, 0, 8, Math.sin(time * 52))
    return
  }
  const length = 6 + kick * 8
  c.beginPath()
  for (const [x, y] of [[0, -2], [5, -1.8], [3, -6], [8, -2], [length, -3],
    [length - 2, 0], [length + 2, 2], [7, 1], [4, 5], [4, 1.8], [0, 2]]) c.lineTo(x, y)
  c.fillStyle = pistol?'#34e6ff':'#ff9c29'
  c.fill()
  line(c, '#fff9ce', 2.4, 0, 0, length, 0)
  line(c, '#ffffe5', 1, 4, -3, 7, 0, 4, 3)
}

// Both the gun deck and the campaign draw from the character's boot origin.
export function shieldRipple(c, age) {
  if (age < .2) {
    const f=age/.2
    c.globalAlpha=1-f
    c.beginPath()
    c.arc(14,0,8+19*f,0,2*Math.PI)
    c.lineWidth=2
    c.strokeStyle='#ffedaf'
    c.stroke()
  }
}
export function drawVisorShield(c, time, low, deflectAt) {
  const r = (low ? 21 : 25) + Math.sin(time * 7) * 0.65
  c.translate(0, low ? -12 : -17)
  c.scale(1.04, 1)
  glow(c, '#ffbe42', 0, r * 0.78, r, 4, 0.48)
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (i + 0.5) / 4
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  c.closePath()
  c.fillStyle = '#ffcc4a0e'
  c.fill()
  for (const [width, color] of [[4.5, '#ff8d1836'], [2, '#ff9a28'], [0.8, '#fffcac']]) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  for (let i = 0; i < 3; i++) {
    const a = time * 2.4 + i * Math.PI * 2 / 3
    const x = Math.cos(a) * (r + 1)
    const y = Math.sin(a) * (r + 1)
    glow(c, '#ffd34a', x, y, 6, 6, 0.93)
    disc(c, '#fffed2', x, y, 1.2)
    c.beginPath()
    c.arc(0, 0, r + 1, a - 0.75, a)
    c.strokeStyle = '#fff6be'
    c.lineWidth = 0.88
    c.stroke()
  }
  shieldRipple(c,time-deflectAt)
}


function disc(c, color, x, y, radius) {
  c.beginPath()
  c.arc(x, y, radius, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}

function warning(c, b, time) {
  const x = b.x
  const pulse = Math.sin(time * 17) > 0
  const color = pulse ? '#fff9ba' : '#ff4052'
  glow(c, '#ff2732', x, floor - 1, 25, 10, 0.9)
  c.beginPath()
  c.ellipse(x, floor - 1, 13, 3, 0, 0, Math.PI * 2)
  c.fillStyle = '#c61c26bc'
  c.fill()
  c.strokeStyle = color
  c.lineWidth = 1
  c.stroke()
  if (!b.slag) {
    for (let y = 122; y < floor - 14; y += 9) rect(c, color, x - 0.6, y, 1.2, 4)
  }
  const y = floor - 9 - Math.min(8, b.wait * 12)
  const dy = b.slag ? -5 : 5
  line(c, '#230e24', 4, x - 5, y + dy, x, y, x + 5, y + dy)
  line(c, color, 2, x - 5, y + dy, x, y, x + 5, y + dy)
}

function shockwave(c, b, time) {
  const h = b.sandWave
  const phase = Math.floor(time * 20)
  c.save()
  c.translate(b.x, floor)
  c.scale(Math.sign(b.vx), 1)
  glow(c, '#ff3e12', 0, -3, 41, h * 1.6, 0.76)
  glow(c, '#ffbf49', 0, 0, 35, 4, 0.84)
  for (let i = 0; i < 13; i++) {
    const x = 17 - i * 3
    const size = (1 - Math.abs(5 - i) * 0.115) * h
    const y = size * (0.8 + 0.22 * Math.sin(phase + i * 17))
    line(c, '#ff5922', 5, x, 0, x - 3, -y)
    line(c, '#ffbf39', 3, x, -1, x - 5, -y * 0.74)
    line(c, '#ffffad', 2, x, -1, x - 5, -y * 0.44)
    rect(c, '#ffe17c', x - 5, -y - (i * 17 + phase) % 7, 1.2, 1.5)
  }
  line(c, '#fffec1', 1.5, 16, 0, 6, 1 - h, -2, -h)
  c.restore()
}

function orb(c, b, time) {
  const { x, y, electric, molten } = b
  const r = electric ? 5 : molten || b.forgeReturn ? 8 : 4
  const color = electric ? '#37caff' : b.forgeReturn?'#ffc238':'#ff5226'
  if(b.molten){
    glow(c,'#ff5c25',b.landX,floor-1,23,6,.88)
    line(c,'#ffe37c',1.35,b.landX-6,floor-9,b.landX,floor-4,b.landX+6,floor-9)
  }
  if(b.forgeReturn){
    c.beginPath()
    c.arc(x,y,10+Math.sin(time*18),0,6.284)
    c.strokeStyle='#fff5bd'
    c.lineWidth=1.4
    c.stroke()
  }
  if (y > 185) glow(c, color, x, floor, 23, 5, 0.58)
  if (b.slag) rect(c, '#ff405b', x - 8, floor - 3, 16, 2)
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(b.vy, b.vx))
  glow(c, color, -r, 0, 5 * r, 3 * r, 0.88)
  for (let i = 1; i <= 6; i++) {
    const f = (i / 6 + time * 2.5) % 1
    const v = Math.sin(i * 13 + time * 18) * f * r
    line(c, i % 2 ? color : electric ? '#96ffff' : '#ffb73e', (1 - f) * 2.2 + 0.4,
      -r * f, v * 0.4, -r * (1.5 + f * 2), v)
  }
  disc(c, '#131226', 0, 0, r + 1)
  disc(c, color, 0, 0, r)
  if (electric) {
    c.rotate(time * 13)
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI * 2 / 3)
      line(c, '#a9ffff', 1, 0, 1, 4, 3, 3, 5, 8, 4)
    }
  } else {
    line(c, '#ffad29', 1.5, -r, 0, -2, -r * 0.67, 2, -r * 0.55, r, 1)
    rect(c, '#9d291e', -r * 0.5, r * 0.46, r * 0.75, r * 0.23)
  }
  disc(c, electric ? '#edffff' : '#fff2ae', 0, 0, r * 0.56)
  c.restore()
}

function geyser(c, b, time) {
  c.save()
  c.translate(b.x, b.y)
  c.rotate(-Math.PI / 2)
  glow(c, '#ff3b14', -9, 0, 26, 14, 0.8)
  prop(c, 'jet' + Math.floor(time * 18) % 4, -9, 0, 34, 15)
  disc(c, '#fff4af', 1, 0, 3.6)
  c.restore()
}

export function drawReactorOrdnance(c, game, cam, reducedMotion) {
  const { time, sparks, shots } = game
  // Cosmetic debris has a budget. Telegraphs and both sets of shots never do.
  const count = reducedMotion ? 28 : 128
  for (let i = Math.max(0, sparks.length - count); i < sparks.length; i++) {
    const s = sparks[i]
    const fade = Math.min(1, s.life * 7)
    c.globalAlpha = game.brawl ? fade*.69 : fade
    const width = game.brawl ? .62 : s.life > 0.2 ? 1.45 : 0.9
    const trail = game.brawl ? .022 : .037
    line(c, s.color, width, s.x, s.y, s.x - s.vx * trail, s.y - s.vy * trail)
    rect(c, '#fffab9', s.x - 0.45, s.y - 0.45, 0.9, 0.9)
    if (i % 5 === 0 && !reducedMotion && !game.brawl) glow(c, s.color, s.x, s.y, 6, 5, 0.6)
  }
  c.globalAlpha = 1
  for (const hostile of [false, true]) {
    for (const b of shots) {
      if (Boolean(b.enemy) !== hostile || b.x < cam - 42 || b.x > cam + 554) continue
      if (game.info.duo && drawDuoShot(c,b,time,game)) continue
      if ((game.gunRoute || b.tracer) && soloShot(c,b,time)) continue
      drawReactorShot(c,b,time)
    }
  }
}

function soloShot(c,b,t) {
  const {x,y}=b
  if (b.wait>0) {
    warning(c,b,t)
    if(b.hoarfrost){drawIceVolley(c,b,t);return true}
    if (!b.geyser) {
      const v=y-6
      line(c,'#230d21',4,x-5,v,x,v+6,x+5,v)
      line(c,'#ffe88f',2,x-5,v,x,v+6,x+5,v)
    }
    return true
  }
  if(b.hoarfrost || b.frostFront) {
    drawIceVolley(c,b,t)
    return true
  }
  if(b.tracer){
    const v=Math.hypot(b.vx,b.vy),dx=b.vx/v,dy=b.vy/v
    glow(c,'#ff381e',x,y,13,11,.69)
    line(c,'#591627',4.6,x-dx*12,y-dy*12,x,y)
    line(c,'#ff5e23',3.1,x-dx*11,y-dy*11,x,y)
    line(c,'#ffeda0',1.6,x-dx*7,y-dy*7,x,y)
    disc(c,'#fffbe1',x,y,2.2)
    return true
  }
  if(b.guardRound){
    const dx=b.vx/188,dy=b.vy/188
    glow(c,'#ff7033',x,y,16,16,.9)
    line(c,'#331535',6,x-9*dx,y-9*dy,x,y)
    line(c,'#ff6722',4,x-9*dx,y-9*dy,x,y)
    line(c,'#fff9c1',2.5,x-5*dx,y-5*dy,x,y)
    disc(c,'#ffe9a6',x,y,2.4)
    return true
  }
  if (b.bubble || b.acid || b.venom) {
    const hue=b.venom?'#ff682e':b.acid?'#baf033':'#54ffb0'
    const r=b.bubble?8:5
    glow(c,hue,x,y,15,16,0.7)
    disc(c,'#0a2434',x,y,r+1)
    disc(c,hue,x,y,r)
    disc(c,b.bubble?'#188f8a':'#6c812a',x,y,r-1.2)
    disc(c,'#eeffff',x-2,y-2,1.8)
    if (b.bubble) disc(c,'#caffee',x+3,y+3,0.75)
  } else if (b.tide && b.vy>=0) {
    const q=Math.min(1,b.vy/132)
    glow(c,'#43d6ff',x,y,18,21,.85)
    for(let i=-2;i<=2;i++) {
      const dx=i*3
      line(c,'#9aebff',1.6,x+dx,y+Math.abs(i)*.65,x+dx*1.42,y-3-q*(18-i*i*2))
    }
    disc(c,'#051b32',x,y,7)
    disc(c,'#28b9dd',x,y,5.8)
    disc(c,'#ebffff',x-1.5,y-2,2)
    line(c,'#ffdf82',1.45,x-5,y+6,x,y+10,x+5,y+6)
    line(c,'#ffb443',1.6,x-7,floor-2,x+7,floor-2)
  } else if (b.geyser || b.ice || b.sandWave || b.chill) {
    const spray=b.geyser
    glow(c,'#39bfff',x,y,12,spray?29:15,0.76)
    if (spray || b.ice) {
      const sign=spray?1:-1
      for(let k=-2;k<=2;k++) {
        const end=b.tide?y+Math.min(floor-y,Math.max(6,-.21*b.vy)):spray?floor:y-21+Math.abs(k)*7
        line(c,k%2?'#4dc0ff':'#c9ffff',2,x+k*2,end,x+k*3+Math.sin(t*29+k),y+sign*Math.abs(k)*4)
      }
      disc(c,'#f2ffff',x,y,3)
      if (spray) glow(c,'#4deaff',x,floor,22,7,0.9)
    } else {
      const w=b.sandWave?15:9
      line(c,'#3984e7',7,x-w,y,x+w,y)
      line(c,'#c4ffff',3,x-w,y-2,x+w,y)
      for (let k=-1;k<=1;k++) line(c,'#f6ffff',1,x+k*5,y-5,x+k*5+2,y+5)
    }
  } else if (b.gust) {
    const sign=Math.sign(b.vx)
    for (let j=0;j<3;j++) {
      const px=x-6*j*sign
      line(c,j===0?'#fff5cc':'#ff9e48',2.5,px-4*sign,y-10,px+2*sign,y,px-4*sign,y+10)
    }
    glow(c,'#ffbf45',x,y,18,15,0.66)
  } else if (b.bomb || b.rock) {
    if(b.landing)impactMark(c,b.landing,.9)
    glow(c,'#ff5639',x,y,14,16,0.85)
    disc(c,'#151d2d',x,y,7)
    disc(c,b.rock?'#8b766e':'#f64f32',x,y,5)
    rect(c,'#ffdf94',x-2,y-3,3,2)
  } else if (b.owner && b.owner.pilot==='lin' && !b.grenade) {
    glow(c,'#42efff',x,y,13,7,0.78)
    line(c,'#51eaff',3,x-b.vx*0.026,y-b.vy*0.026,x,y)
    line(c,'#f0ffff',1.4,x-b.vx*0.014,y-b.vy*0.014,x+0.7,y+0.7)
  } else return false
  return true
}

function drawReactorShot(c, b, time) {
  if (b.wait > 0) return warning(c, b, time)
  if (b.hotWave) return shockwave(c, b, time)
  if (b.geyser) return geyser(c, b, time)
  if (b.molten || b.forgeReturn || b.slag || b.electric) return orb(c, b, time)
  const { x, y, enemy, grenade } = b
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(b.vy, b.vx))
  if (grenade) {
    glow(c, '#aeff42', -4, 0, 20, 10, 0.52)
    line(c, '#d0ff7d', 1.2, -19, 0, -4, 0)
    rect(c, '#141d28', -6, -4, 13, 8)
    rect(c, '#8fbd28', -5, -3, 9, 6)
    rect(c, '#e5ff7e', -4, -3, 8, 1.5)
    for (const dx of [-2, 1]) rect(c, '#485a27', dx, -3, 1, 6)
    rect(c, '#fff2ab', 4, -2, 4, 4)
    rect(c, '#ff9c32', -7, -2, 2, 4)
  } else if (enemy) {
    glow(c, '#ff232a', 0, 0, 15, 12, 0.77)
    rect(c, '#ff444cb5', -12, -1, 10, 2)
    disc(c, '#280e25', 0, 0, 5.2)
    disc(c, '#ff3342', 0, 0, 4.2)
    disc(c, '#fff1a9', 0, 0, 2.5)
    rect(c, '#ffffff', 0, -1, 1.5, 1.5)
  } else {
    glow(c, '#ff8c24', -1, 0, 13, 6, 0.66)
    rect(c, '#ffac59a8', -13, -0.6, 10, 1.2)
    rect(c, '#ef7419', -5, -1.9, 9, 3.8)
    rect(c, '#fff8ab', -4.5, -1.25, 9.5, 2.5)
    rect(c, '#ffffff', 1, -1, 3, 2)
  }
  c.restore()
}
