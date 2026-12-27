import { runFighter } from './footwork.js'
import { footCycle } from './stride.js'
import { glow, line, ramp, rect } from './render.js'
import { bounded, smooth, stepRate } from './chase.js'
import { label, oval, polygon, shade, sprite, truck, enemyCar } from './chase-rig.js'

const commands=['j','k','l']
const moves={j:'展臂滑翔',k:'腾身前翻',l:'凌空换手'}
const ease=x=>smooth(bounded(x,0,1))
const lerp=(a,b,u)=>a+(b-a)*u
const wrap=(x,n)=>x-Math.floor(x/n)*n
const duration=s=>Math.round(s*stepRate)
const slipSteps=duration(.29)
const span=372
const launchAngle=-.91
const ropes=[
  {y:22,length:132},{y:29,length:146},{y:18,length:124},
  {y:26,length:141},{y:19,length:131},{y:27,length:146}
]

// Two shuffled triplets guarantee every move and prevent adjacent repeats.
// The road, ammunition, points and AI do not depend on this random draw.
export class Crossing {
  constructor(sound) {
    this.sound=sound
    this.inputs=[]
    while (this.inputs.length<ropes.length) {
      const bag=[...commands]
      while (bag.length) {
        const choices=bag.filter(k=>k!==this.inputs.at(-1))
        const k=choices[Math.floor(Math.random()*choices.length)]
        this.inputs.push(k)
        bag.splice(bag.indexOf(k),1)
      }
    }
    this.index=this.hits=this.age=this.time=this.wrong=0
    this.mode='wait'
    this.rescue=false
  }
  get done() { return this.index===ropes.length }
  get key() { return this.inputs[this.index] }
  get window() { return duration(this.index?1.55:2.1) }
  get left() { return Math.max(0,1-this.age/this.window) }
  get reach() { return ropes[this.index].length+(this.rescue?31:0) }
  get endAngle() { return this.rescue ? .64:this.key==='k'?1.01:.86 }
  get swingSteps() { return duration(this.rescue?1.03:.86) }
  get airSteps() { return duration(this.rescue ? .84:this.key==='j'?1.12:.94) }
  get waitingAngle() { return launchAngle+.52*(1-this.left) }
  get angle() {
    if (this.mode==='wait') return this.waitingAngle
    if (this.mode==='slip') return this.from
    if (this.mode==='air') return this.endAngle
    // Speed peaks at the bottom of the arc. Release before the apex.
    const u=this.age/this.swingSteps
    const t=(Math.sin((u-.5)*1.96)/Math.sin(.98)+1)*.5
    return lerp(this.from,this.endAngle,t)
  }
  takeOff(rescue) {
    this.from=this.waitingAngle
    this.age=0
    this.wrong=0
    this.rescue=rescue
    this.mode=rescue?'slip':'swing'
    if (!rescue) this.hits++
    this.sound(rescue?'cable':'vineCatch')
  }
  tick(press) {
    this.time++
    if (this.wrong) this.wrong--
    if (this.mode==='wait') {
      const tapped=commands.filter(k=>press.has(k))
      if (tapped.length===1 && tapped[0]===this.key) {
        this.takeOff(false)
        return
      }
      if (tapped.length) this.wrong=duration(.22)
      if (++this.age>=this.window) this.takeOff(true)
      return
    }
    this.age++
    if (this.mode==='slip' && this.age>=slipSteps) {
      this.mode='swing'
      this.age=0
      this.sound('vineCatch')
    } else if (this.mode==='swing' && this.age>=this.swingSteps) {
      this.mode='air'
      this.age=0
      this.sound('gorgeWind')
    } else if (this.mode==='air' && this.age>=this.airSteps) {
      this.lastRelease={angle:this.endAngle,step:this.time,duration:this.airSteps}
      this.index++
      this.age=0
      this.rescue=false
      this.mode='wait'
      this.sound(this.done?'stomp':'vineCatch')
    }
  }
}

