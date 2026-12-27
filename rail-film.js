import { drawPickup, drawReactorMarker, pickupPalette } from './scene-reactor.js'
import { terminal, platform } from './rail-terminal.js'
import { pilot } from './story-stage.js'
import { toolIcon } from './duo-art.js'
import { railSprite } from './rail-atlas.js'
import { coastalSky, marine, runningBridge, truss } from './rail-coast.js'
import { deckTop, express, trackBed } from './rail-gear.js'
import { glow,line,rect,ramp } from './render.js'
import { drawHero, drawRobot } from './sprites.js'
import { railRoom } from './rail-art.js'
import { rollingSection } from './rail-stock.js'
import { components, expressLine, roof, railLine, platformRail, perch } from './rail-route.js'

const film={
  grip:[[76,16,318,353],[465,16,350,372],[888,12,356,379],[34,478,354,282],[472,459,313,305],
    [868,410,354,385],[17,824,340,364],[442,820,333,419],[832,855,407,300]],
  leap:[[11,30,269,259],[377,30,186,270],[647,30,240,268],[954,22,290,274],
    [20,345,262,274],[344,318,238,281],[632,336,290,237],[969,389,267,230],
    [17,641,261,284],[370,643,194,287],[651,645,228,282],[961,643,251,287],
    [33,950,223,294],[323,945,283,282],[655,959,197,267],[963,1001,227,236]],
  latch:[[13,84,351,347],[428,19,444,378],[941,6,280,432],[1380,40,350,407],
    [38,490,335,391],[467,446,337,429],[904,449,375,433],[1368,483,391,295]],
  rescue:[[37,141,389,395],[469,9,524,527],[1065,3,417,550],[10,650,436,335],
    [498,593,419,416],[934,615,579,379]]
}
const clamp=n=>Math.max(0,Math.min(1,n))
const range=(t,a,b)=>clamp((t-a)/(b-a))
const ease=v=>v*v*(3-2*v)
const blend=(t,a,b)=>ease(range(t,a,b))
const lerp=(a,b,u)=>a+(b-a)*u
const arch=u=>4*u*(1-u)
const tau=Math.PI*2
// Keep the handrails and ladder on the near eave. Once the hips clear
// the lip the landings move inboard onto the actual running surface.
const head=151

function frame(c,art,name,index,x,y,h,px=.5,py=1) {
  const [sx,sy,w0,h0]=film[name][index],w=h*w0/h0
  c.drawImage(art[name],sx,sy,w0,h0,x-w*px,y-h*py,w,h)
}
function run(c,art,who,x,y,t,h=49) {
  const n=Math.floor(t*14)%4
  frame(c,art,'leap',(who==='lin'?8:0)+[0,1,2,1][n],x,y-(n%2?0:2),h)
}
function spark(c,x,y,age,count=12) {
  if(age<0 || age>.43)return
  const u=age/.43
  glow(c,'#ffc438',x,y,25,20,.79*(1-u))
  for(let j=0;j<count;j++) {
    const dx=-31-14*Math.sin(j*23),dy=Math.sin(j*54)*34
    const q=u*(1+j/count)
    line(c,j%2?'#ffc752':'#ffffd7',.85,x+dx*q*.7,y+dy*q+q*q*18,x+dx*q,y+dy*q+q*q*20)
  }
}

// All camera targets refer to the deck in world units. A speaker's point
// uses the very same projection as the hero, including during close-ups.
function stage(c,view) {
  c.translate(256,head)
  c.scale(view.z,view.z)
  c.translate(-view.x,-view.y)
}
function actor(g,b,view,who,x,y,high=51) {
  const anchor=b[who]
  anchor.x=g.camera+256+(x-view.x)*view.z
  anchor.y=head+(y-view.y)*view.z
  anchor.lift=high*view.z+6
}
function camera(t,frames) {
  let i=0
  while(i<frames.length-2 && t>frames[i+1][0])i++
  const [a,x,y,z]=frames[i],[b,tx,ty,tz]=frames[i+1],u=blend(t,a,b)
  return {x:lerp(x,tx,u),y:lerp(y,ty,u),z:lerp(z,tz,u)}
}

