import { fighterFrame } from './solo-art.js'
import { dragBlade, shipBlade } from './shipblade.js'
import { glow, line } from './render.js'
import { kneeLift } from './martial-art.js'
import { rearContact } from './brawl.js'

// Height in world pixels and the horizontal pivot within each drawing.
// The pivot follows the planted foot, palm or hips, never the tip of a blade.
const clamp=n=>Math.min(1,Math.max(0,n))
const poses = {
  'steel-lu':[
    [35,.50],[35,.38],[39,.39],[40,.54],
    [34,.40],[46,.55],[46,.48],[34,.39]
  ],
  'crosscut-lin':[
    [37,.61],[40,.51],[40,.63],[42,.44],[42,.43],
    [43,.5],[38,.41],[36,.4],[38,.49]
  ],
  'burst-lu':[
    [41,.50],[37,.51],[41,.47],[38,.48],[45,.50],[40,.54],
    [40,.52],[38,.50],[40,.52],[38,.51],[36,.49],[42,.51]
  ],
  'burst-lin':[
    [29,.54],[30,.25],[27,.22],[31,.38],[34,.51],[31,.35],
    [33,.55],[30,.60],[28,.5],[32,.43],[30,.54],[41,.52]
  ],
  'burst-dao':[
    [39,.51],[42,.50],[41,.43],[41,.52],[42,.52],[41,.55],[43,.56],[39,.45],[43,.50]
  ],
  'burst-twin':[
    [29,.50],[39,.53],[38,.5],[41,.49],[37,.5],[36,.62],[41,.5],[32,.46],[42,.54]
  ],
  'twin-step':[
    [42,.51],[38,.5],[41,.54],[37,.49],[36,.52],[39,.51],[40,.51],[29,.52],[33,.48]
  ],
  'twin-cut':[
    [42,.52],[40,.5],[45,.36],[42,.51],[42,.42],[39,.53],[45,.49],[37,.35],[42,.51]
  ],
  'twin-edge':[
    [32,.47],[34,.35],[45,.35],[41,.52],[38,.64],[37,.54],[37,.57],[37,.33],[30,.36]
  ],
  'twin-flow':[
    [42,.52],[37,.57],[30,.49],[42,.51],[41,.5],[40,.37],[41,.4],[41,.41],[42,.5]
  ],
  'twin-kick':[
    [31,.48],[34,.54],[41,.56],[43,.39],[43,.42],[42,.43],[32,.41],[28,.4],[31,.5]
  ]
}

function frame(c,sheet,i,x=0,y=0,stride=null) {
  const [h,pivot]=poses[sheet][i]
  fighterFrame(c,sheet+i,x,y,h,pivot,false,stride)
}

export function twinCatch(c,low) {
  if (low) frame(c,'burst-twin',0)
  else frame(c,'twin-cut',0)
}

export function twinStance(c,p,b,t) {
  if (b.stun>0) return frame(c,'twin-edge',5)
  if (p.dash>0) return frame(c,'twin-flow',2)
  if (p.crouch) return frame(c,'twin-step',7)
  if (p.guard) return frame(c,'twin-step',2,0,0,p.stride)
  if (!p.ground) return frame(c,'twin-step',8)
  frame(c,Math.sin(t*4)>.25?'twin-flow':'twin-cut',0)
}

// Chamber, contact, follow-through, return. Both hands are painted into
// each drawing, even when the sabres are pulled back to clear a kick.
const cuts = {
  jab:    ['twin-cut',1,2,3,8],
  hook:   ['twin-cut',3,4,5,8],
  smash:  ['twin-cut',6,7,7,8],
  drive:  ['twin-edge',0,1,8,0],
  rise:   ['twin-edge',0,2,2,0],
  plunge: ['twin-edge',6,7,8,0],
  kick:   ['twin-kick',2,3,5,2],
  knee:   ['twin-kick',0,1,2,8],
  sweep:  ['twin-kick',0,7,8,0],
  air:    ['twin-kick',1,6,1,8]
}

export function twinStrike(c,a,age,p) {
  const {name,start,end,duration}=a
  const {ground}=p
  if (name==='back') {
    const wind=age/start, u=(age-start)/(end-start)
    const i=wind<.18?0:wind<.36?1:wind<.53 || rearContact(a,age)?2:
      wind<.70?3:wind<.85?4:wind<.99?5:u<1?6:u<2.15?7:8
    return frame(c,'crosscut-lin',i,5*Math.sin(Math.PI*age/duration))
  }
  const [sheet,draw,hit,follow,reset]=cuts[name]
  const recovery=(age-end)/(duration-end)
  if (recovery>.80 && ground) return frame(c,'twin-step',1)
  if (name==='plunge' && ground && age>=start) return frame(c,'twin-edge',8)
  if (name==='air' && ground && age>=end) return frame(c,'twin-kick',8)
  let pose=age<start*.88?draw:recovery<.14?hit:recovery<.58?follow:reset
  const beat=Math.sin(Math.PI*age/duration)
  const x=beat*(name==='plunge'?10:5)
  let y=0
  if (name==='knee') y=-kneeLift(age,start,end)
  if (name==='rise') y=-6*Math.max(0,Math.sin(Math.PI*(age-start*.7)/(end*1.56)))
  if (name==='smash' && age<start*.44) pose=5
  frame(c,sheet,pose,x,y)
}

