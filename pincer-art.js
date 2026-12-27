import { rect, ramp, glow, line, surface, flashSprite } from './render.js'
import { floor } from './sectors.js'
import { pieces, mountPart, joint, oval, beacon } from './machine-parts.js'
import { shellY } from './pincer.js'
import { deckY } from './dune-surface.js'

const tau=Math.PI*2
const unit=n=>Math.min(1,Math.max(0,n))
const hingeInk='#101530'
const cyan='#83fff3'

export function prepareShell(art) {
  // Keep the cold silhouette and white impact flash out of the live frame.
  const shell=surface(264,176,3,c=>c.drawImage(art.shell,0,0,264,176))
  art.shadow=surface(264,176,1,c=>{
    c.drawImage(shell,0,0,264,176)
    c.globalCompositeOperation='source-in'
    rect(c,'#082337',0,0,264,176)
  })
  art.blades=pieces(art.bearing,{
    upper:[28,122,577,371,487,287],
    lower:[636,205,596,290,520,110],
    thigh:[84,670,510,425,418,106],
    shin:[694,623,509,546,416,95]
  })
  art.shell=shell
  art.struck=flashSprite(shell)
}

function rivet(c,x,y,r,ink) {
  c.fillStyle=hingeInk
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
  c.fillStyle=ink
  c.beginPath()
  c.arc(x,y,r*.74,0,tau)
  c.fill()
  rect(c,hingeInk,x-r*.38,y-r*.31,r*.7,r*.72)
}

function link(c,art,rod,x,y,ex,ey,width) {
  const d=Math.hypot(ex-x,ey-y)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(ey-y,ex-x))
  if(rod){
    const w=width*.63
    rect(c,'#0c1429',0,-w*.62,d,w*1.24)
    rect(c,ramp(c,0,-w*.5,0,w,'#381938','#9f7189','#fff3b4','#965365','#36193e'),0,-w*.5,d,w)
    const cuff=Math.min(d*.51,width*.98)
    c.drawImage(art,645,525,216,185,-width*.36,-width*.48,cuff+width*.36,width)
    c.drawImage(art,923,525,312,185,d-cuff,-width*.48,cuff+width*.36,width)
    for(let i=cuff+7;i<d-cuff-3;i+=24) {
      rect(c,'#3c1637',i-2,-w*.6,5,w*1.22)
      rect(c,'#da9666',i,-w*.57,1.2,w*1.14)
    }
  }else c.drawImage(art,13,494,603,216,-width*.24,-width*.69,d+width*.43,width)
  c.restore()
}

function jaw(c,art,wrist,far,upper,live) {
  const a=Math.max(.008,wrist.open)
  const scale=far?.87:1
  if(upper) {
    mountPart(c,art.blades.upper,wrist.x,wrist.y,91*scale,wrist.angle+a)
    joint(c,wrist.x,wrist.y,8*scale,'#ffb555')
    if(live)beacon(c,wrist.x,wrist.y,4*scale,'#ff5318',.93)
  }else {
    mountPart(c,art.blades.lower,wrist.x,wrist.y,88*scale,wrist.angle-a)
    if(live) {
      c.save()
      c.translate(wrist.x,wrist.y)
      c.rotate(wrist.angle)
      glow(c,'#ff5539',-34,0,52,16,.69)
      for(let j=0;j<4;j++)rect(c,'#fff7ac',-25-j*12,-1,4,2)
      c.restore()
    }
  }
}

function arm(c,art,shoulderX,shoulderY,wrist,far,live,gripping=false) {
  const dx=wrist.x-shoulderX,dy=wrist.y-shoulderY
  const theta=Math.atan2(dy,dx)
  const len=Math.hypot(dx,dy)
  const bend=(far?1:-1)*Math.acos(Math.min(.96,len/(far?145:182)))
  const h=far?63:80
  const x=shoulderX+h*Math.cos(theta+bend),y=Math.min(231,shoulderY+h*Math.sin(theta+bend))
  link(c,art.jaws,false,x,y,shoulderX,shoulderY,far?27:33)
  link(c,art.jaws,true,wrist.x,wrist.y,x,y,far?21:27)
  joint(c,x,y,far?8:10,'#f3b757')
  jaw(c,art,wrist,far,false,live)
  if(!gripping)jaw(c,art,wrist,far,true,live)
}

