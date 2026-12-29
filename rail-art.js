import { railSprite, railLabel, drawRailCart } from './rail-atlas.js'
import { trackView,deckTasks,longBridge,crossingTrain,expressWorks } from './rail-yard.js'
import { guardDeck, drawSentry } from './rail-sentry.js'
import { drawDragon, loadingAhead } from './dragon-art.js'
import { prepareLocomotive } from './rail-engine.js'
import { prepareRotor } from './rail-gun.js'
import { prepareClouds, convoyView, coastalSky, trafficSky, stationAngle } from './rail-coast.js'
import { deckTop, makeRailBed, roofSpan, steelFace } from './rail-gear.js'
import { roofHatches, serviceHatches, lockSignal, stationAccess, approachLights } from './rail-access.js'
import { deckEdge, railCar, wallPad, stationRelays, topSurface } from './rail-stock.js'
import { rollingWheels, openArmor, coolFans, roofFar, roofNear, halfDepth } from './rail-freight.js'
import { surface,rect,line,glow,ramp } from './render.js'
import { roof, components, antennaX, guardBase, expressLine, runningGauge } from './rail-route.js'
import { floor } from './sectors.js'
import { crateFlight } from './dune-surface.js'

const unit=value=>Math.min(1,Math.max(0,value))
const wrap=(n,w)=>n-w*Math.floor(n/w)
const smooth=n=>n*n*(3-2*n)

// Ground-level play stays between the two running rails up to the east
// portal. Sleepers and rail joints stay fixed to the route as the view pans.
function footTrack(c,r,limit) {
  const near=expressLine.nearRail,far=near-runningGauge
  c.save()
  c.beginPath()
  c.rect(0,far-3,limit,291-far)
  c.clip()
  rect(c,ramp(c,0,far-3,0,31,'#191926','#463233','#201c28'),0,far-3,limit,34)
  const stone=['#392c30','#73534a','#503b3e','#947060','#261d29']
  for(let i=0;i<limit*2;i++){
    const seed=Math.imul(i+1+r.x0,0x891ea7d)>>>0
    const x=seed%limit,y=far+1+(seed>>>14)%22
    rect(c,stone[(seed>>>9)%5],x,y,1+(seed%3),.75+(i%3)*.46)
  }
  for(let x=-(r.x0%27)-108;x<limit;x+=27) {
    steelFace(c,'#141521',x-1,near+4,x+11,near+4,x+93,far-2,x+79,far-2)
    steelFace(c,'#674540',x-1,near+2,x+8,near+2,x+83,far-1,x+73,far-1)
    line(c,'#b7825b',1,x,near+2,x+74,far-1)
    line(c,'#493338',.9,x+4,near+2,x+78,far-1)
    for(const shift of [0,runningGauge*3]){
      const y=near-shift/3,u=x+shift+6
      rect(c,'#121320',u-4,y-1,10,6)
      rect(c,'#a0765b',u-3,y-1,8,1.1)
    }
  }
  for(const y of [near,far]){
    rect(c,'#131324',0,y-1,limit,5)
    rect(c,'#8b4832',0,y+1,limit,2)
    rect(c,'#b59e8c',0,y-.55,limit,1.8)
    rect(c,'#ffe4ad',0,y-.65,limit,.8)
    for(let x=-(r.x0%162);x<limit;x+=162) {
      rect(c,'#261e2a',x,y-1,1.5,4)
      rect(c,'#533831',x-6,y+1,14,2.6)
      for(const u of [-4,1,5])rect(c,'#e7ab6c',x+u,y+1.4,1.1,1.2)
    }
  }
  rect(c,'#111320',0,near+5,limit,29)
  rect(c,'#624440',0,near+5,limit,3)
  for(let x=-(r.x0%56);x<limit;x+=56) {
    line(c,'#4a3540',3,x,near+8,x+27,287,x+54,near+8)
    rect(c,'#775247',x-2,near+7,6,3)
    rect(c,'#dc9357',x,near+7,1.5,1.5)
  }
  c.restore()
}

