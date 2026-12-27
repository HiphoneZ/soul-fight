import {line,rect,ramp,glow} from './render.js'
import {railSprite} from './rail-atlas.js'
import {steelFace as face, truck} from './rail-gear.js'
import {engineLength, shellDepth, recede, core} from './rail-engine.js'

import { railLine as rail, roof, engineWidth, coreX, wagonShift, recess, runningGauge } from './rail-route.js'

const frame=250
export const halfDepth=shellDepth*(engineWidth/engineLength)/2
// The bounding box starts on the near corner in the station view, on
// the far one in combat. The drawbar stays on the centreline in both.
export const engineOffset=coreX-(core+shellDepth)*engineWidth/engineLength
const side=halfDepth
export const roofNear=roof+side/recede, roofFar=roof-side/recede
const crest=roof
const baseHeight=246-side/recede
const span=side*2
const bodyHeight=246-roofNear
const freightFrame=(c,x,w,dir,palette,end,ribs)=>frameAt(c,x,baseHeight,w,bodyHeight,-side,span,dir,palette,end,ribs)

const steel=['#343244','#4e5264','#837a76','#d09963']
const blue=['#19202e','#273d51','#4e7184','#86abb2']
const red=['#391e29','#803134','#ae5146','#ec8d54']
const dull=['#151623','#2d2733','#71534d','#ab735c']
const shine='#ffe1a5',amber='#ffb950',ink='#0e1020'
const ox='#f0b074'
const tau=Math.PI*2
function ellipse(c,x,y,w,h,fill,edge,stroke=1){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,tau)
  c.fillStyle=fill
  c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=stroke;c.stroke()}
}
function pin(c,x,y,r=1.2){
  rect(c,'#130f1e',x-r,y-r,r*2,r*2)
  rect(c,'#d49669',x-r*.7,y-r*.9,r*1.3,r*1.3)
  rect(c,'#ffe5b6',x-r*.7,y-r,r*.81,r*.81)
}
function caption(c,x,y,s,col,size,align='left'){
  c.font='bold '+size+'px Consolas, monospace'
  c.fillStyle=col
  c.textAlign=align
  c.fillText(s,x,y)
}
function pipes(c,pts,d=2.8,base=ink,light='#ad8072'){
  line(c,base,d+1.7,...pts)
  line(c,light,d,...pts)
  line(c,base+'7d',d*.66,...pts.map((p,i)=>i%2?p+.63:p))
}
function stripe(c,x,y,w,h,col=amber) {
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  rect(c,'#211b25',x,y,w,h)
  for(let j=-3;j<w+7;j+=6)line(c,col,3,x+j,y+h,x+j+4,y)
  c.restore()
}
function led(c,x,y,w,hot=true){
  rect(c,ink,x-1,y-1,w+2,4.4)
  rect(c,hot?'#ff4532':'#55fdff',x,y,w,2.35)
  rect(c,hot?'#ffda81':'#e3feff',x+.7,y+.3,w-1.4,.92)
  glow(c,hot?'#fa5335':'#16e2fa',x+w/2,y+1,w+4,4.1,.4)
}
function steps(c,x,top,y,wide=12,col=amber) {
  for(let i=top+3;i<y;i+=6){
    line(c,ink,2.5,x,i,x+wide,i)
    line(c,col,1.3,x,i-.3,x+wide,i-.3)
  }
  for(const a of [x,x+wide]){
    line(c,ink,3,a,top,a,y)
    line(c,col,1.45,a,top,a,y)
  }
}
function railings(c,x,y,w,h) {
  for(let j=0,ct=Math.max(1,Math.round(w/20));j<=ct;j++){
    const p=x+w*j/ct
    line(c,ink,2.7,p,y,p,y-h)
    line(c,amber,1.25,p,y,p,y-h)
  }
  for(const k of [h*.55,h]){
    line(c,ink,2.5,x,y-k,x+w,y-k)
    line(c,k===h?'#ffd27b':'#bc803c',1.36,x,y-k,x+w,y-k)
  }
}

// z is distance from the near rail. The length axis never tilts.
// A local unit of depth maps to the SAME oblique vector on every load.
function frameAt(c,x,y,w,h,z,d,dir,palette,cap,ribs=0){
  const [deep,floor,side,key]=palette, k=dir*d, l=x+dir*z,r=l+w,top=y-z/recede-h,b=top+h,u=top-d/recede
  const end=dir>0?r:l
  const shadow=ramp(c,0,top,0,h,side,floor,deep)
  face(c,ink,l-1,top,l+k-1,u-1,r+k+1,u-1,r+1,top,r+1,b+1,l-1,b+1)
  face(c,ramp(c,0,u,0,top-u,key,side,floor),l,top,l+k,u,r+k,u,r,top)
  if(ribs){
    for(let px=l+3;px<r-3;px+=ribs){
      line(c,deep,1.65,px,top,px+k,u)
      line(c,key,.66,px+1,top,px+k+1,u)
    }
  }
  if(Math.abs(dir)>.015){
    c.save()
    c.transform(dir,-1/recede,0,1,end,top)
    rect(c,ramp(c,0,0,d,h,floor,deep,'#141021'),0,0,d,h)
    if(cap)cap(c,d,h)
    line(c,ink,2,d,0,d,h,0,h)
    line(c,'#ffb66f',.88,d-1,0,d-1,h-1)
    c.restore()
  }
  rect(c,shadow,l,top,w,h)
  line(c,ink,2,l,top,l,b,r,b,r,top)
  line(c,key,1,l+1,top,l+1,b-1)
  line(c,key,.7,r-1,top,r-1,b-1)
  line(c,shine,1.1,l,top,r,top)
  line(c,ox,1,l+k,u,r+k,u)
  line(c,ox,.8,end,top,end+k,u)
  return {l,r,top,b,k,u,end}
}