// Two interleaved pairs of feet. In each half-stride one pair is
// planted in world space and supports the hull while the other steps.
function legs(c,g,e,parts,t,reduced) {
  const shift=(g.end+426-e.x)/108
  const pace=unit((shift-.12)/.88)*2
  const base=g.end+414
  oval(c,e.x+21,floor,124,8,'#02182cdc')
  for(const j of [0,2,1,3]){
    const p=unit(2*pace-(j%2))+unit(2*pace-2-(j%2))
    const lift=reduced?0:12*Math.sin(Math.PI*p)**2
    const ax=e.x-33+j*39,ay=shellY(e)+18+j%2*8
    const x=base-62+j*52-48*p,y=floor+1-lift
    const dx=x-ax,dy=y-ay,r=Math.hypot(dx,dy)
    const a=46,b=57
    const d=(r*r+a*a-b*b)/(2*r)
    const side=j<2?1:-1
    const h=side*Math.sqrt(Math.max(0,a*a-d*d))
    const kx=ax+(d*dx-h*dy)/r,ky=ay+(d*dy+h*dx)/r
    oval(c,x,floor-1,17,3,'#031224')
    const angle=Math.atan2(y-ky,x-kx)-Math.atan2(425,-385)
    const knee=Math.atan2(ky-ay,kx-ax)-Math.atan2(229,-295)
    mountPart(c,parts.shin,kx,ky,509*Math.hypot(y-ky,x-kx)/573,angle)
    mountPart(c,parts.thigh,ax,ay,510*a/373,knee)
    if(lift<3){
      line(c,'#bdfdff',.9,x-5,floor-1.4,x+4,floor-1.4)
      if(!reduced && lift>0){
        const f=(t*5+j*.31)%1
        for(const s of [-1,1])rect(c,'#b3f6ff',x+s*(5+11*f),floor-6*Math.sin(f*Math.PI),2,2)
      }
    }
  }
}

function hull(c,g,e,art,t,reduced) {
  const {x,claws:q,combat:b}=e,y=shellY(e)
  const color=b && b.phase==='recovery'?'#ffd352':'#00f4ce'
  const pulse=reduced ? .5:.58+.28*Math.cos(t*9)
  const cut=b && b.move==='shear' && b.phase!=='recovery'
  const lift=g.entering?g.director.rise(g):1
  const sink=g.result==='win'?unit((t-g.director.clearAt)/1.56):0
  c.save()
  c.beginPath()
  c.rect(g.end,0,520,floor)
  c.clip()
  if(lift<1) {
    c.save()
    c.globalAlpha=(1-lift)*.87
    const dx=g.end+232+38*lift
    c.drawImage(art.shadow,dx,53,237,158)
    glow(c,'#ff260b',dx+40,140,18,8,.88)
    rect(c,'#ffba61',dx+38,139,5,2)
    c.restore()
  }
  if(lift>0){
    c.translate(0,191*((1-lift)**2+sink*sink))
    if(sink){c.translate(x,y);c.rotate(-.28*sink);c.translate(-x,-y)}
    legs(c,g,e,art.blades,t,reduced)
    arm(c,art,x-66,y+22,q.high,true,cut)
    const img=e.hp && e.hit>.045 ? art.struck : art.shell
    c.drawImage(img,x-105,y-105,264,176)
    if(e.hp>0) {
      glow(c,color,x-2,y-2,37,37,pulse*.59)
      glow(c,'#ff5437',x-61,y-9,23,9,.58)
      if(e.hp<=e.info.hp) {
        for(const side of [1,-1])line(c,'#531f38',2,x+side*12,y-22,x+side*17,y-13,x+side*8,y+4,x+side*21,y+21)
        if(!reduced)glow(c,'#ff8a3e',x+67,y-66,36,15,.24+.52*pulse)
      }
    }
    if(q.spit>0) {
      const u=q.spit,dx=x-79,dy=y+16
      glow(c,'#26ffb6',dx,dy,32,23,u*.62)
      oval(c,dx,dy,11,13,'#361834')
      oval(c,dx-.8,dy,9,12,'#ec9d4c')
      oval(c,dx-2,dy,7.5,10,'#061c27')
      oval(c,dx-3,dy,5*u,7*u,'#53ffdf')
    }
    if(!b || b.move!=='charge' || g.result || b.phase==='recovery')
      arm(c,art,x+58,y+21,q.low,false,cut,q.grab>0 && !g.result)
    if(e.flash>0)glow(c,cyan,x-77,y+17,33,21,.9)
    if(b && b.phase==='recovery' && e.hp) {
      const cx=x-8,cy=e.y+44
      const a=unit((t-b.at)*4)
      c.save()
      rect(c,ramp(c,cx-19,0,38,0,'#160f21','#392539','#83543e','#503044','#180e21'),cx-19,y+31,38,cy-y-25)
      for(let dy=y+34;dy<cy-9;dy+=4){
        rect(c,'#301930',cx-12,dy,24,3)
        rect(c,'#f3a251',cx-11,dy,22,1)
      }
      for(const dx of [-15,15]) {
        line(c,'#a65739',5,cx+dx,y+33,cx+dx,cy)
        line(c,'#ffcc7a',1.5,cx+dx-1,y+34,cx+dx-1,cy)
      }
      c.translate(cx,cy)
      c.scale(1,.46+.54*a)
      glow(c,'#ffe44f',0,0,54,27,.85)
      c.drawImage(art.jaws,712,800,424,412,-18,-18,36,36)
      c.strokeStyle='#fff39e'
      c.lineWidth=1.54
      for(let i=0;i<4;i++){
        const angle=i*tau/4+(reduced?0:t*1.5)
        c.beginPath()
        c.arc(0,0,19,angle,angle+.92)
        c.stroke()
      }
      glow(c,'#ffff98',0,0,27,24,e.coreHit>0 ? .98:pulse*.59)
      c.restore()
    }
  }
  c.restore()
  const elapsed=g.result==='win'?t-g.director.clearAt:g.director.age(g)-.8
  if(!g.director.retry || g.result==='win')spray(c,g.end+408,elapsed,reduced)
}

