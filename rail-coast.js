import { rect, line, glow, ramp, surface } from './render.js'
import { railSprite } from './rail-atlas.js'
import { trackBed } from './rail-gear.js'
import { expressLine, railIntro } from './rail-route.js'

const clamp=v=>Math.max(0,Math.min(1,v))
const blend=v=>{const u=clamp(v);return u*u*(3-2*u)}
const loop=(d,w)=>d-w*Math.floor(d/w)

// Reveal the tower first. Keep the complete locomotive visible until
// the articulated arm has extended and its locking pin has seated.
export function convoyView(g,cam,reduced) {
  const a=g.rail
  if(g.entering && !g.director.retry) {
    const t=g.director.age(g)
    const wide=reduced?Number(t<railIntro.end-.44):blend(t/.86)*(1-blend((t-railIntro.end+1.02)/1.02))
    if(!wide)return null
    const zoom=1-.334*wide
    return {x:cam-23*wide,y:279-(279-46*wide)/zoom,zoom}
  }
  // Leave a normal single jump at 1:1. At the crest of a double jump,
  // follow the pilot without lifting the wheels off the visible track.
  const high=g.room.cars.length?blend((74-g.p.y)/102):0
  const open=!reduced && g.room.id==='escortGate' && a.exit?
    blend((g.time-a.exit)/1.32)*blend((g.end-cam-114)/132):0
  if(!high && !open)return null
  const zoom=1-Math.max(.306*high,.104*open)
  return {x:cam-18*open-95*high,y:279-(279-18*open*(1-high))/zoom,zoom}
}

export function stationAngle(g) {
  const rail=g.rail
  if(!rail.departAt)return 1
  // After the cab passes, move through broadside to the rear view.
  // Waiting for the winch changes neither the train length nor its angle.
  return 1-2*blend((rail.engineX-520)/965)
}

// Cache only sky above the sun and the shoreline. The overlap is made
// once from clean sky beyond the cranes. Never scroll a second sun, a
// harbour building or a cliff across the horizon with the clouds.
function cloudBand(img,start,bottom) {
  const w=img.width,h=img.height,from=Math.ceil(start*w)
  const overlap=Math.round(w*.102),length=w-from-overlap,rows=Math.floor(h*bottom)
  const seam=surface(overlap,rows,1,c=>{
    c.drawImage(img,-from,0)
    const a=c.createLinearGradient(0,0,overlap,0)
    a.addColorStop(0,'#fff0')
    a.addColorStop(1,'#fff')
    c.globalCompositeOperation='destination-in'
    rect(c,a,0,0,overlap,rows)
  })
  const tile=surface(length,rows,1,c=>{
    c.drawImage(img,-from-overlap,0)
    c.drawImage(seam,length-overlap,0)
    const edge=c.createLinearGradient(0,rows-h*.092,0,rows)
    edge.addColorStop(0,'#fff')
    edge.addColorStop(1,'#fff0')
    c.globalCompositeOperation='destination-in'
    rect(c,edge,0,0,length,rows)
  })
  return {tile,origin:(from+overlap)/w,span:length/w,height:rows/h}
}

export function prepareClouds(sea,dusk) {
  return {warm:cloudBand(sea,.35,.497),cool:cloudBand(dusk,.16,.43)}
}

// Travel continues while the camera holds on a fight. Only the wind
// remains when the engine stops. The far mountains move with the plate.
function air(c,g,band,x,y,w,h,cam,reduced) {
  if(reduced)return
  const travel=g.rail.distance+cam-g.rooms[5].x0
  const drift=travel*.018+g.time*.58
  const period=w*band.span
  const origin=x+band.origin*w-drift
  const width=band.tile.width
  const start=loop(origin,period)-period
  for(let u=start;u<512;u+=period) {
    c.drawImage(band.tile,0,0,width,band.tile.height,u,y,period+.4,h*band.height)
  }
}

