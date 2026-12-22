import { surface } from './render.js'
import { arcAt } from './stride.js'

// Percentages of the cropped costume. Waist, centre seam, floor, hip X,
// knee X/Y, ankle X/Y, facing direction and length of a full walking cycle.
const joints = {
  stride4:      [51, 56, 99, 61, 72, 72, 74, 88, 1, .82],
  walk0:        [52, 51, 97, 58, 72, 72, 81, 88, 1, .78],
  runner0:      [49, 50, 93, 51, 68, 62, 71, 84, 1, 1.23],
  diver0:       [47, 49, 96, 51, 68, 64, 71, 87, 1, 1.23],
  runQin0:      [54, 49, 95, 54, 68, 70, 82, 84, 1, 1.04],
  coat0:        [55, 58, 98, 59, 70, 70, 86, 87, 1, 1.09],
  staff1:       [69, 49, 98, 56, 70, 78, 66, 91, 1, .42],
  'p4-anchor5': [54, 50, 98, 61, 77, 72, 75, 87, 1, .5],
  'p4-shen5':   [54, 50, 98, 60, 76, 72, 75, 87, 1, .5],
  'p4-mist5':   [50, 50, 97, 57, 77, 68, 78, 86, 1, .6],
  'p4-pilot5':  [49, 51, 98, 60, 75, 72, 74, 87, 1, .52],
  'p4-staff5':  [50, 48, 99, 56, 71, 70, 72, 88, 1, .57],
  crew0        : [54, 47, 98, 55, 68, 72, 71, 88, 1, 0.8],
  boarders0    : [58, 49, 98, 56, 72, 74, 76, 89, 1, 0.74],
  staff0       : [57, 40, 98, 45, 57, 70, 57, 88, 1, 0.62],
  crew8        : [53, 47, 97, 53, 69, 68, 72, 87, 1, 0.78],
  crew10       : [53, 48, 98, 55, 73, 66, 77, 87, 1, 0.76],
  crew12       : [53, 55, 98, 61, 78, 68, 77, 88, 1, 0.84],
  boarders2    : [49, 50, 98, 54, 67, 66, 66, 88, 1, 0.94],
  lu7          : [52, 49, 96, 57, 75, 68, 77, 85, 1, 0.52],
  lin7         : [57, 50, 95, 57, 79, 71, 79, 85, 1, 0.52],
  dao0         : [59, 46, 99, 57, 73, 73, 73, 88, 1, 0.5],
  'twin-step2' : [59, 43, 97, 52, 66, 72, 72, 87, 1, 0.54],
  'p4-anchor0' : [54, 50, 98, 60, 78, 74, 75, 87, 1, 0.5],
  'p4-shen0'   : [54, 50, 98, 57, 74, 72, 73, 87, 1, 0.5],
  'p4-mist0'   : [53, 54, 98, 62, 81, 70, 80, 87, 1, 0.66],
  'p4-pilot0'  : [52, 53, 98, 61, 73, 73, 76, 87, 1, 0.54],
  'p4-staff0'  : [51, 48, 98, 55, 68, 72, 71, 86, 1, 0.6],
  line0        : [55, 56, 99, 50, 32, 72, 26, 91, -1, 0.58],
  flamer       : [54, 61, 96, 55, 48, 72, 47, 87, -1, 0.6],
  arc          : [59, 62, 94, 55, 44, 70, 42, 85, -1, 0.52],
  cryo         : [58, 60, 94, 54, 44, 71, 43, 85, -1, 0.52],
  acid         : [59, 60, 94, 53, 45, 71, 44, 86, -1, 0.52],
  air          : [59, 59, 94, 52, 46, 70, 42, 84, -1, 0.52],
  lightblade   : [55, 65, 96, 60, 48, 67, 42, 87, -1, 0.85]
}
const walkers=new Map()
const tau=Math.PI*2