function spray(c,x,age,reduced) {
  if(age<=0 || age>1.14)return
  const u=age/1.14
  c.save()
  c.translate(x,floor)
  c.scale(1,reduced ? .38 :1)
  c.globalAlpha=unit((1-u)*3)
  const ink=ramp(c,0,0,0,-70,'#147889de','#2fe1e7a8','#c2ffff73')
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    for(let i=0;i<18;i++) {
      const wave=Math.max(0,u-.07*Math.sin(i*15.4))
      const dx=14+i*5.6
      const edge=dx+wave*(38+dx*.7)
      const lift=Math.max(0,wave*(181+88*Math.cos(i*13.9))-371*wave*wave)
      c.beginPath()
      c.moveTo(dx-28,0)
      c.quadraticCurveTo(dx+4,-lift*.66,edge,-lift-3)
      c.quadraticCurveTo(dx+11,-lift*.54,dx+32,0)
      c.closePath()
      c.fillStyle=ink
      c.fill()
      if(lift>4)line(c,i%2?'#caffffcb':'#86d5e5ad',1.6,edge,-lift,edge-9,-lift*.91)
    }
    for(let i=0;i<72;i++) {
      const drop=i*.921%1
      const x0=drop*116,dx=x0+(44+121*(i*.349%1))*u
      const height=u*(452-204*drop+65*Math.cos(5.61*i))-.5*925*u*u
      if(height>0)rect(c,i%3?'#9bf7fb':'#ffffff',dx,-height,1+i%3,1.5+i%4)
    }
    c.restore()
  }
  c.restore()
}

function suspension(c,span,age,t,warn,reduced) {
  const {x,y,length,angle,deck}=span
  const end=x+deck.w
  const tip=deckY(deck,end)
  const tight=warn && age===undefined
  const ink=tight?'#ff5c31':'#f6bc57'
  for(const [X,Y] of [[x+5,y],[end-12,tip-6]]) {
    const second=X>x+10
    let bottom=Y,px=X
    if(second && age!==undefined) {
      px=x+length-13+(reduced?0:22*Math.sin(age*8)*Math.exp(-age*1.4))
      bottom=y-42-14*unit(age*6)
      const kick=Math.sin(Math.min(.78,age)*10)*13*Math.exp(-age)
      line(c,'#342442',4,X,Y,X+kick,Y-29)
      line(c,ink,1.3,X-1,Y,X+kick-1,Y-29)
      for(const j of [-1,0,1])line(c,'#f1bc74',.8,px,bottom,px+j*4,bottom+6)
    }
    const top=second?x+length-13:x+5
    line(c,'#110f28',5,top,-5,px,bottom)
    line(c,ink,1.5,top-1,-5,px-1,bottom)
    for(let i=9;i<bottom;i+=10){
      const xx=top+(px-top)*i/bottom
      line(c,'#382136',1,xx-2,i,xx+2,i-3)
    }
    rect(c,'#0e1830',top-6,21,13,31)
    for(let j=0;j<4;j++)rect(c,j%2?'#e6b359':'#725449',top-5,24+j*7,11,4)
    rivet(c,px,bottom-4,5,ink)
  }
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  rect(c,hingeInk,-3,-2,length+6,17)
  rect(c,ramp(c,0,0,0,13,'#f1b85f','#6a5754','#151834','#51516a'),0,0,length,12)
  for(let i=4;i<length-8;i+=17) {
    rect(c,'#111b35',i,4,14,6)
    line(c,'#7f7271',2,i,11,i+12,4)
    rect(c,'#bceff2',i,2,2,1)
    if(i>length-66)line(c,tight?'#fff396':'#e69425',2,i,10,i+7,4)
  }
  rect(c,'#d0fffa',0,-1.1,length,1.8)
  if(tight) {
    const s=reduced?1:.66+.31*Math.cos(15*t)
    c.globalAlpha=s
    rect(c,'#ff313c',length-70,-4,70,5)
    rect(c,ramp(c,0,-41,0,43,'#fe5a3200','#ff482d9a'),length-70,-41,70,41)
    for(let i=0;i<3;i++) {
      const dx=length-85-i*16
      line(c,'#84fcef',2,dx,-19,dx-7,-13,dx,-7)
    }
  }
  c.restore()
  rivet(c,x,y+5,10,'#e9ad5d')
  rivet(c,end,tip+4,5,'#ebb053')
}

