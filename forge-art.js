import { oval } from './machine-parts.js'
import { floor } from './sectors.js'
import { glow, rect, line, ramp } from './render.js'
import { casting, ramPose, stampDelay, stampWidth } from './forge.js'

const clamp=v=>Math.max(0,Math.min(1,v))
const fade=v=>clamp(v)**2*(3-2*clamp(v))
function ring(c,x,y,r,color,width){
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
// A telescoping steel rod between fixed-size circular mounts. Draw the
// two sleeves independently; the hinges cannot stretch as the knee bends.
function ramLink(c,s,a,b,x,y,height){
  const span=Math.hypot(x-a,y-b)
  const h=Math.min(height,span*.61)
  const l=h*.955
  c.save()
  c.translate(a,b)
  c.rotate(Math.atan2(y-b,x-a))
  const w=h*.49
  rect(c,'#160d1a',0,-w*.62,span,w*1.24)
  rect(c,ramp(c,0,-w*.5,0,w,'#553e54','#f8e4c4','#625469','#a66d56'),0,-w*.5,span,w)
  const seg=Math.min(span/2,h*1.11)
  c.drawImage(s.arm,0,0,150,108,-l*.38,-h*.52,seg+l*.38,h)
  c.drawImage(s.arm,276,0,150,108,span-seg,-h*.52,seg+l*.38,h)
  c.restore()
}
function foundry(c,e,s,b,t,dead,low,collapse) {
  const x=b.x+105,y=b.y+109
  const phase=e.combat && e.combat.phase
  const breathing=phase==='intake'
  const exhale=phase==='exhaust'
  const hot=e.hp<=e.info.hp
  const drive=breathing?fade((t-e.combat.at)/.36):exhale?1-fade((t-e.combat.at)/.48):0
  const jaw=dead?-.19-collapse*.18:-.095-drive*.19-(low?0:.026*Math.sin(t*4))
  // The teeth close on a thick bevel with a hinge exactly on the head
  // casting. The orange throat darkens as the jaws open to draw in oil.
  c.save()
  c.translate(x,y)
  c.rotate(jaw)
  c.drawImage(dead?s.coldJaw:s.jaw,-107,-13,116,44)
  c.restore()
  c.drawImage(dead?s.spent:s.shell,b.x,b.y,b.w,b.h)
  if(dead)return
  glow(c,hot?'#ff2b16':'#ff8b13',x-10,y-25,19,8,hot?.98:.72)
  if(exhale){
    const strength=clamp(1-(t-e.combat.at)/.67)
    glow(c,'#ff5512',x-83,y+15,48,20,strength)
    if(!low)for(let j=0;j<6;j++){
      const k=(j/6+t*2)%1
      const px=x-96-k*65
      glow(c,'#ffb652',px,y+12-j*2-k*14,21,14,(1-k)*strength*.69)
    }
  }
}

function rearFeet(c,s,b,e) {
  for(const i of [0,1]){
    const a=b.x+(i?291:131)
    // Two braced rear feet carry the shifting upper hull.
    const x=e.arena.x0+(i?473:245)
    ramLink(c,s,a,b.y+148,x,216,31)
    oval(c,x-12,floor-1,39,4,'#130e22db')
    c.drawImage(s.rear,x-48,202,69,48)
    line(c,'#1b1422',2,x-45,floor-1,x+20,floor-1)
  }
}
function frontLeg(c,e,b,s,t) {
  const leg=ramPose(e)
  const {x,k}=leg
  const ram=e.ram
  const press=ram?fade((ram.age-stampDelay+.04)/.04)*(1-fade((ram.age-2.09)/.12)):0
  const y=leg.y+4+15*press
  if(y>225)oval(c,x,floor,49,4*clamp((y-225)/22),'#110716dd')
  const ankleX=x+18,ankleY=y-46
  const pivotX=b.x+133,pivotY=b.y+146
  const above=clamp((194-y)/71)
  const kneeX=(pivotX+ankleX)*.5+42-13*k
  const kneeY=Math.min(pivotY,ankleY)-18-27*k+7*above
  ramLink(c,s,pivotX,pivotY,kneeX,kneeY,33)
  ramLink(c,s,kneeX,kneeY,ankleX,ankleY,28+6*k)
  const lit=e.ram && e.ram.exposed
  const hit=lit && e.coreHit>0
  c.drawImage(hit?s.bootHit:s.boot,x-46,y-66,92,66)
  if(press>0){
    for(const side of [-1,1]){
      line(c,'#2b1b21',3,x+41*side,floor-2,x+51*side,floor-5,x+58*side,floor)
      glow(c,'#ff550e',x+42*side,floor-2,19,5,press*.88)
    }
  }
  if(lit)bullseye(c,ankleX,ankleY,t,hit)
}

function bullseye(c,x,y,t,hit){
  const pulse=hit?1:.68+.16*Math.cos(t*12)
  glow(c,'#ffb91d',x,y,29,29,pulse)
  ring(c,x,y,11,'#330d11',3.3)
  ring(c,x,y,11,'#fff989',1.75)
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
    line(c,'#fffdb9',1.55,x+dx*9,y+dy*9,x+dx*14,y+dy*14)
  }
  glow(c,'#fff495',x,y,13,13,pulse)
  rect(c,'#fffce1',x-2,y-2,4,4)
}
function pump(c,e,b,s,t,hero) {
  const {x,y}=e
  const open=e.combat && e.combat.phase==='recovery' && !(e.ram && e.ram.exposed)
  const intake=e.combat && e.combat.phase==='intake'
  const ready=e.round%3===1 && e.combat && e.combat.phase==='windup'
  const shot=e.round%3===1 && e.combat && e.combat.phase==='attack'
  const recoil=shot?clamp(1-(t-e.combat.at)/.3):0
  const armX=b.x+213
  ramLink(c,s,armX,b.y+123,x+6,y-7,25)
  const a=e.pose && e.pose.gun?e.pose.gun.angle:0
  c.save()
  c.translate(x,y-1)
  c.rotate(a)
  c.drawImage(s.cannon,-57+recoil*5,-24,69,46)
  if(ready||recoil){
    const k=ready?clamp((t-e.combat.at)/.59):recoil
    glow(c,'#ff5911',-49,0,30,27,k)
    glow(c,'#fff4ae',-49,0,10,12,k)
  }
  c.restore()
  if(ready){
    const spot=e.combat.marked
    const left=clamp(1-(t-e.combat.at)/e.combat.duration)
    glow(c,'#ff5d15',spot,floor-3,22,6,1-left*.55)
    for(const side of [-1,1]){
      const u=spot+side*(7+14*left)
      line(c,'#fff2a5',1.3,u+side*5,floor-7,u,floor-3,u+side*5,floor)
    }
  }
  if((ready||shot && t-e.combat.at<.76) && e.round===1 && hero.ready && hero.pilot==='lu'){
    const target=e.combat.marked
    const x0=Math.max(e.arena.x0+32,Math.min(e.arena.x0+480,target))
    rect(c,'#081528ec',x0-30,188,60,14)
    c.fillStyle='#ffed96'
    c.font='bold 9px "Microsoft YaHei",sans-serif'
    c.textAlign='center'
    c.fillText('近身 I 反弹',x0,198)
    c.textAlign='left'
  }
  const px=x-22,py=y+10
  c.drawImage(e.hit>.045?s.valveHit:s.valve,px-26,py-22,58,42)
  if(open)bullseye(c,px,py,t,e.coreHit>0)
  else if(intake){
    ring(c,px,py,9,'#ff8135',1.1)
    glow(c,'#ff5c2a',px,py,17,19,.6)
    for(let i=0;i<6;i++){
      const v=1-((t*2+i*.27)%1),a=t*5+i*1.74
      rect(c,'#ffcd66',px+18*v*Math.cos(a),py+15*v*Math.sin(a),1.5,1.5)
    }
  }
}
function heat(c,e,b,t,low) {
  const f=low?.7:.61+Math.sin(t*6)*.1
  const hot=e.hp<=135
  glow(c,'#ff3a0b',b.x+198,b.y+112,76,42,hot?f:.36)
  glow(c,'#ff3621',b.x+91,b.y+83,31,6,.85)
  for(let j=0;j<3;j++){
    const x=b.x+290+25*j,y=b.y+j*13
    glow(c,'#ff4a17',x,y+10,21,24,f*.6)
    if(!low)for(let k=0;k<6;k++){
      const u=(t*(hot?1.32:.8)+k*.32+j*.45)%1
      const dx=Math.sin(j*56+k*29+u)*12*u
      rect(c,k%2?'#ffce5c':'#ff6234',x+dx,y+6-u*39,1+u,(1-u)*6)
    }
  }
  if(low)return
  for(let k=0;k<21;k++){
    const x=b.x+95+(k%3)*61.5,y=b.y+52
    const u=(k*.701+t*(hot?2.87:1.9))%1
    const dx=x-12*u+Math.sin(k*39)*3
    line(c,k%2?'#ffff94':'#ffc64d',.94,dx,y+u*15,dx-1.2,y+u*15+3)
  }
}

