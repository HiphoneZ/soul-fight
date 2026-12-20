import { surface } from './render.js'

// Percentages of the cropped costume. Waist, centre seam, floor, hip X,
// knee X/Y, ankle X/Y, facing direction and length of a full walking cycle.
const joints = {
  stride4:      [49, 56, 99, 64, 76, 68, 74, 89, 1, .82],
  walk0:        [52, 51, 97, 58, 72, 72, 81, 88, 1, .78],
  runQin0:      [54, 49, 96, 54, 71, 68, 80, 84, 1, 1.04],
  coat0:        [55, 58, 97, 61, 73, 70, 85, 87, 1, 1.09],
  staff1:       [69, 49, 98, 56, 70, 78, 66, 91, 1, .42],
  'p4-anchor5': [54, 50, 98, 61, 77, 72, 75, 87, 1, .5],
  'p4-shen5':   [54, 50, 98, 60, 76, 72, 75, 87, 1, .5],
  'p4-mist5':   [50, 50, 97, 57, 77, 68, 78, 86, 1, .6],
  'p4-pilot5':  [49, 51, 96, 60, 75, 72, 74, 87, 1, .52],
  'p4-staff5':  [50, 48, 99, 56, 71, 70, 72, 88, 1, .57],
  crew0        : [54, 47, 98, 55, 68, 72, 71, 88, 1, 0.8],
  boarders0    : [58, 49, 98, 56, 72, 74, 76, 89, 1, 0.74],
  staff0       : [57, 40, 98, 45, 57, 70, 57, 88, 1, 0.62],
  crew8        : [53, 47, 97, 53, 69, 68, 72, 87, 1, 0.78],
  crew10       : [53, 48, 96, 55, 73, 66, 77, 87, 1, 0.76],
  crew12       : [53, 55, 96, 61, 78, 68, 77, 88, 1, 0.84],
  boarders2    : [49, 50, 96, 54, 67, 66, 66, 88, 1, 0.94],
  lu7          : [52, 49, 94, 57, 75, 68, 77, 85, 1, 0.52],
  lin7         : [57, 50, 94, 57, 79, 71, 79, 85, 1, 0.52],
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
  stride4:'M0 0H100V51H65L54 61L60 83H36L34 69L21 76L0 70Z',
  walk0:'M0 0H100V52H60L55 60L25 76L17 78L0 67Z',
  runQin0:'M0 0H100V55H56L27 65L13 73L0 58Z',
  coat0:'M0 0H92V52L81 54L60 65L55 59L36 70L29 68L27 64L5 68H0Z',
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

// Each articulated leg uses the forward-facing boot of the costume. The
// original rear boot is often planted sideways for the fighting stance.
export function prepareWalker(key,image) {
  if (!Object.hasOwn(joints,key) || walkers.has(key)) return
  const [waist,split,footY,hip,kx,ky,ax,ay,face,reach]=joints[key]
  const sx=image.width/100,sy=image.height/100
  const inner=face===1?split:0, outer=face===1?100:split
  const toe=({walk0:.45,runQin0:.62,coat0:.76})[key] || 0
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
  const r=heavy?14:Math.min(11,(ay-ky)*.71)
  const j=Math.max(4.2,r*.67)
  const thigh=section(`M${hip-face*(heavy?10:5)} ${waist}Q${hip+face*3} ${waist-3} ${hip+face*(heavy?14:10)} ${waist+3}
    L${kx+face*r} ${ky-2} Q${kx+face*r} ${ky+9} ${kx} ${ky+6}
    Q${kx-face*r} ${ky+6} ${kx-face*r} ${ky-1}Z`,inner,waist-1,outer,ky+8)
  const shin=section(`M${kx-r} ${ky+1}Q${kx} ${ky-12} ${kx+r} ${ky-1}L${ax+j} ${ay} Q${ax} ${ay+4} ${ax-j} ${ay}Z`,inner,ky-7,outer,ay+3)
  const boot=section(`M${ax-j} ${ay-3}H${ax+j}L${outer} ${ay+2}V100H${inner}V${ay+2}Z`,inner,ay-3,outer,100)
  const bones=[thigh,shin,boot]
  const shadow=bones.map(part=>{
    const {width,height}=part.texture
    const texture=surface(width,height,1,c=>{
      c.drawImage(part.texture,0,0)
      c.globalCompositeOperation='source-atop'
      c.fillStyle='#06092040'
      c.fillRect(0,0,width,height)
    })
    return {...part,texture}
  })
  walkers.set(key,{toe,heavy,pelvis,waist,split,torso,face,reach,footY,bones,shadow,hip,kx,ky,ax,ay})
}

function place(c,part,x,y,angle,px,py) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(part.texture,part.x-px,part.y-py,part.w,part.h)
  c.restore()
}

function leg(c,rig,t,aspect,bob,near) {
  const {waist,hip,kx,ky,ax,ay,face,split,reach}=rig
  const span=t<.5?.25-t:-.25*Math.cos((t-.5)*tau)
  const lift=t<.5?0:Math.sin((t-.5)*tau)**2
  const upper=Math.hypot((kx-hip)*aspect,ky-waist)
  const lower=Math.hypot((ax-kx)*aspect,ay-ky)
  const side=near?-1:1
  const px=split+face*side*(reach<.7?8:6),py=waist+bob
  const dy=ay-py-lift*reach*14
  const available=Math.sqrt(Math.max(0,(upper+lower)**2-dy**2))
  const dx=face*Math.max(-available,Math.min(available,(span*reach*100+side*(reach<.7?10:6))))
  const len=Math.hypot(dx,dy)
  const bend=Math.acos(Math.min(1,Math.max(-1,(upper*upper+len*len-lower*lower)/(2*len*upper))))
  const angle=Math.atan2(dy,dx)-face*bend
  const nx=upper*Math.cos(angle),ny=upper*Math.sin(angle)
  const lowerAngle=Math.atan2(dy-ny,dx-nx)
  c.save()
  c.scale(1/aspect,1)
  const [thigh,shin,boot]=near?rig.bones:rig.shadow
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
  limb(boot,dx,dy,rig.toe+face*lift*.32,ax,ay)
  c.restore()
}

export function walkFrame(c,key,phase,x,bottom,w,h) {
  const rig=walkers.get(key)
  const {waist,face,footY,split}=rig
  const bob=1.35*(1+Math.sin(phase*tau*2))
  c.save()
  c.translate(x-w/2,bottom-footY*h/100)
  c.scale(w/100,h/100)
  leg(c,rig,phase,w/h,bob,false)
  leg(c,rig,(phase+.5)%1,w/h,bob,true)
  place(c,rig.pelvis,split,waist+bob,0,split,waist)
  place(c,rig.torso,split,waist+bob,face*.03*Math.sin(phase*tau),split,waist)
  c.restore()
}