// One panorama for the platform, the chase and the first offshore section.
// The last warehouses leave through the left edge before twilight begins.
const portPan=(g,cam)=>142+21*(cam-g.rooms[4].x0)/g.rooms[4].width
// The new boxcars sit 21 px above the old roof in the distance. Pan
// the horizon up, extending only the open water below it down to the rail.
function waterView(c,img,x,y,w,h) {
  const split=.78
  const sy=Math.floor(img.height*split)
  const join=y+h*sy/img.height
  c.drawImage(img,0,0,img.width,sy,x,y,w,join-y+.5)
  c.drawImage(img,0,sy,img.width,img.height-sy,x,join,w,Math.max(h*(1-split),294-join))
}

function estuary(c,image,pan,lift) {
  waterView(c,image.sea,-pan,-41-lift,902,338)
}

// Crop the truss between matching uprights. The original sprite includes
// exposed end ramps which would leave a break at every repeated span.
export function truss(c,art,left,top,w,h) {
  c.drawImage(art.horizon,612,699,807,302,left,top,w+.65,h)
}

function portBridge(c,g,cam,follow=0) {
  const start=g.rooms[2].x0-cam
  const last=g.rooms[4].x1+119-cam-follow
  if(start>=512 || last< -30)return
  const art=g.image.extras
  c.save()
  c.beginPath()
  c.rect(start,150,last-start,118)
  c.clip()
  for(let i=last-315;i> -315 && i+315>=start;i-=315)
    if(i<512)truss(c,art,i,164,315,105)
  c.restore()
  if(last<530){
    c.drawImage(art.horizon,934,831,154,158,last-18,165,36,71)
    rect(c,'#1b2030',last-20,164,40,6)
    rect(c,'#efaa69',last-20,164,40,1)
  }
}

// The yard ends behind a fixed signal house at the foot of the viaduct.
// A world-space cut behind its solid pier keeps ballast and water opaque.
// It is tied to the same x as the crossing, even before the next room starts.
export function trafficSky(c,g,cam) {
  const {room:r,image,time:t}=g
  const [,,,coast,station]=g.rooms
  const cut=coast.x0+expressLine.left-76-cam
  if(cut>0)c.drawImage(image.yard,-32-178*clamp(cam/g.rooms[5].x0),-12,730,309)
  if(cut<512) {
    c.save()
    c.beginPath()
    c.rect(cut,-8,520-cut,304)
    c.clip()
    estuary(c,image,portPan(g,cam),0)
    c.restore()
  }
  portBridge(c,g,cam)
  // Fixed trackside lights enter with the platform, not at the room trigger.
  const age=r===station?t-g.challenge.at:0
  for(let k=0;k<3;k++) {
    const sx=station.x0+231+k*212-cam
    if(sx>520 || sx< -8)continue
    line(c,'#251c36',3.7,sx,230,sx,181)
    rect(c,'#0c1021',sx-5,173,10,16)
    const color=age>.87?'#8afca3':'#ff5145'
    rect(c,color,sx-2.5,age>.87?182:176,5,4)
    glow(c,color,sx,age>.87?184:178,11,10,.73)
  }
}