export function panorama(c,a,progress,t) {
  const width=337*a.gorge.width/a.gorge.height
  c.drawImage(a.gorge,-(width-512)*progress,-18,width,337)
  for (let i=0;i<9;i++) {
    const x=wrap(i*149-t*(8+i%4)-progress*368,570)-25
    const y=71+Math.sin(t*1.2+i)*6+(i*19)%35
    const wing=2.7*Math.sin(t*4+i)
    line(c,'#202f46a8',.8,x-4,y+wing,x,y,x+4,y+wing)
  }
  // Water trails and fine spray occupy the depth plane behind the vines.
  for (let j=0;j<38;j++) {
    const x=wrap(141*j+t*8-248*progress,528)-8
    const y=240+wrap(t*37+33.2*j,51)
    rect(c,'#ddf8ff65',x,y,1.3+j%5,.64)
  }
}

function leaves(c,offset,t,low) {
  const n=low?8:23
  for (let i=0;i<n;i++) {
    const x=wrap(i*118.37-t*(17+i%5)-offset*(.3+.2*(i%4)),565)-30
    const y=wrap(100+i*77+t*(8+i%4),323)-16
    const dy=2*Math.cos(t*3+i)
    polygon(c,i%4?'#647e2ac2':'#ffe281',x-3,y-dy,x,y-1,x+3,y+dy,x,y+1)
  }
}

function vine(c,ax,ay,tx,ty,tail=0) {
  const phi=Math.atan2(ty-ay,tx-ax)-Math.PI/2
  const length=Math.hypot(tx-ax,ty-ay)
  c.save()
  c.translate(ax,ay)
  c.rotate(phi)
  line(c,'#242315',4.2,0,0,0,length)
  line(c,'#708234',2.6,-.22,0,-.22,length)
  line(c,'#ffd677',.65,-1.18,0,-1.18,length)
  for (let y=4;y<length-8;y+=9) {
    line(c,'#76532b',1.25,-1.6,y,1.6,y+3)
    line(c,'#d99435',.64,-1.3,y+1,1.4,y+4)
  }
  for (let i=0;i<4;i++) {
    const y=9+i*21
    if (y>length-18) break
    const dx=i%2?-1:1
    polygon(c,'#153f2b',0,y,dx*5,y-2,dx*11,y+5,dx*6,y+5,0,y+2)
    line(c,'#b0c742',.87,0,y,dx*5,y,dx*10,y+4)
  }
  if (tail>0) {
    line(c,'#2b2c17',3,0,length,1.4,length+tail*.63,0,length+tail)
    line(c,'#d9aa4d',1,0,length,1.4,length+tail*.63,0,length+tail)
    oval(c,'#574124',0,length+tail,3,2.6)
    line(c,'#d99a32',1.2,-2,length+tail-1,2,length+tail)
  }
  oval(c,'#493220',0,length,3.7,3.5)
  line(c,'#edbc64',1,-3,length-1,3,length+1)
  c.restore()
}

const grip=[
  [.89,.068,53],[.84,.06,50],[.592,.055,52],[.16,.088,43],
  [.95,.05,49],[.945,.054,53],[.88,.048,51],[.295,.05,51]
]
function suspended(c,a,frame,x,y,size=1) {
  const [fx,fy,h]=grip[frame]
  const key='swing'+frame
  const {region}=a[key]
  const w=h*size*region[2]/region[3]
  if (frame<4) line(c,'#614022',2.8,x-3,y+1,x,y-1,x+3,y+1)
  sprite(c,a,key,x+(.5-fx)*w,y+(1-fy)*h*size,h*size)
}
const airHeights=[42,42,28,50,23,33,36,43]
function airborneLu(c,a,pose,x,y,scale=1) {
  const h=airHeights[pose]*scale
  sprite(c,a,'soar'+pose,x,y+h*.5,h)
}
function sprint(c,x,y,h,distance) {
  const scale=h/360
  c.save()
  c.translate(x,y)
  runFighter(c,'lu',distance/(scale*footCycle),false,scale,true)
  c.restore()
}

function gripPoint(i,angle,length) {
  return {x:i*span+Math.sin(angle)*length,y:ropes[i].y+Math.cos(angle)*length}
}