function road(c,g,art,t,view,target,climb,reduced) {
  const rise=(railLine-platformRail+22)*(1-blend(t,.04,1.52))
  const rail=railLine
  const floor=226
  // Keep the water visible through the gap until the countertrain
  // actually arrives. The two tracks cross the shot at different depths.
  const remaining=g.rail.board.length-t
  c.save()
  c.translate(-856,-rise)
  for(let k=0;k<7;k++)truss(c,art,k*340,rail-5,340,112)
  const origin=g.rooms[5].x0
  const roadOffset=origin+137
  const drift=lerp(roadOffset,origin-target-(reduced?0:remaining*116),blend(t,0,1.7))-856
  trackBed(c,art.roadbed,rail,drift,2270)
  c.restore()
  c.save()
  c.translate(0,-rise)
  const tail=g.rooms[5]
  rollingSection(c,g,tail,target,rail,reduced?0:-remaining*116)
  c.save()
  c.translate(target,0)
  c.globalAlpha=blend(1.35-remaining,0,.6)
  drawReactorMarker(c,17,'06',true)
  c.globalAlpha=1
  // The roof patrol walks into view with the rear car, before control
  // returns. Use the live actors so their silhouettes match the next shot.
  c.save()
  c.translate(-tail.x0,0)
  for(const e of g.enemies)if(e.origin>=tail.x0 && e.origin<tail.x1)
    drawRobot(c,e,g.time,true)
  c.restore()
  for(const item of tail.items)
    drawPickup(c,item.kind,item.x-tail.x0,item.y,pickupPalette[item.kind],g.time,reduced)
  c.restore()
  c.restore()
  // The passenger service is on the nearer line. Its roof briefly
  // occludes the low part of the freight train, never the reverse.
  const px=climb?682-512*(t-4.52):651-554*(t-2.21)
  const track=337
  c.save()
  c.translate(-856,0)
  trackBed(c,art.roadbed,track,0,2270)
  c.restore()
  if(px<target+470 && px+expressLine.length>0)express(c,art,px,track)
  if(view.x-262/view.z<=0){
    rect(c,'#272333',-890,floor,890,185)
    deckTop(c,-500,floor,500,false,7)
    for(let i=-500;i<0;i+=50){
      rect(c,'#a36e4f',i+3,floor,44,5)
      line(c,'#684a4e',4,i+2,floor+8,i+25,floor+41,i+48,floor+8)
      line(c,'#d18d60',1,i,floor,i+48,floor)
      rect(c,'#424356',i+4,floor+27,39,3)
    }
    for(let j=0;j<5;j++)line(c,'#ffcf63',3,-4-10*j,floor,-9-10*j,floor+5)
    rect(c,'#997463',-6,floor+6,6,172)
    line(c,'#2c1c2a',3,-258,floor-25,-175,floor-25,-175,floor)
    for(let i=0;i<3;i++){
      rect(c,'#0b1420',-13,floor+12+26*i,9,14)
      rect(c,'#ff6a29',-11,floor+14+26*i,6,6)
    }
  }
  const r=g.room
  if(view.x-258/view.z< -137) {
    c.save()
    // Keep the station itself, its cabinet and the uncollected objects
    // in world space while the lens follows the actors past the signal.
    c.translate(-137-r.x1,-22)
    railRoom(c,g,r,g.camera,reduced)
    for(const p of g.items)if(!p.taken && p.x>=r.x0 && p.x<r.x1)
      drawPickup(c,p.kind,p.x,p.y,pickupPalette[p.kind],g.time,reduced,p.fromCrate)
    for(const d of g.weaponDrops)if(d.x>=r.x0 && d.x<r.x1)
      toolIcon(c,d.id,d.x,d.y+Math.sin(g.time*5)*2,39,16)
    c.restore()
  }
}