// Civilian hulls stay on the waterline. Their slow drift, the shore and
// the near piers are separate depth cues. No second train or upper track.
function seaTraffic(c,art,approach,run,travel,t) {
  const bay=blend((approach+1176)/850)
  const bank=392+run*.11+travel*.069
  for(let x=-loop(bank,940);x<525;x+=940) {
    const w=280-119*bay,base=170-69*bay
    const height=61-32*bay
    railSprite(c,art,'horizon',2,x,base-height,w,height)
    if(bay)line(c,'#ffc57699',.7,x+8,base,x+w*.6,base+.4,x+w-9,base)
  }
  const lane=run*.15+travel*.103+Math.sin(.51*t)*3
  for(const [offset,type,w,y] of [[0,0,51,111],[210,3,33,115],[425,1,49,108],[692,3,37,113]]){
    const x=535-loop(lane-offset,1132)
    if(x>514 || x+w<0)continue
    const h=w*(type===3 ? .49 : .32)
    const bob=Math.sin(t*1.6+offset)*.39
    const base=y+bob+(1-bay)*67
    railSprite(c,art,'shipping',type,x,base-h,w,h)
    line(c,'#1a3153',1.2,x+w*.06,base-.4,x+w*.96,base-.4)
    line(c,'#ffdbab',.75,x+1,base,x+w*.48,base+.45,x+w*1.28,base)
    for(let k=0;k<3;k++){
      const glint=Math.sin(t*2.1+k+type)*3
      rect(c,k===1?'#ff975986':'#abd8fd75',x+w*.26+glint,base+1.6+k*1.72,w*(.61-k*.14),.65)
    }
  }
  // Leave water between the foot of each pier and the playable roof.
  const pier=run*.48+travel*.31
  const depth=55*(1-blend((approach+330)/260))
  for(let x=-loop(pier,221);x<526;x+=221){
    const y=108+depth
    if(y>163)continue
    c.save()
    c.beginPath()
    c.rect(x-16,y-4,34,22)
    c.clip()
    c.drawImage(art.horizon,934,831,154,158,x-7.5,y,15,14)
    rect(c,'#403348',x-9,y-1,18,2)
    rect(c,'#d09368',x-8,y-1,16,.65)
    line(c,'#b9c2e098',.65,x-13,y+14,x-9,y+13.5,x-3,y+14,x+10,y+13.5,x+15,y+14)
    rect(c,'#cd8e7d9c',x-6+Math.sin(t*3),y+15,10,.5)
    c.restore()
  }
}

export function spire(c,art,x,base,h,t,low) {
  // The base and beacon move together as the tower grows beyond the viewport.
  c.save()
  c.translate(x,base)
  c.scale(h/150,h/150)
  const lights=low?.65:.76+.21*Math.sin(t*4.4)
  // Keep neighbouring ship and bridge pixels out of the tapered spire.
  c.save()
  c.beginPath()
  c.moveTo(-39,0)
  c.lineTo(-39,-150)
  c.lineTo(23,-150)
  c.lineTo(23,-47)
  c.lineTo(39,0)
  c.clip()
  railSprite(c,art,'horizon',0,-39,-150,78,150)
  c.restore()
  for(const side of [-1,1]){
    for(let j=0;j<2;j++){
      const px=side*(19+j*12)
      const py=j?-3:-9
      line(c,'#2f2346',1.55,side*8,-78+13*j,px,py)
      line(c,'#d4a48e',.57,side*8,-78+13*j,px,py)
      rect(c,'#241a32',px-2.4,py-1,4.8,3)
      rect(c,'#eca763',px-2,py-1,4,.73)
    }
    for(let j=0;j<6;j++){
      const py=-16-j*6.6
      rect(c,'#ffe49c',side*(9-j*.53),py,1.5,1)
    }
  }
  for(const y of [-111,-80,-51]){
    const w=y===-51?20:15
    glow(c,'#4cdbff',0,y,23,4,.42)
    for(let k=-w;k<=w;k+=5)rect(c,'#90e8ff',k,y,1.4,.8)
  }
  glow(c,'#ff5947',0,-147,10,8,lights*.9)
  rect(c,'#ffeed5',-1,-148,2,2)
  const elevator=low?.45:loop(t*.051,1)
  const cy=-21-98*elevator
  line(c,'#392c40',1.35,1,-133,14,-133,2,-128)
  line(c,'#feb879',.62,1,-133,14,-133)
  line(c,'#17192f',.8,13,-133,13,cy)
  rect(c,'#292135',10,cy,6,10)
  rect(c,'#ffe0a5',11,cy+2,4,4)
  c.restore()
}

