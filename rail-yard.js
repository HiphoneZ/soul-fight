import { rect,line,glow,ramp } from './render.js'
import { railSprite,railLabel } from './rail-atlas.js'
import { floor } from './sectors.js'
import { stationAngle, runningRail } from './rail-coast.js'
import { express, wheelSet, locomotive, deckTop, endWall, trackBed, steelFace } from './rail-gear.js'
import { footboard, engineOffset } from './rail-freight.js'
import { engineLength } from './rail-engine.js'
import { components, expressLine, railLine, engineWidth, platformRail } from './rail-route.js'
import { rollingSection, trainLength } from './rail-stock.js'

const clamp=x=>Math.min(1,Math.max(x,0))
const curve=v=>v*v*(3-2*v)
const glide=v=>curve(clamp(v))
const mod=(x,n)=>x-n*Math.floor(x/n)

function car(c,art,x,y,w,h,i,travel,dir=1) {
  const wheel=w*.269
  const track=y+h+wheel*.337
  for(const left of [x+w*.04,x+w*.68])wheelSet(c,art,left,track,wheel,travel/(wheel*.116))
  const inset=Math.min(24,w*.077)*Math.abs(dir)
  const near=x+(dir<0?inset:0)
  endWall(c,dir<0?near:x+w-inset,y,h,dir*Math.min(1.6,w*.077/15))
  railSprite(c,art,'coach',i,near,y,w-inset,h)
  deckTop(c,near,y+1,w-inset,false,Math.min(8,w*.077/3),dir)
  rect(c,'#140f20',near+3,y+h-2,w-inset-7,4)
  line(c,'#ec9866',.74,near+4,y+h-2,near+w-inset-3,y+h-2)
  for(const offset of [.34,.58]){
    const cx=near+(w-inset)*offset
    rect(c,'#181627',cx-4,y+h+1,w*.1,h*.092)
    rect(c,'#5f4952',cx-2,y+h+2,w*.09,1.6)
  }
  rect(c,ramp(c,0,y+3,0,h-3,'#07081944','#04091a08','#06071256'),x+4,y+3,w-16,h-6)
}

// The passing train and its track share the same station origin. Only
// the lamps reach into view before the nose crosses the left edge.
function arrival(c,g,reduced,edge) {
  const art=g.image.extras
  const {engineX}=g.rail
  const offset=edge+engineX-trainLength(g)-g.rooms[5].x0
  const x=offset+g.end+engineOffset
  const dir=stationAngle(g)
  const roll=reduced?0:engineX
  for(const r of g.rooms) {
    if(!r.cars.length || offset+r.x0>588 || offset+r.x1<-10)continue
    rollingSection(c,g,r,offset+r.x0,platformRail,roll,dir)
  }
  if(x<522){
    locomotive(c,art,x,platformRail,engineWidth,roll/10.5,true)
    c.save()
    c.translate(x,platformRail)
    c.scale(engineWidth/engineLength,engineWidth/engineLength)
    c.translate(0,-railLine)
    footboard(c,true)
    c.restore()
  }
  const shade=glide((x+398)/235)*(1-.64*glide((offset+g.rooms[5].x0)/390))
  rect(c,ramp(c,0,42,0,226,'#1a163500','#29152c'+Math.round(114*shade).toString(16).padStart(2,'0')),0,42,512,201)
}

// The freight line behind the parked van is continuous. Each piece of
// grade advances in world space with the same tie pitch on either side.
function yardRail(c,g,cam,turnout) {
  const bed=g.image.sleepers,begin=turnout-556
  const y=201, angle=stationAngle(g)
  function span(from,to,base,grade) {
    const l=Math.max(0,from),r=Math.min(512,to)
    if(l>=r)return
    c.save()
    c.beginPath()
    c.rect(l,-8,r-l+.5,305)
    c.clip()
    c.transform(1,grade,0,1,0,base-from*grade)
    trackBed(c,bed,0,cam,512,angle)
    c.restore()
  }
  span(0,begin,y,0)
  if(turnout>0 && begin<512) {
    // Ease the far siding onto platform height over the whole switch yard.
    const height=platformRail-y
    for(let i=0;i<6;i++){
      const u=i/6,v=(i+1)/6
      span(begin+u*556,begin+v*556,y+height*curve(u),height*(curve(v)-curve(u))*6/556)
    }
  }
  span(turnout,512,platformRail,0)
}