function buffered(c,x,d){
  c.save();c.translate(x,252);c.scale(d,1)
  rect(c,ink,-12,-5,26,11)
  rect(c,'#66433a',-11,-3,22,6)
  for(let j=0;j<4;j++){
    rect(c,'#1d1824',-6+j*3,-4,2,8)
    rect(c,'#aa785c',-6+j*3,-4,1,4)
  }
  rect(c,'#251e2a',8,-5,3,10)
  pin(c,9,-2)
  c.restore()
}
export function knuckle(c,x,x1){
  const mid=(x+x1)/2
  for(let j=0;j<2;j++){
    c.beginPath()
    c.moveTo(x-4,252-j*3)
    c.bezierCurveTo(x+7,271+j*5,x1-4,277-j*5,x1+6,251)
    c.strokeStyle=ink;c.lineWidth=3.4;c.stroke()
    c.strokeStyle=j?'#6c3441':'#805346';c.lineWidth=1.06;c.stroke()
  }
  rect(c,ink,x,249,x1-x,6)
  rect(c,'#845645',x,249,x1-x,2.2)
  buffered(c,x,1);buffered(c,x1,-1)
  rect(c,ink,mid-6,246,12,11)
  rect(c,'#815040',mid-5,247,10,7)
  rect(c,'#e5a060',mid-4,247,8,1)
  line(c,ink,2,mid+1,247,mid+1,251,mid-1,252,mid-1,257)
  pin(c,mid-3,250,.83)
}
function depthRail(c,x,z,length,y,h,dir){
  // The foot and the top rail use the same depth axis as the end wall.
  const n=Math.ceil(length/26)
  for(let i=n;i>=0;i--){
    const v=z+length*i/n
    const u=x+dir*v,b=y-v/recede
    line(c,ink,3,u,b-1,u,b-h)
    line(c,i===n?'#bf7c47':amber,1.46,u,b-1,u,b-h)
    rect(c,ink,u-2.2,b-2.8,4.4,3.2)
    pin(c,u,b-1.9,.78)
  }
  for(const a of [h*.5,h]){
    const u=x+dir*z,b=y-z/recede-a
    line(c,ink,3,u,b,u+dir*length,b-length/recede)
    line(c,a===h?'#ffcf67':'#b66d3b',1.38,u,b,u+dir*length,b-length/recede)
    line(c,'#fff2a0',.53,u,b-.58,u+dir*length,b-length/recede-.58)
  }
}
// Independent locomotive footboard under the rear maintenance door.
export function footboard(c,front) {
  const dir=front?1:-1
  const L=front?0:347,y=208
  // Rear upper and lower mounts bolt into the side frame, clear of the bogies.
  for(const x of [L+9,L+48]){
    face(c,ink,x-3,y,x+6,y,x+dir*14+3,y+19,x+dir*14-3,y+19)
    line(c,'#c59565',2,x,y+3,x+dir*14,y+17)
    rect(c,ink,x+dir*14-4,y+15,9,7)
    pin(c,x+dir*14,y+18,2)
  }
  frameAt(c,L,y+6,59,6,0,15,dir,steel,null,4)
  stripe(c,L+2,y+1,55,4)
  line(c,'#ffc163',1.3,L,y,L+59,y)
  for(const x of [L,L+55]) {
    rect(c,'#252333',x-1,y-4,6,8)
    led(c,x,y-2.4,4,false)
  }
}

// 2-axle bogies, transverse end beam, recessed frame and air reservoir
function flatCar(c,art,item,dir,turn){
  const {x,w}=item
  const delta=dir*side
  const l=x-delta,r=l+w
  const left=x+w*.142
  const right=x+w-(left-x)
  const axles=[left,right]
  for(const pos of axles){
    truck(c,art,pos+delta,rail-runningGauge,turn)
    rect(c,'#0d0f23aa',pos+delta-32,rail-runningGauge-24,64,25)
  }
  const place=(left+right)/2
  rect(c,'#110f1c',left-delta,frame-3,right-left,10)
  rect(c,'#24232f',left-delta,frame+5,right-left,3)
  pipes(c,[left-delta+14,frame+2,left-delta+26,frame+13,right-delta-19,frame+13,right-delta-12,frame],1.35,ink,'#96563e')
  rect(c,ink,place-delta-19,frame+3,37,15)
  rect(c,ramp(c,0,frame+4,0,12,'#100f1d','#6e5650','#372a2d','#191622'),place-delta-18,frame+4,35,12)
  for(const a of [-12,10])rect(c,'#1b1b28',place-delta+a,frame+2,3,15)
  for(const pos of axles)truck(c,art,pos-delta,rail,turn)
  frameAt(c,x,baseHeight+9,w,9,-side,span,dir,dull,null,12)
  // recessed side girder and triangular web at each bolster
  rect(c,ink,l+4,frame-4,w-8,10)
  rect(c,'#6b3933',l+5,frame-3,w-10,7)
  line(c,'#cc7749',1,l+6,frame-3,r-6,frame-3)
  for(let u=l+10;u<r-10;u+=17) {
    rect(c,'#301e29',u,frame-2,2,6)
    pin(c,u+1,frame+1,.88)
  }
  for(const u of [l+7,r-10]){
    rect(c,'#cc522e',u-1,frame-4,5,8)
    rect(c,'#ffe492',u-1,frame-4,5,3)
  }
  for(let u=l+25;u<r-17;u+=32)rect(c,'#fcc283',u,frame-3,5,1.6)
  for(const sign of [-1,1]){
    const p=sign>0?r:l
    face(c,'#2a2129',p,frame-4,p+dir*span,frame-4-span/recede,p+dir*span,frame+4-span/recede,p,frame+4)
    line(c,'#b07756',.95,p,frame-4,p+dir*span,frame-4-span/recede)
  }
  return {l,r}
}
function ribDoors(c,w,h) {
  const offset=w/2
  for(const a of [2,offset+1]){
    rect(c,'#161926',a,3,w/2-3,h-6)
    rect(c,'#3a3640',a+1,4,w/2-5,h-8)
    for(let j=0;j<6;j++)rect(c,'#282532',a+2,8+j*(h-13)/6,w/2-7,3)
    for(let j of [a+3,a+w/2-8]){
      line(c,'#181325',3,j,5,j,h-5)
      line(c,'#9a8376',1,j-.45,4,j-.45,h-4)
      for(const k of [6,h-16,h-7])rect(c,'#6f5950',j-1.7,k,3.4,1.8)
      line(c,'#cc985f',1,j,h-15,j+4,h-14)
    }
  }
}
function box(c,x,w,pal,dir,word){
  const h=bodyHeight
  const [deep,side,high,light]=pal
  const {l,r,top,b}=freightFrame(c,x,w,dir,pal,ribDoors,6)
  const depth=ramp(c,0,top,0,h,side,high,side,deep)
  rect(c,depth,l+2,top+2,w-4,h-4)
  for(let u=l+5;u<r-6;u+=5.4){
    rect(c,'#120f1f8f',u,top+4,2.8,h-7)
    rect(c,light+'a3',u+2.8,top+4,.92,h-7)
  }
  for(const u of [l+3,r-4]){
    rect(c,deep,u-1,top,4,h)
    line(c,light,1,u,top,u,b)
    rect(c,'#e3ac5e',u-2,b-2,5,2)
    pin(c,u,top+2)
    pin(c,u,b-3)
  }
  line(c,deep,2,l+1,b-1,r-1,b-1)
  rect(c,deep,l+8,top+9,26,11)
  caption(c,l+10,top+17,word,'#dfd6b9',7)
  for(let i=0;i<3;i++)rect(c,'#ccbc93',r-22,top+10+i*2.6,9+i,1)
  rect(c,ramp(c,0,b-17,0,17,'#00021500','#06071970'),l,b-17,w,17)
}

