import { drawHero } from './sprites.js'
import { drawRelay, relaySpan } from './barrage.js'
import { line, rect, glow } from './render.js'
import { deckTop, roofSpan, steelFace } from './rail-gear.js'
import { freightUnit, rollingWheels, shapeOf, knuckle, roofNear, halfDepth, engineOffset } from './rail-freight.js'
import { lockSignal, roofHatches, serviceHatches } from './rail-access.js'
import { guardDeck } from './rail-sentry.js'
import { roof, railLine, pitch, wagonShift, inspectionSill, guardBase, tankWalk, armorFloor, expressLine, runningGauge } from './rail-route.js'

// The near lip and drawbar occlude a rider falling in the middle plane.
export function drawRailFall(c,p,t,controlled) {
  const {gap}=p.missedCar, x=gap.x, right=gap.x+gap.w
  c.save()
  c.beginPath()
  c.moveTo(x-70,roof-96)
  c.lineTo(right+70,roof-96)
  c.lineTo(right+70,roof)
  c.lineTo(right,roof)
  c.lineTo(right+30,roofNear)
  c.lineTo(right+30,246)
  c.lineTo(x+30,246)
  c.lineTo(x+30,roofNear)
  c.lineTo(x,roof)
  c.lineTo(x-70,roof)
  c.clip()
  drawHero(c,p,t,true,controlled)
  c.restore()
}

// Station timing measures the path from the tail to the last pitch mark.
// Changing a car's bodywork must not move the boarding ladder or the jump.
export function trainLength(g) {
  return g.end+pitch-wagonShift-g.rooms[5].x0
}

function pad(c,x,y,w,open=false,end=false){
  c.save()
  // Sill brackets welded into the side wall of one wagon.
  if(end)for(const u of [x+8,x+w-9]){
    line(c,'#11101f',5,u,y+3,u-12,y+17,u-12,y-5)
    line(c,'#97755a',1.5,u,y+3,u-12,y+17)
    rect(c,'#1d1926',u-15,y+14,6,6)
    rect(c,'#efb15f',u-14,y+15,3,2)
  }
  deckTop(c,x,y,w,open,3.9,-1)
  rect(c,'#11101f',x,y,w,7)
  rect(c,open?'#da8729':'#6a6473',x+1,y+.7,w-2,4.2)
  for(let x0=x+4;x0<x+w-7;x0+=open?8:19){
    if(open)line(c,'#11101f',2.25,x0,y+5,x0+3,y+.5)
    else {rect(c,'#292538',x0,y+2,9,2.6);rect(c,'#e1b176',x0,y+1,1.5,1.5)}
  }
  line(c,open?'#ffdc79':'#ebdfb9',1.2,x,y,x+w,y)
  c.restore()
}
function ladder(c,x,y,h){
  for(const x0 of [x,x+14]){
   rect(c,'#11101f',x0-2,y,4,h)
   rect(c,'#c99548',x0-.9,y,1.8,h)
  }
  for(let at=y+6;at<y+h;at+=6)line(c,'#e6ad50',1.4,x,at,x+14,at)
}

// Stencilled chevrons follow the rounded shell or the inset grating.
// The mark sits below the feet, keeping the crown itself uninterrupted.
function descent(c,x,w,tank){
  const m=x+w/2,y=roof+4.6
  if(!tank){
    const l=x+3,r=x+w-3
    steelFace(c,'#252432',l-11,roof-4,r-11,roof-4,r+12,roof+4,l+12,roof+4)
    for(let u=l+2;u<r-2;u+=4)line(c,'#756552',1,u-9,roof-3.4,u+10,roof+3.2)
    for(const edge of [l,r])line(c,'#eeb655',1.4,edge-11,roof-3.8,edge+12,roof+4)
  }
  const count=w>32?2:1
  for(let j=0;j<count;j++) {
    const u=m+j*8-4*(count-1)
    for(const [shade,width]of [['#372032',3.5],['#ffc34b',1.55]])
      line(c,shade,width,u-3,y,u,y+2.75,u+3,y)
  }
}

function passages(c,r){
  const dx=r.x0
  for(const s of r.platforms) {
    const x=s.x-dx
    if(s.rung || s.y===tankWalk)pad(c,x,s.y,s.w,false,true)
  }
  if(r.id==='relayCar'){
    pad(c,239,armorFloor,37)
    pad(c,357,248,259)
    ladder(c,375,153,91)
    ladder(c,596,153,91)
    guardDeck(c,guardBase,false)
  }
  if(r.kind==='boss') {
    pad(c,19,248,inspectionSill-19)
    ladder(c,52,roofNear,248-roofNear)
  }
}

// The station pass, boarding and battle use the same loading gauge. These
// fittings sit on top of the dynamic cutaway, so opening a van hides none.
export function topSurface(c,r) {
  for(const s of r.platforms)if(s.grate && !s.tear)
    descent(c,s.x,s.w,r.id==='fuelSpine')
  // Two separate painted ends. Keep the sky and the coupler visible.
  for(const gap of r.pits) {
    for(const x of [gap.x-9,gap.x+gap.w+2]) {
      rect(c,'#582621',x,roof-1.3,7,3.4)
      rect(c,'#ff9148',x,roof-1.3,7,1.5)
      rect(c,'#ffe597',x+1,roof-1.3,3,.7)
    }
  }
}