// The tower, its headland and the pursuing ship remain in one coordinate
// system from the tunnel exit to the stopped train. A hit cannot cut a
// ship out of the shot or move the coast by a whole bar of health.
export function marine(c,g,cam,reduced,stop=0,lift=0) {
  const {image:{extras:art},rail:a,room:r,time:t,end}=g
  const boss=r.kind==='boss'
  const approach=boss?0:clamp((end-cam-140)/425)
  const v=boss?a.coast:0
  const x=278+70*approach-127*v+117*stop
  const h=(115-21*approach+205*v)*(1-.44*stop)+24*lift
  const reveal=boss?0:45*blend((end-cam-119)/587)
  const base=158+36*v-16*stop+8*lift-reveal
  const pan=-55-52*v-14*stop
  waterView(c,art.dusk,pan,-13-reveal,660+23*stop,307)
  air(c,g,g.image.clouds.cool,pan,-13-reveal,660+23*stop,307,cam,reduced)
  const coast=177+138*v-35*stop
  railSprite(c,art,'horizon',2,x-coast*.52,base-coast*.175,coast,coast*.22)
  spire(c,art,x,base,h,t,reduced)
  const turn=boss?1:blend((t-a.exit-.47)/1.62)
  const sx=x-150-44*turn+88*v-17*stop
  const sy=87-18*turn-reveal*.23-(reduced?0:Math.cos(t)*1.5)
  c.save()
  c.translate(sx,sy)
  c.rotate(-.1*turn+.08*stop)
  const ship=96-24*turn+17*stop
  railSprite(c,art,'horizon',1,-ship/2,0,ship,ship*.32)
  glow(c,'#52cfff',ship*.31,15,16,7,.66)
  c.restore()
  for(let i=0;i<35;i++) {
    const X=loop(x-44+i*21.4,512),y=160-reveal+i*29%41
    const shimmer=reduced?0:Math.sin(2.4*t+i)
    rect(c,'#ffca837d',X+shimmer*2,y,3+5*Math.abs(shimmer),.6)
  }
}

// The truss is below the running rail. Looking out from a car no longer
// reveals an unrelated second bridge that ends at the next room boundary.
export function runningBridge(c,art,x,rail,z,travel) {
  const span=348*z
  for(let px=loop(x-travel*z,span)-span;px<512;px+=span) {
    truss(c,art,px,rail-3*z,span,111*z)
  }
}

export function coastalSky(c,g,cam,d,reduced) {
  const {room:r,image,rail:a}=g,art=image.extras
  const travel=reduced?0:d
  if(a.board) {
    const age=g.time-a.board.at
    const pan=blend(age/(a.board.grapples?2.32:2.58))
    const start=portPan(g,g.camera)
    const offset=start+(340-start)*pan
    estuary(c,image,offset,10*pan)
    c.save()
    c.globalAlpha=blend((pan-.84)/.16)
    air(c,g,image.clouds.warm,-offset,-41-10*pan,902,338,cam,reduced)
    c.restore()
    portBridge(c,g,g.camera,716*blend(age/1.61))
    return
  }
  if(r.kind==='boss'||r.id==='escortGate'&&a.exit)marine(c,g,cam,reduced)
  else {
    const approach=clamp((cam-g.rooms[5].x0)/(g.end-g.rooms[5].x0))
    const toBay=cam-g.rooms[7].x0
    const lift=67*blend((toBay+1176)/850)
    const pan=340+46*approach
    estuary(c,image,pan,10+lift)
    air(c,g,image.clouds.warm,-pan,-51-lift,902,338,cam,reduced)
    // Only sky and open water change colour. The visible ship, bridge
    // and island silhouettes are painted afterwards at full opacity.
    if(approach>.26) {
      c.save()
      const tint=blend((approach-.26)/.61)
      const night=-163-27*approach
      c.globalAlpha=tint
      waterView(c,art.dusk,night,-29-lift,875,321)
      air(c,g,image.clouds.cool,night,-29-lift,875,321,cam,reduced)
      c.restore()
    }
    seaTraffic(c,art,toBay,cam-g.rooms[5].x0,travel,reduced?0:g.time)
  }
  const z=a.view?a.view.zoom:1
  const x=a.view?(cam-a.view.x)*z:0
  const rail=a.view?(279-a.view.y)*z:279
  runningBridge(c,art,x,rail,z,travel+cam)
  runningRail(c,g,cam,travel)
}

export function runningRail(c,g,cam,travel) {
  const {view}=g.rail
  if(!view)return trackBed(c,g.image.sleepers,279,cam+travel)
  c.save()
  c.scale(view.zoom,view.zoom)
  trackBed(c,g.image.sleepers,279-view.y,view.x+travel,512/view.zoom)
  c.restore()
}