// Long coats and hanging weapons overlap the legs. Keep them attached
// to the waist or the hand, outside the moving leg masks.
const hems={
  runner0:'M0 0H100V43H62L55 55L32 47H0Z',
  diver0:'M0 0H100V43H62L55 49L39 50L26 54H0Z',
  stride4:'M0 0H100V51H65L54 61L60 83H36L34 69L21 76L0 70Z',
  walk0:'M0 0H100V52H60L55 60L25 76L17 78L0 67Z',
  runQin0:'M0 0H100V55H56L27 65L13 73L0 58Z',
  coat0:'M0 0H91V52L81 54L60 65L55 59L36 70L29 68L27 64L5 68H0Z',
  boarders2:'M0 0H100V51L54 50L48 79L38 85L48 54L39 55L24 50L18 80H0Z',
  crew12:'M0 0H100V54H64L58 77L41 85L52 67L55 55L42 58L26 61H0Z',
  crew8:'M0 0H100V54H58L53 69L40 82L45 55L32 66L8 77L26 51H0Z',
  crew10:'M0 0H100V54H57L57 73L51 80L49 56L31 69L6 78L27 50H0Z',
  staff0:'M0 0H100V53L53 55L26 67L13 63L10 53H0Z',
  dao0:'M0 0H100V58L55 60L40 72L30 64L18 58H0Z',
  'p4-staff0':'M0 0H100V54H46L9 71L5 64L19 48H0Z',
  'p4-pilot0':'M0 0H100V51H78L99 79L89 83L71 62L61 55L56 62L26 61L11 85H0Z',
  'p4-anchor0':'M0 0H100V55H69L64 64H54L51 57L21 65L13 59V55H0Z',
  'p4-shen0':'M0 0H100V55H69L64 64H54L51 57L21 65L13 59V55H0Z'
}

hems['p4-pilot5']=hems['p4-pilot0']
hems['p4-anchor5']=hems['p4-anchor0']
hems['p4-shen5']=hems['p4-shen0']

// A fighter shuffles within their guard. Retain the planted rear boot and
// its own armour contours, rather than swinging a copy of the lead shin
// through it. Coordinates are hip X, knee X/Y and ankle X/Y.
const anchorBack=[41,25,74,14,88]
const shenBack=[40,25,76,13,89]
const mistBack=[42,29,74,13,90]
const qinBack=[44,27,73,19,89]
const staffBack=[43,25,74,16,89]
const heavyBack=[65,73,73,81,86]
const rearFeet={
  lu7:[42,28,73,17,87], lin7:[43,29,73,20,87],
  dao0:[39,24,76,14,90], 'twin-step2':[37,22,76,10,90],
  'p4-anchor0':anchorBack, 'p4-anchor5':anchorBack,
  'p4-shen0':shenBack, 'p4-shen5':shenBack,
  'p4-mist0':mistBack, 'p4-mist5':mistBack,
  'p4-pilot0':qinBack, 'p4-pilot5':qinBack,
  'p4-staff0':staffBack, 'p4-staff5':staffBack,
  staff0:[35,23,72,14,88],staff1:[41,28,81,14,91],
  crew0:[41,27,72,16,88],crew8:[39,25,74,14,88],
  crew10:[39,25,74,14,88],crew12:[47,29,74,15,88],
  boarders0:[40,25,76,15,89],boarders2:[45,37,72,27,88],
  line0:[63,78,74,84,90],flamer:[68,79,75,83,88],
  arc:heavyBack,cryo:heavyBack,acid:heavyBack,air:heavyBack,
  lightblade:[70,78,74,90,89]
}
// Story runners push off on the toe, tuck the heel and reach for the
// ground. Steps carrying the lantern stay lower and keep one foot planted.
const recovery=[
  [.27,-.11,.04,.26],[.34,-.166,.069,.66],[.48,-.27,.146,1.16],
  [.59,-.203,.208,1.24],[.68,-.085,.193,1.02],[.78,.079,.166,.64],
  [.875,.223,.096,.02],[.93,.24,.051,-.21],[1,.174,0,-.07],[1.05,.124,0,0]
]
const strideArc=Array.from({length:128},(_,i)=>{
  const t=i/128
  if (t>=.34) return arcAt(t,recovery)
  const rise=Math.max(0,(t-.19)/.15)
  return [.174-t,.069*rise,.66*rise-.07*Math.max(0,1-t/.05)]
})
// On the story sheets the lead boot is already pitched up. Mask the
// complete toe and heel without bringing the trailing shoe into the pivot.
const storyShin={
  runQin0:'M63 68 Q67 62 72 66 L81 77 L85 83 L81 88 L74 84 L66 81 Q61 77 63 68Z',
  coat0:'M66 69 Q68 65 72 66 L79 71 L89 85 L83 91 L75 81 L67 78 Q63 76 66 69Z',
  walk0:'M65 70 Q68 65 74 66 L81 77 L84 87 L78 91 L70 83 Q63 80 65 70Z'
}
const storyBoot={
  runner0:'M65 81L75 78L78 83L90 81V96H65Z',
  diver0:'M65 84L75 80L78 85L90 84V99H65Z',
  runQin0:'M74 82L81 76L86 81L95 76L100 76V100H82L77 91Z',
  coat0:'M79 86L85 78L90 84L98 77L100 78V100H82Z',
  walk0:'M73 84L82 81L86 86L96 81L100 81V100H76Z'
}