function leap(t,from,to,h) {
  const u=(t-from)/(to-from)
  return u<=0 || u>=1 ? 0 : 4*h*u*(1-u)
}

// The dodge counter lands at 0.32 s. Keep the impact drawing through hitstop.
export function linCounter(c,blade,age) {
  if (blade) {
    const i=age<.055?1:age<.15?2:age<.213?3:age<.257?4:age<.31?5:age<.4?6:age<.51?7:8
    return frame(c,'twin-flow',i,i===6?-3:0)
  }
  const i=age<.08?0:age<.14?2:age<.21?6:age<.285?7:age<.41?9:age<.48?6:age<.58?10:11
  frame(c,'burst-lin',i,0,-leap(age,.145,.49,17))
}

// Fist centres measured from the foot pivot. Reuse the exact dock blade
// with the hilt behind the fingers and the brass guard in front.
const grips=[
  [-9.9,-17.6,-2.96,-2.69],[-5.8,-24.9,-2.21,-1.84],[25.9,-27.6,-.16,.08],
  [16.6,-27.6,-.56,-.98],[-23.1,-29.9,-2.71,-3.08],[-24.8,-21.8,3.14,2.94],
  [1.3,-16.7,2.94,2.82],[23.7,-12.5,.27,.35],[7.1,-29.4,-.47,-.68]
]

function turnBlade(c,i,u,drag=false) {
  const [x,y,a,b]=grips[i]
  let angle=a+(b-a)*u,reach=4
  if(drag){
    const start=dragBlade(x,y,clamp(u*2))
    const lift=clamp(2*u-1)
    const turn=lift*lift*(3-2*lift)
    angle=start.angle+(Math.PI*2+grips[1][2]-start.angle)*turn
    reach=start.reach+(4-start.reach)*turn
  }
  const guardX=x+reach*Math.cos(angle), guardY=y+reach*Math.sin(angle)
  shipBlade(c,guardX,guardY,angle,'grip')
  frame(c,'burst-dao',i)
  shipBlade(c,guardX,guardY,angle,'edge')
}

// An empty fist in the atlas grips the same 34 px blade as the boarder.
// Offsets below are measured from the pose pivot to the middle knuckles.
const steelGrips=[
  [-9,-16], [28,-10], [26,-27], [13,-36],
  [18,-8], [18,-43], [6,-43], [18,-7.4]
]
function steel(c,i,angle) {
  const [x,y]=steelGrips[i]
  const gx=x+4*Math.cos(angle), gy=y+4*Math.sin(angle)
  shipBlade(c,gx,gy,angle,'grip')
  frame(c,'steel-lu',i)
  shipBlade(c,gx,gy,angle,'edge')
}

export function cleaverStrike(c,a,age,p,base) {
  const prep=age/a.start
  const u=(age-a.start)/(a.end-a.start)
  if (u>2.55 && p.ground) return base(c,p,8)
  switch(a.name) {
    case 'jab':
      if (prep<.8) return steel(c,0,-2.7)
      return steel(c,1,.14-.65*clamp(u+.13))
    case 'hook':
      if (prep<.64) return turnBlade(c,1,prep)
      return steel(c,2,-.38+.62*clamp(u))
    case 'smash':
      if (prep<.72) return base(c,p,10)
      if (prep<.98) return steel(c,3,-1.07+2.7*(prep-.72))
      return steel(c,4,.08+.15*clamp(u))
    case 'drive':
      return base(c,p,prep<.78?8:9)
    case 'rise':
      if (prep<.57) return steel(c,4,.12)
      return steel(c,5,-.15-.96*clamp((u+.35)*1.4))
    case 'plunge':
      if (p.ground) return steel(c,4,.18)
      if (prep<.93) return steel(c,6,-2.75+.6*prep)
      return steel(c,7,Math.min(.63,Math.asin(clamp((248-p.y+7)/38))))
    case 'back':
      if (prep<.23) return turnBlade(c,0,prep)
      if (prep<.52) return turnBlade(c,5,prep)
      if (prep<.74 || rearContact(a,age)) return turnBlade(c,4,.5)
      if (prep<.98) return turnBlade(c,3,prep)
      if (u<1.52) {
        // Hold the returning edge toward the target through impact.
        c.save()
        c.scale(-1,1)
        turnBlade(c,4,clamp(u))
        c.restore()
        return
      }
      return turnBlade(c,7,clamp(u-1.52))
  }
}