function warning(c,g,e,span,t,reduced) {
  const b=e.combat
  if(!b || b.phase!=='windup' || !e.hp)return
  const u=unit((t-b.at)/b.duration)
  const a=reduced ? .75:.65+.3*Math.sin(t*13)
  if(b.move==='charge'){
    const x=g.end+13,w=346,y=b.level
    const high=y<220
    rect(c,ramp(c,0,y-21,0,42,'#ff362446','#ff342a9a'),x,y-21,w,42)
    rect(c,'#ffbf65',x,y-21,w,1.3)
    for(let i=0;i<13;i++){
      const xx=x+15+i*25-(reduced?0:15*((t*2)%1))
      line(c,'#ffd45d',1.7,xx+7,y-6,xx,y,xx+7,y+6)
    }
    rect(c,'#ff473c',x+w*(1-u),y+18,w*u,3)
    if(high){
      for(const xx of [x+36,x+93,x+203]) {
        line(c,'#281834',5,xx-6,y+24,xx,y+30,xx+6,y+24)
        line(c,'#9efaff',2,xx-6,y+24,xx,y+30,xx+6,y+24)
      }
    }
    glow(c,'#ff6534',e.claws.low.x-42,y,61,26,a)
  } else if(b.move==='shear') {
    const x=span.x+span.length-13,y=span.y-42
    glow(c,'#ff5831',x,y,31,41,a)
    rect(c,'#150d2b',x-27,y-24,54,7)
    rect(c,'#ff9b48',x-26,y-23,u*52,5)
    line(c,'#fff99d',2,x-8,y-12,x,y-5,x+8,y-12)
  } else if(b.move==='pressure')for(const x of b.vents){
    const y=x>=span.x && x<=span.x+span.deck.w?deckY(span.deck,x):64
    rect(c,ramp(c,0,y,0,floor-y,'#f29f4711','#ff9f3c59'),x-11,y,22,floor-y)
    rect(c,'#352543',x-13,242,26,6)
    rect(c,'#ff9344',x-12,243,24*u,4)
    for(let j=0;j<3;j++) {
      const dy=234-11*j-(reduced?0:6*u)
      line(c,'#fffd86',1.6,x-5,dy,x,dy-6,x+5,dy)
    }
    glow(c,'#69ffff',x,242,22,12,a)
  } else glow(c,'#76ffc2',e.x-79,e.y+16,28,28,.23+u*.51)
}

export function drawCrab(c,g,reduced) {
  const {target:e,span}=g.challenge
  const t=g.time,b=e.combat
  c.save()
  hull(c,g,e,g.image.extras,t,reduced)
  const age=span.cut===undefined?undefined:t-span.cut
  const warn=b && b.move==='shear' && b.phase!=='recovery' && !g.result
  suspension(c,span,age,t,warn,reduced)
  if(!g.result && b && b.move==='charge' && b.phase!=='recovery'){
    c.save()
    c.beginPath()
    c.rect(g.end,0,512,floor)
    c.clip()
    arm(c,g.image.extras,e.x+58,shellY(e)+21,e.claws.low,false,e.claws.danger)
    c.restore()
  }
  if(!g.result && e.claws.grab>0) {
    const {low}=e.claws
    jaw(c,g.image.extras,low,false,true,warn)
    if(warn && age!==undefined && age<.86) {
      const x=low.x-55*Math.cos(low.angle),y=low.y-55*Math.sin(low.angle)
      glow(c,'#ff7527',x,y-4,16,8,.75)
      if(!reduced)for(let i=0;i<6;i++){
        const u=(age*3+i*.38)%1
        line(c,'#ffdc86',1.1,x+i*2+u*16,y-11*u,x+2+i*2+u*18,y-12*u-2)
      }
    }
  }
  if(!g.result)warning(c,g,e,span,t,reduced)
  c.restore()
}