function rope(c,x,y,tx,ty,t,at) {
  if(t<at || t>5.7)return
  const u=range(t,at,at+.49)
  const left=lerp(x,tx,u),top=lerp(y,ty,u)-arch(u)*21
  const slack=(1-blend(t,at+.48,at+.84))*18+Math.sin(t*33)*1.4
  for(const [ink,w]of [['#150e1d',2.4],['#ffc174',1]]) {
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo((x+left)/2,(y+top)/2+slack,left,top)
    c.strokeStyle=ink
    c.lineWidth=w
    c.stroke()
  }
  glow(c,'#50fffa',left,top,10,10,.75)
  rect(c,'#006785',left-3,top-3,6,6)
  rect(c,'#bfffff',left-2,top-2,4,4)
  spark(c,left,top,t-at-.49)
}

// The speeding tail is out of reach of a double jump even with the second
// dash. The dual cables and the deployed ladder change that geometry.
export const tailAt=t=>307+31*t+t*t
// Match both the platform and the moving rear marker across the cut.
function boardTail(b,t) {
  const u=range(t,0,1.93)
  return tailAt(t)+(b.start.ladder-tailAt(0))*(1-u)*(1-u*u)
}
const handrail=131
function fly(c,g,art,b,t,T,reduced) {
  const f=range(t,2.38,4.96)
  const swing=ease(f)
  const center=lerp(165,T-47,blend(t,2.4,4.87))
  const view=camera(t,[[0,b.start.camera,129,1],[.48,-185,154,1.03],[.76,-97,182,1.48],[1.03,-56,176,1.74],[1.72,176,163,.88],
    [2.53,196,170,.84],[3.47,center,184,.91],[4.77,T-31,122,1.43],
    [5.76,T+41,139,1.78],[6.25,T+55,136,1.63],[7.2,T+256,head-17,1]])
  // The camera continues to travel with the train between keyframes.
  stage(c,view)
  road(c,g,art,t,view,T,false,reduced)
  const base=226,grab=blend(t,.46,.97)
  const runX=-194+146*range(t,0,1.23)
  const takeoff=blend(t,1.75,2.37)
  const hand=lerp(-51,-22,takeoff)
  const standAt=blend(t,1.04,1.27)
  let lu=lerp(b.start.lu.x+110*t,lerp(runX,hand,standAt),blend(t,0,.58))
  let lin=lerp(b.start.lin.x+124*t,lerp(runX+52,hand+34,standAt),blend(t,0,.47))
  if(t<2.38) {
    if(t<.72)run(c,art,'lu',lu,base+b.start.lu.y*(1-blend(t,0,.45)),t,39+18*blend(t,0,.45))
    else if(t<1.21)frame(c,art,'leap',3,lu,base+3*arch(range(t,.92,1.18)),58)
    else frame(c,art,'leap',4,lu,base,55)
    if(t<.28)run(c,art,'lin',lin,base+b.start.lin.y*(1-blend(t,0,.28)),t+.08,38+16*blend(t,0,.31))
    else if(t<1.08)frame(c,art,'leap',11,lin,base,54)
    else frame(c,art,'leap',12,lin,base,55)
    if(t>=.39 && t<1.21) {
      const v=range(t,.4,.94)
      c.save()
      c.translate(lerp(lin-15,lu+23,grab),lerp(190,174,grab)-24*arch(v))
      c.rotate(Math.PI*(1-v))
      railSprite(c,art,'kit',4,-10,-8,21,16)
      glow(c,'#51ffe9',6,-5,8,7,.64)
      c.restore()
    }
    rope(c,lu+24,base-52,T+75,handrail,t,1.44)
    rope(c,lin+18,base-53,T+35,handrail,t,1.34)
    spark(c,lu+2,base,t-2.13)
    spark(c,lin+5,base,t-2.21)
    actor(g,b,view,'lu',lu,base,58)
    actor(g,b,view,'lin',lin,base,55)
  }else {
    const q=blend(t,4.94,5.92)
    const n=blend(t,4.41,5.39)
    const ahead=blend(t,2.31,4.64)
    const approach=blend(t,6.08,7.18)
    lu=lerp(lerp(-22,T-22,swing),T+24,q)+10*approach
    lin=lerp(lerp(7,T-10,ahead),T+83,n)-1*approach
    const dip=blend(t,2.55,3.39)*(1-blend(t,3.46,3.63))
    const ly=lerp(226,191,swing)+19*arch(f)+19*dip-(191-roof)*q-25*arch(q)
    const fy=lerp(226,169,ahead)-17*arch(ahead)-(169-roof)*n-51*arch(n)
    if(t<4.95) {
      const frameId=t<3.3 || t>4.63?5:6
      const dx=frameId===5?20:31
      const dy=frameId===5?51:42
      frame(c,art,'leap',frameId,lu,ly,frameId===5?55:47)
      rope(c,lu+dx,ly-dy,T+75,handrail,t,1.44)
      if(t<3.7)spark(c,lu-18,249,t-3.39)
    } else if(t<5.19) {
      const rise=blend(t,4.95,5.19)
      const gripX=T+5+4*rise
      frame(c,art,'grip',6,gripX,head-8-15*rise,51,.82,.18)
      rope(c,gripX,head-8-15*rise,T+75,handrail,t,1.44)
      spark(c,T,head+27,t-5.03)
    } else if(t<5.43) {
      const gripX=T+2+12*blend(t,5.19,5.43)
      frame(c,art,'grip',7,gripX,head,59,.59,.53)
      spark(c,T,head+18,t-5.22)
    } else if(t<5.71) {
      frame(c,art,'grip',8,T+13+8*blend(t,5.43,5.71),lerp(head,roof,blend(t,5.43,5.71)),45,.42,.93)
    } else if(t<6.45)frame(c,art,'leap',7,lu,roof,43+3*blend(t,5.87,6.17))
    else stand(c,g,'lu',lu,roof,approach)
    if(t<4.57) {
      frame(c,art,'leap',13,lin,fy,54)
      rope(c,lin+23,fy-51,T+35,handrail,t,1.34)
    } else if(t<4.74) {
      frame(c,art,'grip',0,lin+6,fy,48)
      rope(c,lin+6,fy-44,T+35,handrail,t,1.34)
    } else if(t<4.95)frame(c,art,'leap',14,lin,fy,48)
    else if(t<5.16)frame(c,art,'latch',7,lin,fy,42)
    else if(t<5.38)frame(c,art,'grip',5,lin,fy,46)
    else if(t<6.09)frame(c,art,'leap',15,lin,roof,39)
    else stand(c,g,'lin',lin,roof,approach)
    spark(c,lin,roof,t-5.38)
    spark(c,lu,roof,t-5.71)
    actor(g,b,view,'lu',lu,ly,42)
    actor(g,b,view,'lin',lin,fy,43)
  }
}