// Both vehicles are under the mountain. Only air, water and cliff
// silhouettes move below the vines until the exit comes into view.
function valleyMist(c,a,scroll,t) {
  for(let i=0;i<3;i++) {
    const x=wrap(i*449-scroll*.64,1347)-246 // parallax
    if(x< -208 || x>728) continue
    // The valley floor is well below the route. Use the treetops of
    // the mountainside, with neither a walkable lip nor a bridge in sight.
    c.save()
    c.globalAlpha=.75
    c.drawImage(a.gallery,0,0,2172,375,x-205,214+12*(i%2),410,96)
    c.restore()
  }
  for(let i=0;i<10;i++) {
    const x=wrap(i*161-scroll*.26+t*8,710)-99
    const y=247+9*Math.sin(i*2.3+t*.5)
    glow(c,'#c1f5ff',x,y,111,28,.09)
  }
}

function prompt(c,v) {
  const x=322+Math.sin(v.index*4)*28,y=113+[0,32,-11,26,10,38][v.index]
  const active=v.mode==='wait'
  const fail=v.mode==='slip'
  const tint=fail || v.wrong?'#ff9872':!active?'#93ffc9':v.left>.32?'#ffcf69':'#ff925e'
  if (active) {
    const radius=v.wrong?23:21
    glow(c,tint,x,y,39,39,.34)
    oval(c,'#071525f5',x,y,radius+3,radius+3)
    c.beginPath()
    c.arc(x,y,radius,0,2*Math.PI)
    c.strokeStyle='#445568'
    c.lineWidth=2.75
    c.stroke()
    c.beginPath()
    c.arc(x,y,radius,-Math.PI/2,Math.PI*(v.left*2-.5))
    c.strokeStyle=tint
    c.stroke()
    label(c,v.key.toUpperCase(),x,y+1,23,'#fff9e5','center',900)
    rect(c,'#04182cf1',x-24,y+26,48,13)
    label(c,v.wrong?'再试一次':moves[v.key],x,y+32.5,8.3,tint,'center')
  } else if (v.mode==='slip' || v.mode==='swing' && v.age<53) {
    const text=v.rescue?'接住下藤':'✓ '+moves[v.key]
    rect(c,'#04182cf2',x-32,y-9,64,18)
    label(c,text,x,y,9,v.rescue?'#ffd599':tint,'center')
  }
  rect(c,'#031527ed',0,265,512,23)
  rect(c,'#ffb749',0,265,3,23)
  label(c,'陆骁   /   飞越山谷',12,276,8.6,'#ffcf83')
  label(c,'看准字母，按一次对应的键',131,276,8.3,'#ecf5ff')
  label(c,'接藤  '+(v.index+1)+' / '+ropes.length,367,276,8.4,'#ffe6b0')
  for (let i=0;i<ropes.length;i++) {
    rect(c,i===v.index?'#ffcd64':i<v.index?'#96eccb':'#66778d',423+i*13,274,10,4)
  }
}

// One camera travels from the tunnel roof through all six grips. Scene
// changes only hand over input; the same art, clock and anchors keep moving.
const firstGrip=gripPoint(0,launchAngle,ropes[0].length)
const followX=189
const startScroll=-1270, springX=-262, springScroll=springX-followX
const landingX=span*ropes.length-100
const lastScroll=landingX-followX
const ledgeHeight=151
const exitScale=.43, exitLip=302, exitHeight=238-359*exitScale
const landingScale=.67, landingInset=102
const exitWalk=2141*exitScale-exitLip+128-landingInset*exitScale/landingScale
function landscape(c,a,scroll,t) {
  const progress=bounded((scroll+300)/(span*ropes.length),0,1)
  panorama(c,a,progress,t)
  valleyMist(c,a,scroll,t)
  if (scroll< -224) {
    // Where the tunnel ends the rock lip hides its cut side.
    if (scroll< -610) {
      c.save()
      c.beginPath()
      const end=-610-scroll
      c.moveTo(0,0)
      c.lineTo(end-84,0)
      c.lineTo(end-41,145)
      c.lineTo(end-29,156)
      c.lineTo(end,260)
      c.lineTo(end,288)
      c.lineTo(0,288)
      c.clip()
      gallery(c,a,170+startScroll-scroll,385,.665)
      c.restore()
      const anchor=219+startScroll-scroll
      sprite(c,a,'branch',anchor+47,166,27,1,165)
      vine(c,anchor,154,anchor-61,254,12)
    }
    if (scroll> -1256) {
      const x=-483-scroll
      c.drawImage(a.gallery,758,199,1400,182,x-254,163,493,129)
      sprite(c,a,'ridge',x,291,190,1,523)
    }
  }
  if (scroll>landingX-635) {
    gallery(c,a,landingX-landingInset-scroll,148+359*landingScale,landingScale)
  }
}