function stationFloor(c,r,art) {
  const pier=r.id==='departure'
  const crossing=r.id==='coastalTrack'
  const feet=pier?floor:expressLine.nearRail-runningGauge-1
  if(!pier)footTrack(c,r,crossing?expressLine.right:r.width)
  for(const s of r.platforms) {
    const x=s.x-r.x0
    if(s.ground && !pier) {
      if(crossing) {
        const start=expressLine.right
        rect(c,'#191a29',start,floor,r.width-start,44)
        deckTop(c,start,floor,r.width-start,false,5,1)
        deckEdge(c,start,floor,r.width-start,false)
      }
      continue
    }
    if(s.ground) {
      rect(c,'#0b1321',x,floor,s.w,41)
      for(let i=2;i<s.w;i+=80) {
        rect(c,'#81545a',x+i,floor+3,77,28)
        rect(c,'#473444',x+i+2,floor+5,73,25)
        rect(c,'#1b1b2c',x+i+5,floor+7,67,19)
        line(c,'#504150',4,x+i+6,274,x+i+33,256,x+i+71,274)
        for(let k=0;k<3;k++)rect(c,'#ffad54',x+i+27+8*k,floor+19,4,2)
      }
      line(c,'#967275',1.5,x,284,x+s.w,284)
    } else {
      for(const p of [x+7,x+s.w-10]) {
        rect(c,'#101827',p-3,s.y,8,feet-s.y)
        rect(c,'#7c5660',p-1,s.y,3,feet-s.y)
        rect(c,'#f3ae63',p,s.y,1,feet-s.y)
        rect(c,'#372939',p-5,feet-3,13,4)
        rect(c,'#bc8054',p-4,feet-3,11,1)
        line(c,'#283142',3,p,s.y+32,p+(p===x+7?26:-26),s.y+4)
      }
      for(let k=0;k<s.w-16;k+=27)rect(c,'#51333a',x+k,s.y-11,2,11)
      line(c,'#7e4c3d',1.6,x,s.y-11,x+s.w,s.y-11)
      line(c,'#ffc167',.65,x,s.y-12,x+s.w,s.y-12)
    }
    if(!pier)deckTop(c,x,s.y,s.w,false,s.ground?5:7,1)
    deckEdge(c,x,s.y,s.w,false)
  }
  railSprite(c,art,'kit',5,r.width-62,floor-62,26,60)
}

export function buildRailArt(g,backgrounds,art) {
  art.loco=prepareLocomotive(art)
  art.rotor=prepareRotor()
  art.roadbed=makeRailBed()
  const walls=g.rooms.map(r=>{
    if(r.cars.length)return surface(r.width+wallPad*2,288,2,c=>{
      c.translate(wallPad,0)
      railCar(c,r,art)
    })
    return surface(r.width,288,2,c=>{
      if(r.id==='coastalTrack')expressWorks(c)
      stationRelays(c,r)
      stationFloor(c,r,art)
    })
  })
  const clouds=prepareClouds(backgrounds['rail-estuary'],art.dusk)
  return {extras:art,walls,clouds,yard:backgrounds['rail-yard'],sea:backgrounds['rail-estuary'],sleepers:art.roadbed}
}

export function railDistance(c,g,cam,reduced) {
  const {room:r,rail:a}=g
  rect(c,'#0c1227',-7,-7,526,302)
  a.view=convoyView(g,cam,reduced)
  if(r.cars.length) {
    coastalSky(c,g,cam,a.distance,reduced)
    longBridge(c,g,cam,reduced)
  } else {
    trafficSky(c,g,cam)
    rect(c,ramp(c,0,137,0,249,'#0e1a3000','#18243388'),0,137,512,113)
    trackView(c,g,cam,reduced)
  }
}

