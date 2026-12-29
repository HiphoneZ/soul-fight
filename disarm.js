import { play } from './audio.js'
import { glow, line, rect } from './render.js'
import { fighterFrame, piece } from './solo-art.js'
import { shipBlade, bladeBevel } from './shipblade.js'
import { fallen } from './martial-art.js'

const clamp = n => Math.max(0, Math.min(1,n))
function smooth(n) {
  const t=clamp(n)
  return t*t*(3-2*t)
}
const arc = u => 4*u*(1-u)

// Tie each impact to its action. The next wave starts after the final pose.
const dock = [
  [.28,'rush'],[.55,'swing'],[.85,'armorPing',2.5],[1.04,'crawl'],
  [1.31,'crawl'],[1.55,'metalDoor',1.2],[2.24,'intake'],[3.06,'swing'],
  [3.36,'boot',4],[3.52,'blade'],[3.97,'stomp',2],[4.13,'armorPing'],[4.48,'punch',1]
]
const cell = [
  [.24,'rush'],[.52,'slash'],[.84,'ice'],[1.49,'swing'],[1.75,'fist'],
  [1.93,'blade'],[2.32,'armorPing',2],[2.78,'swing'],[2.88,'blade'],
  [3.07,'rush'],[3.42,'punch',3],[3.85,'stomp'],[4.01,'parry'],[4.31,'slash']
]
export function beginDisarm(g) {
  return {kind:'blade', at:g.time, start:g.camera, cue:0, duration:g.brawl.lin?4.8:5}
}

export function disarmStep(g, scene, age) {
  const done=age+1e-8>=scene.duration
  g.camera=scene.start+(g.room.x0-scene.start)*(done?1:smooth(age/.5))
  if (done) {
    g.shake=0
    return true
  }
  const cues=g.brawl.lin?cell:dock
  while (scene.cue<cues.length && age>=cues[scene.cue][0]) {
    const [,sound,shake]=cues[scene.cue++]
    play(sound)
    if (shake) g.shake=shake
  }
  return false
}

// Each drawing has its own bounds and floor anchor. Paired drawings keep
// the blade, wrists and opposing hands in contact under camera movement.
const lu=[
  [102,62,374,276,40],[654,2,256,335,51],[1104,5,295,331,49],
  [35,344,449,332,48],[509,389,504,284,40],[1045,381,469,291,41],
  [33,699,466,319,43],[598,682,310,337,54],[1070,738,409,279,37]
]
const lin=[
  [114,111,288,212,30],[498,58,507,262,35],[1040,41,464,283,40],
  [45,358,447,312,42],[512,354,500,314,43],[1037,345,491,324,46],
  [44,683,421,327,62],[548,689,465,253,31],[1073,733,418,271,35]
]
function pose(c,g,i,x,y=0) {
  const [sx,sy,w,h,height]=(g.brawl.lin?lin:lu)[i]
  const width=height*w/h
  c.drawImage(g.image.extras.disarm,sx,sy,w,h,x-width/2,y-height,width,height)
}

// Atlas coordinates. Cut the painted short prop out of each pose and
// place the very same guard, full-length edge and ring used in play.
// During the catch, the near fingers have to pass in front of the steel.
const dockHands={
  0:{guard:[363,155],angle:.355,cut:[365,134,472,161,476,211,371,201,352,173]},
  1:{guard:[753,25],angle:-.03,cut:[750,0,884,0,884,45,752,39]},
  3:{guard:[257,432],angle:-2.28,cut:[191,342,234,342,276,432,245,446,235,422,227,418,214,397],
    fingers:[205,387,212,375,228,377,236,394,233,413,215,424,203,409]},
  4:{guard:[747,445],angle:-2.35,cut:[679,387,722,382,757,439,744,460,730,453,699,424],
    fingers:[697,426,702,419,721,426,733,438,738,455,732,467,711,462]},
  5:{guard:[1241,542],angle:.31,cut:[1245,526,1338,549,1322,577,1267,572,1231,553]},
  7:{guard:[787,707],angle:-.065,cut:[781,681,909,680,904,725,781,717]},
  8:{guard:[1361,925],angle:.375,cut:[1362,908,1478,971,1476,1000,1390,991,1348,937]}
}