function drawApproachVines(c,a,scroll) {
  for (let j=0;j<2;j++) {
    const x=j*span-scroll
    if (x>731) continue
    sprite(c,a,'branch',x,ropes[j].y+12,71,1,438)
    const end=gripPoint(j,launchAngle+(j===1 ? .35:0),ropes[j].length)
    vine(c,x,ropes[j].y,end.x-scroll,end.y,31)
  }
}

export function paintCrossing(c,a,v,low,t) {
  const i=v.index
  const flying=v.mode==='air'
  const last=i===ropes.length-1
  const u=flying?v.age/v.airSteps:0
  const slip=v.mode==='slip'?31*(1-ease(v.age/slipSteps)):0
  const grip=gripPoint(i,v.angle,v.reach-slip)
  const dest=last?{x:landingX,y:148}:gripPoint(i+1,launchAngle,ropes[i+1].length)
  const arc=ease((v.angle-launchAngle)/(v.endAngle-launchAngle))
  const drift=low?0:42*arc*(1-ease(u))
  const scroll=lerp(grip.x,dest.x,u)-followX-drift
  landscape(c,a,scroll,t)
  c.save()
  c.translate(-scroll,0)
  for (let j=Math.max(0,i-1);j<=Math.min(i+1,ropes.length-1);j++) {
    const {y,length}=ropes[j]
    const x=j*span
    sprite(c,a,'branch',x,y+12,71,1,438)
    if (i===j && !flying) {
      vine(c,x,y,grip.x,grip.y,31-(v.reach-slip-length))
    } else {
      const approaching=launchAngle+.35*(1-ease(u))
      const last=v.lastRelease
      const theta=j>i?approaching:j===i?v.endAngle*Math.cos(u*Math.PI*.74):
        last.angle*Math.cos((1+(v.time-last.step)/last.duration)*Math.PI*.74)
      const free=gripPoint(j,theta,length)
      vine(c,x,y,free.x,free.y,31)
    }
  }
  if (!flying) {
    const stage=v.angle<-.49?0:v.angle<-.04?1:v.angle<.43?2:3
    suspended(c,a,stage+(v.key==='l'?4:0),grip.x,grip.y)
  } else {
    const lift=v.rescue?17:v.key==='k'?68:v.key==='l'?35:47
    const x=lerp(grip.x+17,dest.x-(last?0:20),u)
    const y=lerp(grip.y+21,dest.y+(last?-21:23),u)-4*lift*u*(1-u)
    const pose=v.rescue?5:v.key==='k'?[0,1,2,3][Math.floor(u*4)]:
      v.key==='l'?u<.55?6:4:u<.4?4:5
    airborneLu(c,a,u>.77?last?7:3:pose,x,y)
  }
  c.restore()
  leaves(c,scroll,t,low)
  rect(c,'#050a13',0,0,512,10)
  prompt(c,v)
}

// The rock shelf is traversable on top. The inside of the gallery runs
// between source y=440 and y=540. With the turret stowed the truck clears
// the beam by five units. A standing rider cannot fit.
function gallery(c,a,left,floor,scale) {
  c.drawImage(a.gallery,left-13*scale,floor-540*scale,2172*scale,724*scale)
}

