import { surface, line, rect, ramp } from './render.js'

// Local origin at the guard, +X toward the tip. The same steel and edge
// are drawn above the braced hands and on the loose weapon during the catch.
const length = 34
const tipRise = 5.25
export const bladeBevel = Math.atan2(tipRise,length)

// The wheel starts with the corner of the bevel on the deck. As the guard
// slides through the grip, solve for the angle that keeps the tip on the steel.
export function dragBlade(handX, handY, progress) {
  const reach = 5.4 - 2.8*progress
  const span = Math.hypot(length + reach,tipRise)
  const angle = Math.PI + Math.atan2(tipRise,length + reach) - Math.asin(-handY/span)
  return {reach,angle,tip:handX - Math.sqrt(span*span - handY*handY)}
}
let steel, grip

function forge(c) {
  c.translate(6,8)
  c.lineJoin='round'
  const body=new Path2D()
  body.moveTo(-0.5,-1.6)
  body.lineTo(8,-1.55)
  body.quadraticCurveTo(20,-1.85,28,-4.35)
  body.lineTo(length,-tipRise)
  body.lineTo(31.8,-0.65)
  body.quadraticCurveTo(30.2,2.7,23.5,3.04)
  body.quadraticCurveTo(15.6,3.32,-0.5,1.55)
  body.closePath()
  c.lineWidth=1.3
  c.strokeStyle='#130f1e'
  c.stroke(body)
  c.fillStyle=ramp(c,0,-5,0,8,'#e0ddcc','#566376','#242932','#828f9e','#c1dbea')
  c.fill(body)
  c.save()
  c.clip(body)
  // A broad polished bevel wraps around the slanted nose.
  c.beginPath()
  c.moveTo(-1,0.45)
  c.quadraticCurveTo(18,1.72,24.4,0.91)
  c.quadraticCurveTo(29.4,0.2,length,-tipRise)
  c.lineTo(35,4)
  c.lineTo(-1,4)
  c.closePath()
  c.fillStyle=ramp(c,1,1,34,0,'#ae9e98','#f7ffff','#abc0d0','#fcfffc','#fff2c5')
  c.fill()
  for(const x of [4,5.6,14,23,24,30])
    line(c,'#fffffa55',x===14?3.2:0.67,x,-5,x-5,4)
  for(let i=0;i<2;i++) {
    c.beginPath()
    c.moveTo(6,-0.82+i*0.58)
    c.quadraticCurveTo(19,-0.72+i*0.49,29.7,-3.82+i*1.17)
    c.strokeStyle=i?'#677679':'#101725'
    c.lineWidth=i?0.32:0.68
    c.stroke()
  }
  for(const [x,y] of [[4,-0.2],[27,-1.75],[29.7,-2.5]]) {
    rect(c,'#15182a',x-0.55,y-0.56,1.24,1.22)
    rect(c,'#ffcf74',x-0.33,y-0.34,0.72,0.61)
  }
  line(c,'#ffb745',0.87,0,1,2,-2)
  line(c,'#ffd983',0.83,1.7,1,3.7,-2)
  c.restore()
  line(c,'#ffe1a3',0.52,0,-1.58,8,-1.53,16,-2.05,22,-2.9,28,-4.35,33.8,-5.2)
  line(c,'#ffffff',0.51,5,1.99,15.3,2.81,22,3.02,26,2.72,29.8,1.47,31.8,-0.65,length,-tipRise)
  // Compact brass guard with a cold steel lip and amber ferrule.
  line(c,'#130d15',2.6,-1.1,-3.7,-0.5,-2.6,-0.5,2.3,-1.35,3.39)
  line(c,'#d88a32',1.42,-1.1,-3.7,-0.5,-2.6,-0.5,2.3,-1.35,3.39)
  line(c,'#fff1b9',0.58,-0.75,-3.7,0,-2.6,0,2.3,-1.35,3.39)
}

// Held weapons put the grip behind the knuckles and the edge over them.
// A released one is drawn as both layers in the same world-space dimensions.
export function shipBlade(c,x,y,angle,layer='both') {
  if (!steel) steel=surface(42,15,6,forge)
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  if (layer!=='edge') {
    if (!grip) grip=surface(16,7,6,ctx=>{
      rect(ctx,'#0a0e17',1.5,1.64,14,3.7)
      rect(ctx,ramp(ctx,1.5,2.15,0,2.5,'#d48a48','#7d422d','#3d201e'),2,2.1,13,2.65)
      for(let i=0;i<7;i++) line(ctx,'#301c1a',0.6,3+i*1.56,4.61,4.3+i*1.56,2.13)
      ctx.beginPath()
      ctx.arc(2.8,3.5,1.8,0,2*Math.PI)
      ctx.lineWidth=2.1;ctx.strokeStyle='#120f18';ctx.stroke()
      ctx.lineWidth=1.09;ctx.strokeStyle='#dfa14b';ctx.stroke()
    })
    c.drawImage(grip,-14.8,-3.5,16,7)
  }
  if (layer!=='grip') c.drawImage(steel,-6,-8,42,15)
  c.restore()
}