function truss(c,r,t,low) {
  const {bridge:s}=r
  const fallen=r.crushedAt!==undefined
  const dt=fallen?t-r.crushedAt:0
  const fraction=low&&fallen?1:fade(dt/.29)
  const mid=s.x+s.w*.5
  for(const sign of [-1,1]){
    const x=mid+sign*(s.w*.5-7)
    line(c,'#18101b',6,x,s.y+6+fraction*46,x-sign*8,floor)
    line(c,'#775259',1,x+1,s.y+6+fraction*46,x-sign*8+1,floor)
    c.save()
    c.translate(mid+sign*s.w*.5,s.y+fraction*(floor-s.y-18))
    c.rotate(-sign*fraction*.29)
    if(sign>0)c.scale(-1,1)
    const w=s.w*.5
    rect(c,'#100d1e',0,-4,w,16)
    rect(c,ramp(c,0,-3,0,15,'#bfa48a','#604856','#292743','#85453c'),0,-3,w,13)
    rect(c,'#181324',3,2,w-3,7)
    for(let i=5;i<w-3;i+=8)line(c,i%3?'#ff9442':'#ff6237',3,i,8,i+3,3)
    rect(c,'#ffdda8',0,-3,w,1.6)
    for(let i=3;i<w;i+=10)rect(c,'#ffe2b9',i,-.4,2,1)
    for(const u of [4,32]){
      rect(c,'#141421',u-3,-1,6,12)
      rect(c,'#9b6f57',u-2,-.5,4,11)
      rect(c,'#ffdc8c',u-1,1,2,2)
      rect(c,'#322135',u-1,6,2,2)
    }
    c.restore()
  }
  if(fallen && dt<.65 && !low){
    for(let j=0;j<24;j++){
      const side=j%2?1:-1
      const x=mid+side*((j*7)%38+dt*(50+13*j%96))
      const y=s.y+dt*dt*378-dt*(24+j*19%97)
      if(y>248)continue
      c.save()
      c.translate(x,y);c.rotate(dt*(j-9))
      rect(c,'#2b1d23',-4,-1,8,4)
      rect(c,'#f19643',-4,-1,8,1)
      c.restore()
    }
  }
}
function mark(c,r,ram,low){
  const {age,x,first}=ram
  const k=clamp(age/stampDelay)
  const edge=stampWidth/2
  const y=first?r.bridge.y:floor
  const blink=low?1:.75+.25*Math.sin(k*27)
  rect(c,ramp(c,0,y-97,0,98,'#ff362400','#ff442682'),x-edge,y-97,stampWidth,97)
  for(const sign of [-1,1]){
    const a=x+sign*edge
    line(c,'#521531',4,a,y-21,a,y-1,a-sign*9,y-1)
    line(c,'#ffeb80',1.5,a,y-21,a,y-1,a-sign*9,y-1)
  }
  if(first) {
    rect(c,'#ff231349',x-edge,y+13,stampWidth,floor-y-13)
    line(c,'#ff503f',1.8,x-edge,floor-3,x+edge,floor-3)
    if(!low)for(let j=0;j<8;j++){
      const u=clamp((age-.37-(j%4)*.12)/.32)
      const dx=x+(j%2?1:-1)*(14+6*(j%5)+u*18)
      rect(c,'#ffbf72',dx,y-4-75*u*(1-u),2.5,2)
    }
  }
  for(let i=0;i<2;i++){
    const b=y-49+i*10+17*k
    line(c,'#3b1622',5,x-10,b,x,b+6,x+10,b)
    line(c,'#ffea78',2,x-10,b,x,b+6,x+10,b)
  }
  rect(c,'#220d1f',x-edge,y-5,stampWidth,4)
  rect(c,'#ff5535',x-edge*k,y-4,stampWidth*k,2.4)
  glow(c,'#ff391f',x,y,edge+17,8,blink)
}