// The lower line supports the stationary car. Its switch converges with
// the main line under the points, without painting over the passing train.
function sidingTrack(c,cam,points) {
  if(points<0)return
  const y=227
  for(let x=-(cam%20)-20;x<Math.min(points,540);x+=20) {
    const h=glide(1-(points-x)/425)
    const top=y-22-(y-platformRail)*h
    line(c,'#151321',6,x,top+22,Math.min(points,x+49),top+6)
    line(c,'#86604c',2.5,x,top+22,Math.min(points,x+49),top+6)
  }
  for(const offset of [-16,0]){
    const xy=[]
    for(let x=-8;x<Math.min(points,528);x+=12)
      xy.push(x,y+offset-(y-platformRail+(offset?6:0))*glide(1-(points-x)/425))
    if(points<528)xy.push(points,platformRail+(offset?-22:0))
    if(xy.length<4)continue
    line(c,'#100f1d',4,...xy)
    line(c,'#975741',2.3,...xy)
    line(c,'#ffda98',1,...xy.map((k,i)=>i%2?k-1:k))
  }
}

// A sliding van door and four steps, visible even before the ambush.
function sidingCar(c,art,left,gap) {
  const x=left+527,top=131,foot=199
  car(c,art,left+369,foot-85,313,85,1,0)
  rect(c,'#130e1b',x-32,top-4,65,foot-top+6)
  rect(c,ramp(c,0,top,0,67,'#0b101e','#281a24','#614437'),x-28,top,56,67)
  for(let j=-23;j<28;j+=9)rect(c,'#0e1120',x+j,top+9,2,50)
  rect(c,'#2b1920',x-13,top+2,26,5)
  rect(c,'#ffcf7d',x-9,top+3,18,2)
  for(const side of [-1,1]){
    c.save()
    c.translate(x+side*gap,top)
    c.scale(side,1)
    rect(c,'#161320',-1,0,31,68)
    rect(c,ramp(c,0,0,0,68,'#72454b','#463040','#241d2f'),1,1,28,64)
    for(let k=3;k<64;k+=8){
      rect(c,'#211622',4,k,23,4)
      rect(c,'#916057',4,k,23,.8)
    }
    rect(c,'#e88e42',1,1,2,64)
    c.restore()
  }
  line(c,'#120f20',4,x-65,top-2,x+65,top-2)
  line(c,'#ad8669',1.4,x-65,top-3,x+65,top-3)
  for(let j=0;j<=6;j++){
    const u=x-23+j*1.75,y=foot+6.6*j
    rect(c,'#161223',u,y,47,6.8)
    rect(c,'#6b5350',u+1,y,45,3)
    rect(c,'#ebb06b',u+1,y,45,.96)
  }
  for(const dx of [-24,24]){
    line(c,'#211324',3,x+dx,foot,x+dx,foot-18,x+dx+10,foot+26,x+dx+10,244)
    line(c,'#ec9e4f',1.1,x+dx,foot,x+dx,foot-18,x+dx+10,foot+26,x+dx+10,244)
  }
  rect(c,'#150f2d36',left+369,foot-85,313,85)
}

// Render scenery by the span of track the camera sees. Game events
// (opening a door, changing signals, dispatching the locomotive) still
// belong to the active room and never start just because it is visible.
export function trackView(c,g,cam,reduced) {
  const {room:r,time:t,rail:a,challenge:s,image:{extras:art}}=g
  const [yard,signal,junction,,departure]=g.rooms
  const turnout=junction.x0+603-cam
  yardRail(c,g,cam,turnout)
  sidingTrack(c,cam,turnout)
  if(cam<signal.x1) {
    if(r===yard || a.departureHorn){
      const tr=t*208-294
      if(tr<512) {
        railSprite(c,art,'transit',0,tr,125,219,76)
        glow(c,'#ffd570',tr+199,151,18,13,.68)
      }
      for(let i=1;i<5;i++)if(tr-i*184<514 && tr-i*184>-184)car(c,art,tr-i*184,130,181,55,i%2+1,reduced?0:tr)
    }
    rect(c,'#35163132',0,115,Math.min(512,signal.x1-cam),99)
  }
  const siding=signal.x0-cam
  if(siding+710>0 && siding+340<512) {
    const gap=r.index>signal.index?1:r===signal && s.opened?glide((t-s.openedAt)/.48):0
    sidingCar(c,art,siding,gap*29)
  }
  const x=junction.x0-cam
  if(x<518 && x+junction.width>=-10)railSprite(c,art,'iron',2,x+350,190,99,55)
  if(r!==departure)return
  const edge=departure.x0-cam
  if(a.warningAt && (!a.departAt || t-a.departAt<.62)) {
    const lit=glide((t-a.warningAt)/1.1)*(a.departAt?1-glide((t-a.departAt)/.62):1)
    c.save()
    c.globalAlpha=lit
    steelFace(c,ramp(c,0,0,164,0,'#ffbc52ae','#ffbc4229','#ffca5400'),0,85,176,94,176,178,0,113)
    glow(c,'#ffc558',0,229,148,9,.64)
    c.restore()
  }
  if(a.departAt)arrival(c,g,reduced,edge)
  if(!reduced && a.warningAt && (!a.departAt || t-a.departAt<1.6))for(let i=0;i<16;i++) {
    const q=mod(t*.89+.233*i,1)
    rect(c,'#ffc892a8',q*560-14,232-32*Math.sin(Math.PI*q*i),1,2)
  }
}