function dockMount(i,x,y=0,turn=0){
  const [sx,sy,w,h,height]=lu[i]
  const {guard,angle}=dockHands[i],k=height/h
  const gx=x+(guard[0]-sx-w/2)*k,gy=y+(guard[1]-sy-h)*k
  // Rotate the raised blade about the knuckles. A fixed guard would
  // swing the entire handle clear of the hands on the way down.
  const dir=angle+turn
  return [gx+4*(Math.cos(dir)-Math.cos(angle)),gy+4*(Math.sin(dir)-Math.sin(angle)),dir]
}

function dockPose(c,g,i,x,y=0,turn=0){
  const [sx,sy,w,h,height]=lu[i],k=height/h
  const hand=dockHands[i],[gx,gy,angle]=dockMount(i,x,y,turn)
  const render=(shape,exclude)=>{
    c.save()
    c.translate(x-w*k/2,y-height)
    c.scale(k,k)
    c.beginPath()
    if(exclude)c.rect(0,0,w,h)
    for(let n=0;n<shape.length;n+=2){
      const px=shape[n]-sx,py=shape[n+1]-sy
      if(!n)c.moveTo(px,py)
      else c.lineTo(px,py)
    }
    c.closePath()
    // The pommel on the salute pose sits just below the real hilt.
    if(i===7)c.rect(735,701,19,25)
    c.clip('evenodd')
    c.drawImage(g.image.extras.disarm,sx,sy,w,h,0,0,w,h)
    c.restore()
  }
  shipBlade(c,gx,gy,angle,'grip')
  render(hand.cut,true)
  // The bright bevel is +Y in the weapon's local frame. A leftward
  // overhead cut turns counterclockwise, so its leading side is -Y.
  c.save()
  c.translate(gx,gy)
  c.rotate(angle)
  if(i<5)c.scale(1,-1)
  shipBlade(c,0,0,0,'edge')
  c.restore()
  if(hand.fingers)render(hand.fingers,false)
}

function grit(c,x,u,color) {
  if (u<=0 || u>=1) return
  c.save()
  c.globalAlpha=1-u
  for(let i=0;i<13;i++){
    const dx=(i%2?-1:1)*(3+i*1.8)
    rect(c,color,x+dx*u,-(2+i%4*2)*arc(u),1+i%3,1)
  }
  c.restore()
}
function impact(c,x,y,time,tone,low) {
  const u=clamp(time/.18)
  if (u===0 || u===1) return
  glow(c,tone,x,y,19,18,(low?.23:.9)*(1-u))
  if (low) return
  for(let i=0;i<9;i++){
    const a=i*2.4, d=(7+i%3*5)*u
    const dx=Math.cos(a),dy=Math.sin(a)
    line(c,tone,1.15-u,x+dx*d,y+dy*d,x+dx*(d+6),y+dy*(d+6))
  }
}
function looseBlade(c,x,y,rotation,long) {
  c.save()
  c.translate(x,y)
  c.rotate(rotation)
  if (long) shipBlade(c,-9,0,0)
  else piece(c,'sidearms1',0,0,25,4.2)
  c.restore()
}
function tumble(c,kind,t,start,x,dx) {
  const u=clamp((t-start)/.54)
  const rest=clamp((t-start-.54)/.42)
  c.save()
  c.globalAlpha=1-rest
  fallen(c,kind,u<.94?2:3,x+dx*(75*u+12*rest),-11-35*arc(u),dx,
    u<.94?(u-.5)*1.8:0,1,false)
  c.restore()
}

// At the change of grip, keep the full silhouette on both sides of
// the cut. Interpolate the direction of the tip, accounting for its rise.
function turnBlade(t,pose){
  const first=dockHands[4].angle+bladeBevel
  const last=dockHands[5].angle-bladeBevel
  const heading=first+(last-first)*smooth((t-3.005)/.345)
  return heading+(pose===4?-bladeBevel:bladeBevel)-dockHands[pose].angle
}