function stand(c,g,id,x,y,u) {
  const p=g.party.find(p=>p.pilot===id)
  c.save()
  c.translate(x,y)
  const s=1.45-.45*u
  c.scale(s,s)
  drawHero(c,{...p,x:0,y:0,face:1,moving:false,ground:true,angle:0,flash:0,dash:0,crouch:false,safe:0,cooldown:0},g.time,true)
  c.restore()
}

export function ladderAt(t,tail=tailAt(t)) {
  const u=blend(t,3.75,4.39)
  // Once the wrist is secured, the winch takes the weight. The travelling
  // grip, rider and camera share this end point until the sill is in reach.
  const rewind=blend(t,5.96,6.83)
  const length=42+281*u-301*rewind
  const theta=1.54-(1.501+.045*Math.sin(Math.PI*u))*u
  const load=7*arch(range(t,5.51,6.02))
  const dx=-Math.cos(theta)*length
  const dy=Math.sin(theta)*length+load
  const x=tail+20,y=head+6
  return {x,y,dx,dy,tip:x+dx,end:y+dy}
}
function ladder(c,ladder,t) {
  const {x,y,dx,dy}=ladder
  const l=Math.hypot(dx,dy)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(dy,dx))
  for(const k of [-5,5]){
    line(c,'#201325',5,0,k,l,k)
    line(c,'#dc7716',3,0,k,l,k)
    line(c,'#ffe566',1.2,0,k-.7,l,k-.7)
  }
  for(let i=0;i*13.35<=l;i++) {
    const step=l-i*13.35
    line(c,'#261726',3.3,step,-5,step,5)
    line(c,'#ffc245',1.8,step,-5,step,5)
    if(i%6===0) {
      rect(c,'#6d1c26',step-3,-8,6,5)
      rect(c,'#f64927',step-2,-7,4,2.7)
    }
  }
  c.restore()
  rect(c,'#371438',x-6,y-6,12,12)
  rect(c,t>3.83?'#7afabc':'#fd441e',x-5,y-5,10,10)
  rect(c,'#faf1c2',x-2,y-2,4,4)
  if(t>=5.96 && t<6.85) {
    glow(c,'#ff9a2e',x,y,21,20,.65)
    const roll=10*blend(t,5.96,6.83)
    line(c,'#ffe182',2,x-7*Math.cos(roll),y-7*Math.sin(roll),x+7*Math.cos(roll),y+7*Math.sin(roll))
  }
  spark(c,x,y,t-3.83,22)
  spark(c,x+dx,y+dy,t-4.36)
}