function groundRipple(c,t,tone,radius) {
  if (t<0 || t>.34) return
  const u=t/.34, r=8+(radius-8)*u*(2-u)
  c.save()
  // Solid leading edge, then fade at the rim. Paint behind the whole pose.
  c.globalAlpha*=Math.min(1,(1-u)*2.25)
  c.beginPath()
  c.ellipse(0,-3,r,1+r*.108,0,0,Math.PI*2)
  c.lineWidth=1.15
  c.strokeStyle=tone
  c.stroke()
  c.globalAlpha*=.53
  c.fillStyle=tone
  for (let i=-4;i<=4;i++) {
    const x=i*r*.25, y=(5+Math.abs(i%3)*3)*4*u*(1-u)
    c.fillRect(x,-1-y,.88,1.35)
  }
  c.restore()
}

// The dash and axe-kick frames share a single sheet with air pursuit.
const rovingPoses=[
  [24,20,270,304,39,.5],[371,45,286,280,37,.5],
  [721,58,329,264,35,.47],[1107,30,318,295,40,.47],
  [26,365,301,323,42,.44],[379,340,284,347,46,.5],
  [758,340,223,289,36,.54],[1101,351,325,270,35,.38],
  [61,720,228,340,38,.5],[357,706,266,307,42,.55],
  [714,696,276,370,42,.54],[1046,766,369,291,32,.57]
]
export function rovingPose(c,g,i) {
  const [x,y,w,h,height,pivot]=rovingPoses[i]
  const width=w*height/h
  c.drawImage(g.image.extras.roving,x,y,w,h,-width*pivot,-height,width,height)
}

function scrape(c,g,s,reduced) {
  if(s.age>.26 || s.originY!==s.deck)return
  const [handX,handY]=grips[0]
  const contact=t=>s.start+dragBlade(handX,handY,clamp(t/.06)).tip*s.startFace
  const supported=x=>g.room.platforms.some(p=>p.y===s.deck && x>=p.x && x<=p.x+p.w)
  const tip=contact(s.age)
  if(s.age<=.06 && supported(tip)){
    glow(c,'#ff7319',tip,s.deck-1,16,7,.85)
    line(c,'#fff2bd',1.45,tip-4,s.deck-.5,tip+4,s.deck-.5)
  }
  if(reduced)return
  c.save()
  for(let i=0;i<13;i++){
    const born=i*.006-.016, a=s.age-born
    if(a<0)break
    const x=contact(born)
    if(!supported(x))continue
    const vx=-s.startFace*(54+i*43%139)
    const vy=45+i*17%109
    const height=vy*a-620*a*a
    if(height<0)continue
    c.globalAlpha=clamp((.21-a)*10)
    const px=x+a*vx,py=s.deck-height-.65
    const streak=Math.min(.029,a)
    line(c,i%3?'#ffb349':'#fff4b0',i%3 ? .86 : 1.2,px-vx*streak,py+(vy-1240*a)*streak,px,py)
  }
  c.restore()
}

// The hand lands eight world pixels in front of the foot pivot. Continue the
// shard arcs at that point when control returns, even if Lin has moved away.
function iceShards(c,hit,t,reduced){
  const age=t-hit.at
  if(age>.34)return
  c.save()
  c.translate(hit.x,hit.y)
  c.globalAlpha=clamp((.31-age)*6)
  glow(c,'#47d8ff',0,-1,36,9,.83)
  for(const side of [-1,1])for(let i=0;i<(reduced?3:8);i++){
    const k=i*5%8
    const vx=65+k*17,vy=78+(i*43+(side>0?9:0))%97
    const u=reduced ? .075 : age
    const up=Math.max(0,vy*u-625*u*u)
    const len=(i%3===0?10:6)-k*.26
    const x=side*(4+vx*u),y=-2-up
    c.save()
    c.translate(x,y)
    c.rotate(side*(.4+.19*i+u*(i%2?-5:7)))
    c.scale(1,clamp(1.15+up*.25-age*2.7))
    c.fillStyle=i%2?'#34b9ea':'#78f7ff'
    c.beginPath()
    c.moveTo(0,-len)
    c.lineTo(2,.1)
    c.lineTo(0,len*.36)
    c.lineTo(-2,0)
    c.closePath()
    c.fill()
    c.fillStyle='#e2ffff'
    c.beginPath()
    c.moveTo(0,-len)
    c.lineTo(0,len*.2)
    c.lineTo(-1.75,0)
    c.fill()
    c.restore()
  }
  c.restore()
}