function dockAction(c,g,t,low) {
  // The left boot meets this deck stop at the end of the second slide.
  rect(c,'#101923',-52,-5,10,7)
  rect(c,'#9d8060',-52,-5,10,1.7)
  rect(c,'#fbc372',-45,-4,2,4)
  if(t<.85){
    const u=clamp((t-.29)/.56)
    const x=t<.29 ? 177-60*t/.29 : 117-87*u
    const leap=u>0 ? 45*arc(u) : Math.abs(Math.sin(t*24))*2
    const cut=smooth((t-.55)/.30)
    dockPose(c,g,t<.29?0:1,x-3.3*cut,-leap,-2.25*cut)
    if(t<.55)fighterFrame(c,'lu0',0,0,43,.51)
    else pose(c,g,2,-3*smooth((t-.55)/.3))
    if(!low && t>.62)glow(c,'#ff8e31',x-12,-leap-45,23,19,(t-.62)*2.9)
  } else if(t<3.12) {
    const slide=10*smooth((t-.94)/.26)+13*smooth((t-1.24)/.31)
    const force=low?0:Math.sin(t*28)*.48
    const x=16-slide+force
    dockPose(c,g,t<1.2?3:4,x,0,turnBlade(t,4))
    if (t>1.2&&!low) glow(c,'#ffbf67',x-6,-34,7,3,.3+.13*Math.sin(t*18))
    grit(c,-21,(t-1.01)/.39,'#ffdeb3')
    grit(c,-42,(t-1.43)/.44,'#ffd4a6')
    impact(c,11,-39,t-.85,'#ffe4a7',low)
    if(t>1.65) {
      const u=clamp((t-1.65)/1.25)
      rect(c,'#b5eaff',x-10,-29+u*u*8,.8,1.5)
    }
  } else if(t<3.36) {
    const take=smooth((t-3.12)/.24)
    dockPose(c,g,5,-5+take*7,0,turnBlade(t,5))
  } else {
    if(t<3.48)pose(c,g,6,5)
    else {
      tumble(c,'scrapper',t,3.48,21,1)
      if(t<3.79)fighterFrame(c,'lu4',-11+13*smooth((t-3.48)/.31),-1,38,.34)
      else if(t<4.12)pose(c,g,2,2)
      else if(t<4.46)dockPose(c,g,7,3,0,.4*smooth((t-4.30)/.16))
      else dockPose(c,g,8,1)
    }
    if(t<4.12){
      const u=clamp((t-3.36)/.76)
      // Rotate around the balance point, not the hilt. Both ends of
      // the flight share the exact guard socket with the held pose.
      const [ax,ay,a]=dockMount(5,2),[bx,by,b]=dockMount(7,3)
      const cx=ax+9*Math.cos(a),cy=ay+9*Math.sin(a)
      const dx=bx+9*Math.cos(b)-cx,dy=by+9*Math.sin(b)-cy
      looseBlade(c,cx+dx*u,cy+dy*u-51*arc(u),a+(b-a-Math.PI*4)*u,true)
    }
    impact(c,16,-27,t-3.36,'#ffba46',low)
    impact(c,10,-47,t-4.12,'#ffe3a0',low)
    grit(c,5,(t-4.46)/.32,'#e7bf87')
  }
}

