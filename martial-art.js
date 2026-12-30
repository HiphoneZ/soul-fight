import { chainBeats } from './chain-punch.js'
import { fighterFrame, readArt } from './solo-art.js'
import { glow, line } from './render.js'

const ease=n=>Math.max(0,Math.min(1,n))

// Each row is anticipation, contact, recovery. Heights and hip pivots stay
// independent of canvas resolution. The arena shares the street choreography.
const techniqueRows={knee:3,plunge:9}
const techniquePoses={
  'jab-lu':[
    [43,.55],[43,.45],[43,.395],[43,.53]
  ],
  'wheel-lu':[
    [40,.5],[40,.5],[43,.38],[43,.37],
    [47,.43],[43,.51],[35,.5],[41,.5]
  ],
  'wheel-lin':[
    [42,.5],[41,.5],[42,.36],[41,.35],
    [46,.45],[43,.55],[34,.47],[41,.5]
  ],
  'backfist-lu':[
    [40,.50],[41,.49],[41,.5],[42,.48],
    [41,.39],[40,.4],[41,.49],[41,.5]
  ],
  'combos-lu':[
    [41,.5],[48,.51],[38,.38],[36,.45],
    [43,.47],[50,.47],[44,.31],[40,.5]
  ],
  'combos-lin':[
    [41,.5],[41,.46],[38,.4],[41,.5],
    [43,.53],[48,.54],[43,.35],[40,.5]
  ],
  'lin-counters':[
    [41,.51],[40,.51],[42,.365],[41,.5],
    [35,.54],[39,.48],[46,.33],[40,.49]
  ],
  'tech-lu':[
    [42,.49],[41,.48],[40,.51],[34,.46],[36,.53],[37,.5],
    [41,.49],[41,.335],[41,.51],[41,.49],[38,.45],[33,.49]
  ],
  'tech-lin':[
    [42,.51],[41,.50],[37,.40],[36,.51],[37,.52],[39,.5],
    [42,.53],[42,.39],[42,.55],[42,.52],[39,.47],[34,.49]
  ]
}
// Both modes call this with the attack's own time units. Show the strike
// through hitstop, then carry the spinning heel up before the leg folds.
export function drivePose(age,start,end) {
  // Normalized phases work with seconds in the street and frames in the ring.
  const wind=age/start, strike=(age-start)/(end-start)
  return wind<1/3?0:wind<.999?7:strike<5/3?1:strike<8/3?7:0
}
export function techniquePose(skin,name,age,start,end,fromPalm=false) {
  if (fromPalm && name==='hook' && age<start) {
    const u=age/start
    return u<.3?['tech-lin',1]:u<.6?['tech-lin',0]:['combos-lin',3]
  }
  const wind=age/start, strike=(age-start)/(end-start)
  if (name==='drive' && skin==='lin')
    return ['tech-lin',wind<.50?0:wind<.999?1:strike<1.01?2:strike<1.5?1:0]
  if (name==='jab' && skin==='lu') {
    // Keep the guard high. Extend only through contact, then snap back.
    return ['jab-lu',wind<.34?0:wind<.999?1:strike<1?2:strike<1.67?1:strike<3?3:0]
  }
  if (name==='recoil')
    return ['wheel-'+skin,wind<.28?0:wind<.57?1:wind<.93?2:
      strike<.36?3:strike<1.1?4:strike<1.75?5:strike<2.7?6:7]
  if (name==='back' && skin==='lu')
    return ['backfist-lu',wind<.25?0:wind<.5?1:wind<.75?2:wind<.99?3:
      strike<.85?4:strike<1.55?5:strike<2.6?6:7]
  if (name==='smash' || name==='heel') {
    const base=name==='heel'?4:0
    return ['combos-'+skin,base+(wind<.4?0:wind<.99?1:strike<1.28?2:3)]
  }
  if (skin==='lin' && (name==='rise' || name==='back')) {
    const base=name==='back'?0:4
    return ['lin-counters',base+(wind<.46?0:wind<.99?1:strike<1.15?2:3)]
  }
  const row=techniqueRows[name]
  if (row===undefined) return null
  return ['tech-'+skin,row+(wind<.72?0:strike<1.5?1:2)]
}
export const isTechnique=skin=>Object.hasOwn(techniquePoses,skin)
export function techniqueFrame(c,skin,pose,x,y,scale,hit=false) {
  const [h,pivot]=techniquePoses[skin][pose]
  fighterFrame(c,skin+pose,x,y,h*scale,pivot,hit)
}
export function kneeLift(age,start,end) {
  const u=ease((age-start*.42)/(end-start*.42+(end-start)*.68))
  return Math.sin(u*Math.PI)*8
}
function arc(c,x,y,r,from,to,width,color) {
  c.beginPath()
  c.arc(x,y,r,from,to)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

const jacket=pilot=>pilot==='lin'?8:0
// Each pilot has one 12 × 12 sheet. Top six rows are the walking kicks,
// bottom six the jab / palm string. The pelvis stays at (135,143) within
// each 288px cell, including the crouch, the crossing pose and the landing.
const sixSheets={}
export async function prepareSix(pilot) {
  if (!sixSheets[pilot]) sixSheets[pilot]=await createImageBitmap(await readArt('sky-six-'+pilot))
}

// A drop past a platform extends the fall but not the attack. Keep the
// last planted pose for contact with the lower deck.
function recoveryAge(s) {
  const r=s.release
  return (s.frame-r.at)*r.recovery/r.duration
}

function sixFrame(s) {
  // A KO can end the move on any blow. Leave that pose through hitstop,
  // then tuck and land without playing any of the unearned strikes.
  if(s.release && !s.form && s.count===6)return 53+Math.floor(recoveryAge(s))
  if (s.release && s.count<6) {
    const age=s.form?s.frame-s.release.at:recoveryAge(s)
    if (s.release.miss) return 57+Math.floor(age)
    if (age>2) return 57+Math.floor((age-2)*13/15)
  }
  return Math.min(70,Math.floor(s.frame+1e-7))
}

function sixImpact(c,tone,age,last,palms,reduced) {
  const life=1-age/(last?6:4)
  if (life<=0)return
  c.save()
  c.globalAlpha*=life
  const r=(last?9:6)*(1.45-life*.5)
  if(palms && last) {
    for(const y of [-2.5,2.5])glow(c,tone,0,y,6,4,.44)
    if (!reduced) {
      c.beginPath()
      c.ellipse(0,0,r*.4,r,-.09,0,Math.PI*2)
      c.lineWidth=.85
      c.strokeStyle=tone
      c.stroke()
    }
  } else glow(c,tone,0,0,9,8,.45)
  if (palms && last) c.globalAlpha*=.55
  for(let i=0;i<(reduced?3:6);i++){
    c.rotate(2.59)
    line(c,i%2?'#fffce9':tone,.82,1.5,0,r,0)
  }
  c.restore()
}

// Both modes supply the actual hip track. A launched opponent travels on
// the pursuit arc, while the grounded version reserves room for the feet.
export function drawSix(c,s,pilot,tone,x,y,scale,reduced,carry) {
  const ground=!!s.form,hand=!ground || s.form.button==='j',lin=pilot==='lin'
  const frame=sixFrame(s),index=frame+(hand?72:0)
  const size=lin?.19:.18
  const extension=ease(frame/9)*ease((70-frame)/8)
  const hip=16.5-(ground?(lin?2.8:1.7)+(scale>1?3:0):0)*extension
  c.save()
  c.translate(x,y)
  c.scale(s.dx*scale,scale)
  c.translate(0,-hip)
  if(carry){
    c.save()
    c.translate(0,18)
    carry(c)
    c.restore()
  }
  c.drawImage(sixSheets[pilot],index%12*288,Math.floor(index/12)*288,288,288,
    -135*size,-143*size,288*size,288*size)
  if(s.count && s.age<6){
    const reach=hand?(lin?s.count%2?21.6:23:24.5):lin?24:24.8
    c.translate(reach,hand && lin?-2.6:-3.2)
    sixImpact(c,s.guarded?'#82d3ff':tone,s.age,s.count===6,hand && lin,reduced)
  }
  c.restore()
}

// A hip pivot per drawing keeps the fighter in place while the two feet
// alternate. Impact frames are driven by the same six beats as the damage.
const footwork = [0.5,0.49,0.53,0.41,0.51,0.43,0.55,0.39,0.42,0.51,0.425,0.49]
const poseH = [34,35,37,36,35,37,37,35,37,33,25,34]
const strikes = [3,5,7,8,3,10]
const chambers = [4,6,4,6,9]
function kickFrame(s) {
  if (!s.count) return s.frame<3?0:s.frame<6?1:2
  if (s.release) {
    const age=recoveryAge(s)
    return age<6?strikes[s.count-1]:age<14?1:11
  }
  return s.age<4.2?strikes[s.count-1]:chambers[s.count-1]
}

export function flyingKicks(c,s,pilot,tone,x,y,scale,reduced,carry) {
  const pose=kickFrame(s), finish=s.count===6
  const impact=s.count && s.age<5
  const u=1-ease(s.age/5)
  const contact=s.guarded?'#86d9ff':tone
  const height=poseH[pose]+(pilot==='lin'?0.5:0)
  c.save()
  c.translate(x,y)
  c.scale(s.dx*scale,scale)
  const offset=pose===10?-7:pose===1?-3:0
  const sprite=()=>fighterFrame(c,'flurry-'+pilot+pose,0,offset,height,footwork[pose])
  if (carry) carry(c)
  sprite()
  if (impact) {
    const h=s.count%2===0 && !finish?-25:-19
    glow(c,contact,30,h,finish?15:10,finish?12:9,u*.33)
    c.globalAlpha=u*.68
    c.save()
    c.translate(31,h)
    c.rotate((s.count%2===0?-1:1)*0.45)
    const size=(finish?10:6)*(1.24-u*.44)
    for(let i=0;i<(reduced?3:6);i++) {
      c.rotate(Math.PI/3)
      line(c,i%2?'#fffdea':contact,.7,size*.6,0,size,0)
    }
    c.restore()
  }
  c.restore()
}

// One airborne target per launch. The arena and both prologues read the
// same contact index, including a manual J / K change during hitstop.
const airAnchors=[.47,.35,.32,.42,.6,.34,.28,.3,.52,.4,.42,.44,.52,.51,.4,.4]
const airHeights=[34,33,35,34,34,36,34,36,34,33,34,33,35,39,35,35]
export function drawPursuit(c,s,pilot,tone,x,y,scale,reduced,carry) {
  if(s.handFlurry)return drawSix(c,s,pilot,tone,x,y,scale,reduced,carry)
  if(s.sequence && s.last==='k')return flyingKicks(c,s,pilot,tone,x,y,scale,reduced,carry)
  c.save()
  c.translate(x,y)
  c.scale(s.dx*scale,scale)
  const reset=s.release && recoveryAge(s)>9
  const contact=s.count && s.age<6
  const row=jacket(pilot)+(s.armed?4:0)
  if(reset) {
    if(carry)carry(c)
    fighterFrame(c,'flurry-'+pilot+11,0,0,34,.49)
  } else if(contact && s.last==='k') {
    if(carry)carry(c)
    const pose=s.count===1?3:s.count===2?5:10
    fighterFrame(c,'flurry-'+pilot+pose,0,pose===10?-6:0,poseH[pose],footwork[pose])
  } else {
    const pose=contact ? s.sequence || s.count>1 ? s.count : 3 : 0
    const i=row+pose
    fighterFrame(c,'aerial-strikes'+i,0,pose===2?5:pose===3?-2:0,airHeights[i],airAnchors[i])
  }
  if (contact && !reduced) {
    c.globalAlpha*=1-s.age/6
    const px=(s.ex-s.x)*s.dx/scale-6,py=(s.lift-s.enemyLift)/scale-20
    glow(c,tone,px,py,10,8,.46)
    for (let i=0;i<5;i++){
      const a=i*1.257+s.count
      line(c,i%2?tone:'#fff',.8,px+3*Math.cos(a),py+3*Math.sin(a),px+8*Math.cos(a),py+8*Math.sin(a))
    }
  }
  c.restore()
}

// Sprite heights are relative to the street. In the arena the entire
// choreography scales up, including the hands, centre of mass and dust.
const liftPose=[[37,.47],[32,.52],[41,.51],[51,.5],[51,.54],[45,.58],[34,.58],[42,.49]]
const turnPose={0:[42,.49],5:[32,.44],6:[32,.49],7:[42,.51]}
const falls={
  captain:[0,37,35,32,17],instructor:[8,35,34,31,15],
  scrapper:[0,34,23,32,16],baton:[4,36,22,36,18],
  wardenGuard:[8,37,22,35,16],shade:[12,35,24,34,16],
  anchor:[0,38,25,34,19],shen:[4,38,25,34,19],
  mist:[8,38,23,31,16],pilot:[12,40,25,34,17],staff:[16,40,26,34,18]
}
export function fallen(c,kind,pose,x,y,dx,angle,scale,flash) {
  const data=falls[kind]
  const officer=kind==='captain' || kind==='instructor'
  const atlas=officer?'officer-falls':scale===1?'toss-crew':'toss-rivals'
  const h=data[1+pose]
  c.save()
  c.translate(x,y)
  c.scale(scale*dx,scale)
  c.rotate(angle)
  if (kind==='captain' && pose===3)fighterFrame(c,'pier-captain11',0,h/2,h,.5,flash)
  else if (kind==='instructor' && pose>=2)fighterFrame(c,'instructor-recoil'+pose,0,h/2,h,.5,flash)
  else fighterFrame(c,atlas+(data[0]+pose),0,h/2,h,0.5,flash)
  c.restore()
}

function dust(c,s,tone) {
  const k=ease((s.frame-s.impact)/11)
  c.save()
  c.globalAlpha=.55*(1-k)
  c.translate((s.ex-s.px)*s.dx/s.scale,-1)
  glow(c,tone,0,-4,29,11,.32)
  c.save()
  c.scale(1,0.21)
  arc(c,0,0,12+24*k,0,Math.PI*2,.72,'#fffae0ac')
  c.restore()
  for (let j=0;j<11;j++) {
    const a=(j-5)*0.237
    const x=Math.sin(a)*(18+27*k)
    const y=-Math.cos(a)*(j%2?15:9)*(1-k*0.7)
    line(c,j%3?tone:'#fff7e1',.64,x*.8,y*.66,x,y)
  }
  c.restore()
}

// Hip pivot and wrist coordinates in each view of the turn. The opponent's
// leading wrist is drawn at the same point, even at the two end-on views.
const spins=[
  [.54,15,-26],[.59,12,-26],[.64,8,-26],[.52,0,-26],
  [.45,-10,-26],[.46,-13,-26],[.48,-16,-26],[.46,-13,-26],
  [.43,-9,-25],[.51,0,-26],[.52,10,-26],[.53,14,-26]
]
const spunRows={instructor:4,wardenGuard:0,shade:4,mist:8,staff:12}

function drawSwing(c,s,kind,ground,carry) {
  const i=s.view
  const [pivot,wristX,y]=spins[i]
  const near=i>6
  const face=i>3 && i<9 ? -1 : 1
  const across=i%6===0, deep=i%6===3
  const target=()=>{
    c.save()
    // A little parallax through the two end-on poses keeps the orbit moving
    // while the wrists pass behind Lin's shoulders.
    const x=deep?(s.ex-s.px)*s.dx/s.scale*.74:wristX
    c.translate(x,deep && !near?y-3:y)
    c.scale(face,1)
    if (across) {
      const row=falls[kind]
      const key=(kind==='instructor'?'officer-falls':s.scale===1?'toss-crew':'toss-rivals')+(row[0]+s.victim)
      const h=row[1+s.victim]
      fighterFrame(c,key,0,h*(s.victim===0 ? .65 : .4),h,.12)
    } else {
      const view=near?(deep?3:2):(deep?1:0)
      const height=deep ? (near?24:28) : (Math.abs(wristX)>11?29:26)
      const gripY=near ? (deep ? .1 : .24) : .78
      fighterFrame(c,(kind==='instructor'?'officer-falls':'spin-rivals')+(spunRows[kind]+view),0,height*(1-gripY),height,deep ? .5 : .16)
    }
    c.restore()
  }
  c.save()
  c.translate(s.px,ground)
  c.scale(s.dx*s.scale,s.scale)
  if (!near) target()
  if (carry && !deep) {
    c.save()
    c.scale(face,1)
    carry(c)
    c.restore()
  }
  fighterFrame(c,'spin-lin'+i,0,0,42,pivot)
  if (near) target()
  c.restore()
}

export function drawThrow(c,s,kind,ground,tone,flash,reduced,carry) {
  const {lin,pose,px,ex,dx,angle,scale,height,victim,frame}=s
  if (lin && frame<=s.release && pose===1) return drawSwing(c,s,kind,ground,carry)
  const [h,anchor]=(lin?turnPose:liftPose)[pose]
  const victimY=ground-Math.max(height,victim===3?falls[kind][4]*scale/2:0)
  const flip=lin && victim===1 ? -1 : 1
  const enemy=()=>fallen(c,kind,victim,ex,victimY,flip*dx,flip*angle,scale,flash)
  // Move the opponent from behind the gripping arms to the foreground
  // as the body clears the shoulders.
  const inFront=frame>=(lin?s.release:19)
  if (!inFront) enemy()
  c.save()
  c.translate(px,ground)
  c.scale(dx*scale,scale)
  if (carry) {
    c.save()
    if (pose>=4) c.scale(-1,1)
    carry(c)
    c.restore()
  }
  const key=(lin?'toss-lin':'toss-lu')+pose
  fighterFrame(c,key,0,0,h,anchor)
  if (frame<5) glow(c,tone,18,-23,12,11,0.42*(1-frame/5))
  c.restore()
  if (inFront) enemy()
  if (!reduced && frame>=s.impact) {
    c.save()
    c.translate(px,ground)
    c.scale(dx*scale,scale)
    dust(c,s,tone)
    c.restore()
  }
}

// Match the eyes/visor of each supine pose to a common contact point.
// [row, airborne h, resting h, head pivot, recoiling h, head pivot, face height].
const onBack={
  captain:[1,35,17.5,.86,22,.84,13.7],
  scrapper:[0,30,15.8,.744,18.1,.751,12.3],baton:[3,34,18.5,.845,21.7,.826,14.2],
  anchor:[0,35,17.5,.842,22,.833,14.4],shen:[3,35,17.5,.838,22,.837,14.2],
  pilot:[6,31,16.1,.857,21.8,.84,13.1]
}
const vaultFrames=[[31,.50],[36,.58],[29,.36],[31,.53],[31,.56],[27,.53],[32,.5],[33,.51]]
const mountFrames=[[34,.53],[33,.5],[32,.433],[34,.53],[32,.5],[32,.43],[36,.53],[31,.421]]
const reverseFrames=[[34,.52],[33,.50],[33,.406],[34,.52]]

function mountedPose(frame,count,age) {
  if (count===1) return [false,frame<28?0:1]
  if (count===10) return [false,age<6?7:3]
  // Pairs alternate foreground and far arms. The knees remain planted.
  const near=count%2===1
  if (age<1.7) return [near,near?2:count%4?2:5]
  if (count===9) return [false,age<4?3:age<9?6:4]
  return [!near,age<2.9?3:1]
}

function chainSpark(c,x,y,age,strong,reduced) {
  const u=ease(age/(strong?6:3.5))
  if (u>=1) return
  c.save()
  c.translate(x,y)
  c.globalAlpha=.85*(1-u)
  glow(c,'#ffbd58',0,0,strong?9:5,strong?7:4,.63)
  const n=reduced?3:strong?8:5
  for (let i=0;i<n;i++) {
    const a=i*2.39
    const r=(strong?8:4)*(1+u*.88)
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.83
    line(c,i%2?'#ffbf64':'#fff4ce',strong ? .9 :.63,dx*.5,dy*.5,dx,dy)
  }
  c.restore()
}

function drawChainPunch(c,s,kind,ground,stand,carry,reduced) {
  const {frame:f,count,dx,scale,fall}=s
  const age=count?f-chainBeats[count-1]:0
  if (!count) stand()
  c.save()
  c.translate(s.ex,ground)
  c.scale(dx*scale,scale)
  const x=(s.px-s.ex)*dx/scale
  const data=onBack[kind]
  const sheet=kind==='captain'?'officer-falls':scale===1?'torrent-crew':'torrent-rivals'
  const recoil=count>=2 && count<10 && age>=1.7 && age<3.4 && count%3===2
  if (count && fall<.84) {
    c.save()
    c.translate(0,-6*(1-fall)-8*Math.sin(Math.PI*fall))
    c.rotate(-.55+fall*.81)
    fighterFrame(c,sheet+data[0],0,0,data[1])
    c.restore()
  } else if (count) {
    // A hit moves the shoulders and lifts one knee without sliding the
    // fallen opponent away from his attacker's centre line.
    c.save()
    if (s.target && !s.target.hp) c.globalAlpha=1-ease((f-81)/14)
    const j=recoil?4:2
    const bump=count>1 && age<2 ? .55*(1-age/2):0
    fighterFrame(c,sheet+(data[0]+(recoil?2:1)),14+bump,0,data[j],data[j+1])
    c.restore()
  }
  c.save()
  c.translate(x,-s.lift/scale)
  const riding=!s.blocked && f>=25 && f<81
  if (riding) {
    const [near,pose]=mountedPose(f,count,age)
    const [h,pivot]=(near?reverseFrames:mountFrames)[pose]
    const extending=pose===2 || pose===5 || pose===7
    // The far knee sits behind the rib cage. The near knee and punching
    // hand stay in front, leaving the opponent's head visible.
    c.translate(0,-5.4)
    // Keep the sheathed blade on the belt, clear of the floor as his torso twists.
    if (carry) carry(c)
    // Pitch the shoulders into the strike. A visor sits higher than a jaw.
    c.rotate(extending?(7.4-data[6])/17:-.095)
    c.beginPath()
    c.moveTo(-34,-47);c.lineTo(33,-47);c.lineTo(33,10);c.lineTo(12,10)
    c.lineTo(10,-7);c.lineTo(2,-9);c.lineTo(-2,10);c.lineTo(-34,10)
    c.closePath()
    c.clip()
    fighterFrame(c,(near?'torrent-cross':'torrent-lu')+pose,0,0,h,pivot)
  } else {
    const pose=f<3?0:f<8?1:f<13?2:s.blocked?f<20?3:0:
      f<17?3:f<22?4:f<25?5:f<85?6:f<92?7:0
    const [h,pivot]=vaultFrames[pose]
    if (carry) carry(c)
    fighterFrame(c,'torrent-kick'+pose,0,0,h,pivot)
  }
  c.restore()
  if (count) chainSpark(c,count===1?-6:14,count===1?-28:-data[6],age,count===1 || count===10,reduced)
  if (!reduced && f>=19 && f<31 && !s.blocked) {
    const k=(f-19)/12
    c.globalAlpha=.5*(1-k)
    for (const side of [-1,1]) for (let i=0;i<4;i++)
      line(c,'#ffd49a',.85,side*(16+14*k),-2-i*k,side*(18+18*k),-2-3*i*k)
  }
  c.restore()
}

// The palm is the pivot of the three inverted poses. In the two stamp
// poses it is the underside of the boots, not the hair or the fingertips.
const swallowPoses=[
  [28,.54],[31,.52],[28,.61],[39,.56],
  [32,.16],[31,.50],[30,.50],[39,.54],
  [43,.53],[39,.52],[35,.49],[30,.5],
  [30,.49],[42,.5],[33,.52],[33,.51]
]
// Bent, launched, horizontal, landed. Align all four opponents by chest.
const swallowVictims={
  instructor: [8,35,.54,35,.49,42,.51,15,.45],
  wardenGuard:[0,30,.57,38,.51,18,.38,24,.45],
  shade:      [4,30,.55,38,.54,21,.39,25,.45],
  mist:       [0,30,.57,38,.50,19,.40,27,.47],
  staff:      [4,31,.55,40,.54,18,.39,29,.43]
}

function stamped(c,frame,reduced) {
  const f=frame-79
  if (f<0 || f>20) return
  const u=f/20
  c.save()
  for (const side of [-1,1]) {
    c.globalAlpha=.7*(1-u)
    line(c,'#cfe5ed',.85,side*8,-.5,side*26,-1.5)
    if (reduced) continue
    for (let i=0;i<9;i++) {
      const x=side*(13+i*1.6+u*(12+i*1.7))
      const y=-1-(1-u)*(3+i%4*2)-Math.sin(Math.PI*u)*(6+i%5*2)
      c.fillStyle=['#f6cf80','#a3bacc','#567995'][i%3]
      c.save()
      c.translate(x,y)
      c.rotate(side*(.8*i+4*u))
      c.beginPath()
      c.moveTo(-1.3,0)
      c.lineTo(.8,-.6)
      c.lineTo(.6,.6)
      c.closePath()
      c.fill()
      c.restore()
      c.fillStyle='#b1cfdf'
      c.globalAlpha=.2*(1-u)
      c.beginPath()
      c.ellipse(x,-2-i%3,2+u*6,1+2*u,0,0,Math.PI*2)
      c.fill()
      c.globalAlpha=.84*(1-u)
    }
  }
  c.restore()
}

function drawSwallow(c,s,kind,ground,stand,carry,reduced) {
  const {frame:f,pose:i,dx,scale,count}=s
  if (s.blocked || f<5) stand()
  c.save()
  c.translate(s.ex,ground)
  c.scale(dx*scale,scale)
  const data=swallowVictims[kind]
  if (!s.blocked && f>=5) {
    const which=f<32?0:f<54?1:f<79?2:3
    const height=data[1+which*2],pivot=data[2+which*2]
    const sprite=(kind==='instructor'?'officer-falls':scale===1?'swallow-crew':'swallow-rivals')+(data[0]+which)
    c.save()
    if (s.target && !s.target.hp) c.globalAlpha=1-ease((f-92)/15)
    c.translate(0,-s.enemyLift/scale-height*.5)
    if (which===1) c.rotate(.18*(1-ease((f-32)/8))-.67*ease((f-46)/8))
    if (which===3) c.rotate(-.12*Math.sin(Math.PI*ease((f-79)/10)))
    fighterFrame(c,sprite,0,height*.5,height,pivot)
    c.restore()
  }
  c.save()
  const x=(s.px-s.ex)*dx/scale
  c.translate(x,-s.lift/scale)
  if (carry) {
    c.save()
    if (i>=5) c.scale(-1,1)
    if (i===2 || i===3 || i===4) {
      c.translate(i===2?-6:i===3?-3:13,i===2?-16:i===3?-24:-15)
      c.rotate(i===2?1.4:i===3?Math.PI:-1.3)
      c.translate(0,18)
    } else if (i>=12 && i<=14) {
      c.translate(-1,i===13?-23:-13)
      c.rotate(-.66)
      c.translate(0,18)
    } else if (i===0 || i===6) c.translate(0,5)
    carry(c)
    c.restore()
  }
  const [h,pivot]=swallowPoses[i]
  fighterFrame(c,i<8?'swallow-vault'+i:'swallow-strike'+(i-8),0,i===14?3:0,h,pivot)
  c.restore()
  if (count) {
    const age=f-s.beats[count-1]
    const y=count<=2?-s.enemyLift/scale-27:count===3?-s.lift/scale:-3
    chainSpark(c,count<=2?-2:0,y,age,count===1 || count===3,reduced)
  }
  stamped(c,f,reduced)
  c.restore()
}

export function drawSignature(c,s,kind,ground,stand,carry,reduced) {
  const draw=s.lin?drawSwallow:drawChainPunch
  draw(c,s,kind,ground,stand,carry,reduced)
}

// The versus cast can also be thrown by either hero. Reuse the original
// shoulder, wrist and boot pivots when composing new target pairings.
export { liftPose, turnPose, spins, mountedPose, vaultFrames, mountFrames, reverseFrames, swallowPoses }