function armorEnd(c,w,h){
  for(let j=0;j<3;j++){
    const x=4+j*(w-6)/3
    rect(c,ink,x,15,12,h-24)
    for(let k=0;k<(h-25)/5;k++)rect(c,'#71463b',x+1,17+k*5,10,1.9)
    pin(c,x+5,10)
  }
  stripe(c,2,h-8,w-4,5)
}
function endShutter(c,x,y,b,released) {
  // A segmented steel grille reels into the deep lintel, leaving the sill clear.
  const bottom=b-(b-y-21)*released
  const status=released?'#85ffbd':'#ff6545'
  rect(c,ink,x-6,y,12,21)
  rect(c,'#674245',x-5,y+1,10,18)
  for(let j=0;j<3;j++)rect(c,'#221b28',x-4,y+2+j*3,8,1.5)
  for(const z of [x-7,x+5]){
    rect(c,'#141020',z,y+2,2,16)
    line(c,'#c38757',.7,z,y+2,z,y+17)
  }
  for(let v=y+15;v<bottom-1;v+=6) {
    rect(c,'#171928',x-5,v,10,6)
    rect(c,'#786773',x-4,v,8,4)
    rect(c,'#cca177',x-4,v,8,.81)
    rect(c,'#3c3440',x-4,v+2.46,8,1.9)
  }
  rect(c,ink,x-8,y+9,16,7)
  rect(c,status,x-6,y+10,12,4)
  rect(c,'#fffae8',x-4,y+10,7,.9)
  glow(c,released?'#20ffb9':'#ff4324',x,y+12,15,8,.46)
  stripe(c,x-6,bottom-5,12,5)
  if(released){
    line(c,'#1e2432',2,x-7,b-2,x+7,b-2)
    line(c,'#a3fab5',1.4,x-7,b-3,x+7,b-3)
    return
  }
  const h=b-18
  // The brass lock sits on the bolt at gun height, on the near face.
  rect(c,ink,x-9,h-8,18,16)
  rect(c,'#a4522a',x-7.5,h-6.5,15,13)
  rect(c,'#fb952b',x-7,h-6,14,11)
  line(c,ink,6,x-4,h-3,x-4,h-8,x-2,h-10,x+2,h-10,x+4,h-8,x+4,h-3)
  line(c,'#ffe5aa',2.3,x-4,h-3,x-4,h-8,x-2,h-10,x+2,h-10,x+4,h-8,x+4,h-3)
  rect(c,'#ffbf29',x-7,h-5,14,10)
  rect(c,'#fff1b4',x-7,h-5,14,1.43)
  ellipse(c,x,h-1,2,2,ink)
  rect(c,ink,x-1,h-1,2,4)
  for(const a of [-1,1]){
    pin(c,x+a*5,h+2,.83)
    rect(c,'#ff3c25',x+a*9-1,h-2.8,2,5)
  }
}
function interior(c,art,l,r,top,b,no) {
  const width=r-l
  rect(c,'#0e1624',l,top,width,b-top)
  rect(c,ramp(c,0,top,0,b-top,'#070c1c','#24303f','#141b2b','#0c101b'),l+3,top+5,width-6,b-top-8)
  // The far wall remains bolted to the chassis when the near wall is cut away.
  for(let j=0;j<5;j++){
    const u=l+9+j*(width-14)/5,w=(width-25)/5
    rect(c,'#0a1020',u,top+17,w,62)
    rect(c,j%2?'#33384a':'#2c3442',u+2,top+19,w-4,57)
    for(const x of [u+2,u+w-4])line(c,'#655557',1,x,top+19,x,top+76)
    for(const v of [u+5,u+w-6])for(const y of [top+23,top+72])pin(c,v,y,.67)
    if(j===2){
      rect(c,'#151b29',u+3,top+25,w-7,29)
      caption(c,u+w/2,top+45,String(no).padStart(2,'0'),'#9ba9aa',15,'center')
    }else if(j!==3){
      for(let k=0;k<4;k++)rect(c,'#131522',u+5,top+27+3*k,w-10,1.7)
      rect(c,'#867269',u+6,top+45,2,7)
    }else{
      rect(c,'#101424',u+5,top+27,w-10,26)
      rect(c,'#164356',u+7,top+29,w-14,14)
      for(let i=0;i<3;i++)rect(c,'#68c2cf',u+10,top+31+i*3,w-23+i,1.42)
      for(let i=0;i<4;i++)rect(c,i?'#cf8042':'#75dcd7',u+8+i*4,top+47,2,2)
    }
    line(c,'#0a0d1c',4,u,top+12,u+2,top+17,u+8,top+19,u+16,top+15,u+18,top+11)
    line(c,'#a15336',1,u,top+11,u+2,top+17,u+8,top+18,u+16,top+15,u+18,top+11)
  }
  for(const x of [l+36,r-36]){
    rect(c,'#130f20',x-18,top+12,36,5)
    rect(c,'#f4ab62',x-15,top+14,30,2)
    rect(c,'#ffedc3',x-12,top+14,24,1.3)
    glow(c,'#ff9246',x,top+17,38,25,.41)
  }
  rect(c,'#121625',l+5,b-16,width-10,12)
  rect(c,'#574842',l+5,b-14,width-10,1)
  rect(c,'#332f40',l+5,b-10,width-10,4)
  for(let u=l+10;u<r-7;u+=18)rect(c,'#98725e',u,b-9,7,1.3)
}
function armor(c,art,car,dir,view){
  const {x,w,no}=car
  const {l,r,top,b}=freightFrame(c,x+3,w-6,dir,red,armorEnd,30)
  const lo=l+48,hi=r-78
  const openBack=view?view.rear:0
  const openFront=view?view.front:0
  // Clear end porches are part of the car. No passage through the next load.
  rect(c,'#311c28',r-30,top+6,30,b-top-6)
  for(let k=0;k<3;k++) {
    const u=r-28+9*k
    rect(c,'#482831',u,top+7,6,b-top-11)
    line(c,'#945448',1,u,top+7,u,b-6)
    for(const y of [top+12,b-11])pin(c,u+2,y)
  }
  for(const [a,s] of [[l,1],[r-30,-1]]){
    c.save()
    c.translate(a,0);c.scale(s,1)
    rect(c,ramp(c,0,top,0,b-top,'#281929','#542e33','#261c29'),-1,top+7,50,b-top-7)
    for(let j=0;j<6;j++){
      line(c,'#160f1c',2,0,top+16+j*12,47,top+16+j*12)
      line(c,'#855042',.66,0,top+17+j*12,47,top+17+j*12)
    }
    rect(c,'#201521',1,top+6,4,86)
    line(c,'#bf8059',1,3,top+9,3,top+91)
    steps(c,7,top+1,b-3,13)
    stripe(c,1,top+1,30,6)
    rect(c,'#1b1824',28,top+22,10,37)
    for(let i=0;i<5;i++)rect(c,'#7c5450',29,top+24+i*6,8,2)
    line(c,'#281a23',2,29,top+11,29,top+16,36,top+18,40,top+16,41,top+7)
    c.restore()
  }
  if(view && view.inside)interior(c,art,lo,hi,top,b,no)
  else {
    railSprite(c,art,'coach',3,lo+2,top+6,hi-lo-4,b-top-12)
    const tag=lo+(hi-lo)*.4
    for(let j=0;j<3;j++)line(c,'#f9c985',2.7,tag+j*6,top+6,tag+j*6-6,top+17)
  }
  for(const pos of [x+31,x+w-65])frameAt(c,pos,crest,34,2,-13,24,dir,dull,null,4)
  rect(c,'#171224',lo-10,top,hi-lo+20,8)
  rect(c,'#984131',lo-9,top+1,hi-lo+18,5)
  for(let u=lo-4;u<hi+8;u+=14)pin(c,u,top+3,.92)
  line(c,'#ffad5c',1,l,top,r,top)
  rect(c,'#1e1924',l,b-5,r-l,5)
  line(c,'#ecaf78',1.2,l,b-4,r,b-4)
  for(let u=l+7;u<r-2;u+=20)line(c,'#765149',1,u,b-4,u+3*dir,b-5)
  endShutter(c,lo,top+4,b-2,openBack)
  endShutter(c,hi,top+4,b-2,openFront)
}
function armorEndShort(c,d,h){
  for(let j=6;j<d-2;j+=6)rect(c,ink,j,3,3,h-5)
}