// A solid signal tower hides the join between the port and the viaduct.
// The approach rails finish under its wall, not in open water.
function signalHouse(c,x) {
  c.save()
  c.translate(x,0)
  const shade=ramp(c,0,-6,0,242,'#3c303e','#785146','#352632','#111829')
  rect(c,'#171424',-102,-9,54,257)
  rect(c,shade,-100,-9,50,250)
  for(let y=-6;y<104;y+=24) {
    rect(c,'#241e2f',-99,y,49,3)
    rect(c,'#b77953',-97,y,47,.8)
    line(c,'#241c2a',3,-94,y,-57,y+24,-95,y+24,-57,y)
    line(c,'#966650',1,-94,y,-57,y+24)
  }
  for(const px of [-104,-57]){
    rect(c,'#181725',px,-4,11,95)
    rect(c,'#866052',px+2,-2,5,90)
    rect(c,'#ffbb69',px+7,-3,1,89)
  }
  // Staff cabin, lit windows and the parapet above the far-side portal.
  rect(c,'#121426',-164,76,161,170)
  rect(c,shade,-159,79,153,164)
  rect(c,'#1a1929',-168,74,167,5)
  line(c,'#f6b15d',1.5,-166,74,-1,74)
  const glass=ramp(c,0,82,0,22,'#271932','#a3513e','#ffcb67')
  for(let u=-150;u<=-20;u+=16){
    rect(c,'#111328',u-1,81,15,23)
    rect(c,glass,u,82,12,20)
    rect(c,'#3d2636',u,94,12,1)
    rect(c,'#241b2d',u+5,82,1.5,20)
    line(c,'#fff6af56',1.4,u+2,91,u+7,82)
  }
  for(let j=0;j<4;j++){
    const u=-159+j*38
    rect(c,'#251c29',u,108,36,133)
    rect(c,ramp(c,u,0,35,0,'#352231','#79514d','#362636'),u+2,111,32,129)
    for(let k=0;k<8;k++){
      rect(c,'#181726',u+7,149+k*6,22,4)
      rect(c,'#a1644e',u+7,149+k*6,22,1)
    }
    line(c,'#2a1d29',5,u+3,238,u+32,201)
    line(c,'#b2775c',1.2,u+3,234,u+30,201)
  }
  rect(c,'#141427',-171,106,168,6)
  rect(c,'#ee9b5f',-168,106,169,1)
  for(const i of [-156,-81,-6]) {
    rect(c,'#271a28',i-4,108,8,140)
    rect(c,'#995c49',i-2,109,5,137)
    rect(c,'#ffc16c',i+2,109,1,136)
    for(let y=128;y<=244;y+=17)rect(c,'#362030',i-1,y,2,2)
  }
  rect(c,'#0a1320',-135,115,100,25)
  rect(c,'#d18752',-134,116,98,23)
  rect(c,'#1a2938',-133,117,96,20)
  c.font='bold 12px "Microsoft YaHei",sans-serif'
  c.fillStyle='#ffdc8f'
  c.fillText('◀  沿海快线',-122,132)
  c.restore()
}