export function drawBurstEffects(c,g,reduced) {
  if(g.brawl.iceImpact)iceShards(c,g.brawl.iceImpact,g.time,reduced)
  const s=g.brawl.ultimateMove
  if (!s) return
  const tone=g.brawl.lin?'#acfcff':'#ffba58'
  if (!reduced && s.age<.34) {
    c.save()
    c.translate(s.start,s.originY)
    groundRipple(c,s.age,tone,76)
    c.restore()
  }
  if (s.kind==='wheel')scrape(c,g,s,reduced)
  if (s.kind==='blink') {
    for (const cut of s.cuts) {
      const age=s.age-cut.at
      if(age<0)continue
      const size=s.landed?19:11
      const dx=cut.dx*size
      c.save()
      c.translate(cut.e.x,cut.e.y-9)
      c.globalAlpha=reduced ? .5 : s.landed?clamp((s.duration-s.age)*5):Math.max(.19,1-age*4)
      c.strokeStyle='#46f4ef'
      c.lineWidth=2
      c.beginPath()
      c.moveTo(-dx,-size*.6);c.lineTo(dx,size*.5)
      if(s.landed){c.moveTo(-dx,size*.45);c.lineTo(dx,-size*.65)}
      c.stroke()
      c.strokeStyle='#ecffff'
      c.lineWidth=.75
      c.stroke()
      c.restore()
    }
  }
  if (reduced)return
  if(s.kind==='wheel' && s.beat>=0 && s.beat<4) {
    const a=s.phase*Math.PI*2
    c.save()
    c.translate(g.p.x,g.p.y-23)
    c.scale(g.p.face,1)
    c.lineWidth=1.7
    c.strokeStyle='#ffb02cbb'
    c.beginPath()
    c.ellipse(0,0,52,10,-.12,a-1.4,a)
    c.stroke()
    c.restore()
  }
  if (s.kind==='charge' || s.kind==='vault') {
    c.save()
    c.translate(g.p.x,s.deck)
    groundRipple(c,s.age-(s.kind==='charge'?1.13:s.duration-.19),tone,69)
    c.restore()
  }
}

export function breakout(c,g,reduced) {
  const s=g.brawl.ultimateMove, t=s.age
  if(s.kind==='wheel') {
    if(s.beat<0)return turnBlade(c,0,t/.12,s.originY===s.deck)
    if(s.beat===4) {
      if(s.phase<.25)return steel(c,3,-.71+3.1*s.phase)
      return steel(c,4,.05+.14*s.phase)
    }
    const turn=s.phase*6
    return turnBlade(c,Math.min(6,1+Math.floor(turn)),turn%1)
  }
  if(s.kind==='charge') {
    if(t<.90) {
      const i=t<.08?0:t<.17?1:t<.59?2:t<.65?3:t<.76?4:5
      return rovingPose(c,g,i)
    }
    return frame(c,'burst-lu',t<.96?4:t<1.02?5:t<1.08?6:t<1.13?7:t<1.22?8:9)
  }
  if (s.kind==='vault') {
    if(t<.14)return frame(c,'burst-lin',t<.06?0:1)
    if (s.tailX===undefined) {
      const u=s.route.length?s.phase:clamp((t-.14)/.22)
      const index=s.beat%2===0?7:8
      const cut=g.image.extras.follow
      if(u<.43)return c.drawImage(cut,74,625,249,272,-16,-33,30,33)
      if(index===7)c.drawImage(cut,450,625,351,304,-16,-35,41,35)
      else c.drawImage(cut,864,625,368,281,-19,-35,46,35)
      return
    }
    const tail=t-s.duration+.48
    return rovingPose(c,g,tail<.105?8:tail<.21?9:tail<.29?10:11)
  }
  if(t<.14)return frame(c,'burst-twin',t<.06?0:1)
  if(s.tailX!==undefined) {
    const age=t-s.duration+.41
    return frame(c,'twin-flow',age<.11?5:age<.19?6:age<.27?7:8)
  }
  const i=Math.max(0,s.beat)
  if(!reduced && s.route.length) {
    const leg=s.route[i]
    const gap=(g.p.x-leg.from)*leg.dx
    if(gap>16){
      c.save()
      c.globalAlpha=.22
      frame(c,'twin-edge',0,-Math.min(30,gap))
      c.restore()
    }
  }
  const [sheet,pose]=[['twin-edge',1],['twin-cut',2],['twin-flow',6],['burst-twin',5],['twin-cut',7]][i]
  frame(c,sheet,pose)
}