// The gallery is a side cutaway. Its lamps and wall sit behind traffic,
// only the two steel uprights pass in front of the vehicles.
function galleryFront(c,a,left,floor,scale) {
  c.save()
  c.translate(left-13*scale,floor-540*scale)
  c.scale(scale,scale)
  const shadow=c.createLinearGradient(40,0,2130,0)
  shadow.addColorStop(0,'rgba(6,19,40,0)')
  shadow.addColorStop(.055,'rgba(6,19,40,.34)')
  shadow.addColorStop(.945,'rgba(6,19,40,.34)')
  shadow.addColorStop(1,'rgba(6,19,40,0)')
  c.fillStyle=shadow
  c.fillRect(40,440,2090,100)
  for (const x of [274,502,739,970,1204,1436,1662,1894]) {
    const screen=left+(x-13)*scale
    if (screen>-60 && screen<572) glow(c,'#ffb348',x,475,65,53,.26)
  }
  for (const x of [115,2029]) c.drawImage(a.gallery,x,440,25,104,x,440,25,104)
  c.restore()
}

const exitJeep=126*exitScale/.665
function exitTraffic(c,a,r,left,floor,scale,x,front,clock) {
  const k=scale/exitScale
  enemyCar(c,a,front,floor,exitJeep*k,clock*34)
  shade(c,x,floor,53*k)
  truck(c,a,r,x,floor,clock,{scale:.64*k,spin:clock*31,state:'stowed'})
  galleryFront(c,a,left,floor,scale)
}

function mountainRoad(c,a,d,floor) {
  const offset=wrap(d,512)
  for (const x of [-offset,512-offset]) {
    c.drawImage(a.pavement,x,floor-55,512.3,148)
  }
  rect(c,'#142537',0,floor-62,512,8)
  for (let x=-wrap(d,56);x<518;x+=56) {
    rect(c,'#334251',x,floor-73,4,18)
    rect(c,'#efba75',x+1,floor-71,2,6)
    rect(c,'#f7bb67',x+14,floor-62,24,.9)
    rect(c,'#091322',x,floor+9,56,19)
    rect(c,'#63778c',x,floor+10,56,3)
    rect(c,'#ffb74c',x+24,floor+17,6,3)
    for (let j=0;j<3;j++)
      polygon(c,'#f7b453',x+6+j*6,floor+10,x+9+j*6,floor+10,x+7+j*6,floor+14,x+4+j*6,floor+14)
  }
  line(c,'#0d1a2d',2.2,0,floor-72,512,floor-72)
  line(c,'#ffcd80',.7,0,floor-73,512,floor-73)
}

function entrance(c,a,r,action,t,u,low,clock) {
  const warning=action==='lowGate',fold=action==='fold',jump=action==='launchLu'
  const climb=action==='ascend',over=climb?ease(u/.88):0
  const settle=warning?ease(u/.72):1
  const floor=lerp(r.base,230,settle)+155*over
  const lip=warning?565-185*u:fold?380-105*u:jump?275-45*u:230-60*over
  const top=floor-235
  const tx=warning?lerp(128,119,settle):fold?119+19*u:jump?138+132*u:270+609*u
  const px=lip-12
  const ax=lip+49,ay=top+4
  const py=floor-131
  const q=warning?0:fold?u:1
  panorama(c,a,0,clock)
  if (climb) valleyMist(c,a,startScroll,clock)
  mountainRoad(c,a,162*t+r.m*9.6,lerp(195,floor,settle))
  gallery(c,a,lip,floor,.665)
  if (!climb || u<.65) {
    rect(c,'#211c1a',lip+5,floor-116,58,24)
    rect(c,'#f2b33b',lip+7,floor-114,54,20)
    label(c,'▼ 限高',lip+34,floor-103.5,11.5,'#171421','center',900)
    if (Math.sin(t*12)>-.2) glow(c,'#ff6130',lip+14,floor-84,14,8,.87)
  }
  const limo=359+96*bounded(t/2.55,0,1)+Math.max(0,t-2.55)*94
  enemyCar(c,a,lerp(r.rivalX,limo,settle),lerp(r.rivalY,floor,settle),lerp(122,126,settle),t*32)
  shade(c,tx,floor,87)
  truck(c,a,r,tx,floor,clock,{spin:t*32,state:q<.28?'empty':'stowed'})
  galleryFront(c,a,lip,floor,.665)
  const handY=py-101*ease(u/.76)*(climb?1:0)
  const handX=px+(ax-px)*(py-handY)/(py-ay)
  sprite(c,a,'branch',ax+47,ay+12,27,1,165)
  vine(c,ax,ay,px,py,12)
  for (let j=0;j<3;j++) {
    line(c,'#3a240f',3,ax-4+j*4,ay-8,ax-3+j*4,ay+3)
    line(c,'#dfac51',1,ax-5+j*4,ay-8,ax-4+j*4,ay+3)
  }
  if (climb) {
    if (u<.7) {
      const i=Math.floor(u*11)%2
      sprite(c,a,'ascend'+i,handX-8,handY+34,36)
    } else if (u<.9) {
      const up=ease((u-.7)/.2)
      sprite(c,a,'vault',ax-7+up*27,top+23-up*20,36)
    } else sprite(c,a,'crouch',ax+24,top+2,26)
    leaves(c,startScroll-51+over*51,clock,low)
  } else if (jump) {
    const launch=ease(u/.95)
    const x=lerp(153,handX-12,launch)
    const feet=lerp(floor-60,py+34,launch)-26*Math.sin(launch*Math.PI)
    if (u<.88) sprite(c,a,'reachUp',x,feet,35)
    else sprite(c,a,'ascend0',handX-8,py+34,36)
  } else {
    const crouched=fold && u>.43
    sprite(c,a,crouched?'crouch':'vest',tx-7+q*22,floor-60,crouched?23:30)
  }
  return jump?[180,75]:[warning?tx+66:tx-56,Math.min(floor-94,122)]
}