export function deckEdge(c,x,y,w,grate) {
  const top=grate?'#ffdd64':'#dee5dc'
  rect(c,'#090f1e',x,y,w,8)
  rect(c,grate?'#e58012':'#63687a',x,y+1,w,5)
  if(grate) {
    for(let i=2;i<w-4;i+=6)line(c,'#3e2a21',3,x+i,y+6,x+i+3,y+1)
    const m=x+w/2
    rect(c,'#33243a',m-9,y+1,18,9)
    for(const k of [-4,4])line(c,'#ffde4e',1.6,m+k-3,y+3,m+k,y+7,m+k+3,y+3)
  } else {
    for(let i=4;i<w-4;i+=17) {
      rect(c,'#273046',x+i,y+2,12,3)
      rect(c,'#e5ded2',x+i+1,y+2,1.5,1)
    }
  }
  rect(c,top,x,y-.6,w,1.35)
}

// Leave room for the receding end face: it extends behind the coupler.
export const wallPad=52

export function railCar(c,r,art,dir=-1,left=-Infinity,right=Infinity,travel=0) {
  const cars=r.cars.map(car=>shapeOf(car,r.x0)).filter(car=>car.x+car.w>left-85 && car.x<right+85)
  for(const car of cars) {
    const end=car.x+car.w
    knuckle(c,end,car.load==='inspection'?engineOffset+halfDepth:end+47)
  }
  for(const car of dir>0?cars:cars.reverse())freightUnit(c,art,car,dir,travel)
  if(dir===-1)passages(c,r)
}

// The regular, far-side and moving front bogies share both axle geometry
// and wheel travel. Only the near row needs updating on a cached body.
export function rollingSection(c,g,r,left,rail,travel,dir=-1) {
  c.save()
  c.translate(left,rail-railLine)
  if(dir===-1) {
    c.drawImage(g.image.walls[r.index],-wallPad,0,r.width+wallPad*2,288)
    c.save()
    c.translate(-r.x0,0)
    for(const car of r.cars)rollingWheels(c,g.image.extras,car,travel)
    topSurface(c,r)
    serviceHatches(c,r,g.time)
    lockSignal(c,r,g.time,r.index>g.room.index || r===g.room && g.gate)
    c.restore()
  } else railCar(c,r,g.image.extras,dir,-left,512-left,travel)
  roofHatches(c,r,g.time,dir,r.x0)
  if(r.kind==='boss' && dir===-1) {
    const plate=r.platforms.find(p=>p.tear)
    roofSpan(c,plate.x-r.x0,plate.y,plate.w,0)
  }
  c.restore()
}

// A yard signal is fixed to the platform, never to a passing wagon.
export function stationRelays(c,r) {
  for(const [source,y] of relaySpan(r.x0,r.x1)) {
    const foot=r.id==='departure'?248:expressLine.nearRail-runningGauge-1
    const x=source-r.x0
    const post=x>r.width-51?x-29:x+29
    const arm=y-12
    line(c,'#161928',4,post,foot,post,arm,x,arm,x,y)
    line(c,'#987872',1.5,post-1,foot,post-1,arm-1,x,arm-1)
    line(c,'#382737',3,post,arm+17,x,arm)
    line(c,'#df904b',1,post,arm+17,x,arm)
    for(let k=0;k<3;k++){
      rect(c,'#473749',post-3,arm+3+k*(foot-arm)*.31,6,4)
      rect(c,'#c9945d',post-3,arm+4+k*(foot-arm)*.31,5,1)
    }
    rect(c,'#241b29',post-6,foot-6,13,7)
    rect(c,'#c6843d',post-5,foot-5,10,1)
    drawRelay(c,x,y,false)
  }
}

// Carrier-borne relays fly over the seaward side of the line. No mast on
// the train can pass through the low clearance beams. Keep the live muzzle
// exactly at the origin used by pressureVolley.
export function airborneRelay(c,x,y,charge,t,reduced) {
  const enter=Math.min(charge*2,1)
  const dy=(1-enter)*(1-enter)*(y+25)
  c.save()
  c.translate(x,y-dy)
  const flame=reduced?3:3+Math.sin(t*38+x)
  for(const dir of [1,-1]) {
    const p=dir*12
    line(c,'#180e1a',3,dir*4,-5,p,-10)
    rect(c,'#190f20',p-4,-13,8,10)
    rect(c,'#cf7447',p-3,-12,6,6)
    rect(c,'#efbc7b',p-2,-12,4,1)
    rect(c,'#35d1ee',p-2,-4,4,flame)
    rect(c,'#dcffff',p-1,-4,2,2)
  }
  drawRelay(c,0,0,false)
  rect(c,'#cd6440',-7,-10,14,2)
  glow(c,'#fc561a',0,0,13,9,.38+.32*charge)
  c.restore()
}