function hanging(c,g,art,b,t,T,reduced) {
  const l=ladderAt(t,T),end=l.tip,H=l.end
  const leap=range(t,4.56,5.56)
  const up=blend(t,5.37,5.55)
  const swing=blend(t,5.44,5.86)
  const view=camera(t,[[0,b.start.camera,129,1],[.46,-152,153,1.03],[.91,-46,185,1.64],[1.82,3,182,2.02],
    [2.48,151,137,.91],[3.32,T-14,158,1.67],[3.94,T-16,160,1.74],
    [4.39,222,177,.86],[4.9,133,190,1.12],[5.55,end,219,1.78],[5.94,end+12,H+31,2.64],[6.17,end+20,H+26,2.1],
    [6.43,end+66,H+15,1.18],[6.72,end+22,H+2,1.56],[6.96,T+29,136,1.83],
    [7.22,T+55,132,1.62],[7.8,T+256,head-17,1]])
  stage(c,view)
  road(c,g,art,t,view,T,true,reduced)
  if(t>=1.28 && t<7.5)ladder(c,l,t)
  const look=blend(t,0,.84)
  let lu=lerp(b.start.lu.x,-6,look),lin=lerp(b.start.lin.x,-70,look)
  if(t<1.28) {
    if(t<.93)run(c,art,'lu',lu,226+b.start.lu.y*(1-blend(t,0,.41)),t,39+14*blend(t,0,.41))
    else frame(c,art,'latch',0,lu-13,226,47)
    if(t>.86)lin=-70+47*blend(t,.86,1.28)
    if(t>1)frame(c,art,'latch',4,lin,226-11*blend(t,1,1.28),55)
    else run(c,art,'lin',lin,226+b.start.lin.y*(1-blend(t,0,.41)),t+.11,38+13*blend(t,0,.41))
    if(g.rail.parts.length && t<.56) {
      for(const [i,key] of g.rail.parts.entries())
        railSprite(c,art,'kit',1+components.indexOf(key),lin+10+i*12,190,13,12)
    }
    actor(g,b,view,'lu',lu,226,51)
    actor(g,b,view,'lin',lin,226,57)
  }else if(t<2.35) {
    const push=blend(t,1.61,2.11)
    const foot=blend(t,1.29,1.41)
    const rising=t>1.8
    frame(c,art,'rescue',rising?1:0,rising?-5:-10,226,64+foot*4+push*22,.47)
    glow(c,'#ffcc29',-9,209-push*24,17,15,.8*arch(range(t,1.37,2.24)))
    if(t>1.61 && t<2.3) {
      c.beginPath()
      c.ellipse(-15,196,29,31,.13,-1.33,.71)
      c.strokeStyle='#ffcf59'
      c.lineWidth=1.4
      c.stroke()
      spark(c,-6,225,t-1.78)
    }
  }else if(t<5.82) {
    const f=range(t,2.35,3.24)
    const handX=lerp(25,T+16,f)
    const handY=lerp(137,head-8,f)-arch(f)*53
    let reachX=handX-14,reachY=handY+46
    if(t<2.53)frame(c,art,'leap',13,handX,handY,54,.94,.04)
    else if(t<2.78)frame(c,art,'leap',14,handX,handY+33,44)
    else if(t<2.97)frame(c,art,'latch',4,handX,handY+43,51)
    else if(t<3.63)frame(c,art,'latch',5,handX,handY,61,.93,.03)
    else if(t<4.11)frame(c,art,'latch',6,T+4,head-9,58,.65,.04)
    else {
      const slide=.89*blend(t,4.25,5.46)
      const gx=l.x+l.dx*slide,gy=l.y+l.dy*slide
      reachX=gx-15
      reachY=gy+50
      if(t<5.32)frame(c,art,'latch',5,gx,gy,60,.93,.03)
      else if(t<5.49)frame(c,art,'grip',0,gx,gy,46,.55,.08)
      else if(t<5.67)frame(c,art,'grip',1,end+29,H-3,49,.54,.07)
      else frame(c,art,'grip',2,end+30,H-4,47,.62,.053)
    }
    spark(c,T+13,head-5,t-3.22)
    spark(c,T-1,head+52,t-3.47)
    actor(g,b,view,'lin',reachX,reachY,53)
    if(t<4.56) {
      lu=-15+8*range(t,3.88,4.56)
      if(t<3.3)frame(c,art,'latch',0,lu,226,46)
      else run(c,art,'lu',lu,226,t,55)
    }else if(t<5.52) {
      const x=lerp(-22,end-25,leap)
      const y=226-62*arch(leap)-5*up
      frame(c,art,'latch',1,x,y,54)
      spark(c,-6,226,t-4.61)
    }else {
      const slip=blend(t,5.67,5.82)
      frame(c,art,'latch',2,end+16*slip,H+26*slip,58,.73,.04)
      spark(c,end-1,249,t-5.745)
    }
  }else if(t<6.46) {
    // Hooked knee at (.78,.09). Both wrist lamps surround the sole grip.
    const anchorX=end+19+12*swing,anchorY=H-6
    const h=90
    frame(c,art,'rescue',2,anchorX,anchorY,h,.78,.085)
    const u=t-5.82
    if(u<.052 || u>.112 && u<.171 || u>.24&&u<.44) {
      const x=anchorX-14,y=anchorY+31
      glow(c,'#ffab14',x-2,y+2,11,10,.91)
      glow(c,'#46f8ff',x+2,y-3,10,11,.93)
      rect(c,'#f4fffc',x-1.2,y-1.6,2.8,3)
    }
  }else if(t<7.15) {
    const lift=blend(t,6.46,6.78),pull=blend(t,6.77,7.15)
    const wristX=lerp(end+20,T+6,lift)+27*pull
    const wristY=lerp(H+21,head,lift)-23*pull
    const landing=lerp(head,roof,blend(t,6.9,7.15))
    if(t<6.59)frame(c,art,'grip',1,wristX,wristY,48,.07,.92)
    else if(t<6.78)frame(c,art,'grip',3,wristX,wristY,39,.09,.89)
    else if(t<6.94)frame(c,art,'grip',4,wristX+7,wristY,44,.14,.63)
    else frame(c,art,'grip',4,T+49+21*pull,landing,43,.53,.985)
    if(t<6.72)frame(c,art,'grip',6,wristX,wristY,51,.87,.16)
    else if(t<6.95)frame(c,art,'grip',7,wristX,head,57,.58,.54)
    else frame(c,art,'grip',8,wristX,landing,44,.41,.92)
    spark(c,T+11,head,t-6.76)
    actor(g,b,view,'lin',wristX+24,wristY+3,40)
    actor(g,b,view,'lu',wristX-18,wristY+29,40)
  }else {
    const settle=blend(t,7.31,7.8)
    lu=T+29+5*settle
    lin=T+73+9*settle
    if(t<7.51)frame(c,art,'rescue',4,T+48,roof+1,66)
    else {
      stand(c,g,'lu',lu,roof,settle)
      stand(c,g,'lin',lin,roof,settle)
    }
    actor(g,b,view,'lin',lin,roof,60-25*settle)
    actor(g,b,view,'lu',lu,roof,45-10*settle)
  }
}