function ridgeTrack(c,a,g,action,u,low) {
  const t=g.trackingTime, run=action==='ridgeRun'
  // The runner accelerates from the crouched pose. At the edge he keeps
  // the same screen position while his forward momentum carries him out.
  const stride=u<.16?u*u/.32:u-.08
  const distance=(springScroll-startScroll)*stride/.92
  const jump=bounded(u/.88,0,1)
  const travel=1-(1-jump)*(1-jump)
  const scroll=run?startScroll+distance:lerp(springScroll,firstGrip.x-followX,travel)
  landscape(c,a,scroll,t)
  drawApproachVines(c,a,scroll)
  if (run) {
    const dx=54*ease(u/.63)
    const x=followX+54-dx
    if (u<.06) sprite(c,a,'crouch',x,ledgeHeight+1,26)
    else sprint(c,x,ledgeHeight,43+5*ease(u),distance-dx)
  } else if (jump<1) {
    const y=lerp(ledgeHeight-24,firstGrip.y+23,jump)-4*jump*(1-jump)*39
    if (jump<.4) sprite(c,a,'reachUp',followX,y+24,49)
    else airborneLu(c,a,3,followX-20*ease((jump-.4)/.6),y)
  } else suspended(c,a,g.crossing.key==='l'?4:0,followX,firstGrip.y)
  leaves(c,scroll,t,low)
  return [followX,104]
}

// The camera picks up the same traffic as it follows Lu down to the exit.
function lastLedge(c,a,r,t,u,low) {
  const pull=ease(u)
  const scale=lerp(landingScale,exitScale,pull)
  const y=lerp(148,exitHeight,pull)
  // Accelerate after landing, then match the slower jog along the lip.
  const stride=t=>t<.16 ? t*t/.32 : t-.08-1.3*Math.max(0,t-.76)**2
  const walk=exitWalk*stride(u)/stride(1)*scale/exitScale
  const x=lerp(followX,128,pull)
  const left=x-landingInset*scale/landingScale-walk // the same rock passes under his feet
  const floor=y+359*scale
  valleyMist(c,a,lastScroll+walk,t)
  if (floor<362) mountainRoad(c,a,t*220,floor)
  gallery(c,a,left,floor,scale)
  if (floor<362) {
    const remaining=1-u
    const cab=132-100*remaining-920*remaining*remaining
    exitTraffic(c,a,r,left,floor,scale,cab,cab+109*scale/exitScale,t)
  }
  const branchX=(ropes.length-1)*span-lastScroll-walk
  sprite(c,a,'branch',branchX,ropes.at(-1).y+12,71,1,438)
  if (u<.075) sprite(c,a,'crouch',x,y,34*scale/landingScale)
  else sprint(c,x,y,48*scale/landingScale,walk)
  leaves(c,lastScroll+walk,t,low)
  return [x,92]
}

