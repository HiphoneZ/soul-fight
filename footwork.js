import { surface, lightSprite } from './render.js'
import { piece, readArt } from './solo-art.js'
import { shipBlade } from './shipblade.js'
import { brawlScale, footCycle } from './stride.js'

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
    ? part(198,565,0,'M36 391 L122 368 L313 377 L292 468 L260 483 L256 501 L250 518 L230 544 L223 570 L192 585 L168 555 L180 530 L192 525 L192 493 L166 493 Q142 503 118 509 L65 541 L34 539 Z')
    : part(198,217,0,'M192 117 L225 103 L187 69 L210 46 L309 45 L299 134 L271 137 L259 151 L255 168 L238 183 L230 215 L204 236 L171 210 L175 182 L182 168 L187 145 L191 129 Z')
  const scarf=lin ? null : part(235,103,0,'M48 63 L184 37 L204 76 L212 87 L246 100 L209 110 L169 109 L141 111 L79 134 L48 125 Z')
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
      ? part(289,594,.59,'M272 598 Q271 568 295 585 L308 595 L351 607 L358 629 L343 648 L305 635 Q273 625 272 598 Z',dark)
      : part(299,249,.68,'M278 244 Q286 217 312 236 L329 244 L369 276 L349 312 L305 292 Q268 289 278 244 Z',dark)
    const foot=lin
      ? part(1209,680,.14,'M1199 666 L1215 677 L1223 680 L1264 682 L1261 711 L1177 712 L1178 680 Z',dark)
      : part(1210,315,.14,'M1200 306 L1222 318 L1231 321 L1265 325 L1268 353 L1181 352 L1185 318 Z',dark)
    legs.push({thigh,shin,foot})
  }
  const pouch=lin
    ? part(198,565,0,'M142 563 L159 539 L179 542 L202 557 L184 588 L147 579 Z')
    : part(198,217,0,'M156 211 L178 196 L206 205 L225 223 L205 246 L165 234 Z')
  return {body,arm,fist,legs,scarf,pouch,lin}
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
  [.33,-56,49,.86], [.4,-120,69,1.21], [.5,-139,97,1.28],
  [.59,-97,126,1.35], [.68,-41,119,1.08], [.77,29,106,.72],
  [.86,90,70,.15], [.92,114,53,-.28], [1,80,25,-.13]
]
function poseAt(t) {
  const hip=165-10*Math.cos((t-.105)*2*tau)
  let x=80-footCycle*t, lift=23, a=0
  if(t<.33) {
    a=t<.06?-.13*(1-t/.06):Math.max(0,(t-.21)/.12)*.86
    // Pivot on the heel at touchdown and on the toe as it leaves the deck.
    const end=a<0?-20:45
    x+=end*(1-Math.cos(a))+23*Math.sin(a)
    lift=23*Math.cos(a)+end*Math.sin(a)
  } else {
    let i=1
    while(swing[i][0]<t)i++
    const from=swing[i-1],to=swing[i],u=(t-from[0])/(to[0]-from[0])
    x=from[1]+(to[1]-from[1])*u
    lift=from[2]+(to[2]-from[2])*u
    a=from[3]+(to[3]-from[3])*u
  }
  const y=hip-lift, upper=95,lower=76
  const len=Math.min(upper+lower,Math.hypot(x,y))
  const thigh=Math.atan2(y,x)-Math.acos(Math.min(1,(len*len+upper*upper-lower*lower)/(2*len*upper)))
  const kneeX=upper*Math.cos(thigh),kneeY=upper*Math.sin(thigh)
  return {hip,x,y,a,kneeX,kneeY,thigh,shin:Math.atan2(y-kneeY,x-kneeX)}
}
const cycle=Array.from({length:128},(_,i)=>poseAt(i/128))

function leg(c,parts,p) {
  place(c,parts.thigh,0,0,p.thigh)
  place(c,parts.shin,p.kneeX,p.kneeY,p.shin)
  place(c,parts.foot,p.x,p.y,p.a)
}

function arms(c,rig,t,near,armed) {
  const s=Math.cos(t*tau-.36), lift=Math.sin(t*tau*2)
  // Near arm goes back as the near knee comes forward. With a blade the
  // lead wrist stays forward, clear of the body and the trailing hand.
  const {lin}=rig
  const sx=(near?9:46)+(near?-6:4)*s
  const sy=(lin?-68:-87)+(near?0:2)
  let elbow=1.67+(near?1:-1)*s*.91
  let hand=elbow-1.46+(near?1:-1)*s*.21
  if (!near && !armed) hand-=.45*Math.max(0,-s)
  if(armed && (!near || lin)) {
    elbow=near?2.64+.22*s:1.14-.13*s
    hand=near?2.32+.24*s:-.34+.12*lift
  }
  const ex=sx+52*Math.cos(elbow),ey=sy+52*Math.sin(elbow)
  const wx=ex+55*Math.cos(hand),wy=ey+55*Math.sin(hand)
  const blade=armed && !lin && !near
  const angle=-.17+.056*lift+.05*s
  const bx=wx*brawlScale+4*Math.cos(angle),by=wy*brawlScale+4*Math.sin(angle)
  if(blade) {
    c.save()
    c.scale(1/brawlScale,1/brawlScale)
    shipBlade(c,bx,by,angle,'grip')
    c.restore()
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
  if(blade) {
    c.save()
    c.scale(1/brawlScale,1/brawlScale)
    shipBlade(c,bx,by,angle,'edge')
    c.restore()
  }
}

export function runFighter(c,pilot,phase,armed=false,scale=brawlScale,vest=false) {
  const rig=runners[pilot]
  const i=Math.round(phase*128)&127
  const near=cycle[i], far=cycle[(i+64)&127]
  c.save()
  c.scale(scale,scale)
  c.translate(0,-near.hip)
  leg(c,rig.legs[0],far)
  leg(c,rig.legs[1],near)
  c.rotate(-.045+.025*Math.sin(phase*tau*2))
  if(rig.scarf)place(c,rig.scarf,37,-114,Math.sin(phase*tau*2-.45)*.068)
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
  const near=cycle[i],far=cycle[(i+64)&127]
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