function rollingGear(c,g,r,cam,reduced) {
  const {image,rail:a,time:t}=g, art=image.extras
  const distance=a.distance
  const rip=r.kind==='boss' && a.torn && a.rip
  if(rip) {
    // Remove the entire depth of the torn panel, including the far seam.
    const u=rip.x+halfDepth,v=u+rip.w,d=halfDepth*2
    c.save()
    c.beginPath()
    c.rect(r.x0-wallPad,0,r.width+wallPad*2,288)
    c.moveTo(u-d,roofFar-2)
    c.lineTo(v-d,roofFar-2)
    c.lineTo(v,roofNear)
    c.lineTo(v,169)
    c.lineTo(u,169)
    c.lineTo(u,roofNear)
    c.closePath()
    c.clip('evenodd')
  }
  c.drawImage(image.walls[r.index],r.x0-wallPad,0,r.width+2*wallPad,288)
  if(rip){
    c.restore()
    const u=rip.x+halfDepth,v=u+rip.w,d=halfDepth*2
    steelFace(c,ramp(c,0,134,0,100,'#231927','#0c1827','#313342'),
      u-d,roofFar,v-d,roofFar,v,roofNear,v,246,u,246,u,roofNear)
    // Buckled rails, exposed ribs and slack cable stay on the wreck even
    // after the crane lets go. The strike lane itself stays clear.
    for(let n=0;n<4;n++) {
      const x=u+6+12*n
      rect(c,'#191524',x,roof+6,10,84)
      line(c,'#583b3c',1,x,roof+6,x,237)
      line(c,'#3c2d35',1,x+1,193,x+8,193)
    }
    line(c,'#180f24',4,u-d,roofFar,u,roofNear,u,242)
    line(c,'#dc8d57',1.15,u-d,roofFar,u,roofNear,u,160)
    for(const x of [u,v]) {
      const sign=x===u?1:-1
      const lip=ramp(c,0,130,0,36,'#888189','#523239','#120f1c')
      steelFace(c,lip,x-d,roofFar,x,roofNear,x,roofNear+7,x-d,roofFar+5)
      line(c,'#130f23',2.8,x-d,roofFar,x,roofNear)
      line(c,'#f19d57',.95,x-d,roofFar-1,x,roofNear-1)
      for(let i=0;i<7;i++) {
        const pos=x-i*d/7,y=roofNear-i*(roofNear-roofFar)/7
        const edge=sign*(i%2?3:7)
        steelFace(c,i%2?'#be7444':'#70453e',pos,y,pos+edge,y+2,pos-5,y+1)
        line(c,'#ffc26a',.76,pos,y,pos+edge,y+2)
      }
      line(c,'#120e19',2.8,x+sign*3,roof+4,x+sign*3,roof+26,x+sign*13,roof+34,x+sign*8,roof+44)
      line(c,'#ab552b',1,x+sign*3,roof+4,x+sign*3,roof+26,x+sign*13,roof+34,x+sign*8,roof+44)
      if(a.speed && !reduced)glow(c,'#ff7726',x+sign*8,roof+44,5,5,.39+.22*Math.cos(25*t))
    }
  }
  for(const car of r.cars) {
    if(car.x+car.w<cam-110 || car.x>cam+742)continue
    if(car.hold && (!car.hold.rear.hp || !car.hold.front.hp))openArmor(c,art,car,car.hold,t)
    if(car.load==='cooler' && !reduced)coolFans(c,car,t*3.8)
    rollingWheels(c,art,car,reduced?0:distance)
    if(!reduced && a.speed && wrap(car.x+distance,290)<22) {
      const x=car.x+63
      glow(c,'#ff7c34',x,279,18,8,.78)
      for(let j=0;j<4;j++)line(c,'#ffde86',.7,x,279,x+j*3,276-j*2)
    }
  }
  topSurface(c,r)
  roofHatches(c,r,t,-1,0)
  serviceHatches(c,r,t)
  if(r.kind==='boss' && a.rip) {
    const p=a.rip
    if(a.torn) {
      const age=t-a.torn
      const u=smooth(unit(age/.49))
      const drop=Math.max(0,age-.47)
      if(drop<1.26) {
        c.save()
        c.translate(p.x+p.w/2+31*u-drop*236,roof-66*u+drop*(300*drop-103))
        c.rotate(-.26*u-(reduced?.31:3.1)*drop)
        roofSpan(c,-p.w/2,0,p.w,7+u*2)
        c.restore()
      }
      for(let k=0;k<5;k++)for(const d of [1,-1]) {
        const x=d===1?p.x:p.x+p.w
        const y=roof-1+k*2.5
        const tip=x+d*(k%2?5:10)
        line(c,'#131628',3,x,y,tip,y+3*k)
        line(c,'#e88546',.92,x,y-1,tip,y+3*k-1)
      }
    } else {
      const cue=g.challenge.target.combat
      const strain=cue.move==='tear'?smooth(unit((t-cue.at-.67)/.51)):0
      roofSpan(c,p.x,p.y,p.w,strain*7)
    }
  }
}