// Cylindrical shell. Bands are arcs wrapped around the near half of the
// barrel. The end ellipse and the small catwalk follow the same projection.
function tank(c,item,dir) {
  const {x,w}=item
  const radius=(232-roof)/2,cy=roof+radius, d=30, dx=Math.abs(dir)*d
  const l=x+33, r=x+w-33

  const left=l-dir*24,right=r-dir*24
  for(const point of [l+22,r-22]){
    const stand=frameAt(c,point-17,238,34,15,-22,44,dir,dull,armorEndShort)
    stripe(c,stand.l+3,stand.top+3,27,6)
  }
  c.save();c.translate(x+w/2,cy);if(dir<0)c.scale(-1,1)
  const half=w/2-33
  const cool=item.no===9
  const body=cool?ramp(c,0,-radius,0,2*radius,'#829397','#c5d0c3','#56707e','#41586a','#243348','#232534','#121622'):ramp(c,0,-radius,0,2*radius,'#ca9363','#f1cd9e','#8d837d','#727078','#403c4b','#1e2430','#17121d')
  ellipse(c,-half,0,dx+2,radius,body,ink,3)
  rect(c,body,-half,-radius,2*half,2*radius)
  line(c,'#271c2b',2,-half,radius,half,radius)
  line(c,'#ffdc8c',1.3,-half,-radius,half,-radius)
  c.save()
  c.beginPath()
  c.rect(-half-1,-radius,2*half+1,2*radius)
  c.clip()
  for(let j=0;j<830;j++) {
    const u=Math.sin(j*798.83)*318.217%1,v=Math.cos(j*32.27)*143%1
    rect(c,j%3?'#2d273331':'#ffe0a238',u*half,v*(radius-2),.7+Math.abs(u*1.2),.72)
  }
  rect(c,cool?ramp(c,0,-4,0,10,'#efa750','#c06831','#a5441e'):ramp(c,0,-4,0,10,'#b85140','#a43224','#6e211d'),-half,-4,2*half,9)
  rect(c,'#f1b87c',-half,-4,2*half,1)
  rect(c,'#ffdfae88',-half,-24,2*half,1)
  c.restore()
  function arc(x,w,color) {
    c.beginPath()
    for(const edge of [-1,1])for(let i=0;i<=38;i++){
      const phase=(edge===1?38-i:i)*Math.PI/38
      c.lineTo(x+edge*w/2+4*Math.cos(phase)-dx*Math.sin(phase),-radius*Math.cos(phase))
    }
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  for(const v of [-.89,-.6,-.19,.24,.6,.94]) {
    const k=v*half
    if(Math.abs(v)===.6) {
      arc(k,14,'#251525');arc(k,11,cool?'#31506c':'#8e302b')
      arc(k-3,1.3,'#ee8052');arc(k+4,1,'#ef8750')
      for(let a=0;a<7;a++){
        const u=(a+1)/8
        pin(c,k+4*Math.cos(Math.PI*u)-dx*Math.sin(Math.PI*u),-radius*Math.cos(Math.PI*u),1.12)
      }
    }else {
      arc(k,1.5,'#382c37');arc(k+1,1,'#e3bc84')
    }
  }
  if(dx>0){
    const cap=ramp(c,half-dx,-radius,0,2*radius,'#c59072','#79696a','#493542','#352733','#171727')
    ellipse(c,half,0,dx,radius,cap,ink,2.5)
    ellipse(c,half+.62,0,dx*.95,radius*.94,cap,'#efae72',1.15)
    ellipse(c,half+2,0,dx*.79,radius*.81,cap,'#2b2229',1.75)
    ellipse(c,half+3,-.9,dx*.68,radius*.67,'#25192741','#a17466',.9)
    for(let i=0;i<12;i++)pin(c,half+1+dx*.89*Math.cos(tau*i/12),(radius*.88)*Math.sin(tau*i/12),.72)
    line(c,'#efac6a',1,half-dx*.45,-16,half-3,-21,half+5,-21)
    stripe(c,half-dx*.48,7,dx,4)
  }
  c.restore()
  const ux=x+w*(cool ? .57 : .45)
  // A single low inspection hatch follows the crown. No second ladder
  // or horizontal walkway crosses the tank or extends over the coupler.
  const y0=roof+1, sy=y0+4, h=8.5
  frameAt(c,ux-24,y0+4,48,3.8,-12,24,dir,dull,null,4)
  const top=ramp(c,0,y0-7,0,9,'#d9a663','#755044','#181828')
  rect(c,top,ux-8,y0-6,21,6)
  ellipse(c,ux+2,y0-5.9,12,3,top,ink,1.35)
  ellipse(c,ux+2,y0-6.35,10,2,'#2e2b35','#fcd282',.96)
  railings(c,ux-24+12*dir,y0-4,48,h)
  depthRail(c,ux+24,-12,24,y0,h,dir)
  depthRail(c,ux-24,-12,24,y0,h,dir)
  steps(c,ux-12*dir-7,sy-2,242,14)
  for(const e of [l+24,r-23]){
    const pivot=e-dir*17
    rect(c,ink,pivot-11,228,22,9)
    rect(c,'#7e3931',pivot-9,228,18,5)
    for(const a of [-6,5])pin(c,pivot+a,231)
  }
  const caution=left+(right-left)*.73
  face(c,ink,caution-8,cy,caution,cy-8,caution+8,cy,caution,cy+8)
  face(c,'#e3a241',caution-6,cy,caution,cy-6,caution+6,cy,caution,cy+6)
  rect(c,ink,caution-1,cy-4,2,5);rect(c,ink,caution-1,cy+2,2,1)
  // Service cage. Its two short returns sit directly on the deck.
  const ex=dir>0?x+w-4:x+4,ox=dir>0?ex-17:ex+17
  railings(c,Math.min(ex,ox)+dir*21,237-21/recede,17,20)
  depthRail(c,ex,-21,42,237,20,dir)
  railings(c,Math.min(ex,ox)-dir*21,237+21/recede,17,20)
  for(const j of [ex,ox]) {
    const hx=j-dir*21,hy=237+21/recede
    rect(c,ink,hx-2.2,hy-1.7,4.5,3)
    pin(c,hx,hy-.7,.85)
  }
}

// A closed service boxcar, with its side sliding doors opened just enough
// for the boarding hatch. The roof follows the same 3:1 projection as the sill.
function van(c,art,item,dir){
  const {x,w}=item
  const {l,r,top,b}=frameAt(c,x+2,baseHeight,w-4,bodyHeight-4,-side,span,dir,blue,(cc,d,h)=>{
    for(let k=4;k<d;k+=7){
      rect(cc,'#121524',k,4,4,h-6)
      rect(cc,'#967060',k+3,4,.7,h-6)
    }
    for(const xx of [4,d-6]) {
      rect(cc,'#181523',xx,1,4,h-2)
      rect(cc,'#a26b4e',xx,2,1,h-4)
      for(let i=1;i<=4;i++)pin(cc,xx+1,i*(h/5),.74)
    }
    for(const y of [12,46,76])line(cc,'#605055',1.6,2,y,d-1,y)
    rect(cc,'#181a26',6,36,18,8)
    for(let i=0;i<3;i++)rect(cc,'#cfb778',8,37+2*i,7+i*3,1)
    steps(cc,d-19,6,h-7,10,'#bb734c')
  },0)
  // All closed vans share one folded steel roof and one set of end planes.
  // A flat roof makes the two eaves, seam caps and both ends truly parallel.
  const lip=frameAt(c,x,crest+4,w,4,-side,span,dir,steel,null)
  const startX=lip.l,stop=lip.r,y=lip.top,back=lip.u,step=lip.k
  for(let j=0;j<w-2;j+=23){
    const width=Math.min(22,w-1-j),a=startX+j+1
    face(c,ramp(c,0,back,0,y-back,'#a99180','#716e72','#596174','#485064'),a,y,a+step,back,a+step+width,back,a+width,y)
    line(c,'#1d1926',1.86,a,y,a+step,back)
    line(c,'#ca9e79',.83,a+1.1,y,a+step+1.1,back)
  }
  for(const u of [startX,stop]){
    line(c,'#121929',2.34,u,y,u+step,back)
    line(c,'#edb875',1.1,u,y-.54,u+step,back-.54)
  }
  line(c,'#ffc575',1,startX+step,back,stop+step,back)
  line(c,'#1b1e2d',2,startX,y+1,stop,y+1)
  line(c,'#ffc575',.97,startX,y,stop,y)
  for(let u=startX+8;u<stop-3;u+=23)pin(c,u,y+2.9,.72)
  const mid=(l+r)/2
  for(let u=l+3;u<r;u+=18){
    rect(c,ink,u,top+1,4,88)
    rect(c,'#735847',u+.6,top+1,1.75,90)
    pin(c,u+2,top+5,.82);pin(c,u+2,b-6,.82)
  }
  for(let j=0;j<9;j++)line(c,'#060f2447',1.5,l+1,top+8+j*10,r-3,top+8+j*10)
  const door= Math.round(w*.27)
  const edge=mid-door*.65
  rect(c,'#131325',edge-2,top+2,door+6,88)
  railSprite(c,art,'coach',0,edge,top+3,door,86)
  rect(c,'#0e122c5e',edge,top+3,door,86)
  const start=mid+w*.024
  frameAt(c,start+(side+3)*dir,baseHeight,door,86,-side-3,3,dir,dull,null)
  for(let j=0;j<9;j++) {
    rect(c,'#191927',start+3,top+9+j*8,door-7,2)
    rect(c,'#92685c',start+3,top+11+j*8,door-7,.86)
  }
  for(const u of [start+6,start+door-7]){
    line(c,'#1d1521',3.5,u,top+8,u,b-3)
    line(c,'#b17755',1,u,top+10,u,b-5)
  }
  led(c,edge+10,top+5,17)
  line(c,'#c07c51',1.1,edge-3,top+1,start+door+9,top+1)
  if(item.load==='tail'){
    railings(c,l+4,top-4,49,20)
    // Two tiedown cleats and the hinge are also the boarding targets.
    for(const u of [l+11,l+51]){
      rect(c,ink,u-4,top-26,8,6)
      led(c,u-3,top-25,6,false)
    }
    rect(c,ink,l-8,top-2,16,9)
    pin(c,l-3,top+2,2)
    steps(c,l+4,top-6,b+3,12)
    led(c,l-4,b-10,6)
  }else{
    stripe(c,r-49,b-12,31,7)
    steps(c,r-16,top-2,b)
  }
}

// A cooler is one wagon. Both fans and the exchanger sit behind the
// same sill, not three full-depth containers occluding one another.
function exchanger(c,x,y,w,h){
  rect(c,'#110f1c',x,y,w,h)
  rect(c,ramp(c,0,y,0,h,'#352630','#151f2b','#243241'),x+2,y+2,w-4,h-4)
  for(let u=x+4;u<x+w-3;u+=3.4) {
    rect(c,'#0c1520',u,y+3,2.4,h-6)
    rect(c,'#54717b',u,y+5,.83,h-10)
  }
  for(let v=y+7;v<y+h-2;v+=8){
    line(c,'#090e19',1.9,x+2,v,x+w-2,v)
    line(c,'#4a4a52',.8,x+3,v,x+w-3,v)
  }
  for(const u of [x-1,x+w-3]){
    rect(c,'#261f2b',u,y-1,4,h+2)
    rect(c,'#826259',u+.6,y,1.25,h)
    pin(c,u+2,y+3,.93)
    pin(c,u+2,y+h-3,.93)
  }
}

function shroud(c,x,y) {
  const bevel=ramp(c,0,y-31,0,62,'#d9a577','#74635f','#404558','#1c283a','#4c4250')
  rect(c,'#141425',x-32,y-32,64,64)
  rect(c,bevel,x-31,y-31,62,62)
  rect(c,'#1a2230',x-30,y-29,60,59)
  for(const d of [-1,1])for(const f of [-1,1])pin(c,x+26.5*d,y+26.5*f,1.55)
  ellipse(c,x,y,28.5,28.5,'#171525','#11101c',2)
  ellipse(c,x,y,27,27,'#081523',bevel,2)
  ellipse(c,x,y,24,24,'#0a121e','#706057',.8)
  for(let i=0;i<12;i++)pin(c,x+26.8*Math.cos(i*tau/12),y+26.8*Math.sin(i*tau/12),.78)
}

// Only the impellers rotate. The guard bars stay bolted to the side.
function impeller(c,x,y,turn) {
  c.save()
  c.translate(x,y)
  ellipse(c,0,0,23.45,23.45,'#0a121c')
  c.save()
  c.rotate(turn)
  for(let i=0;i<8;i++){
    c.rotate(tau/8)
    face(c,'#224052',-3,-5,-9,-18,-6,-21,1,-23,4,-19,1,-7)
    face(c,'#487880',-4,-6,-9,-18,-6,-21,1,-22,-2,-18)
    line(c,'#72d7d6',.87,-3,-7,-8,-18,-6,-20)
  }
  c.restore()
  ellipse(c,0,0,18,18,'#0b142539','#142530',1.35)
  for(let n=0;n<4;n++) {
    c.rotate(Math.PI/2)
    line(c,'#10111c',3.2,0,-4,0,-24)
    line(c,'#675855',.75,1,-4,1,-23)
  }
  ellipse(c,0,0,8.3,8.3,'#1b212f','#8d7060',1.07)
  ellipse(c,0,0,5.2,5.2,'#217383','#12212d',1.6)
  ellipse(c,0,0,3.2,3.2,'#93f4e9','#31baca')
  c.restore()
}

function fanCenters(left,right) {
  return [left+66,right-66]
}

export function coolFans(c,car,turn){
  const item=loadFrame(shapeOf(car,0))
  const left=item.x+side+3
  for(const cx of fanCenters(left,left+item.w-6))impeller(c,cx,199,turn)
}

function coolingBay(c,l,r,top,b,dir) {
  const width=r-l
  rect(c,'#0d101b',l+3,top+5,width-6,b-top-11)
  // One shallow reveal around all three bays.
  const lip=6*dir
  const edge=dir<0?r-3:l+3
  face(c,'#604541',edge,top+7,edge+lip,top+5,edge+lip,b-9,edge,b-7)
  face(c,'#94705c',l+3,b-7,l+3+lip,b-9,r-3+lip,b-9,r-3,b-7)
  rect(c,ramp(c,0,top,0,b-top,'#100e1b','#2b3743','#18243a','#101220'),l+9,top+8,width-18,b-top-19)
  for(const v of [top+11,b-12]){
    pipes(c,[l+16,v,l+24,v+2,r-24,v+2,r-16,v],2.3,ink,'#b57241')
    for(let k=0;k<6;k++)rect(c,'#292637',l+23+k*45,v-1,3,6)
  }
  for(const cx of fanCenters(l,r)){
    shroud(c,cx,199)
    impeller(c,cx,199,0)
  }
  for(const x of [l+13,r-26])exchanger(c,x,169,13,60)
  const mid=(l+r)/2
  exchanger(c,mid-36,168,72,62)
  for(const x of [mid-22,mid+19]) {
    rect(c,'#252230',x,169,3,60)
    rect(c,'#987652',x,169,1,60)
  }
  for(const u of [l+27,l+101,r-104,r-30]){
    rect(c,ink,u,top+3,4,bodyHeight-8)
    rect(c,'#544853',u+.9,top+4,2,bodyHeight-12)
    line(c,'#ad7e60',.75,u+.7,top+6,u+.7,b-8)
    for(const y of [top+7,b-9])pin(c,u+2,y,.88)
  }
  for(const v of [top+2,b-7]){
    rect(c,'#190f1c',l+2,v,width-4,6)
    rect(c,'#655458',l+3,v+.8,width-6,3.2)
    line(c,'#ad805b',.9,l+3,v+.6,r-3,v+.6)
    for(let u=l+7;u<r-5;u+=13)pin(c,u,v+2.65,.76)
  }
  for(const x of [l+48,r-84]){
    rect(c,'#1c1722',x,top+4.8,36,5)
    line(c,'#ffb069',2.1,x+5,top+9,x+31,top+9)
    line(c,'#fff0a8',.95,x+6,top+9,x+30,top+9)
  }
  for(const x of [l+8,r-24])stripe(c,x,b-8,16,5)
  c.save()
  c.transform(1,0,dir,-1/recede,mid,top)
  rect(c,'#372837',-37,12,74,38)
  rect(c,'#1d2331',-35,14,70,34)
  for(let j=0;j<6;j++)rect(c,'#897561',-34,16+j*5,68,2.5)
  c.restore()
}

function machinery(c,art,item,dir) {
  const {x,w,load}=item
  const {l,r,top,b}=freightFrame(c,x+3,w-6,dir,steel,armorEnd,16)
  if(load==='cooler')coolingBay(c,l,r,top,b,dir)
  else {
    railSprite(c,art,'coach',2,l+2,top+2,r-l-4,bodyHeight-4)
    for(const end of [l+5,r-32])steps(c,end,top+5,b-5,10,'#b6845b')
    rect(c,'#0c10253c',l+2,top+2,r-l-4,bodyHeight-4)
  }
  for(const v of [l+3,r-4]){
    rect(c,ink,v-1.6,top+1,3,bodyHeight-2)
    for(let k=0;k<4;k++)pin(c,v,top+6+27*k,.72)
  }
}

function brakeStand(c,art,item,dir) {
  const {x,w}=item
  const p=freightFrame(c,x+2,w-4,dir,red,ribDoors,20)
  const center=(p.l+p.r)*.5
  for(const u of [p.l+56,p.r-90]){
    rect(c,ink,u,p.top+7,34,78)
    for(let f=0;f<8;f++)rect(c,'#72433b',u+3,p.top+10+f*9,28,6)
  }
  for (const at of [p.l+6,p.r-45]) {
    rect(c,ink,at,p.top+6,39,19)
    rect(c,'#233243',at+2,p.top+8,35,15)
    for(const v of [3,10,22])line(c,'#655f66',1.32,at+v,p.top+21,at+v+5,p.top+9)
    rect(c,'#98786b',at+2,p.top+23,35,1.35)
  }
  for(const at of [p.l+6,p.r-43]){
    rect(c,'#211828',at,184,37,43)
    for(let n=0;n<8;n++)rect(c,'#714040',at+2,187+n*5,33,2)
  }
  rect(c,ink,center-26,158,52,76)
  rect(c,ramp(c,0,159,0,74,'#2d1d2b','#492739','#141222'),center-24,160,48,70)
  for(let i=0;i<5;i++)rect(c,'#201925',center-20,165+i*13,40,2)
  for(const u of [center-25,center+22]) {
    rect(c,'#ac5f44',u,159,3,74)
    for(const y of [162,186,209,230])pin(c,u+1.5,y)
  }
  c.save()
  c.translate(0,21)
  const foot=frameAt(c,center-10,207,20,5,-9,18,dir,dull,null)
  for(const d of [3,16])pin(c,foot.l+d,foot.top+2)
  const post=frameAt(c,center-5,202,10,34,-6,12,dir,red,null)
  line(c,'#e6a361',1.2,post.l+2,post.top+2,post.l+2,post.b-2)
  frameAt(c,center-8,181,16,16,-10,19,dir,dull,null)
  const cy=172
  line(c,ink,7,center,cy,center-14*dir,cy+14/recede)
  line(c,'#997063',4.8,center,cy,center-14*dir,cy+14/recede)
  const u=center-dir*17,y=cy+17/recede
  c.save()
  c.translate(u,y)
  c.transform(1,.085*dir,0,1,0,0)
  for(const d of [5,3,1,0]){
    const xx=dir*d,yy=-d/recede
    c.strokeStyle=d===5?ink:d===3?'#834028':d===1?'#472436':'#d16438'
    c.lineWidth=d===0?2.9:4
    c.beginPath()
    c.ellipse(xx,yy,13,14,0,0,tau)
    c.stroke()
  }
  for(let j=0;j<6;j++){
    const dx=Math.cos(tau*j/6)*12,dy=Math.sin(tau*j/6)*13
    line(c,ink,3.4,0,0,dx,dy)
    line(c,'#d47b43',1.8,0,0,dx,dy)
    line(c,'#ffcd72',.56,0,-.5,dx,dy-.5)
  }
  c.strokeStyle='#ffd67a';c.lineWidth=1;c.beginPath()
  c.ellipse(0,-.6,13.2,14.5,0,Math.PI,1.87*Math.PI);c.stroke()
  ellipse(c,0,0,5,5,'#984532',ink,1.4)
  ellipse(c,-dir*2,.7,3,3,'#cba770','#33202b')
  pin(c,-dir*2,.7,.96)
  const grip=-11*dir
  pipes(c,[grip,6,grip-4*dir,7.34],3.5,ink,'#f99e33')
  ellipse(c,grip-4*dir,7.3,2.2,2.2,'#fbcc6d',ink,.85)
  c.restore()
  c.restore()
  led(c,p.r-10,p.top+2,8)
  stripe(c,p.l+2,p.b-9,w-8,7)
}
export function shapeOf(car,off){
  return {...car,x:car.x-off-wagonShift+23,w:car.w-47}
}
function loadFrame(frame) {
  if(frame.load==='tank' || frame.load==='tail')return frame
  return {...frame,x:frame.x+recess,w:frame.w-recess}
}

export function freightUnit(c,art,frame,dir,roll,view){
  const {l}=flatCar(c,art,frame,dir,roll)
  const item=loadFrame(frame)
  const {x,w,no,load}=item
  if(load==='tail'||load==='inspection')van(c,art,item,dir)
  if(load==='tank')tank(c,item,dir)
  if(load==='battery'||load==='cooler')machinery(c,art,item,dir)
  if(load==='cargo'||load==='goods') {
    const redOxide=['#371e28','#70302d','#a53e30','#d99d59']
    const slate=['#1b2130','#303849','#536371','#7f9caa']
    const paint=no===7||no===5||no===13?redOxide:no===6?blue:slate
    box(c,x+4,w-8,paint,dir,(load==='goods'?'R':'B')+(31+no*4))
    const edge=x-side*dir
    for(const pos of [edge+6,edge+w-7]){
      rect(c,ink,pos-4,241,9,6)
      rect(c,'#bf6932',pos-3,242,7,3)
      rect(c,'#ffce6b',pos-2,242,4,1)
    }
  }
  if(load==='armor')armor(c,art,item,dir,view)
  if(load==='brake')brakeStand(c,art,item,dir)
  const px=l+Math.min(15,w*.22)
  rect(c,ink,px,245,32,10)
  caption(c,px+2,253,'03·'+String(no).padStart(2,'0'),'#fee9be',8)
}


// Only the cutaway changes when the player enters a van. The ends,
// running gear and roof are anchored to the very same body as before.
export function openArmor(c,art,car,state,t) {
  const progress=door=>door.hp?0:Math.min(1,(t-door.at)/.32)
  armor(c,art,loadFrame(shapeOf(car,0)),-1,{
    rear:progress(state.rear),front:progress(state.front),inside:state.inside
  })
}

export function rollingWheels(c,art,car,turn){
  const {x,w}=shapeOf(car,0)
  for(const f of [.142,.858])truck(c,art,x+side+w*f,rail,turn)
}
