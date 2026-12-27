import { rect,line,ramp,glow,surface,flashSprite } from './render.js'
import { sandTell } from './dune-art.js'
import { mortar, sternGun, batteryTime } from './borer.js'
import { pieces, mountPart, oval, piston, joint } from './machine-parts.js'
import { floor } from './sectors.js'

const unit=v=>Math.max(0,Math.min(1,v))
const tau=Math.PI*2

export function prepareCrawler(art) {
  art.rig=pieces(art.bogies,{
    track:[16,142,742,239,370,120],
    cannon:[824,58,674,330,565,184],
    hub:[126,445,522,524,265,262],
    gear:[868,425,568,569,285,286]
  })
  const engine=surface(232,151,3,c=>{
    for(let i=0;i<2;i++)c.drawImage(art.engine,0,0,1536,802,0,0,232,118.3)
  })
  art.engine=engine
  art.engineFlash=flashSprite(engine)
  art.deadEngine=surface(232,151,3,c=>{
    c.filter='saturate(.37) brightness(.62)'
    c.drawImage(engine,0,0,232,151)
  })
  // Seal the painted hull at load time; the open hull ribs stay transparent.
  const wreck=art.ship,w=558,h=w*wreck.height/wreck.width
  art.hulk=surface(w,Math.ceil(h),2,c=>{
    c.drawImage(wreck,0,0,w,h)
    c.drawImage(wreck,0,0,w,h)
    c.globalCompositeOperation='source-atop'
    rect(c,ramp(c,0,40,0,h-40,'#55243932','#411333a8'),0,0,w,h)
  })
}

export function drawHulk(c,g,r) {
  const {hulk}=g.image.extras
  const lift=g.room===r?g.challenge.heave:0
  c.save()
  c.beginPath()
  c.rect(r.x0,0,512,259)
  c.clip()
  c.translate(r.x0+289,272-lift)
  c.rotate(-lift*.003)
  c.drawImage(hulk,-279,-hulk.height/2,558,hulk.height/2)
  c.restore()
}

function spray(c,x,y,t,scale) {
  for(let j=0;j<38;j++) {
    const cycle=(t*(1.47+j%4*.17)+j*.618)%1
    const side=j%2?1:-1
    const vx=side*(20+j%7*9)*scale
    const z=x+vx*cycle
    const q=y-scale*cycle*((115+64*Math.sin(j*15.6))*(1-cycle)-7)
    const w=(j%4+1)*(1-cycle*.75)
    rect(c,j%3?'#ffa348':'#ffdb75',z,q,w*1.5,w)
  }
}

function ridge(c,x,y,t,amount,reduced) {
  if(amount<=0)return
  c.save()
  c.translate(x,y)
  c.scale(1,amount)
  c.fillStyle=ramp(c,0,0,0,-29,'#893c20','#e08a39','#ffd783')
  c.beginPath()
  c.moveTo(-62,0)
  for(let j=-61;j<=61;j+=3){
    const h=1-Math.abs(j/62)
    c.lineTo(j,-h*h*(28+Math.sin(j*7+t*17)*4))
  }
  c.lineTo(62,0)
  c.fill()
  for(let j=0;j<21;j++) {
    const dx=j*4-40,v=1-Math.abs(dx/48)
    line(c,j%3?'#bb5b29':'#ffe9a2',1.4,dx,-18*v*v,dx+Math.sign(dx)*6,-16*v*v)
  }
  if(!reduced)spray(c,0,-14,t,1.12)
  c.restore()
}

function trestle(c,x,y,width){
  c.save()
  c.translate(x,y)
  c.fillStyle=ramp(c,0,-6,0,6,'#f2ae58','#8b4b39','#402239')
  c.beginPath()
  c.moveTo(0,0)
  c.lineTo(15,-6)
  c.lineTo(width+15,-6)
  c.lineTo(width,0)
  c.closePath()
  c.fill()
  for(let j=0;j<width-1;j+=18)line(c,'#492637',1,j,0,j+15,-6)
  line(c,'#ffe6a2',1,14,-6,width+15,-6)
  c.restore()
}

