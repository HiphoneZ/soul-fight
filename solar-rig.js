import { surface, flashSprite, rect, line, glow, ramp } from './render.js'
import { mountPart, oval, pieces, piston, beacon, smooth, limit } from './machine-parts.js'
import { solarCore, solarEye, railPort, prismPosition, counterAim } from './sun-wheel.js'
import { floor } from './sectors.js'

const tau=Math.PI*2
const mix=(from,to,t)=>from+(to-from)*t

export function buildSun(art){
  art.rim=surface(312,312,3,c=>c.drawImage(art.crown,0,0,312,312))
  art.drum=surface(250,250,3,c=>c.drawImage(art.mantle,0,0,250,250))
  art.hitDrum=flashSprite(art.drum)
  art.sunArm={
    ...pieces(art.pistons,{
      blade:[0,0,1774,299,1643,161],
      cannon:[140,300,1634,307,1504,165],
      rod:[94,608,1680,279,1550,152]
    }),
    ...pieces(art.shutters,{
      fin:[12,9,694,432,599,326],
      sleeve:[747,119,788,291,710,141],
      gate:[96,449,577,568,292,285],
      relay:[749,519,717,382,305,199]
    }),
    ...pieces(art.drive,{
      strut:[621,172,618,324,119,170]
    })
  }
  art.bearing=surface(51,51,3,c=>{
    c.beginPath()
    c.arc(25.5,25.5,25,0,tau)
    c.clip()
    c.drawImage(art.drive,631,231,220,224,0,0,51,51)
  })
  art.mask=surface(312,312,3,c=>{
    c.drawImage(art.rim,0,0,312,312)
    c.globalCompositeOperation='source-in'
    rect(c,ramp(c,0,3,0,300,'#91515d','#321733','#100c21'),0,0,312,312)
  })
}

// The wheel revolves about its own axle. Only the two faces of the
// corona turn. The cylindrical engine case and the cockpit hold still.
const rimX=.86
function rimFace(c,x,y,angle,art,rim){
  c.save()
  c.translate(x,y)
  c.scale(rimX,1)
  c.rotate(angle)
  c.drawImage(rim?art.rim:art.mask,-156,-156,312,312)
  c.restore()
}

export function crown(c,art,x,y,angle,charged){
  const hub=x-22
  const color=charged?'#ff254a':'#ff7122'
  oval(c,x+9,y-2,121,147,'#21152d')
  rimFace(c,hub+29,y-4,angle,art,false)
  // The lip advances towards the viewer. The axial ribs stay fastened
  // to both sides of the rotating assembly.
  for(let i=0;i<36;i++){
    const a=angle+i*tau/36
    const dx=Math.cos(a),dy=Math.sin(a)
    const sx=hub+dx*111,sy=y+dy*129
    line(c,'#241026',13,sx,sy,sx+31,sy-4)
    line(c,i%3?'#83424a':'#d69464',6,sx,sy,sx+31,sy-4)
    line(c,i%3?'#402039':color,2,sx,sy+2,sx+31,sy-2)
  }
  rimFace(c,hub+12,y-1.7,angle,art,false)
  rimFace(c,hub+5,y-.7,angle,art,false)
  rimFace(c,hub,y,angle,art,true)
}

function bearing(c,art,x,y,r,angle){
  oval(c,x+2,y+1,r+1,r+1,'#130d1c')
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(art.bearing,-r,-r,r*2,r*2)
  c.restore()
}

