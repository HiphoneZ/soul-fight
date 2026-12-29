import { surface, line, rect, glow, ramp } from './render.js'
import { guardArc } from './admiral-art.js'
import { solarEye } from './sun-wheel.js'
import { arm, buildSun, crown, engine, reactorCoupling, emitters, lids, glint, overheat, hatch } from './solar-rig.js'
import { floor } from './sectors.js'
import { flash, lamp } from './story-stage.js'

const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>{const n=clamp(t);return n*n*(3-2*n)}
const mix=(x,y,f)=>x+(y-x)*f
const tau=Math.PI*2

// Trim the red anti-fouling paint below the waterline. Each entry carries
// its own mast position, so a rolling ship cannot leave its beacon behind.
const boats=[
  [87,47,880,277,839], [1065,45,859,278,1379],
  [269,359,548,314,562], [1168,364,651,316,1484]
]
// Type, centre, waterline, width, delay after the lighthouse's call.
const convoy=[
  [3,361,178,19,.99], [0,428,180,34,1.24], [0,247,184,52,.47],
  [1,310,195,92,.76], [3,463,201,53,1.48], [2,211,208,37,.25]
]

function answer(c,x,y,sea,phase,size,low) {
  const strength=low ? ease(phase/.2) : Math.min(1,flash(phase)+ease((phase-1.44)/.29)*.34)
  if(strength<=0)return
  lamp(c,x,y,'#b2fff8',strength,size)
  c.save()
  for(let k=0;k<9;k++){
    const xx=x+Math.sin((low?0:phase)*3+k*7.3)*3.6
    c.globalAlpha=strength*(1-k/9)*.78
    rect(c,'#affff7',xx-5*size,sea+1+k*1.76,10*size,.68)
  }
  c.restore()
}

export function drawHarbor(c,art,clock,low,story=0){
  const call=story-4.67
  if(call>0)answer(c,76,154,178,call,.93,low)
  for(const [type,x,y,width,delay] of convoy){
    const [sx,sy,sw,sh,mast]=boats[type]
    const depth=(y-174)/34
    const h=sh*width/sw
    const wave=low ? 0 : Math.sin(clock*2.24+delay*5)*depth
    const bow=x-width/2,base=y+wave
    c.save()
    const ship=art.harbor[type]
    c.drawImage(ship.day,bow,base-h,width,h)
    const shade=(.06+.3*(1-depth))+.5*(1-ease((story-2.42)/1.63))
    c.globalAlpha=shade
    c.drawImage(ship.shade,bow,base-h,width,h)
    c.globalAlpha=1-shade
    rect(c,'#071631ae',bow+width*.08,base-.84,width*.91,1.56)
    line(c,'#ffe6b8',.56,bow+width*.025,base+.4,x,base+.76,bow+width*1.12,base)
    for(let k=0;k<5;k++){
      const ripple=low ? 0 : Math.sin(clock*2.7+delay*7+k)*width*.09
      rect(c,k%2?'#68c2ed77':'#ffa8599b',x-width*.36+ripple,base+1.59+k*1.17,width*(.62-k*.1),.54)
    }
    c.restore()
    if(call>delay)answer(c,bow+(mast-sx)*width/sw,base-h+.85,base,call-delay,.48+depth*.32,low)
  }
}