export function drawBoard(c,g,reduced) {
  const {image:{extras:art},rail:{board:b}}=g,t=g.time-b.at
  const target=boardTail(b,t)
  c.save()
  rect(c,'#15203c',0,0,512,288)
  coastalSky(c,g,g.rooms[5].x0,(t-b.length)*116,reduced)
  c.save()
  c.globalAlpha=blend(b.length-t,0,1.1)
  rect(c,ramp(c,0,0,0,288,'#48135533','#e9540c15','#0a154940'),0,0,512,288)
  c.restore()
  c.save()
  if(b.grapples)fly(c,g,art,b,t,target,reduced)
  else hanging(c,g,art,b,t,target,reduced)
  c.restore()
  if(!reduced && t>2 && t<5.35)for(let i=0;i<17;i++) {
    const x=532-((t*718+59*i)%616),y=85+(i*63)%184
    line(c,'#fff2c845',.6,x,y,x-29,y+1)
  }
  c.restore()
}

// Project the real inspection carriage throughout braking and the jump
// to the quay. Camera changes can never rebuild a torn roof, or put a
// passenger on another deck simply because a cut occurred.
function brakeView(t,reduced) {
  // Follow the two riders. Show the brake van and the adjoining escort
  // rolling off the left edge, never the far end of the train.
  const roll=reduced?Number(t>=1.45):blend(t,1.03,2.86)
  const dock=reduced?Number(t>=4.81):blend(t,3.84,5.42)
  const kick=reduced?0:arch(range(t,5.04,5.46))
  return {
    x:202*roll-111*dock+4*kick,
    rail:279-32*roll+6*dock,
    z:1-.39*roll+.21*dock
  }
}