export function engine(c,art,x,y,angle,charged,hit) {
  // x - 44 is the centre of the red lens on the near cap.
  const ex=x-44
  oval(c,x+9,y+2,123,119,'#150817')
  c.drawImage(hit?art.hitDrum:art.drum,ex-69.2,y-124.8,250,250)
  const heat=charged?'#ff1f49':'#ff8029'
  const pulse=(Math.sin(angle*7)+1)*.5
  glow(c,heat,ex,y,49,55,.57+pulse*.2)
  glow(c,'#fff9a8',ex,y,29,4,.88)
  c.save()
  c.translate(ex,y)
  c.scale(.84,1)
  c.lineWidth=2.2
  for(let i=0;i<10;i++){
    const q=i*tau/10-angle*1.4
    c.strokeStyle=i%2?'#fff8af':heat
    c.beginPath()
    c.arc(0,0,26,q,q+.32)
    c.stroke()
  }
  if(charged){
    for(let k=0;k<8;k++){
      const q=k*tau/8+.35
      const u=Math.cos(q),v=Math.sin(q)
      const len=66+k%3*7
      for(const [tint,w] of [['#531322',3],['#ff4739',1.5],['#ffdd83',.62]]){
        line(c,tint,w,u*42,v*42,u*49+v*4,v*49-u*4,
          u*53-v*4,v*53+u*4,u*len,v*len)
      }
    }
  }
  c.restore()
  if(charged){
    for(const side of [-1,1]){
      const py=y+side*61
      glow(c,'#ff1c48',x+85,py,51,20,.48)
      line(c,'#ffbb87',.82,x+63,py-15,x+80,py+7,x+92,py+5)
    }
  }
}

function powerCable(c,x,y,a,b,z,w,curve,strength) {
  c.beginPath()
  c.moveTo(x,y)
  c.bezierCurveTo(a,b+curve,z,w+curve,z,w)
  for(const [ink,weight] of [['#160d23',7],['#67344c',4],['#ff8347',1]]){
    c.strokeStyle=ink
    c.lineWidth=weight*strength
    c.stroke()
  }
}

function brace(c,art,x,y,z,w,width,hot) {
  const dx=z-x,dy=w-y
  const angle=Math.atan2(dy,dx)
  const len=Math.hypot(dx,dy)
  if(len<4)return
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  const r=width*.29
  for(const side of [-1,1]){
    piston(c,0,side*r,len,side*r,width*.68)
    rect(c,hot?'#ff481f':'#90283b',0,side*r-1.1,len,1.7)
  }
  const cap=Math.min(len,width*3.8)
  const neck=len-cap
  if(neck>4){
    rect(c,'#251430',0,-5.5,neck+2,11)
    rect(c,hot?'#ff5e29':'#e69854',0,-1.3,neck+2,2.6)
    for(let i=16;i<neck-2;i+=19) {
      rect(c,'#231429',i,-r-6,6,2*r+12)
      rect(c,'#ffa560',i,-r-5,1.6,2*r+10)
    }
  }
  mountPart(c,art.sunArm.rod,len,0,Math.min(width*6.2,len)*1.239,0)
  mountPart(c,art.sunArm.sleeve,cap,0,cap*1.262)
  c.restore()
}

export function arm(c,art,baseX,baseY,a,cannon,hot){
  const {ex,ey}=a
  const dir=cannon?-1:1
  const len=Math.hypot(ex-baseX,ey-baseY)
  // Compress at the elbow, not along the whole arm. A long sweep extends
  // exposed rods until the two end bearing centres line up.
  const bend=(1-smooth((len-43)/148))*(cannon?32:41)-(cannon?0:42*smooth((len-92)/140))
  const elbowX=mix(baseX,ex,.46)+(1-smooth(len/88))*24
  const elbowY=Math.max(25,Math.min(220,mix(baseY,ey,.46)+dir*bend))
  const h=Math.atan2(ey-elbowY,ex-elbowX)
  powerCable(c,baseX,baseY,elbowX,elbowY,ex,ey,dir*(22+10*smooth(len/135)),1)
  brace(c,art,baseX,baseY,elbowX,elbowY,27,hot)
  brace(c,art,elbowX,elbowY,ex,ey,20,hot)
  bearing(c,art,baseX,baseY,24,h*.33)
  bearing(c,art,elbowX,elbowY,14,h)
  mountPart(c,cannon?art.sunArm.cannon:art.sunArm.blade,ex,ey,cannon?103.5:138.5,a.angle+(cannon?0:.014))
  bearing(c,art,ex,ey,cannon?13:12,a.angle)
  if(hot) {
    glow(c,cannon?'#ff1c2b':'#ff802b',a.x,a.y,cannon?34:22,22,.86)
    if(cannon)glow(c,'#fff796',a.x,a.y,12,9,.85)
    else line(c,'#fff4ac',1.7,a.x,a.y,mix(a.x,ex,.6),mix(a.y,ey,.6))
  }
}