function supplyChest(c,art,box,t) {
  const {x,y,hp,part}=box
  if(hp===0) {
    for(let j=0;j<6;j++)rect(c,j%2?'#55424b':'#ae7452',x-17+j*6,y-1-j%3,4,2)
    return
  }
  const hit=t-box.hitAt<.08?1:0
  if(part)railSprite(c,art,'kit',0,x-14,y-28+hit,28,28)
  else {
    railSprite(c,art,'iron',hp<3?3:2,x-21,y-26+hit,42,26)
    rect(c,'#67423b',x-15,y-23,29,20)
    for(let j=0;j<4;j++)rect(c,'#bc7950',x-14,y-22+j*5,27,4)
    for(const i of [-1,1]) {
      line(c,'#4e3330',4,x-14,y-13+i*9,x+14,y-13-i*9)
      line(c,'#f5b577',2.5,x-14,y-13+i*9,x+14,y-13-i*9)
    }
  }
}

export function railRoom(c,g,r,cam,reduced) {
  const {time:t,image,rail:a}=g, art=image.extras
  if(Boolean(g.room.cars.length)!==Boolean(r.cars.length))return
  if(g.room.kind==='boss' && !g.entering && !a.view && r!==g.room)return
  if(r.id==='departure')for(const s of r.platforms)
    deckTop(c,s.x,s.y,s.w,false,s.ground?5:7,stationAngle(g))
  if(r.cars.length)rollingGear(c,g,r,cam,reduced)
  else {
    c.drawImage(image.walls[r.index],r.x0,0,r.width,288)
    if(r.id==='coastalTrack')crossingTrain(c,g,r,reduced)
    if(r.id==='departure')stationAccess(c,r,t)
  }
  lockSignal(c,r,t,r.index>g.room.index || r===g.room && g.gate)
  for(const box of r.covers)supplyChest(c,art,box,t)
  if(r!==g.room) {
    // The inspection car is already visible while the player is still
    // in R9. Its removable roof is intact until the actual tear in R10.
    if(r.kind==='boss') {
      const p=r.platforms.find(s=>s.tear)
      roofSpan(c,p.x,p.y,p.w,0)
      if(a.exit)loadingAhead(c,g,reduced)
    }
    return
  }
  for(const drop of a.loose) {
    if(drop.taken)continue
    const u=unit((t-drop.at)/crateFlight)
    const x=drop.x,y=drop.y-19*Math.sin(Math.PI*u)-Math.sin(t*4)
    railSprite(c,art,'kit',[1,2,3][components.indexOf(drop.part)],x-12,y-11,24,21)
  }
  approachLights(c,g)
  if(!r.cars.length)deckTasks(c,g,r)
  if(r.id==='relayCar' && g.challenge.broken)guardDeck(c,r.x0+guardBase,true)
  if(r.id==='serviceTail')antenna(c,g)
  if(a.beam)crossing(c,g,reduced)
  if(a.truck)drawTruck(c,g,reduced)
  if(r.kind==='boss'){
    drawDragon(c,g,reduced)
  }
}

export function railUnit(c,e,t,g) {
  const {image:{extras:art}}=g,{x,y}=e
  if(e.kind==='railCart') {
    drawRailCart(c,art,x,y,expressLine.nearRail,e.face===-1)
    if(e.buried) {
      const left=g.room.x0+350
      railSprite(c,art,'iron',2,left,190,99,55)
      glow(c,'#ff673d',x,189,12,7,.72)
    }
    if(e.cycle>1.3 && e.cycle<3)glow(c,'#ff611c',x+e.face*36,y-12,18,14,.6+.21*Math.sin(t*21))
    rect(c,'#12172b',x-31,y-34,62,5)
    rect(c,'#ff9862',x-30,y-33,60*e.hp/e.max,3)
    return true
  }
  if(g.room.id==='relayCar')drawSentry(c,e,t,g)
  return true
}

function antenna(c,g) {
  const x=g.room.x0+antennaX,at=g.rail.antennaCut
  rect(c,'#332838',x-4,101,8,roof-101)
  rect(c,'#d58141',x-3,102,3,roof-102)
  if(at && g.time-at>.7)return
  const age=at?g.time-at:0
  c.save()
  c.translate(x-age*114,101-111*age+330*age*age)
  c.rotate(-8*age)
  rect(c,'#272135',-2,-40,4,41)
  rect(c,'#ffab75',0,-40,1,40)
  rect(c,'#e83524',-4,-42,8,5)
  glow(c,'#ff2816',0,-40,9,8,.79)
  c.restore()
}

