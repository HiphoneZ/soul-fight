// Draw the same health meter wherever a campaign hero is controlled.
export function drawHealth(c,hp,maxHp,x,y,width) {
  c.save()
  c.translate(x,y)
  c.scale(width/82,width/82)
  for (let i=0;i<maxHp;i++) {
    c.fillStyle=i<hp?'#ff4b4e':'#47526b'
    if (maxHp===5) {
      const left=i*17
      c.fillRect(left,0,5,6)
      c.fillRect(left+7,0,5,6)
      c.fillRect(left+2,2,8,6)
      c.fillRect(left+4,7,4,3)
    } else c.fillRect(i*5,2,4,8)
  }
  if (maxHp!==5) {
    c.textAlign='right'
    c.textBaseline='alphabetic'
    c.font='bold 9px monospace'
    c.fillStyle='#fff'
    c.fillText(hp+'/'+maxHp,82,9)
  }
  c.restore()
}

// Keep physics, HUD coordinates and input in the original 512 × 288 space.
// Match the actual display pixels to avoid a second fractional resampling pass.
export function fitBattleCanvas(c, hires, displayRatio) {
  const canvas = c.canvas
  canvas.classList.toggle('hires', hires)
  const scale = hires ? Math.min(3, Math.max(1, canvas.getBoundingClientRect().width * displayRatio / 512)) : 1
  const w = Math.round(512 * scale)
  const h = Math.round(288 * scale)
  if (canvas.width === w && canvas.height === h) return
  canvas.width = w
  canvas.height = h
  c.setTransform(w / 512, 0, 0, h / 288, 0, 0)
}

export function surface(w, h, scale, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w * scale
  canvas.height = h * scale
  const c = canvas.getContext('2d')
  c.scale(scale, scale)
  paint(c)
  return canvas
}

// Bake a narrow backlight from the actual alpha silhouette. No blur or filter
// on the live canvas. The source frame size, pivots and transparent gaps stay put.
export function lightSprite(image) {
  const { width, height } = image
  const rim = (color) => surface(width, height, 1, (c) => {
    c.drawImage(image, 0, 0)
    c.globalCompositeOperation = 'source-in'
    rect(c, color, 0, 0, width, height)
  })
  return surface(width, height, 1, (c) => {
    c.drawImage(rim('#ffb66ca8'), -1, -1)
    c.drawImage(rim('#a2efffc4'), 1, -1)
    c.filter = 'brightness(1.12) saturate(1.1)'
    c.drawImage(image, 0, 0)
  })
}

export function flashSprite(image) {
  return surface(image.width, image.height, 1, (c) => {
    c.drawImage(image, 0, 0)
    c.globalCompositeOperation = 'source-atop'
    rect(c, '#fff5d866', 0, 0, image.width, image.height)
  })
}

export function rect(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

export function line(c, color, width, ...points) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

export function ramp(c, x, y, w, h, ...colors) {
  const g = c.createLinearGradient(x, y, x + w, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

// A small, fixed set of reusable light sprites. Tint intensity changes through
// alpha, never by caching a new bitmap on each flicker.
const lights = new Map()
export function glow(c, color, x, y, rx, ry, strength) {
  if (!lights.has(color)) {
    lights.set(color, surface(96, 96, 1, (ctx) => {
      const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
      g.addColorStop(0, color)
      g.addColorStop(0.33, color + '87')
      g.addColorStop(0.7, color + '22')
      g.addColorStop(1, color + '00')
      rect(ctx, g, 0, 0, 96, 96)
    }))
  }
  const alpha = c.globalAlpha
  c.globalAlpha = alpha * strength
  c.drawImage(lights.get(color), x - rx, y - ry, 2 * rx, 2 * ry)
  c.globalAlpha = alpha
}