export function reactorCoupling(c,art,e,t){
  const [x,y]=solarCore(e),[ox,oy]=solarEye(e)
  const k=e.sun.open
  const color=e.coreHit>0?'#ffffff':'#ffdd5b'
  if(k>.12) {
    powerCable(c,ox-12,oy,ox-49,oy+5,x,y,8,1)
    powerCable(c,ox+19,oy,ox+46,oy+66,x+3,y+1,14,.97)
    const dx=x-ox,dy=y-oy
    const angle=Math.atan2(dy,dx)
    const distance=Math.hypot(dx,dy)
    c.save()
    c.translate(ox,oy)
    c.rotate(angle)
    for(const offset of [-8,8])piston(c,0,offset,distance,offset,6)
    rect(c,'#4a1138',0,-5,distance,10)
    rect(c,'#f54628',0,-2,distance,4)
    rect(c,'#fff693',0,-1,distance,1)
    mountPart(c,art.sunArm.strut,0,0,Math.min(100,distance*1.43))
    c.restore()
    bearing(c,art,ox,oy,19,angle)
  }
  const r=20*(.62+.38*k)
  bearing(c,art,x,y,r+1,t*.41)
  glow(c,color,x,y,36,32,.48)
  for(let i=0;i<4;i++) {
    const q=t*2.5+i*tau/4
    c.beginPath()
    c.arc(x,y,r,q,q+1.15)
    c.lineWidth=2.2
    c.strokeStyle=color
    c.stroke()
  }
  const age=e.combat && e.combat.breached?t-e.combat.breached:0
  if(age>0)glow(c,'#ff904e',x,y,37,27,.62*(1-smooth(age/.44)))
  if(k>.62 && age<.45){
    c.save()
    if(age)c.globalAlpha=1-smooth(age/.45)
    for(const sign of [-1,1]){
      const jump=limit(age/.45)
      c.save()
      c.translate(x+sign*(18+24*jump),y-9+35*jump*jump-13*jump)
      c.rotate(sign*(.35+2*jump))
      rect(c,'#130d20',-4,-7,8,14)
      rect(c,'#c7853f',-3,-6,6,12)
      rect(c,'#fff7ad',-2,-6,4,4)
      rect(c,'#cc4329',-2,0,4,4)
      c.restore()
    }
    c.restore()
  }
  beacon(c,x,y,7,color,.95)
}

export function lids(c,e,t) {
  const a=e.combat
  if(!a || a.phase!=='counter')return
  const [x,y]=solarEye(e)
  const u=smooth((t-a.at)/.27)*(1-smooth((t-a.at-a.duration+.2)/.2))
  c.save()
  c.beginPath()
  c.ellipse(x,y,24,28,0,0,tau);c.clip()
  for(const dir of [-1,1])for(let i=0;i<3;i++){
    const dx=x+dir*(28*(1-u)+10*i)
    const left=dx-Number(dir<0)*10
    rect(c,'#1c1427',left,y-30,10,60)
    rect(c,'#813e47',left+.8,y-30,8,60)
    rect(c,'#37172c',left+2,y-30,5.4,60)
    rect(c,'#eb5833',left+4,y-14,.95,28)
    rect(c,'#ffdb88',left+.8,y-28,.8,55)
  }
  c.restore()
}

function relay(c,art,x,y,t,active,armed) {
  mountPart(c,art.sunArm.relay,x,y,44)
  for(const sign of [-1,1]){
    const u=x+sign*8
    line(c,'#72f9ff',1,u,y+7,u,y+9+2*Math.sin(t*11))
    glow(c,'#2bddee',u,y+7,5,5,.63)
  }
  if(armed)beacon(c,x,y,2.6,active?'#fffed0':'#ff6342',.67)
}

export function overheat(c,art,x,y,u,t,low) {
  if(u<=0)return
  c.save()
  c.translate(x-72,y)
  for(const side of [-1,1]){
    c.save()
    c.scale(1,side)
    const rootX=-3,rootY=-52
    const tilt=-.49+.795*(1-u)
    // A rigid fin hinges from the same rivet on both shoulders.
    mountPart(c,art.sunArm.fin,rootX,rootY,87,tilt)
    bearing(c,art,rootX,rootY,11,t*.61)
    glow(c,'#ff251e',rootX-42,rootY,53,23,u*.42)
    if(!low)for(let j=0;j<9;j++){
      const v=(j*.61+t*1.36)%1
      const px=rootX-18-v*62,py=rootY+(j-4)*3-v*v*18
      line(c,j%2?'#ffcd68':'#eb381e',1.5-v,px,py,px-3,py-2)
    }
    c.restore()
  }
  c.restore()
}