export function expressWorks(c) {
  const {left,right}=expressLine
  signalHouse(c,left)
  rect(c,'#1a1b2e',right,93,132,155)
  rect(c,ramp(c,right,98,66,0,'#70443f','#2c2033','#191b2a'),right+4,98,126,144)
  for(let j=0;j<7;j++){
    rect(c,'#9b5743',right+4,107+j*19,109,2)
    rect(c,'#211627',right+4,109+j*19,109,3)
  }
  steelFace(c,'#352332',right,95,right+88,55,right+88,99,right,99)
  line(c,'#191828',8,right+2,94,right+133,35)
  line(c,'#ffb763',2,right+1,91,right+129,34)
  for(const i of [left,right]) {
    const dir=i===right?1:-1
    c.save()
    c.translate(i,0)
    c.scale(dir,1)
    rect(c,'#161623',0,113,17,135)
    rect(c,'#8f5647',2,116,13,128)
    for(let j=0;j<10;j++){
      line(c,'#17151f',6,4,120+j*12,13,129+j*12)
      line(c,'#f5b952',3.3,4,120+j*12,13,129+j*12)
    }
    rect(c,'#ffdc84',0,118,1.4,126)
    rect(c,'#1a1927',-6,233,24,15)
    rect(c,'#9e6354',-5,235,21,4)
    c.restore()
  }
}

// The runner and the express occupy the same track. Towers, the escape
// decks' far legs and the freight line all remain behind the passing car.
export function crossingTrain(c,g,r,reduced) {
  const {rail:a,image:{extras:art},time:t}=g,h=a.traffic
  const {left,right,warning,roof:y,nearRail}=expressLine
  const l=r.x0+left,w=right-left
  const active=h && t<h.clearAt
  c.save()
  c.beginPath()
  c.rect(l,0,w,nearRail+1)
  c.clip()
  if(active) {
    const age=t-h.at
    if(age<warning) {
      rect(c,ramp(c,0,y,0,86,'#e2282825','#e52d2542','#ec572883'),l,y,w,86)
      line(c,'#ff9d59',1.2,l,y,l+w,y)
      for(let i=0;i<21;i++) {
        const x=l+i*32+mod(reduced?0:-t*71,32)
        line(c,'#ffce77',1.65,x+7,253,x,247,x+7,241)
      }
      const beam=glide((age-warning+1.1)/1.1)
      glow(c,'#ffb344',l+w,207,183*beam,32,.65*beam)
    } else {
      express(c,art,h.x,nearRail)
      if(!reduced)for(let j=0;j<6;j++)line(c,'#ffbe68',.8,h.x+77+j*26,nearRail-3,h.x+118+j*26,nearRail-4)
    }
  }
  for(const sign of [-1,1]){
    const x=sign===1?l:l+w
    rect(c,ramp(c,x,0,27*sign,0,'#07071bca','#16122900'),x,91,27*sign,floor-91)
  }
  c.restore()
  for(const x of [l-15,l+w+15]) {
    const ink=active?'#ff4b31':'#65ffc0'
    rect(c,'#151421',x-7,142,14,21)
    rect(c,'#512e30',x-5,144,10,16)
    rect(c,ink,x-4,active?146:153,8,5)
    glow(c,ink,x,active?148:155,15,12,.69)
  }
}

export function deckTasks(c,g,r) {
  const {time:t,rail:a}=g
  if(r.id==='departure' || r.id==='switchJunction') {
    const open=r.id==='departure'?t-g.challenge.at>.87:!g.gate
    const x=r.x1-49
    const y=open?floor-32:floor-47
    rect(c,'#191426',x-7,floor-(open?54:39),14,14)
    glow(c,open?'#44ff9c':'#ff4d27',x,y,16,14,.77)
  }
  if(r.id==='coastalTrack' && a.traffic) {
    const {left,right,at}=a.traffic
    const remaining=expressLine.warning-(t-at)
    if(remaining>0){
      const x=Math.max(left+87,Math.min(right-87,g.camera+382))
      railLabel(c,'◀ 快车　'+remaining.toFixed(1)+' 秒　连按 K 跳上高台',x,181,'#ffcb85')
    }
  }
  if(r.id!=='departure')return
  // First-aid equipment belongs to the platform, not to the pickup row.
  // The case only lights and opens when somebody has to be revived.
  const bx=r.x0+487,by=floor-54
  const active=a.rescue && !a.revived
  rect(c,'#141624',bx-11,by-15,23,29)
  rect(c,'#695153',bx-10,by-14,20,26)
  rect(c,'#303847',bx-9,by-13,18,24)
  rect(c,'#edad6c',bx-10,by-14,20,1.2)
  for(const x of [bx-11,bx+9])for(const y of [by-10,by+5])rect(c,'#d39567',x,y,2,4)
  if(active)glow(c,'#56ffbb',bx,by,27,26,.89)
  rect(c,active?'#2bc884':'#326358',bx-6,by-8,12,12)
  rect(c,active?'#fffcdc':'#cbd7b5',bx-4,by-3.5,8,2.5)
  rect(c,active?'#fffcdc':'#cbd7b5',bx-1,by-6,2.5,8)
  rect(c,'#141723',bx-5,by+7,10,2)
  if(active) {
    const v=glide((t-a.departAt)/1.15)
    const x=bx+(g.p.x+24-bx)*v,y=by+(g.p.y-18-by)*v-46*Math.sin(v*Math.PI)
    glow(c,'#51ffbc',x,y,25,21,.73)
    rect(c,'#123845',x-10,y-8,20,16)
    rect(c,'#1b8962',x-9,y-7,18,14)
    rect(c,'#efffd4',x-5,y-2,10,4)
    rect(c,'#efffd4',x-2,y-5,4,10)
  }
  if(!g.gate && !a.board) {
    const cool=a.parts.length<components.length
    const text=cool?'飞爪材料 '+a.parts.length+'/3　→ 登车':'双爪就绪　→ 登车'
    if(a.release || a.engineX>512)railLabel(c,text,r.x1-84,196,'#ffe59a')
    for(let i=0;i<3;i++)line(c,'#ffde86',2.2,r.x1-42+i*10,213,r.x1-38+i*10,218,r.x1-42+i*10,223)
  }
}