export function prepareSunArt(art,terrain){
  art.harbor=boats.map(([sx,sy,sw,sh])=>{
    const h=Math.ceil(sh*256/sw)
    const day=surface(256,h,1,c=>c.drawImage(art.signalFleet,sx,sy,sw,sh,0,0,256,h))
    const shade=surface(256,h,1,c=>{
      c.drawImage(day,0,0)
      c.globalCompositeOperation='source-in'
      rect(c,ramp(c,0,0,0,h,'#914f64','#172a4a'),0,0,256,h)
    })
    return {day,shade}
  })
  buildSun(art)
  art.board=surface(90,19,3,c=>{
    c.drawImage(terrain.admiralty[5],0,-1,90,20)
    line(c,'#281333',3,0,2,90,2)
    line(c,'#ffedaa',1.8,0,1,90,1)
    for(const x of [3,81]){
      rect(c,'#392136',x,2,6,11)
      for(let i=0;i<3;i++)line(c,'#ffb74a',1,x,4+3*i,x+6,2+3*i)
    }
    rect(c,'#391d35',33,2,24,8)
    for(let i=0;i<3;i++)rect(c,'#ffedb7',37+i*6,4,4,3)
  })
}
function circle(c,x,y,r,color,width){
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function sparks(c,x,y,t,side) {
  for(let i=0;i<18;i++){
    const u=(t*2.3+i*.623)%1
    const dx=u*(15+i%6*7)*side
    const dy=u*(-47+i%5*13+58*u)
    line(c,i%2?'#ffe994':'#ff802e',1,x+dx,y+dy,x+dx*(1-u*.3),y+dy*.87)
  }
}
// The halves never leave the scene between the impact and magnetic pickup.
// They settle separately, then the two clamps bring the fracture together.
function salvage(c,art,e,b,i,t,reduced){
  const age=t-b.gone
  const {deck}=b
  const travel=clamp((age-(i?0:.88))/(i?.78:1.31))
  const u=ease(travel)
  const a=e.sun.angle-b.bearing+(i?3.21:2.03)
  const x=e.x-22+108*Math.cos(a),y=e.y+115*Math.sin(a)
  const angle=a-Math.PI/2
  const bounce=clamp(age/.54)
  const sx=deck.x+deck.w*.5,sy=deck.y+9
  const fallen=sy+(239-sy)*bounce*bounce
  const scatter=13*bounce
  for(const sign of [-1,1]){
    const dx=sign*22.5
    const rx=dx*Math.cos(angle),ry=dx*Math.sin(angle)
    const from=sx+dx+(i?0:sign*scatter)
    const tx=mix(from,x+rx,u)
    const ty=mix(i?sy:fallen,y+ry,u)-Math.sin(Math.PI*u)*(i?18:54+sign*14)
    const tilt=i?0:sign*(.64*Math.sin(bounce*Math.PI)+.057*bounce)
    c.save()
    c.translate(tx,ty)
    c.rotate(mix(tilt,angle,u))
    if(travel>0 && travel<1 && !reduced){
      glow(c,'#e64cff',0,0,35,22,.65)
      for(let j=0;j<4;j++){
        const v=(t*2.66+.25*j)%1
        line(c,'#ffc3ff',.96-v*.8,-14+j*10,8+v*18,-14+j*10,14+v*18)
      }
    }
    c.drawImage(art.board,sign<0?0:135,0,135,57,-22.5,-9,45,19)
    if(u>.88){
      rect(c,'#301729',sign*15-4,-10,8,22)
      rect(c,'#bb7045',sign*15-3,-9,6,18)
      rect(c,'#ffe8a4',sign*15-3,-9,6,2)
      glow(c,'#ff3e21',sign*15,-1,12,10,.73)
    }
    c.restore()
  }
}

function disk(c,art,x,y,angle,heat,hit=false){
  crown(c,art,x,y,angle,heat)
  engine(c,art,x,y,angle,heat,hit)
}

function drawPull(c,e,x,y,t,low){
  const [ox,oy]=solarEye(e)
  for(const sign of [-1,1]){
    const q=x+sign*23
    const v=oy+sign*12
    line(c,'#5724a244',6,ox,v,q,y)
    line(c,'#71f7ff54',1.6,ox,v,q,y)
    for(let i=0;i<4;i++){
      const u=(low?0:t*1.54)%1
      const k=(i+u)/4
      glow(c,'#71ffff',mix(q,ox,k),mix(y,v,k),6,6,.59)
    }
  }
}

function outline(c,art,g,b,i,t,reduced) {
  if(b.gone!==null){
    const k=ease((t-b.gone)/.34)
    for(const side of [-1,1]){
      const base=b.x+45+side*37
      const top=mix(b.y+(i?40:0),floor-12,k)
      const dx=base+side*k*7
      line(c,'#160f21',8,base,floor,dx,top)
      line(c,'#9d6954',4,base+1,floor,dx+1,top)
      line(c,'#dda478',1,base+3,floor,dx+3,top)
      line(c,'#e18a56',1.7,dx-4,top+2,dx-3,top-2,dx+2,top+1,dx+4,top-3)
      if(k<1)glow(c,'#ff712d',dx,top,14,11,1-k)
    }
    return
  }
  const {x,y,w}=b.deck,e=g.challenge.target,act=e.combat
  const lit=act && act.move===(i?'lift':'fracture') && ['windup','attack'].includes(act.phase)
  const lift=y!==b.y
  const age=lit?t-act.at:0
  const release=lift && age>2.77
  const danger=lit&&(!i||release)
  const color=danger?'#ff4925':'#59f9fa'
  for(const dx of [8,w-8]){
    const px=b.x+dx
    const yy=lift?b.y+17+23*ease(age):b.y
    line(c,'#140d28',8,px,yy,px,249)
    line(c,'#a94a45',3,px-1,yy,px-1,249)
    line(c,'#e7b680',1,px+2,yy,px+2,249)
    if(!lift)line(c,'#472931',4,px,yy+33,x+w/2,yy)
    rect(c,'#18132b',px-6,yy,12,7)
    rect(c,'#ffb445',px-4,yy,7,2)
    if(lift){
      glow(c,'#51edff',x+dx,y+17,14,16,.91)
      if(!reduced)line(c,'#75fff7',1.5,x+dx,y+15,x+dx,y+22+Math.sin(t*23)*4)
    }
  }
  if(lit) {
    if(i)drawPull(c,e,x+w/2,y+8,t,reduced)
    const bottom=i?y+12:248
    const top=i?89:y-49
    rect(c,ramp(c,0,top,0,bottom-top,color+'00',color+'6c'),x,top,w,bottom-top)
    const meter=release?(age-2.77)/1.21:act.phase==='windup'?age/act.duration:1
    for(let j=0;j<3;j++){
      const flow=reduced?0:t*1.8%1
      const py=danger?top+(flow+j)*11:y-7-(j+flow)*17
      const px=x+w/2
      const dy=danger?-5:5
      line(c,'#301530',4,px-8,py+dy,px,py,px+8,py+dy)
      line(c,danger?'#ffff90':'#bffff2',2,px-8,py+dy,px,py,px+8,py+dy)
    }
    if(danger && !reduced)for(const dir of [-1,1])sparks(c,x+w/2,y,t,dir)
    rect(c,'#250d1e',x-1,y+13,w+2,6)
    rect(c,color,x+1,y+14,(w-2)*clamp(meter),4)
  }
  c.drawImage(art.board,x,y,w,19)
  if(lit) {
    line(c,danger?'#ff4427':'#57fff3',3,x,y,x+w,y)
    line(c,'#fff6b9',1,x,y-1,x+w,y-1)
    if(!i) {
      line(c,'#28111e',4,x+41,y,x+48,y+4,x+43,y+8,x+52,y+16)
      line(c,'#ffba23',1.3,x+41,y,x+48,y+4,x+43,y+8,x+52,y+16)
    }
  }
}
function optics(c,e,t,reduced){
  const b=e.combat
  const cover=b.cover
  if(cover && cover.flash && t-cover.flash<.095){
    const k=1-(t-cover.flash)/.095
    glow(c,'#ff4834',cover.x,cover.y,25,22,k)
    circle(c,cover.x,cover.y,4*k,'#ffe599',2)
  }
  for(const beam of e.beams||e.tell||[]){
    const hot=!!e.beams
    if(!hot && cover && beam[0]===cover.x && beam[1]===cover.y && beam.length===4){
      const {x,y,tx,ty}=cover
      c.save()
      c.setLineDash([3,5])
      line(c,'#ff9656',1.45,x,y,tx,ty)
      c.restore()
      glow(c,'#ff6735',x,y,16,18,.8)
      for(const sign of [-1,1])
        line(c,'#ffd67a',1.2,tx+sign*6,ty-6,tx+sign*10,ty,tx+sign*6,ty+6)
      continue
    }
    if(!hot && (b.move==='cage' || b.move==='well') && t-b.at<.52){
      const x=beam[beam.length-2]
      line(c,'#ffcd75',1.6,x-7,239,x,245,x+7,239)
      continue
    }
    c.save()
    if(hot) {
      line(c,'#ff152a68',17,...beam)
      line(c,'#ff315b',8,...beam)
      line(c,'#fffbd8',3,...beam)
    } else {
      line(c,'#4a0d3870',5,...beam)
      c.setLineDash([7,5])
      c.lineDashOffset=reduced?0:-t*44
      line(c,'#fff18f',1.8,...beam)
    }
    c.restore()
    glow(c,hot?'#ff2459':'#ffb039',beam[0],beam[1],23,23,1)
  }
  if(e.component){
    const [x,y]=e.component
    glow(c,'#ffb63f',x,y,27,27,.64)
    circle(c,x,y,8,'#46152f',11)
    circle(c,x,y,11,'#fffa8e',2)
    circle(c,x,y,6,'#ff9e26',3)
    glow(c,'#fff19e',x,y,6,7,1)
    const w=4*e.combat.componentHp
    rect(c,'#220d2f',x-w/2-1,y-20,w+2,6)
    for(let j=0;j<w;j+=4)rect(c,'#ffed85',x-w/2+j,y-19,3,4)
  }
}
function warning(c,e,t,reduced) {
  if(e.lane){
    const [x,x2,h]=e.lane
    const y=floor-h
    rect(c,ramp(c,x,y,0,h,'#ff311a00','#ff391477'),x,y,x2-x,h)
    const progress=clamp((t-e.combat.at)/e.combat.duration)
    for(let q=x+7;q<x2;q+=27){
      const u=q+(reduced?0:10-t*40%11)
      line(c,'#632439',3,u+8,232,u,236,u+8,240)
      line(c,'#ffe779',1.7,u+8,232,u,236,u+8,240)
    }
    line(c,'#ffca58',2,x2-(x2-x)*progress,245,x2,245)
  }
  const a=e.sun.blade
  if(e.sun.live){
    const tx=a.x+.7*(a.ex-a.x),ty=a.y+.7*(a.ey-a.y)
    line(c,'#ff461469',16,a.x,a.y,tx,ty)
    if(!reduced)sparks(c,a.x,a.y,t,1)
  }
}
const lever=[[83,49,465,546,435,385],[663,78,507,517,1050,385],[25,734,569,502,421,1031]]
function shoreRelay(c,g,age,low) {
  if(age<2.25 || age>4.48)return
  const art=g.image.extras
  const show=ease((age-2.25)/.33)*(1-ease((age-3.91)/.57))
  const pose=age<2.94?0:age<3.24?1:2
  const [x,y,w,h,px,py]=lever[pose]
  const left=g.end
  c.save()
  c.translate(left,0)
  c.globalAlpha=show
  c.beginPath()
  c.moveTo(0,0);c.lineTo(284,0);c.lineTo(213,210);c.lineTo(0,210)
  c.closePath()
  c.clip()
  c.drawImage(art.tower,-106,0,484,210)
  rect(c,ramp(c,0,0,0,210,'#05132336','#101c2a49','#090e1a98'),0,0,280,210)
  // Pin the brass shaft in all three drawings. The handle tips forward
  // as his elbows straighten. The brass answer lands on the downbeat.
  const k=.336
  const a=151,b=137
  c.drawImage(art.signal,x,y,w,h,a-(px-x)*k,b-(py-y)*k,w*k,h*k)
  if(pose===2){
    glow(c,'#7cffff',a,b,78,66,low ? .5 : .84)
    if(!low)for(const side of [-1,1])sparks(c,a,b,age,side)
  }
  c.restore()
  c.save()
  c.globalAlpha=show
  line(c,'#fff5b8',1.5,left+284,0,left+213,210,left,210)
  c.restore()
}

function lighthouse(c,g,reduced){
  const t=g.director.age(g),x=g.end+76,y=154
  const age=t-3.23
  const lift=ease(age/.48)
  if(!lift)return
  const tip=x+lift*76
  for(const [color,width] of [['#38eed623',38],['#44fbf764',13],['#fcffc5',2]]){
    line(c,color,width,x,y,tip,y-201*lift)
  }
  glow(c,'#fffdea',x,y,36,40,1)
  for(const p of g.party){
    const z=ease((age-.33)/.5)
    const hx=p.x+p.face*9
    const hy=p.y-19
    const px=mix(x,hx,z),py=mix(y,hy,z)
    if(z<1||age<3.46)line(c,'#69f7ec',1.2,x,y,px,py)
    if(z>0){
      const strong=reduced || age<.99 || age>1.13&&age<1.34 || age>1.41&&age<2.2
      glow(c,p.pilot==='lu'?'#ffbd5b':'#41fff3',px,py,26,26,strong?1:.37)
      glow(c,'#fffced',px,py,7,7,1)
    }
  }
}

function wheelGuard(c,e,t){
  if(!e.combat || e.combat.phase==='recovery')return
  for(const lane of e.sun.lanes.values()){
    if(lane.hits<3 || t-lane.last>.67)continue
    const dx=lane.hitX-e.x,dy=lane.hitY-e.y
    guardArc(c,lane,t,e.x,e.y,Math.hypot(dx,dy)+2,Math.atan2(dy,dx))
  }
}

export function drawSun(c,g,reduced){
  const {image:{extras:art},time:t,end}=g
  const e=g.challenge.target,s=e.sun
  const intro=g.entering && g.bossForm===1
  const age=g.director.age(g)
  const rise=intro?ease((age-(g.director.retry?0:.46))/(g.director.retry ? .48 : 1.43)):1
  const x=e.x,y=e.y
  const angle=s.angle+(intro?(rise-1)*1.24:0)
  c.save()
  c.beginPath()
  c.rect(end,0,512,floor)
  c.clip()
  c.globalAlpha=rise
  rect(c,ramp(c,0,0,0,246,'#110d38c1','#340d527a','#120b3b6e'),end,0,512,248)
  c.globalAlpha=1
  if(rise>0){
    c.save()
    c.translate(0,284*(1-rise))
    glow(c,s.charged?'#f9446a':'#ff660c',x,y,196,192,.92)
    disk(c,art,x,y,angle,s.charged,e.hit>.042)
    for(const [i,b] of g.sunBoards.entries())if(b.gone!==null)salvage(c,art,e,b,i,t,reduced)
    if(s.charged)overheat(c,art,x,y,g.entering?ease((age-.19)/.59):1,t,reduced)
    const gunFiring=e.beams && e.beams.some(line=>line[0]===s.gun.x && line[1]===s.gun.y)
    arm(c,art,x+49,y-55,s.gun,true,e.flash>0 || gunFiring)
    arm(c,art,x+49,y+55,s.blade,false,s.live)
    if(g.entering)hatch(c,art,...solarEye(e),age,s.charged)
    else{
      lids(c,e,t)
      glint(c,e,t)
      wheelGuard(c,e,t)
    }
    c.restore()
  }
  line(c,'#ffec96',1.5,end+27,189,end+105,189)
  if(!g.entering)warning(c,e,t,reduced)
  for(const [i,b] of g.sunBoards.entries())outline(c,art,g,b,i,t,reduced)
  if(s.open>0)reactorCoupling(c,art,e,t)
  if(!g.entering){
    optics(c,e,t,reduced)
    emitters(c,g,e,t,reduced)
  }else if(s.charged){
    shoreRelay(c,g,age,reduced)
    lighthouse(c,g,reduced)
  }
  c.restore()
}

function eject(c,art,t,low) {
  const u=ease((t-1.22)/2.1)
  const x=346-328*u
  const y=122-144*u-48*Math.sin(u*Math.PI)
  const width=(46-26*u)*ease((t-.81)/.29)
  if(width<=0||u>=1)return
  c.save()
  c.translate(x,y)
  c.rotate(-u*1.05)
  const power=ease((t-1.08)/.26)
  glow(c,'#ffe985',0,0,width*1.2,width*1.3,.92)
  if(power) {
    const h=power*(low?40:44+6*Math.sin(t*43))
    line(c,'#ff6d238a',14,0,11,0,h)
    line(c,'#fff0a9',6,0,11,0,h*.78)
    glow(c,'#ffffaf',0,17,19,35,.87)
  }
  c.drawImage(art.rescue,540,30,448,422,-width/2,-width*.48,width,width*.95)
  c.restore()
}
function breakRing(c,g,e,t,low) {
  const art=g.image.extras
  const hit=ease((t-2.28)/1.54)
  for(let j=0;j<6;j++) {
    const a=j*tau/6
    c.save()
    const fall=hit*hit*(211+j*13)
    const x=390+Math.cos(a+.48)*hit*(65+8*j)
    const y=122+fall+Math.sin(a+.48)*hit*103
    c.translate(x,y)
    c.rotate(low?0:(j-2)*hit*.68)
    c.beginPath()
    c.moveTo(0,0)
    c.arc(0,0,195,a-.002,a+tau/6+.002)
    c.closePath()
    c.clip()
    c.scale(.86,1)
    c.rotate(e.sun.angle)
    c.drawImage(art.rim,-181.6,-156,312,312)
    c.rotate(-e.sun.angle)
    c.scale(1/.86,1)
    c.drawImage(art.drum,-113.2,-124.8,250,250)
    c.restore()
  }
}

export function drawFall(c,g,t,low) {
  const e=g.challenge.target,s=e.sun
  const art=g.image.extras
  const dawn=ease((t-2.35)/1.88)
  c.save()
  c.globalAlpha=1-dawn
  rect(c,ramp(c,0,0,0,246,'#110d38c1','#340d527a','#120b3b6e'),0,0,512,288)
  c.restore()
  if(t<4.42) {
    c.save()
    c.beginPath()
    c.rect(0,0,512,238)
    c.clip()
    if(t<2.28){
      disk(c,art,390,122,s.angle,true)
      c.save()
      c.translate(-g.end,0)
      for(const [i,b] of g.sunBoards.entries())salvage(c,art,e,b,i,g.lastLight.at+t,low)
      overheat(c,art,e.x,e.y,1,g.lastLight.at+t,low)
      if(t<.5 && s.open)reactorCoupling(c,art,e,g.lastLight.at+t)
      c.restore()
    }else breakRing(c,g,e,t,low)
    if(t<2.58) {
      c.save()
      c.translate(-g.end,0)
      const gravity=ease((t-.43)/1.16)
      for(const [a,dir] of [[s.blade,-1],[s.gun,1]]){
        c.save()
        c.translate(e.x+dir*52*gravity,122+gravity*gravity*271)
        c.rotate(dir*gravity*1.16)
        c.translate(-e.x,-122)
        arm(c,art,e.x+49,e.y+dir*-55,a,dir>0,false)
        c.restore()
      }
      c.restore()
    }
    if(t<2.4) {
      for(let j=0;j<8;j++) {
        const a=j*tau/8+.27
        const u=ease((t-.05*j)/1.01)
        const dx=Math.cos(a),dy=Math.sin(a)
        const path=[346,122,346+dx*51*u,122+dy*51*u,346+dx*67*u-dy*11*u,
          122+dy*67*u+dx*11*u,346+dx*130*u,122+dy*130*u]
        line(c,'#ff6c208c',8*u,...path)
        line(c,'#fff7a3',2*u,...path)
      }
      glow(c,'#fff69d',390,122,130,86,ease(t/2.23))
    }
    eject(c,art,t,low)
    if(!low) {
      const blast=ease((t-2.18)/.25)*(1-ease((t-2.46)/1.36))
      glow(c,'#ffce7a',390,122,320,289,blast)
      glow(c,'#ffffff',390,122,205,197,blast)
      for(let j=0;j<51;j++) {
        const u=ease((t-2.36-j%8*.08)/1.27)
        if(u<=0 || u>=1)continue
        const x=327+Math.cos(j*49)*u*168,y=176-u*(1-u)*(140+j%7*71)
        line(c,'#ffe785',1.25,x,y,x+2,y+8)
      }
    }
    c.restore()
  }
}