export function hatch(c,art,x,y,age,charged) {
  const open=smooth((age-(charged?.36:1.36))/.54)*(1-smooth((age-2.68)/.51))
  if(open<=0)return
  const r=25+open*22
  c.save()
  c.translate(x,y)
  c.scale(.86,1)
  c.save()
  c.beginPath()
  c.arc(0,0,r*.94,0,tau)
  c.clip()
  rect(c,'#1e0f23',-48,-48,96,96)
  c.drawImage(art.signal,647,645,582,584,-46,-46,92,92)
  for(const dir of [-1,1]){
    const top=dir>0?open*46:-open*46-47
    rect(c,'#2e1725',-49,top,98,47)
    for(let i=0;i<4;i++){
      const py=top+i*12
      rect(c,'#5e3245',-45,py,90,9)
      rect(c,'#b4604e',-45,py,90,2)
      rect(c,'#fd5029',-11,py+4,22,2)
    }
  }
  line(c,'#d4faff50',3,-34,16,-9,-39)
  line(c,'#ffd3d32c',9,-36,-1,-14,-41)
  c.restore()
  mountPart(c,art.sunArm.gate,0,0,r*3.36)
  c.restore()
  glow(c,'#ff3c22',x,y+r*.75,r,11,.32)
}

export function emitters(c,g,e,t,reduced){
  const b=e.combat
  const art=g.image.extras
  const [px,py]=railPort(e)
  const firing=e.beams||[]
  const paths=e.beams||e.tell||[]
  const hot=paths.some(ray=>ray[0]===px && ray[1]===py)
  bearing(c,art,px,py,12,e.sun.angle)
  if(hot)beacon(c,px,py,6,e.beams?'#fff6ae':'#ffb248',.85)
  if(!b)return
  if(b.phase==='counter'){
    const x=b.mark,y=b.height
    const locked=b.repeat
    const a=locked?t-b.at-counterAim.repeatAt:t-b.at
    const charge=smooth(a/(locked?counterAim.repeat:counterAim.first))
    const light=charge>=1?'#fff4cd':locked?'#ff7153':'#ffce62'
    const edge=26-charge*14
    for(const i of [-1,1])for(const j of [-1,1]) {
      const X=x+i*edge,Y=y+j*edge
      line(c,'#21102e',3.2,X-i*7,Y,X,Y,X,Y-j*6)
      line(c,light,1.35,X-i*7,Y,X,Y,X,Y-j*6)
    }
    if(locked)for(const sign of [-1,1])line(c,light,1.6,x-8,floor-5+sign*2,x+8,floor-5+sign*2)
  }
  if(b.move==='cage' || b.move==='well') {
    const u=t-b.at
    const deploy=b.phase==='windup'?smooth(u/.52):b.phase==='settle'?1-smooth(u/.49):b.phase==='attack'?1:0
    if(!deploy)return
    for(let i=0;i<(b.move==='well'?1:2);i++){
      const start=solarEye(e)
      const [dx,dy]=prismPosition(e,g.end,i)
      const x=mix(start[0],dx,deploy),y=mix(start[1],dy,deploy)-Math.sin(deploy*Math.PI)*29
      relay(c,art,x,y,reduced?0:t,firing.length>0,!!paths.length)
    }
  }
}

export function glint(c,e,t){
  if(!e.combat || e.combat.phase!=='attack')return
  const span=t-e.combat.at
  if(!e.sun.charged)return
  if(e.combat.move==='return' && span>.55 && span<=1.07){
    const x=e.sun.blade.x
    const u=limit((span-.55)/.52)
    for(let i=0;i<7;i++){
      const xx=x+u*28+i*32
      line(c,'#51132c',3,xx,211,xx+8,216,xx,221)
      line(c,'#fff494',1.6,xx,211,xx+8,216,xx,221)
    }
  }
}