// Continue the landing shot through the entire rack-to-shoulder motion.
// Camera scale is applied about the boot contact, including the deck, shadow,
// tyres and the receding vehicles. Time derives from the current dialogue
// beat so an early Enter still starts the following beat at its correct pose.
function shoulder(c,a,r,action,t,u,low) {
  const elapsed=action==='backOnDeck'?1.75*u:action==='pace'?1.75+1.85*u:3.6+1.7*u
  const push=ease(elapsed/5.3)
  const z=lerp(.64,low?3.55:5.15,push)
  const lx=lerp(282,186,ease(elapsed/4.6))
  const feet=lerp(238-60*.64,226,push)
  const x=lx+7*z,floor=feet+60*z
  const mouth=-60-155*elapsed
  const shift=ease((elapsed-.4)/2.35)
  if(shift>0) {
    c.save()
    c.globalAlpha=shift
    c.translate(512,0)
    c.scale(-1,1)
    c.drawImage(a.estuary,-(1-shift)*304,-15,816,314)
    c.restore()
  }
  if(elapsed>3) {
    c.save()
    c.globalAlpha=ease((elapsed-3)/2.15)
    const w=288*a.port.width/a.port.height
    c.drawImage(a.port,-(w-512)*ease((elapsed-3)/2.3),0,w,288)
    c.restore()
  }
  if (floor<365) {
    mountainRoad(c,a,t*220,floor)
    if (mouth> -72) gallery(c,a,mouth-2141*.43,floor,.43)
  }
  const front=lx+175*z/.64
  if(front<610) enemyCar(c,a,front,floor,exitJeep*z/.64,t*34)
  shade(c,x,floor,83*z)
  truck(c,a,r,x,floor,t,{scale:z,spin:t*31,state:'stowed'})
  const landing=elapsed<.42
  const ready=elapsed<1.18
  const kneel=ease((elapsed-2.55)/1.23)
  const pose=landing?'crouch':ready?'standLu':elapsed<2.93?'sight0':elapsed<3.76?'sight1':'sight2'
  const height=landing?25:lerp(30,24,kneel)
  const bounce=Math.sin(t*31)*.52+Math.sin(t*50)*.25
  c.save()
  c.translate(lx,feet+bounce*z)
  c.rotate(low?0:landing?-.08*(1-elapsed/.42):.055*Math.sin(Math.PI*kneel))
  sprite(c,a,pose,0,0,height*z)
  c.restore()
  return [lx+(action==='pace'?-57:27),feet-height*z-7]
}

export function gorgeScene(c,a,g,action,t,u,low) {
  const r=g.run,clock=g.trackingTime
  if (['lowGate','fold','launchLu','ascend'].includes(action)) return entrance(c,a,r,action,t,u,low,clock)
  if (action==='ridgeRun' || action==='firstVine') return ridgeTrack(c,a,g,action,u,low)
  panorama(c,a,1,clock)
  if (action==='lastLedge') return lastLedge(c,a,r,clock,u,low)
  if (action==='backOnDeck' || action==='pace' || action==='sight') return shoulder(c,a,r,action,clock,u,low)
  const floor=238
  mountainRoad(c,a,clock*220,floor)
  const leap=action==='returnJump'
  const lip=leap?165-225*u:exitLip-137*u
  const x=leap?179+108*u:132+47*u
  const front=leap?346+111*u:241+105*u
  const z=.64
  const left=lip-2141*exitScale
  gallery(c,a,left,floor,exitScale)
  exitTraffic(c,a,r,left,floor,exitScale,x,front,clock)
  if (!leap) {
    sprint(c,128+10*u,exitHeight,31,exitWalk+147*u)
    leaves(c,lastScroll+exitWalk+137*u,clock,low)
  } else {
    const y=lerp(exitHeight, floor-60*z,u)-4*u*(1-u)*68
    airborneLu(c,a,u<.36?5:u<.67?0:7,lerp(138,282,u),y-11,.53)
    leaves(c,lastScroll+exitWalk+137+225*u,clock,low)
  }
  return [leap?224:bounded(x+40,75,300),155]
}