export function furnace(c,g,low) {
  const {time:t,reactor:r}=g
  const e=r.tracked[0],s=g.image.forge
  const rise=g.entering?g.director.rise(g):1
  const dead=g.result==='win'
  const collapse=dead?fade((t-g.director.clearAt)/.91):0
  const body=casting(e)
  c.save()
  c.beginPath();c.rect(g.room.x0,0,512,floor);c.clip()
  rect(c,ramp(c,body.x-99,0,body.x+110,0,'#090f1b00','#100e23ad','#130e1f81'),body.x-99,0,475,floor)
  if(rise>0){
    c.save()
    c.translate(0,(1-rise)**2*243+collapse*37)
    rearFeet(c,s,body,e)
    foundry(c,e,s,body,t,dead,low,collapse)
    if(!dead)heat(c,e,body,t,low)
    if(!e.ram && !dead)frontLeg(c,e,body,s,t)
    if(!dead)pump(c,e,body,s,t,g.p)
    else{
      c.drawImage(s.rear,e.x-108,178,80,50)
      glow(c,'#fd3715',body.x+195,body.y+112,45,16,.37*(1-collapse))
    }
    c.restore()
  }
  truss(c,r,t,low)
  if(!dead && e.ram){
    frontLeg(c,e,body,s,t)
    if(e.ram.age<stampDelay)mark(c,r,e.ram,low)
  }
  c.restore()
}
