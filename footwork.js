import { surface, lightSprite } from './render.js'
import { piece, readArt } from './solo-art.js'
import { shipBlade } from './shipblade.js'
import { brawlScale, footCycle, arcAt } from './stride.js'

// The sprint sheet gives us the actual costume, boots and fists. Separate
// rigid pieces once at load time. Pivots are in the original artwork's pixels.
const tau = Math.PI*2
let runners
function cut(image, x, y, angle, path, shade=0) {
  const numbers=path.match(/[\d.]+/g).map(Number)
  const xs=numbers.filter((_,i)=>i%2===0), ys=numbers.filter((_,i)=>i%2===1)
  const left=Math.min(...xs), top=Math.min(...ys)
  const width=Math.max(...xs)-left, height=Math.max(...ys)-top
  const frame=surface(width,height,1,c=>{
    c.translate(-left,-top)
    c.clip(new Path2D(path))
    c.drawImage(image,left,top,width,height,left,top,width,height)
    if (shade) {
      c.globalCompositeOperation='source-atop'
      c.fillStyle='rgba(8,13,30,'+shade+')'
      c.fillRect(left,top,width,height)
    }
  })
  return {frame, x:left-x, y:top-y, angle}
}

function place(c,part,x,y,angle=0) {
  c.save()
  c.translate(x,y)
  c.rotate(angle-part.angle)
  c.drawImage(part.frame,part.x,part.y)
  c.restore()
}

function build(image,lin) {
  const part=(...args)=>cut(image,...args)
  const body=lin
    ? part(198,565,0,'M176 478 L210 462 L203 435 L222 414 L295 410 L284 468 L260 483 L255 503 L250 526 L232 545 L222 574 L196 587 L173 554 L189 522 L190 500 L171 504 Z')
    : part(198,217,0,'M192 117 L225 103 L187 69 L210 46 L309 45 L299 134 L271 137 L259 151 L255 168 L238 183 L230 215 L204 236 L171 210 L175 182 L182 168 L187 145 L191 129 Z')
  const hair=lin && part(216,431,0,'M54 430 L97 386 L212 379 L240 386 L234 419 L218 433 L207 459 L97 488 L51 481 Z')
  const scarf=lin ? part(227,472,0,'M38 480 L74 460 L142 455 L195 454 L229 463 L236 480 L210 481 L178 493 L139 503 L99 516 L58 540 L32 503 Z') : part(235,103,0,'M48 63 L184 37 L204 76 L212 87 L246 100 L209 110 L169 109 L141 111 L79 134 L48 125 Z')
  const arm=lin
    ? part(207,497,2.93,'M155 504 Q182 499 198 486 Q217 476 221 495 Q221 509 202 513 L165 516 Q151 526 146 511 Z')
    : part(205,130,3.18,'M142 121 L156 113 L177 110 Q217 102 223 129 Q222 148 201 149 L182 145 L160 140 Q137 147 142 121 Z')
  const fist=lin
    ? part(158,509,2.27,'M155 503 Q172 500 166 516 L156 531 L136 565 L111 564 L102 542 L136 513 Z')
    : part(153,128,2.41,'M138 123 Q151 106 162 121 Q170 130 162 138 L143 158 L129 185 L91 186 L84 162 L128 121 Z')
  const legs=[]
  for(const dark of [.31,0]) {
    const thigh=lin
      ? part(208,567,.34,'M184 563 L212 556 L243 561 L300 574 Q319 593 292 614 L267 608 L198 599 L180 584 Z',dark)
      : part(207,219,.32,'M183 207 L235 198 L322 225 L323 250 L300 275 L259 268 L210 252 L177 237 Z',dark)
    const shin=lin
      ? part(289,594,.59,'M270 597 Q268 570 295 581 L310 590 L361 615 L362 637 L340 651 L311 641 L292 632 Q274 627 270 597 Z',dark)
      : part(299,249,.68,'M278 244 Q286 217 312 236 L329 244 L369 276 L349 312 L305 292 Q268 289 278 244 Z',dark)
    const foot=lin
      ? part(1209,680,.03,'M1198 660 L1221 668 L1228 679 L1256 683 L1254 708 L1178 708 L1181 683 Z',dark)
      : part(1210,315,.14,'M1200 306 L1222 318 L1231 321 L1265 325 L1268 353 L1181 352 L1185 318 Z',dark)
    legs.push({thigh,shin,foot})
  }
  const pouch=lin
    ? part(198,565,0,'M142 563 L159 539 L179 542 L202 557 L184 588 L147 579 Z')
    : part(198,217,0,'M156 211 L178 196 L206 205 L225 223 L205 246 L165 234 Z')
  return {body,arm,fist,legs,scarf,hair,pouch,lin}
}