function bow(c,span,art) {
  const s=span.deck
  c.save()
  c.translate(s.x,s.y)
  c.rotate(span.angle)
  trestle(c,0,0,span.length)
  c.drawImage(art.bits,16,623,737,338,0,-11,span.length,50)
  rect(c,'#361722',-1,-1,span.length+2,4)
  rect(c,'#fff0af',0,-1,span.length,1.5)
  for(let j=8;j<span.length-5;j+=12)rect(c,'#e8ad53',j,1,4,1)
  c.restore()
}

function brace(c,x,y,bx) {
  // A telescoping salvage ram sits in a shoe fixed to the sand. When
  // the plate rotates, the shoe stays put and only the chrome rod extends.
  const by=floor-6
  const len=Math.hypot(x-bx,by-y)
  c.save()
  c.translate(bx,by)
  c.rotate(Math.atan2(x-bx,by-y))
  rect(c,'#1e1428',-5,-len,10,len)
  rect(c,ramp(c,-3,0,7,0,'#604957','#ffdcac','#a4827d','#412e42'),-3.5,-len,7,len)
  const sleeve=Math.min(len*.7,28)
  rect(c,'#1c1425',-8,-sleeve,16,sleeve)
  rect(c,ramp(c,-6,0,12,0,'#432538','#ed9150','#99503b','#461f30'),-6,-sleeve,12,sleeve-1)
  for(const h of [sleeve,5]){
    rect(c,'#26152d',-8,-h,16,5)
    rect(c,'#e5a46b',-8,-h+1,16,1.4)
  }
  c.restore()
  joint(c,x,y,7)
  rect(c,'#281926',bx-15,floor-7,30,7)
  rect(c,'#b36640',bx-13,floor-6,26,3.4)
  rect(c,'#ffe6a1',bx-10,floor-7,4,2)
  rect(c,'#ffe6a1',bx+6,floor-7,4,2)
}

function scaffold(c,span,aft){
  const x=span.x,deck=span.deck
  brace(c,x+7,deck.y+11,x+7)
  brace(c,x+86*Math.cos(span.angle),deck.y+10+86*Math.sin(span.angle),x+61)
  // Broken stern bolted to the near upright frame.
  for(const dx of [17,96])brace(c,aft.x+dx,aft.y+9,aft.x+dx+(dx<50?6:-5))
  piston(c,aft.x+94,aft.y+12,aft.x+26,floor-8,6)
  piston(c,aft.x+24,aft.y+12,aft.x+86,floor-8,6)
}

function brokenDeck(c,g,t,reduced) {
  const {image:{extras:art},challenge:{span,fracture}}=g
  const {x,length,deck}=span
  const aft=g.room.platforms.find(p=>p.stern)
  const edge=x+length
  scaffold(c,span,aft)
  const age=t-span.cut
  if(span.cut===undefined) {
    rect(c,'#582d31',edge,deck.y-2,aft.x-edge,aft.y+20-deck.y)
    for(let j=0;j<4;j++){
      const xx=edge+11*j
      line(c,'#ffd498',2,xx,deck.y,xx+4,deck.y-2,xx+8,deck.y)
    }
    line(c,'#ffb65d',2,edge,deck.y,aft.x,aft.y)
  } else {
    if(age<.94 && !reduced)for(let j=0;j<15;j++) {
      const dx=fracture+Math.sin(j*17)*age*143
      const h=188-age*(151+68*Math.sin(j*35))+age*age*266
      if(h>floor)continue
      c.save()
      c.translate(dx,h)
      c.rotate(age*(j%7+9))
      rect(c,'#5d2b21',-5,-3,11,6)
      rect(c,j%2?'#ffc256':'#e05d21',-5,-3,11,2)
      c.restore()
    }
  }
  bow(c,span,art)
  const pivot=deck.y+6
  glow(c,'#4b1b16',x+3,pivot,14,18,.7)
  for(const [r,color]of [[8,'#21141e'],[6,'#efab57'],[3.8,'#4d2c28']]) {
    c.beginPath();c.arc(x+3,pivot,r,0,tau);c.fillStyle=color;c.fill()
  }
  trestle(c,aft.x,aft.y,aft.w)
  c.drawImage(art.bits,818,559,697,406,aft.x-16,aft.y-26,aft.w+17,74)
  rect(c,'#441827',aft.x,aft.y-2,aft.w,4)
  rect(c,'#ffe892',aft.x,aft.y-2,aft.w,1.6)
}