function stanchion(c,x,y,w,up) {
  c.save()
  c.translate(0,y*(1-up))
  c.scale(1,up)
  for(const post of [x,x+w]) {
    rect(c,'#161321',post-2,y-50,5,51)
    rect(c,'#9a5244',post-1,y-49,3,48)
    rect(c,'#eeb565',post-1,y-49,1,46)
    rect(c,'#17182a',post-4,y-4,9,4)
    rect(c,'#d68246',post-3,y-4,7,1)
  }
  line(c,'#211624',5,x-1,y-49,x+w+1,y-49)
  line(c,'#ea993e',2.7,x,y-49,x+w,y-49)
  line(c,'#ffd88b',.95,x,y-50,x+w,y-50)
  c.restore()
}
function support(p,a) {
  if(p.stopY===perch.y)return {x:p.pilot==='lu'?365:393,y:perch.y}
  if(p.stopY===201)return {x:56,y:201}
  const roofEdge=a.torn && p.stopY===roof && p.x>=a.rip.x+a.rip.w
  return {x:roofEdge?298:(p.pilot==='lu'?122:164),y:p.stopY}
}
function brakeCoach(c,g,t,reduced,view) {
  const {image:{extras:art},rail:a}=g
  const {x,rail,z}=view,b=a.arrival
  c.save()
  c.translate(x,rail)
  c.scale(z,z)
  c.translate(-g.end,-279)
  const escort=g.rooms[g.room.index-1]
  rollingSection(c,g,escort,escort.x0,279,reduced?0:a.distance)
  railRoom(c,g,g.room,g.end,reduced)
  c.translate(g.end,0)
  const lu=g.party.find(p=>p.pilot==='lu'),lin=g.party.find(p=>p.pilot==='lin')
  const left=support(lu,a),right=support(lin,a)
  const pair=b.paired && left.y===right.y && right.x-left.x===42
  const brace=blend(t,.94,1.84)
  for(const p of g.party)if(p.hp) {
    const point=support(p,a)
    if(!pair || p===lu)stanchion(c,point.x-23,point.y,pair?106:47,blend(t,.95,1.51))
    if(t>=5.42)continue
    const from=p.x-g.end
    const px=lerp(from,point.x,brace)
    const py=p.y
    const anchor=b[p.pilot]
    anchor.x=g.camera+x+z*px
    anchor.y=rail+z*(py-279)
    anchor.lift=51*z
    if(brace<1) {
      c.save()
      c.translate(px,py)
      if(from>point.x)c.scale(-1,1)
      if(Math.abs(from-point.x)>12) {
        // The two runners pass in depth if they finish in reverse order.
        if(pair && lu.x>lin.x && p===lin) {
          c.translate(0,-8*arch(brace))
          c.scale(1-.16*arch(brace),1-.16*arch(brace))
        }
        run(c,art,p.pilot,0,0,t,38+12*brace)
      }
      else stand(c,g,p.pilot,0,0,1-brace*.47)
      c.restore()
    } else if(pair) {
      if(p===lin)frame(c,art,'rescue',5,point.x-23,point.y,54)
    } else {
      const id=p.pilot==='lu'?3:11
      frame(c,art,'leap',id,point.x,point.y,51)
    }
  }
  c.restore()
  b.foe.x=g.camera+x+z*389
  b.foe.y=rail-142*z
  b.foe.lift=9
  if(!reduced && t<5.09) {
    const v=clamp(a.speed/310)
    for(let j=0;j<11;j++) {
      const px=512-(j*131+a.distance)%583
      line(c,'#ffe59699',1,px,rail-j*4,px-35*v,rail-j*4)
    }
    glow(c,'#ffa525',x+z*486,rail,141*z,15*z,.59*v)
  }
}