export async function prepareRunners(sheet) {
  if (runners) return
  const image=sheet || await readArt('chase-sprint')
  const lit=lightSprite(surface(1280,720,1,c=>c.drawImage(image,0,0)))
  runners={lu:build(lit,false),lin:build(lit,true)}
}

// Heel strike, compression, toe-off, heel recovery and knee drive. Angles
// are relative to the floor. Solve the knee in front of the hip-ankle line.
const swing=[
  [.27,-38,43,.45], [.33,-48,54,.86], [.4,-112,73,1.21], [.5,-139,97,1.28],
  [.59,-97,126,1.35], [.68,-41,119,1.08], [.77,29,106,.72],
  [.86,90,70,.15], [.92,114,53,-.28], [1,76,32,-.13], [1.06,49,31,0]
]
function poseAt(t) {
  const hip=165-10*Math.cos((t-.105)*2*tau)
  let x=80-footCycle*t, lift, a=0
  if(t<.33) {
    a=t<.06?-.13*(1-t/.06):Math.max(0,(t-.21)/.12)*.86
    // Pivot on the heel at touchdown and on the toe as it leaves the deck.
    const end=a<0?-21:49
    x+=end*(1-Math.cos(a))+30*Math.sin(a)
    lift=Math.max(31*Math.cos(a)+(a<0?-10:10)*Math.sin(a),28*Math.cos(a)+47*Math.sin(a))
  } else [x,lift,a]=arcAt(t,swing)
  const y=hip-lift, upper=95,lower=76
  const len=Math.min(upper+lower,Math.hypot(x,y))
  const thigh=Math.atan2(y,x)-Math.acos(Math.min(1,(len*len+upper*upper-lower*lower)/(2*len*upper)))
  const kneeX=upper*Math.cos(thigh),kneeY=upper*Math.sin(thigh)
  return {hip,x,y,a,kneeX,kneeY,thigh,shin:Math.atan2(y-kneeY,x-kneeX)}
}
const cycle=Array.from({length:128},(_,i)=>poseAt(i/128))

// Lin's greave starts higher on the knee than Lu's. Its visible ankle
// is 73px from the pivot. Use those lengths and a smooth recovery path instead
// of pulling the leg through the hip to reach a shared set of ankle targets.
const linSwing=[
  [.30,-51,40,.58],[.34,-70,44,.81],[.40,-110,64,1.15],
  [.48,-137,91,1.3],[.56,-105,116,1.35],[.62,-69,111,1.28],
  [.69,-22,94,1.04],[.75,23,89,.80],[.81,74,88,.43],
  [.87,108,74,.04],[.91,113,53,-.2],[.955,98,34,-.16],
  [1,73,23,-.08],[1.05,49,22,0]
]
function linPose(t) {
  const hip=163-8*Math.cos((t-.107)*2*tau)
  let x,lift,a
  if (t<.34) {
    a=t<.06?-.08*(1-t/.06):Math.max(0,(t-.19)/.15)*.81
    const end=a<0?-16:40
    x=75-footCycle*t+end*(1-Math.cos(a))+23*Math.sin(a)
    lift=Math.max(24*Math.cos(a)+10*Math.sin(a),19*Math.cos(a)+40*Math.sin(a))
  } else [x,lift,a]=arcAt(t,linSwing)
  const upper=88,lower=73
  const y=hip-lift,dist=Math.hypot(x,y)
  const thigh=Math.atan2(y,x)-Math.acos(Math.min(1,(dist*dist+upper*upper-lower*lower)/(2*dist*upper)))
  const kneeX=upper*Math.cos(thigh),kneeY=upper*Math.sin(thigh)
  return {hip,x,y,a,kneeX,kneeY,thigh,shin:Math.atan2(y-kneeY,x-kneeX)}
}
const linCycle=Array.from({length:128},(_,i)=>linPose(i/128))

function leg(c,parts,p) {
  place(c,parts.thigh,0,0,p.thigh)
  place(c,parts.shin,p.kneeX,p.kneeY,p.shin)
  place(c,parts.foot,p.x,p.y,p.a)
}

function trailingBlade(c,x,y,angle,layer) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(1/brawlScale,-1/brawlScale)
  shipBlade(c,4,0,0,layer)
  c.restore()
}