function crown(c,e,art,t,reduced,dead) {
  const a=e.auger
  c.save()
  c.translate(a.x,a.y)
  c.rotate(a.angle)
  const rev=reduced||dead?0:a.rotation%1
  const half=rev>.26&&rev<.75
  c.drawImage(art.bits,...(half?[797,76,718,400]:[26,79,715,388]),-133,-39,137,75)
  if(!dead){
    for(let k=0;k<6;k++) {
      const angle=rev*tau+k*1.2
      const w=7+k*4
      const x=-112+16*k,y=Math.cos(angle)*w
      if(Math.sin(angle)>0)line(c,'#fff7bf',1.5,x,y,x+6,y-3)
    }
    if(a.live) {
      glow(c,'#ff6c19',-92,0,69,26,.68)
      line(c,'#ffdf56',1.2,-131,-2,-44,-32)
      line(c,'#ff6328',1.4,-126,3,-36,33)
    }
  }
  c.restore()
}

function shellMarker(c,e,t) {
  const [x,y]=e.component
  const h=e.combat.componentHp
  glow(c,'#fff45a',x,y,21,18,.57+.13*Math.sin(11*t))
  for(const i of [1,-1])for(const j of [1,-1]){
    const px=x+11*i,py=y+10*j
    line(c,'#47231d',3.2,px-i*6,py,px,py,px,py-4*j)
    line(c,'#ffff9c',1.65,px-i*6,py,px,py,px,py-4*j)
  }
  rect(c,'#220f1d',x-11,y-17,22,5)
  for(let i=0;i<h;i++)rect(c,'#ffec84',x-9+4*i,y-16,3,3)
}

function tracks(c,e,parts,dead) {
  const {x,y}=e
  const base=Math.max(floor,y+51)
  const travel=x-e.arena.x0
  oval(c,x,base-1,123,6,'#2d1719de')
  rect(c,'#281c30',x-99,y+22,199,Math.max(1,base-y-37))
  const roll=(cx,bottom,w)=>{
    const h=w*.306
    mountPart(c,parts.track,cx,bottom-h/2,w)
    // Lower cleats remain stationary against the ground while the upper
    // ones return at twice the speed of the hull.
    const ordered=w/15
    for(let j=0;j<2;j++){
      const row=bottom-(j?h-1.8:2.4)
      const off=((j?travel:-travel)%ordered+ordered)%ordered
      for(let i=0;i<11;i++){
        const px=cx-w*.382+off+i*ordered
        rect(c,'#1d1623',px,row-2,ordered-.4,4.25)
        rect(c,j?'#c6a892':'#9a7062',px,row-1.4,ordered-2,1.8)
        rect(c,j?'#fff2b0':'#e8ab71',px+1,row-1.6,ordered-3,.64)
      }
    }
    for(let j=-2;j<=2;j++){
      const px=cx+j*w*.174,py=bottom-h*.419
      mountPart(c,parts.gear,px,py,w*.121,travel/(w*.062))
    }
  }
  roll(x-55,base-4,108)
  roll(x+34,base,151)
  if(!dead && e.auger.live) {
    for(let j=0;j<13;j++) {
      const a=(Math.abs(travel)*.037+j*.073)%1
      rect(c,j%2?'#df7d38':'#ffdb92',x+80+40*a,base-3-12*Math.sin(a*Math.PI),1+a,1.2)
    }
  }
}

