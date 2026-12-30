// One ruby per HP. Cache only the five possible slot states at the largest
// battle-canvas scale. The front five stay on the same baseline.
const ruby = [
  '..llll...llll..',
  '.lhhhhl.lhhhlr.',
  'lhwwwhhlhlllhld',
  'lhwhhllrllllrrd',
  'lhhllrrrrrrrrrd',
  'llrrrrrrrrrrred',
  '.lrrrrrrrrreed.',
  '..lrrrrrrreed..',
  '...lrrrrreed...',
  '....lrrreed....',
  '.....lreed.....',
  '......led......',
  '.......d.......'
]
const fullHeart = {l:'#ff8191',h:'#ffafb0',w:'#fff5d8',r:'#ff354d',e:'#dc143c',d:'#950f34'}
const lostHeart = {l:'#556782',h:'#465a74',w:'#667992',r:'#30415b',e:'#283850',d:'#223047'}
const heartSlots = new Map()

function heart(c,x,y,size,full) {
  const palette=full?fullHeart:lostHeart
  c.save()
  c.translate(x,y)
  c.scale(size/15,size/15)
  for (const outline of [true,false]) {
    for (const [row,pixels] of ruby.entries()) {
      for(let col=0;col<pixels.length;col++) {
        const ink=palette[pixels[col]]
        if (!ink) continue
        if(outline)rect(c,'#061022',col-.85,row-.85,2.7,2.7)
        else rect(c,ink,col,row,1.03,1.03)
      }
    }
  }
  c.restore()
}

export function drawHealth(c,hp,maxHp,x,midY,width,scale=76/83) {
  // Spread five slots across the panel without changing the height of the row.
  const step=(width-15*scale)/4
  for(let i=0;i<5;i++){
    const paired=maxHp>5+i, front=hp>i, back=hp>5+i
    const key=(paired?2:0)+(front?1:0)+(back?1:0)
    if(!heartSlots.has(key)){
      heartSlots.set(key,surface(17,16,3,ctx=>{
        if(paired)heart(ctx,7,1,9,back)
        heart(ctx,1.25,5.2,11.25,front)
      }))
    }
    // A lone row is shorter than the stack. Center the visible drawing.
    c.drawImage(heartSlots.get(key),x+i*step-scale,midY-(maxHp>5?7.8:10)*scale,17*scale,16*scale)
  }
}

// Measure and paint in backing pixels. At 8 logical pixels the font's rounded
// ascent can otherwise put the visible glyphs two screen pixels below the bar.
export function hudText(c,text,x,midY,size,color,align='left',maxWidth=140,outline) {
  const sx=c.canvas.width/512, sy=c.canvas.height/288
  c.save()
  c.resetTransform()
  c.font='bold '+size*sy+'px "Microsoft YaHei",sans-serif'
  c.textAlign=align
  c.textBaseline='alphabetic'
  c.fillStyle=color
  const {actualBoundingBoxAscent,actualBoundingBoxDescent}=c.measureText(text)
  const baseline=midY*sy+(actualBoundingBoxAscent-actualBoundingBoxDescent)/2
  if(outline){
    c.lineJoin='round'
    c.lineWidth=1.6*sy
    c.strokeStyle=outline
    c.strokeText(text,x*sx,baseline,maxWidth*sx)
  }
  c.fillText(text,x*sx,baseline,maxWidth*sx)
  c.restore()
}

export function hudPlate(c,x,y,w,h,tint) {
  rect(c,ramp(c,x,y,0,h,'#0b192bf2','#040e1edc'),x,y,w,h)
  if(tint)rect(c,tint,x,y,1.25,h)
}

// Hue follows the pilot. The solid tag always marks the controlled hero.
export function hudRole(c,x,midY,color,partner) {
  const ink='#081526'
  c.beginPath()
  c.moveTo(x-9,midY-5.5)
  c.lineTo(x+11,midY-5.5)
  c.lineTo(x+11,midY+3.5)
  c.lineTo(x+9,midY+5.5)
  c.lineTo(x-11,midY+5.5)
  c.lineTo(x-11,midY-3.5)
  c.closePath()
  c.fillStyle=partner?ink:color
  c.fill()
  if(partner){
    c.lineWidth=.6
    c.strokeStyle=color+'aa'
    c.stroke()
  }
  hudText(c,partner?'队友':'主控',x,midY,7.3,partner?color:ink,'center')
}

export function hudMeter(c,x,midY,width,fraction,tint) {
  const step=width/10
  for(let i=0;i<10;i++){
    const fill=Math.min(1,Math.max(0,fraction*10-i))
    rect(c,'#42516a',x+i*step,midY-2.3,step-1,4.6)
    if(fill)rect(c,tint,x+i*step,midY-2.3,(step-1)*fill,4.6)
  }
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