function arms(c,rig,t,near,armed) {
  // Drive the opposite shoulder with the leading knee. Lin's hand
  // clears the rising thigh throughout the crossover.
  const {lin}=rig
  const s=Math.cos(t*tau+(lin ? .62:-.36)), lift=Math.sin(t*tau*2)
  const swing=near?s:-s
  const sx=lin?(near?10:37)-8*swing:(near?9:46)+(near?-6:4)*s
  const sy=(lin?-70:-87)+(near?0:2)
  let elbow=lin?1.84+.99*swing:1.67+swing*.91
  let hand=lin ? .1+1.26*swing:elbow-1.46+swing*.21
  if (!near && !armed && !lin) hand-=.45*Math.max(0,-s)
  if(armed && lin) {
    elbow=near?2.64+.22*s:1.14-.13*s
    hand=near?2.32+.24*s:-.34+.12*lift
  } else if (armed) {
    // Keep the cleaver trailing behind the near hip. The free arm leads.
    elbow=near?3.025+.10*s+.025*lift:1.15-.53*s
    hand=near?2.16+.14*s-.07*lift:-.63-.52*s+.075*lift
  }
  const ex=sx+52*Math.cos(elbow),ey=sy+52*Math.sin(elbow)
  const wx=ex+55*Math.cos(hand),wy=ey+55*Math.sin(hand)
  const blade=armed && !lin && near
  const angle=Math.PI-.163-.014*s+.023*lift
  if (blade) {
    trailingBlade(c,wx,wy,angle,'grip')
  } else if(armed && lin) {
    c.save()
    c.translate(wx,wy)
    c.rotate(near?Math.PI+.1+.15*lift:-.31+.14*lift)
    if(near)c.scale(1,-1)
    piece(c,'sidearms1',63,0,177,27)
    c.restore()
  }
  place(c,rig.arm,sx,sy,elbow)
  place(c,rig.fist,ex,ey,hand)
  if (blade) {
    trailingBlade(c,wx,wy,angle,'edge')
  }
}

export function runFighter(c,pilot,phase,armed=false,scale=brawlScale,vest=false) {
  const rig=runners[pilot]
  const i=Math.round(phase*128)&127
  const steps=rig.lin?linCycle:cycle
  const near=steps[i],far=steps[(i+64)&127]
  c.save()
  c.scale(scale,scale)
  c.translate(0,-near.hip)
  leg(c,rig.legs[0],far)
  leg(c,rig.legs[1],near)
  c.rotate(-.045+.025*Math.sin(phase*tau*2))
  if (rig.lin) {
    place(c,rig.hair,18,-134,.083*Math.sin(phase*tau*2-.75))
    place(c,rig.scarf,29,-93,.094*Math.sin(phase*tau*2-1.4))
  } else place(c,rig.scarf,37,-114,Math.sin(phase*tau*2-.45)*.068)
  arms(c,rig,phase,false,armed)
  if (vest) {
    c.save()
    c.scale(.82,.82)
    place(c,rig.vest,0,0)
    c.restore()
  } else place(c,rig.body,0,0)
  place(c,rig.pouch,0,0,.08*Math.sin(phase*tau))
  arms(c,rig,phase,true,armed)
  c.restore()
}

export function runLegs(c,pilot,phase,scale) {
  const rig=runners[pilot]
  const i=Math.round(phase*128)&127
  const steps=rig.lin?linCycle:cycle
  const near=steps[i],far=steps[(i+64)&127]
  c.save()
  c.scale(scale,scale)
  c.translate(0,-near.hip)
  leg(c,rig.legs[0],far)
  leg(c,rig.legs[1],near)
  place(c,rig.pouch,0,0,.08*Math.sin(phase*tau))
  c.restore()
  return (165-near.hip)*scale
}

// The vest and short machine gun are only worn on the causeway. Both use
// the same leg pivots as the unarmoured run, including the handoff to QTE.
export async function prepareChaseRunners(art) {
  await prepareRunners(art['chase-sprint'])
  if (runners.lu.vest) return
  runners.lu.vest=cut(art['chase-grapple'],228,262,0,
    'M114 99 L220 34 L376 35 L355 147 L317 155 L304 179 L300 215 L280 237 L277 249 L206 261 L191 240 L197 215 L208 199 L205 178 L230 177 L232 132 L184 133 L146 145 L114 141 Z')
  runners.lu.deck=cut(art['chase-deck'],212,234,0,
    'M76 36 L191 3 L385 9 L380 212 L274 219 L228 218 L183 227 L145 223 L139 174 L76 148 Z')
}

export function deckRun(c,x,y,h,phase,face=1) {
  const scale=h/342
  c.save()
  c.translate(x-3*face*h/100,y)
  c.scale(face*scale,scale)
  const rise=runLegs(c,'lu',phase,1)
  c.translate(0,-165+rise)
  c.scale(.81,.81)
  place(c,runners.lu.deck,0,0)
  c.restore()
}