// The original evacuation frames alternate arm positions, but all four
// lead with the same leg. Pin the coat to a single continuous stride.
const rescueTops={
  runner1:[3,-1,'M0 0H100V48H56L54 53L28 49H0Z'],
  runner2:[1,1,'M0 0H100V44L58 44L44 49H0Z'],
  runner3:[1,-2,'M0 0H100V47H61L60 53L35 48H0Z'],
  diver1:[2,-1,'M0 0H100V46H53L49 49H25L23 43H0Z'],
  diver2:[2,2,'M0 0H100V45H58L46 47L37 43H33L32 47H19V43H0Z'],
  diver3:[1,-1,'M0 0H100V48H52L45 49L31 43H0Z']
}
export function prepareWalker(key,image) {
  if (walkers.has(key)) return
  const top=rescueTops[key]
  if (top) {
    const [x,y,path]=top
    const texture=surface(image.width,Math.ceil(image.height*.55),1,c=>{
      c.scale(image.width/100,image.height/100)
      c.clip(new Path2D(path))
      c.drawImage(image,0,0,100,100)
    })
    walkers.set(key,{...walkers.get(key.slice(0,-1)+'0'),torso:{texture,x,y,w:100,h:55}})
    return
  }
  if (!Object.hasOwn(joints,key)) return
  const [waist,split,footY,hip,kx,ky,ax,ay,face,reach]=joints[key]
  const sx=image.width/100,sy=image.height/100
  const toe=({walk0:.68,runQin0:.80,coat0:.77,runner0:.4,diver0:.35})[key] || 0
  function section(shape,x0,y0,x1,y1) {
    const x=Math.floor(x0*sx),y=Math.floor(y0*sy)
    const w=Math.ceil(x1*sx)-x,h=Math.ceil(y1*sy)-y
    const texture=surface(w,h,1,c=>{
      c.translate(-x,-y)
      c.scale(sx,sy)
      c.clip(new Path2D(shape))
      c.drawImage(image,0,0,100,100)
    })
    return {texture,x:x/sx,y:y/sy,w:w/sx,h:h/sy}
  }
  const torso=section(hems[key] || `M0 0H100V${waist+2}L${split} ${waist+4}L0 ${waist+2}Z`,0,0,100,85)
  const pelvis=section(`M${split-13} ${waist-2}H${split+13}V${waist+6}Q${split} ${waist+11} ${split-13} ${waist+6}Z`,split-14,waist-2,split+14,waist+10)
  const heavy=key.startsWith('p4-anchor') || key.startsWith('p4-shen')
  function segments(hip,kx,ky,ax,ay,side) {
    const inner=side===1?split:0,outer=side===1?100:split
    const r=heavy?14:Math.min(12,Math.max(8,(ay-ky)*.77))
    const j=heavy?11:Math.max(7,r*.84)
    const thigh=key==='boarders2' && side<0?section('M37 48L48 51L41 71L35 79L25 75L33 59Z',24,48,49,80):
      key==='coat0'?section('M53 62 L62 65 L70 60 L75 68 Q76 76 69 76 L56 71Z',52,59,77,77):
      section(`M${hip-side*8} ${waist-1}Q${hip+side*3} ${waist-5} ${hip+side*(heavy?16:12)} ${waist+1}
      L${kx+side*r} ${ky-2} Q${kx+side*r} ${ky+10} ${kx} ${ky+7}
      Q${kx-side*r} ${ky+6} ${kx-side*r} ${ky-1}Z`,inner,waist-2,outer,ky+8)
    const shin=key==='boarders2' && side<0?section('M32 68L40 66L39 73L30 90L24 89L28 75Z',23,65,41,91):
      storyShin[key]?section(storyShin[key],60,62,90,93):
      section(`M${kx-r} ${ky+1}Q${kx} ${ky-14} ${kx+r} ${ky-1}L${ax+j} ${ay} Q${ax} ${ay+6} ${ax-j} ${ay+1}Z`,inner,ky-7,outer,ay+4)
    const boot=storyBoot[key]?section(storyBoot[key],63,75,100,100):
      section(`M${ax-j} ${ay-3}H${ax+j}L${outer} ${ay+2}V100H${inner}V${ay+2}Z`,inner,ay-3,outer,100)
    return {hip,kx,ky,ax,ay,bones:[thigh,shin,boot]}
  }
  const front=segments(hip,kx,ky,ax,ay,face)
  const back=rearFeet[key] ? segments(...rearFeet[key],-face) : front
  const shadow=front.bones.map(part=>{
    const {width,height}=part.texture
    const texture=surface(width,height,1,c=>{
      c.drawImage(part.texture,0,0)
      c.globalCompositeOperation='source-atop'
      c.fillStyle='#06092030'
      c.fillRect(0,0,width,height)
    })
    return {...part,texture}
  })
  front.shaded=shadow
  walkers.set(key,{toe,sprint:key==='runQin0'||key==='coat0'||key==='runner0'||key==='diver0',heavy,pelvis,waist,split,torso,face,reach,footY,front,back})
}