function iceAction(c,g,t,low) {
  if(t<.63){
    const u=smooth((t-.16)/.47)
    pose(c,g,0,163-126*u,-3*arc(u))
    fighterFrame(c,t<.45?'lin0':'lin5',-6*smooth((t-.45)/.18),0,t<.45?42:30,.51)
    if(!low)glow(c,'#69e7ff',156-u*128,-14,44,17,.45*(1-u))
  } else if(t<1.43) {
    pose(c,g,1,9-7*smooth((t-.63)/.48))
    grit(c,-12,(t-.83)/.45,'#91efff')
  } else if(t<1.76) {
    pose(c,g,2,9+5*smooth((t-1.43)/.33))
  } else if(t<2.23) {
    const u=clamp((t-1.76)/.47)
    // Detach the falling dagger from the pose before drawing its toss.
    c.save()
    c.beginPath()
    c.rect(-30,-65,95,76)
    c.rect(10.9,-14.1,6.3,15)
    c.clip('evenodd')
    pose(c,g,3,14)
    c.restore()
    looseBlade(c,14+u*2,-12-18*u-14*arc(u),1.6-u*2.46,false)
  } else if(t<2.82) {
    pose(c,g,4,14+(low?0:.4*Math.sin(t*30)))
    impact(c,10,-33,t-2.32,'#95fcff',low)
  } else {
    if(t<3.09){
      c.save()
      c.beginPath()
      c.rect(-35,-60,100,66)
      c.rect(25,-47,23,10)
      c.clip('evenodd')
      pose(c,g,5,12)
      c.restore()
    } else if(t<3.43){
      const u=clamp((t-3.09)/.34)
      pose(c,g,6,10+12*u,-3*arc(u))
    } else {
      tumble(c,'shade',t,3.43,6,-1)
      if(t<3.98){
        const u=clamp((t-3.43)/.55)
        pose(c,g,7,30+14*u,-8-14*(1-u)-17*arc(u))
      } else {
        pose(c,g,8,44-3*smooth((t-3.98)/.3))
      }
    }
    if(t<3.98){
      const u=clamp((t-2.82)/1.16)
      looseBlade(c,27+33*u,-39+29*u-65*arc(u),-.2+Math.PI*4*u,false)
    }
    impact(c,8,-27,t-3.42,'#a0faff',low)
    grit(c,42,(t-3.98)/.4,'#c8f3ff')
  }
  if(t>.81 && t<4.74){
    const u=(t-.81)/3.93
    for(let i=0;i<3;i++){
      const x=-11-18*u+Math.sin(t*4+i)*3, y=-25-12*Math.sin(Math.PI*u)+u*24-i*1.3
      c.beginPath()
      c.moveTo(x,y)
      c.quadraticCurveTo(x+3,y+Math.cos(t*4+i)*2,x+6+i,y-1)
      c.strokeStyle='#c3e7ffd4'
      c.lineWidth=.28
      c.stroke()
    }
  }
}

export function drawDisarm(c,g,age,low) {
  const {p,brawl:b}=g
  const dark=clamp(Math.min(age*3,(b.sequence.duration-age)*3))
  c.save()
  c.translate(p.x,p.y)
  c.fillStyle='rgba(6,11,27,'+dark*.48+')'
  c.fillRect(-520,-300,1040,360)
  // Step back into the dodge to leave room for the shoulder vault.
  if(b.lin)c.translate(-41*smooth((age-.25)/1.42),0)
  const x=b.lin?44*smooth((age-3.08)/.9):-23*smooth((age-.91)/.67)+23*smooth((age-3.23)/.62)
  c.fillStyle='#060c1b99'
  c.beginPath();c.ellipse(x,-1,18,2.25,0,0,Math.PI*2);c.fill()
  if(b.lin) iceAction(c,g,age,low)
  else dockAction(c,g,age,low)
  c.restore()
}

// These inserts are screen-space, so the hands and expressions remain visible
// while the feet, blades, rotation and landing continue on the stage below.
const details=[
  [1.70,2.30,0],[2.30,3.05,1],[.90,1.50,2],[1.75,2.35,3]
]
export function disarmInsert(c,g,reduced) {
  const {brawl:b}=g
  const t=g.time-b.sequence.at
  const first=b.lin?2:0
  for(let i=first;i<first+2;i++){
    const [start,end,row]=details[i]
    if(t<start || t>=end) continue
    const u=(t-start)/(end-start)
    const reveal=reduced?1:Math.min(smooth(u*6),smooth((1-u)*6))
    const x=256-224*reveal,w=448*reveal
    const edge=b.lin?'#a6fcff':'#ffcf73'
    c.save()
    c.beginPath()
    c.moveTo(x+12,44);c.lineTo(x+w+12,44);c.lineTo(x+w-12,118);c.lineTo(x-12,118)
    c.closePath()
    c.clip()
    c.drawImage(g.image.extras.disarmInsets,0,row*256+4,1536,248,18+(reduced?0:(.5-u)*12),43,476,77)
    c.restore()
    line(c,edge,1.5,x+12,44,x+w+12,44)
    line(c,edge,1.5,x-12,118,x+w-12,118)
  }
}