function arsenal(c,g,e,art,dead) {
  const t=g.time,b=e.combat
  if(dead && !g.finale)return
  const gun=mortar(e,t)
  const age=dead?t-g.finale.startedAt-batteryTime:0
  const shot=dead?1-unit(Math.abs(age)/.24):
    b && b.move==='storm' && e.flash>0?unit(e.flash/.13):0
  const firing=dead && g.finale.phase==='fire'
  const ready=!dead && b && b.move==='storm' && b.phase==='windup'
  function turret(gun,alert,kick) {
    const {x,y,width,angle,tipX,tipY}=gun
    const slide=kick*3.5
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    mountPart(c,art.rig.cannon,slide,0,width)
    c.restore()
    if(alert || kick>0) {
      glow(c,'#ff3815',tipX,tipY,15+kick*10,12+kick*10,.69)
      glow(c,'#fffdd5',tipX,tipY,3+kick*7,4+kick*8,.91)
    }
  }
  // Both battery housings remain attached throughout the duel.
  turret(gun,ready || firing,shot)
  if(!dead && e.auger.span.latched && b && b.phase==='recovery'){
    const x=gun.x,y=gun.y
    glow(c,'#ffbb14',x,y,23,21,.83)
    oval(c,x,y,11.5,11.5,'#271122')
    oval(c,x,y,10,10,e.auger.ventHit>0?'#ffffff':'#ffea55')
    oval(c,x,y,7.8,7.8,'#44182a')
    for(let j=-1;j<=1;j++)rect(c,'#ffffbc',x-5,y+3*j-1,10,1.8)
    for(let j=0;j<4;j++){
      const a=t*2+j*1.57
      line(c,'#fffddb',1.4,x+10*Math.cos(a),y+10*Math.sin(a),x+14*Math.cos(a),y+14*Math.sin(a))
    }
  }
  const rear=sternGun(e)
  turret(rear,firing,dead?shot:0)
  if(firing) {
    const a=e.auger
    glow(c,'#ff411b',a.tipX,a.tipY,32,27,.79)
    glow(c,'#ffedae',a.tipX,a.tipY,13,11,.95)
  }
}

function drive(c,e,art,t,dead,reduced) {
  const a=e.auger,px=e.x-81,py=e.y+13
  piston(c,px,py+7,a.x,a.y+7,10)
  piston(c,px,py-9,a.x,a.y-9,10)
  if(px-a.x>19) {
    line(c,'#0b1323',21,px,py,a.x,a.y)
    rect(c,ramp(c,0,py-9,0,17,'#804e4a','#ffeab7','#865a46','#392035'),a.x,py-9,px-a.x,18)
    for(let i=10;i<px-a.x;i+=12)rect(c,'#47212c',a.x+i,py-9,3,18)
    joint(c,px,py,12)
  }
  mountPart(c,art.rig.hub,a.x,a.y,41,a.angle)
  crown(c,e,art,t,reduced,dead)
}
function belly(c,e,art,t) {
  const {x,y}=e
  const z=y+35
  const hit=e.coreHit>0
  c.save()
  c.translate(x,z)
  mountPart(c,art.rig.hub,0,0,33)
  glow(c,'#ff9a45',0,0,34,24,.62)
  oval(c,0,0,11.5,11.5,'#371521')
  const q=hit?'#ffffff':'#fff8ab'
  for(let i=-1;i<=1;i++)rect(c,q,5*i-1.5,-7,3,14)
  glow(c,q,0,0,13,13,hit?.95:.49)
  c.restore()
}
function crawler(c,g,e,art,t,reduced) {
  const {x,y,combat:b}=e
  const lift=g.entering?g.director.rise(g):1
  const dead=e.hp===0
  const retreat=g.result==='win'?unit((t-g.director.clearAt)/1.35):0
  c.save()
  c.beginPath()
  c.rect(g.end,0,512,floor)
  c.clip()
  if(lift>0) {
    c.save()
    c.translate(0,(1-lift)**2*171+retreat*retreat*171)
    if(!dead&&!reduced)for(const dx of [67,89]) {
      for(let i=0;i<11;i++) {
        const u=(t*1.17+i*.091)%1
        glow(c,'#312438',x+dx+u*22,y-80-u*72,12+31*u,11+18*u,.33*(1-u))
      }
    }
    tracks(c,e,art.rig,dead)
    const sheet=dead?art.deadEngine:e.hit>.05?art.engineFlash:art.engine
    c.drawImage(sheet,x-116,y-90,232,151)
    if(!dead){
      const center=[x+4,y-2]
      glow(c,'#ff9736',...center,34,38,.40+.21*Math.sin(6*t))
      glow(c,'#91faff',x-65,y-28,17,6,.78)
      if(b && b.move==='storm' && b.phase==='attack'){
        const v=unit(e.flash/.13)
        rect(c,'#2d1e23',x-108,y+24,20,floor-y-25)
        piston(c,x-98,y+24,x-98,floor-6,10)
        rect(c,'#5d3b2a',x-112,floor-8,27,8)
        glow(c,'#feac47',x-98,floor-4,29,9,v)
      }
      if(e.hp<=e.info.hp*2) {
        line(c,'#361630',2,x+11,y-21,x+19,y-38,x+10,y-43,x+37,y-67)
        if(e.hp<=e.info.hp)line(c,'#fff0b2',1,x-29,y-22,x-39,y-43,x-31,y-51,x-46,y-63)
      }
      if(b && b.phase==='eject' && !reduced)spray(c,x-94,floor,t,2.4)
    }
    arsenal(c,g,e,art,dead)
    drive(c,e,art,t,dead,reduced)
    c.restore()
  }
  if(g.entering)ridge(c,g.end+371,floor,t,1.6*(1-lift),reduced)
  if(e.auger.live && !reduced && !dead)spray(c,e.auger.tipX,floor,t,.87)
  c.restore()
}

