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
      this.index++
      this.age=0
      this.rescue=false
      this.mode='wait'
      this.sound(this.done?'stomp':'vineCatch')
    }
  }
}

function panorama(c,a,progress,t) {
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
function sprint(c,a,x,y,h,distance) {
  const phase=distance/(h*1.85)
  const i=Math.floor(phase*4)%4
  const height=h*[.84,.936,.83,.92][i]
  const rise=Math.sin(phase*2*Math.PI)**2*h*.075
  sprite(c,a,['dash0','dash1','dash0','dash1'][i],x,y-rise,height)
}

function gripPoint(i,angle,length) {
  return {x:i*span+Math.sin(angle)*length,y:ropes[i].y+Math.cos(angle)*length}
}

function valleyRoad(c,a,scroll,t) {
  // The vehicles take the long bends below. They disappear behind rock
  // pillars between glimpses of the viaduct.
  const shift=wrap(scroll*.59,101)
  rect(c,'#274463',0,247,512,7)
  rect(c,'#a28f70',0,246,512,1.6)
  for (let x=-shift;x<530;x+=101) {
    rect(c,'#244763',x,251,9,42)
    line(c,'#294461',5,x+3,278,x+23,250,x+86,250,x+105,278)
    rect(c,'#c8a365',x,252,3,39)
    rect(c,'#ffdf87',x,247,17,.9)
  }
  const x=wrap(t*58-scroll*.37,578)-50
  enemyCar(c,a,x+88,246,44,t*39)
  sprite(c,a,'truck',x,246,20,1,59)
  glow(c,'#fffbb6',x+26,236,8,5,.68)
  for (let j=0;j<2;j++) {
    const px=wrap(635*j-scroll*.83,1110)-285
    sprite(c,a,'ridge',px,342+12*j,132,1,470)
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

export function paintCrossing(c,a,v,low) {
  const i=v.index,t=v.time/stepRate
  const flying=v.mode==='air'
  const last=i===ropes.length-1
  const u=flying?v.age/v.airSteps:0
  const slip=v.mode==='slip'?31*(1-ease(v.age/slipSteps)):0
  const grip=gripPoint(i,v.angle,v.reach-slip)
  const dest=last?{x:(i+1)*span-100,y:148}:gripPoint(i+1,launchAngle,ropes[i+1].length)
  const arc=ease((v.angle-launchAngle)/(v.endAngle-launchAngle))
  const drift=low?0:42*arc*(1-ease(u))
  const scroll=lerp(grip.x,dest.x,u)-189-drift
  panorama(c,a,bounded((scroll+300)/(span*ropes.length),0,1),t)
  valleyRoad(c,a,scroll,t)
  c.save()
  c.translate(-scroll,0)
  if (i===0) sprite(c,a,'ridge',-483,287,116,1,523)
  if (last) landingShelf(c,a,dest.x+203,dest.y)
  for (let j=Math.max(0,i-1);j<=Math.min(i+1,ropes.length-1);j++) {
    const {y,length}=ropes[j]
    const x=j*span
    sprite(c,a,'branch',x,y+12,71,1,438)
    if (i===j && !flying) {
      vine(c,x,y,grip.x,grip.y,31-(v.reach-slip-length))
    } else {
      const approaching=launchAngle+.35*(1-ease(u))
      const theta=j>i?approaching:j===i?v.endAngle*Math.cos(u*Math.PI*.74):-.61*Math.cos(.937+t*2.4)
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
  prompt(c,v)
}

// The rock shelf is traversable on top. The inside of the gallery runs
// between source y=440 and y=540. With the turret stowed the truck clears
// the beam by five units. A standing rider cannot fit.
function gallery(c,a,left,floor,scale) {
  c.drawImage(a.gallery,left-13*scale,floor-540*scale,2172*scale,724*scale)
}

function landingShelf(c,a,x,y) {
  // Continue the rock face below the lip rather than leaving an unsupported
  // island hovering above the viaduct in the last wide shot.
  c.save()
  c.beginPath()
  c.moveTo(x-206,y+18)
  c.lineTo(x+226,y+18)
  c.lineTo(x+201,y+86)
  c.lineTo(x+179,y+151)
  c.lineTo(x-131,y+151)
  c.lineTo(x-152,y+93)
  c.lineTo(x-181,y+78)
  c.closePath()
  c.clip()
  c.drawImage(a.gallery,211,190,936,209,x-220,y+12,470,157)
  c.fillStyle=ramp(c,0,y+20,0,y+160,'#06172c55','#102745aa','#0b2238')
  c.fillRect(x-220,y+12,470,157)
  c.restore()
  sprite(c,a,'ridge',x,y+83,114,1,554)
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

function entrance(c,a,r,action,t,u,low) {
  const warning=action==='lowGate',fold=action==='fold',jump=action==='launchLu'
  const climb=action==='ascend',over=climb?ease(u/.88):0
  const floor=230+155*over
  const lip=warning?565-185*u:fold?380-105*u:jump?275-45*u:230-60*over
  const top=floor-235
  const tx=warning?119:fold?119+19*u:jump?138+132*u:270+609*u
  const px=lip-12
  const ax=lip+23,ay=top+4
  const py=floor-131
  const q=warning?0:fold?u:1
  panorama(c,a,0,t)
  mountainRoad(c,a,162*t,floor)
  gallery(c,a,lip,floor,.665)
  if (!climb || u<.65) {
    rect(c,'#211c1a',lip+5,floor-116,58,24)
    rect(c,'#f2b33b',lip+7,floor-114,54,20)
    label(c,'▼ 限高',lip+34,floor-103.5,11.5,'#171421','center',900)
    if (Math.sin(t*12)>-.2) glow(c,'#ff6130',lip+14,floor-84,14,8,.87)
  }
  const limo=359+96*bounded(t/2.55,0,1)+Math.max(0,t-2.55)*94
  enemyCar(c,a,limo,floor,126,t*32)
  shade(c,tx,floor,87)
  truck(c,a,r,tx,floor,t,{spin:t*32,state:q<.28?'empty':'stowed'})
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
      sprite(c,a,'vault',ax-7+up*18,top+24-up*12,36)
    } else sprite(c,a,'crouch',ax+16,top+2,26)
    leaves(c,over*51,t,low)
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
  return jump?[180,75]:[warning?tx+66:tx-56,140]
}

function firstVine(c,a,t,u,low) {
  const catchPoint=gripPoint(0,launchAngle,ropes[0].length)
  const x=189-catchPoint.x
  panorama(c,a,0,t)
  valleyRoad(c,a,-x,t)
  sprite(c,a,'ridge',x-483,287,116,1,523)
  sprite(c,a,'branch',x,34,71,1,438)
  vine(c,x,22,189,catchPoint.y,31)
  if (u<.87) {
    const p=u/.87
    const hx=lerp(41,169,p)
    const hy=lerp(180,catchPoint.y+23,p)-4*p*(1-p)*42
    if (p<.46) sprite(c,a,'reachUp',hx,hy+25,51)
    else airborneLu(c,a,3,hx,hy)
  } else suspended(c,a,0,189,catchPoint.y)
  leaves(c,-x,t,low)
  return [205,115]
}

export function gorgeScene(c,a,g,action,t,u,low) {
  const r=g.run
  if (['lowGate','fold','launchLu','ascend'].includes(action)) return entrance(c,a,r,action,t,u,low)
  if (action==='ridgeRun') {
    panorama(c,a,.05*u,t)
    gallery(c,a,170-u*900,385,.665)
    const x=209+u*42
    shade(c,x,150,15)
    sprint(c,a,x,150,43,952*u)
    leaves(c,900*u,t,low)
    return [x,95]
  }
  if (action==='firstVine') return firstVine(c,a,t,u,low)
  panorama(c,a,1,t)
  if (action==='lastLedge') {
    valleyRoad(c,a,1943,t)
    landingShelf(c,a,392-223*u,148)
    if (u<.18) sprite(c,a,'crouch',189,148,34)
    else sprint(c,a,189+66*ease((u-.18)/.82),148,50,(u-.18)*334)
    leaves(c,1943+u*223,t,low)
    return [321,107]
  }
  const floor=238
  mountainRoad(c,a,t*220,floor)
  if (action==='backOnDeck') {
    const x=183-u*29
    shade(c,x,floor,140)
    truck(c,a,r,x,floor,t,{scale:1.54,spin:t*25,state:'empty'})
    sprite(c,a,u<.33?'crouch':'sight0',x-13,floor-92,u<.33?34:46)
    enemyCar(c,a,448,floor,158,t*36)
    return [x,91]
  }
  const leap=action==='returnJump'
  const p=leap?u:0
  const lip=leap?165-225*p:165
  const x=leap?179+108*p:-92+271*u
  const z=.64
  gallery(c,a,lip-2141*.43,floor,.43)
  enemyCar(c,a,leap?346+111*p:166+180*u,floor,98,t*34)
  shade(c,x,floor,53)
  truck(c,a,r,x,floor,t,{scale:z,spin:t*31,state:'stowed'})
  if (!leap) sprint(c,a,-15+153*u,86,26,153*u)
  else if (p<.88) {
    const h=p/.88
    const y=lerp(74,floor-60*z-12,h)-4*h*(1-h)*55
    airborneLu(c,a,h<.42?5:h<.66?0:7,lerp(138,268,h),y,.53)
  } else sprite(c,a,'crouch',x-5,floor-60*z,16)
  return [leap?224:bounded(x+40,75,300),155]
}
