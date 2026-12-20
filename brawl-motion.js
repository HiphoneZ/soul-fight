import { fighterFrame } from './solo-art.js'
import { shipBlade } from './shipblade.js'
import { kneeLift } from './martial-art.js'
import { ultimateTiming, rearContact } from './brawl.js'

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

function frame(c,sheet,i,x=0,y=0) {
  const [h,pivot]=poses[sheet][i]
  fighterFrame(c,sheet+i,x,y,h,pivot)
}

export function twinCatch(c,low) {
  if (low) frame(c,'burst-twin',0)
  else frame(c,'twin-cut',0)
}

export function twinStance(c,p,b,t) {
  if (b.stun>0) return frame(c,'twin-edge',5)
  if (p.dash>0) return frame(c,'twin-flow',2)
  if (p.crouch) return frame(c,'twin-step',7)
  if (p.guard) return frame(c,'twin-step',2)
  if (!p.ground) return frame(c,'twin-step',8)
  if (p.moving) {
    const step=Math.floor(t*14)%4
    return frame(c,'twin-step',3+step,0,step===1?-2:0)
  }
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

// Each row is the time (seconds) of a distinct drawing. The brief freeze
// before enemies scatter is used for the wind-up, the lock ends on recovery.
const beats = {
  'burst-lu':  [0,.053,.113,.18,.241,.31,.394,.479,.557,.64,.714,.789],
  'burst-lin': [0,.052,.11,.177,.24,.311,.38,.445,.519,.586,.69,.778],
  'burst-dao': [0,.068,.117,.212,.295,.377,.46,.55,.711],
  'burst-twin':[0,.064,.117,.185,.283,.375,.468,.568,.715]
}

// Fist centres measured from the foot pivot. Reuse the exact dock blade
// with the hilt behind the fingers and the brass guard in front.
const grips=[
  [-9.9,-17.6,-2.96,-2.69],[-5.8,-24.9,-2.21,-1.84],[25.9,-27.6,-.16,.08],
  [16.6,-27.6,-.56,-.98],[-23.1,-29.9,-2.71,-3.08],[-24.8,-21.8,3.14,2.94],
  [1.3,-16.7,2.94,2.82],[23.7,-12.5,.27,.35],[7.1,-29.4,-.47,-.68]
]

function turnBlade(c,i,u) {
  const [x,y,a,b]=grips[i]
  const angle=a+(b-a)*u
  const guardX=x+4*Math.cos(angle), guardY=y+4*Math.sin(angle)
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

export function breakout(c,b,elapsed,tone,ground,reduced) {
  const sheet=b.lin ? b.blade?'burst-twin':'burst-lin' : b.blade?'burst-dao':'burst-lu'
  const keys=beats[sheet]
  const age=elapsed+ultimateTiming.pause-(elapsed===0?Math.max(0,b.hitstop):0)
  let i=0
  while (i+1<keys.length && age>=keys[i+1]) i++
  if (ground && !reduced) {
    groundRipple(c,age-ultimateTiming.pause,tone,96)
    if (sheet==='burst-lu' || sheet==='burst-twin') groundRipple(c,age-keys[b.lin?7:8],tone,43)
  }
  if (sheet==='burst-dao') {
    const next=i+1<keys.length?keys[i+1]:ultimateTiming.lock+ultimateTiming.pause
    return turnBlade(c,i,(age-keys[i])/(next-keys[i]))
  }
  const lift=sheet==='burst-lu'?leap(age,.258,.56,18):
    b.blade?leap(age,.153,.571,20):leap(age,.35,.69,18)
  if (sheet==='burst-twin') {
    if (i===2) return frame(c,'twin-flow',5,2,-lift)
    if (i===8) return frame(c,'twin-flow',8)
  }
  frame(c,sheet,i,0,-lift)
}