function forewarn(c,g,e,reduced) {
  const t=g.time,q=g.challenge,b=e.combat
  if(e.lane)sandTell(c,e,t,reduced)
  if(q.ridge)ridge(c,q.ridge,floor,t,1.25,reduced)
  if(e.mound){
    const x=e.mound,wide=b.phase==='counter'?13:36
    const u=unit((t-b.at)/b.duration)
    rect(c,ramp(c,0,77,0,171,'#ff473800','#ff371362'),x-wide,77,wide*2,171)
    for(const dx of [-wide,wide])line(c,'#ff9c4d',1.2,x+dx,114,x+dx,245)
    for(let k=0;k<4;k++){
      const py=130+k*26-(reduced?0:t*35%22)
      line(c,'#ffed83',2,x-7,py,x,py-7,x+7,py)
    }
    rect(c,'#2f151b',x-wide,239,2*wide,7)
    rect(c,'#ffd34a',x-wide+1,240,(2*wide-2)*u,5)
    if(!reduced && q.span.cut===undefined) {
      for(const dx of [-21,-9,15])spray(c,x+dx,188,t+dx,.63)
    }
  }
}

export function drawBorer(c,g,reduced) {
  const {time:t,challenge:s,image:{extras:art}}=g
  const e=s.target
  crawler(c,g,e,art,t,reduced)
  brokenDeck(c,g,t,reduced)
  if(e.hp>0){
    if(e.combat && e.combat.phase==='recovery')belly(c,e,art,t)
    // A thrust projects in front of the broken steel. Keep its glowing
    // point visible through the entire low sweep, including the gap.
    if(!g.entering && !e.buried && e.auger.angle<.93 && e.combat && e.combat.phase!=='recovery'){
      c.save()
      c.beginPath()
      const deck=s.span.deck
      const edge=s.span.cut===undefined?deck.y+3:0
      c.rect(g.end,edge,512,floor-edge)
      c.clip()
      drive(c,e,art,t,false,reduced)
      c.restore()
    }
    forewarn(c,g,e,reduced)
    if(e.component)shellMarker(c,e,t)
  }
}