// This is a HUD cue. Keep the hands, the last crate and Lin's line clear.
export function drawPartAssembly(c,art) {
  const x=227,y=67
  rect(c,'#0c1530ed',x-42,y-16,142,32)
  for(let i=0;i<3;i++)railSprite(c,art,'kit',i+1,x-38+23*i,y-10,20,21)
  line(c,'#ffce77',2,x+36,y-5,x+42,y,x+36,y+5)
  for(let j=0;j<2;j++)railSprite(c,art,'kit',4,x+49+20*j,y-11+j*4,26,22)
}

export function longBridge(c,g,cam,reduced) {
  const {rail:a,room:r,image:{extras:art},time:t}=g
  if(r.id==='escortGate' && a.tunnel) {
    const entering=glide((t-a.tunnel)/.92)
    const leaving=a.exit?glide((t-a.exit)/1.39):0
    if(leaving<1) {
      c.save()
      // Occlude the headland until the nose of the camera actually clears
      // the portal. A whole-screen fade used to paint the tower on the wall.
      const x=592-690*leaving
      const start=600*(1-entering)-68
      c.beginPath()
      c.moveTo(start-52,-5)
      c.lineTo(x+69,-5)
      c.quadraticCurveTo(x-11,36,x,132)
      c.lineTo(x,310)
      c.lineTo(start,310)
      c.lineTo(start,88)
      c.quadraticCurveTo(start,25,start-52,-5)
      c.closePath()
      c.clip()
      rect(c,ramp(c,0,0,0,288,'#050c18','#192035','#0b0a15'),-6,-6,524,300)
      const d=reduced?0:a.distance
      for(let n=0;n<5;n++){
        line(c,n===3?'#465668':'#0e1425',n===3?1.5:5,0,37+n*19,513,37+n*19)
      }
      for(let i=-mod(d*.66,184);i<530;i+=184) {
        rect(c,'#282e45',i,0,22,276)
        rect(c,'#40405c',i+5,0,5,275)
        rect(c,'#7d5360',i+12,0,4,280)
        line(c,'#090c19',15,i,140,i+30,75,i+154,75,i+184,140)
        line(c,'#484b61',4,i+1,139,i+31,78,i+154,78,i+184,139)
        rect(c,'#8effffc9',i+41,81,103,3)
        glow(c,'#58cbff',i+92,85,90,39,.24)
        rect(c,'#18182b',i,129,184,7)
        for(let j=0;j<6;j++)
          line(c,'#ffc843',2,i+j*29,134,i+10+j*29,129)
      }
      if(start>-60)for(let i=0;i<20;i++)line(c,'#fdc852',7,start,i*14,start+10,i*14+10)
      if(leaving>0) {
        rect(c,ramp(c,x-69,0,69,0,'#18112f00','#68436c','#fe9467'),x-69,0,69,243)
        for(let i=0;i<20;i++)line(c,'#271d2c',7,x-9,i*14,x+1,i*14+10)
      }
      // The portal occludes the sea and the sky, never the running rail.
      runningRail(c,g,cam,d)
      c.restore()
      if(!reduced && leaving>0 && leaving<1)glow(c,'#ffbf79',x+5,94,82,158,.26)
    }
  }
}