function disembark(c,g,t,view) {
  const {image:{extras:art},rail:a}=g,b=a.arrival
  const base=239
  for(const p of g.party)if(p.hp) {
    const lu=p.pilot==='lu'
    const x=lu?116:173
    const point=support(p,a)
    const u=range(t,lu?5.58:5.42,lu?6.19:5.98)
    const turn=b.paired && !lu && t>6.49 && t<8.86
    const fx=lerp(view.x+point.x*view.z,x,u)
    const startY=view.rail+(point.y-279)*view.z
    const fy=lerp(startY,base,u*u)-17*arch(u)
    if(!u)frame(c,art,'leap',lu?7:15,fx,fy,41)
    else if(u<1)frame(c,art,'latch',lu?3:7,fx,fy,46+11*u)
    else if(t<(lu?6.42:6.17))frame(c,art,'leap',lu?7:15,fx,fy,44)
    else {
      const pose=lu?(t<6.88?3:t<8.06?0:t<9.31?2:1):(turn?t>7.11&&t<8.16?10:9:8)
      pilot(c,art,pose,x,base,(lu?65:62)+Math.sin(g.time*3+x)*.51,turn?-1:1)
    }
    actor(g,b,{x:256,y:head,z:1},p.pilot,fx,fy,63)
    spark(c,x,base,t-(lu?6.19:5.98),7)
  }
}

export function stationFilm(c,g,reduced) {
  const {rail:a,time:t,image}=g
  const art=image.extras
  const b=a.arrival
  const age=b.done?Math.max(9.55,t-b.at):t-b.at
  if(age<.93) {
    const p=g.party.find(p=>p.pilot==='lin')
    b.lin.x=p.x
    b.lin.y=p.y
    b.lin.lift=43
    return false
  }
  c.save()
  rect(c,'#111025',0,0,512,288)
  const view=brakeView(age,reduced)
  marine(c,g,g.camera,reduced,blend(age,1.03,5.42),blend(age,6.29,10.2))
  runningBridge(c,art,view.x,view.rail,view.z,a.distance+g.end)
  const close=age>=5.42
  c.save()
  c.translate(0,view.rail)
  c.scale(view.z,view.z)
  trackBed(c,image.sleepers,0,a.distance+g.end-view.x/view.z,512/view.z,-1)
  c.restore()
  const remaining=Math.max(0,b.terminalAt-a.distance)
  c.save()
  c.translate(view.x,view.rail-253*view.z)
  c.scale(view.z,view.z)
  terminal(c,remaining,false)
  c.restore()
  brakeCoach(c,g,age,reduced,view)
  // The gantry, near platform and sign share the wheel odometer. Raise
  // the camera to the platform only after the rims have almost stopped.
  const scale=view.z/.82
  c.save()
  c.translate(view.x+remaining*view.z-91*scale,view.rail+23-37*blend(age,3.08,5.42))
  c.scale(scale,scale)
  c.translate(0,-239)
  platform(c,239)
  terminal(c,0,true)
  c.restore()
  if(close)disembark(c,g,age,view)
  c.restore()
  return true
}