function crossing(c,g,reduced) {
  const {x,y,at,delay,low}=g.rail.beam,age=g.time-at
  const art=g.image.extras
  if(age<delay) {
    const warn=low?'限高　S + K 下穿':g.room.id==='serviceTail'?'限高架　·　站立安全':'跨线门架'
    const px=g.camera+420
    railLabel(c,warn,px,y-29,low?'#ff8d66':'#ffe371')
    for(const xx of [px-12,px+12]) {
      rect(c,'#21162c',xx-5,y-18,10,8)
      rect(c,low?'#ff6539':'#ffe76c',xx-4,y-17,8,6)
      if(reduced || Math.floor(age*4)%2)glow(c,low?'#ff392e':'#ffc744',xx,y-14,18,17,.93)
    }
    return
  }
  for(const dx of [-14,14]) {
    rect(c,'#1a1731',x+dx-4,0,8,y-8)
    rect(c,'#a37d67',x+dx,0,2,y-9)
  }
  for(let j=0;j<y-36;j+=28)line(c,'#3e384e',3,x-14,j,x+14,j+27,x-14,j+27)
  railSprite(c,art,'kit',7,x-29,y-22,58,23)
  glow(c,low?'#ff292c':'#ffd348',x-22,y-6,17,15,.83)
}

function drawTruck(c,g,reduced) {
  const art=g.image.extras
  const j=g.rail.truck,x=j.x,y=j.y
  const elapsed=g.time-j.at
  if(elapsed<1.08) {
    const side=j.reverse?'回转':'邻轨'
    const msg=j.locked?side+(y>roof?' · 下层':' · 上层'):'◀ 邻轨炮击'
    railLabel(c,msg,j.locked?g.end+113:g.camera+48,y-36,'#ffac63')
  }
  if(j.locked && !j.exit && elapsed>=1.05 && j.shots<j.rounds) {
    const charge=unit(1-(1.75+j.shots*j.interval-elapsed)/.4)
    if(charge) {
      const sign=j.reverse?-1:1
      glow(c,'#ff6227',x+34*sign,y-3,9+9*charge,7+6*charge,.87)
      const d=g.rail.cargo
      const blocked=d && d.landed && !d.lifting && d.base===y+18 && (d.x-x)*sign>0
      const end=blocked?d.x-31*sign:g.end+(j.reverse?0:314)
      for(let u=x+43*sign;(end-u)*sign>5;u+=16*sign)
        line(c,'#ffa451',1.35,u-4*sign,y-2,u,y,u-4*sign,y+2)
    }
  }
  c.save()
  c.translate(x,y)
  if(j.exit)c.rotate(-.14*unit((g.time-j.exit)*5))
  if(!reduced && j.exit && !j.hp) {
    const skid=unit((g.time-j.exit)*3.5)
    for(let i=0;i<9;i++) {
      const k=(g.time*4+i/9)%1
      line(c,i%2?'#ff9a38':'#ffee8b',1.3,20+k*48*skid,16-k*6,28+k*48*skid,16-k*15)
    }
  }
  railSprite(c,art,'iron',0,-34,1,69,17)
  c.save()
  if(j.reverse)c.scale(-1,1)
  c.rotate(j.angle)
  railSprite(c,art,'iron',7,-19,-22,56,26)
  if(g.time-j.flash<.21)glow(c,'#ff6d24',36,-9,26,18,.83)
  c.restore()
  c.save()
  c.translate(-1,6)
  if(!reduced)c.rotate(j.hp?elapsed*4:(j.exit-j.at)*4)
  railSprite(c,art,'iron',1,-10,-10,20,20)
  c.restore()
  if(j.hp) {
    glow(c,'#ff783c',-1,6,14,15,.54)
    rect(c,'#481e28',-13,-28,26,4)
    rect(c,'#ffc166',-12,-27,24*j.hp/5,2)
  } else glow(c,'#ff4616',0,11,23,19,.81)
  c.restore()
}