function place(c,part,x,y,angle,px,py) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(part.texture,part.x-px,part.y-py,part.w,part.h)
  c.restore()
}

function leg(c,rig,t,aspect,bob,near) {
  const {waist,face,split,reach,front,back}=rig
  const braced=front!==back
  const {hip,kx,ky,ax,ay}=near?back:front
  // Constant velocity on the planted half. The other foot lifts, overtakes
  // the body and settles at the opposite end of its own step.
  const flight=rig.sprint && strideArc[Math.round(t*128)&127]
  const span=flight?flight[0]:t<.5?.25-t:-.25*Math.cos((t-.5)*tau)
  const lift=t<.5?0:Math.sin((t-.5)*tau)**2
  const upper=Math.hypot((kx-hip)*aspect,ky-waist)
  const lower=Math.hypot((ax-kx)*aspect,ay-ky)
  const side=near?-1:1
  const px=braced?hip:split+face*side*4,py=waist+bob
  const dy=ay-py-(flight?flight[1]*100:lift*reach*(braced?6.5:14))
  const available=Math.sqrt(Math.max(0,(upper+lower)**2-dy**2))
  const width=(front.ax-back.ax)*aspect*face
  const half=braced?Math.min(13*reach,Math.max(4,(width-31)*.25)):reach*25
  const offset=braced?(ax-hip)*aspect-face*side*(half-2.5):flight?0:face*side*3
  const dx=Math.max(-available,Math.min(available,face*span*half*4+offset))
  const len=Math.hypot(dx,dy)
  const bend=Math.acos(Math.min(1,Math.max(-1,(upper*upper+len*len-lower*lower)/(2*len*upper))))
  const angle=Math.atan2(dy,dx)-face*bend
  const nx=upper*Math.cos(angle),ny=upper*Math.sin(angle)
  const lowerAngle=Math.atan2(dy-ny,dx-nx)
  c.save()
  c.scale(1/aspect,1)
  const [thigh,shin,boot]=near?back.bones:front.shaded
  // The original bent knees are sometimes narrower than their armour.
  // Back the joint with the dark lining of the suit at full extension.
  c.beginPath()
  c.moveTo(px*aspect,py-1)
  c.lineTo(px*aspect+nx,py+ny)
  c.lineTo(px*aspect+dx,py+dy)
  c.lineCap=c.lineJoin='round'
  c.strokeStyle='#171724'
  c.lineWidth=rig.heavy?11:Math.min(6,aspect*7)
  c.stroke()
  function limb(part,x,y,a,pivotX,pivotY) {
    c.save()
    c.translate(px*aspect+x,py+y)
    c.rotate(a)
    c.scale(aspect,1)
    c.drawImage(part.texture,part.x-pivotX,part.y-pivotY,part.w,part.h)
    c.restore()
  }
  limb(thigh,0,0,angle-Math.atan2(ky-waist,(kx-hip)*aspect),hip,waist)
  limb(shin,nx,ny,lowerAngle-Math.atan2(ay-ky,(ax-kx)*aspect),kx,ky)
  const pitch=flight?flight[2]:face*lift*(braced ? .11 : .32)
  limb(boot,dx,dy,rig.toe+pitch,ax,ay)
  c.restore()
}

export function walkFrame(c,key,phase,x,bottom,w,h) {
  const rig=walkers.get(key)
  const {waist,face,footY,split}=rig
  const bob=rig.sprint?2.5*Math.cos((phase-.10)*tau*2):
    rig.front===rig.back?1.35*(1+Math.sin(phase*tau*2)):
    .6-1.7*(1-Math.cos(phase*tau))+.5*Math.sin(phase*tau*2)
  c.save()
  c.translate(x-w/2,bottom-footY*h/100)
  c.scale(w/100,h/100)
  leg(c,rig,phase,w/h,bob,false)
  leg(c,rig,(phase+.5)%1,w/h,bob,true)
  place(c,rig.pelvis,split,waist+bob,0,split,waist)
  place(c,rig.torso,split,waist+bob,face*.03*Math.sin(phase*tau),split,waist)
  c.restore()
}
