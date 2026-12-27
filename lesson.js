import { drawRobot } from './sprites.js'
import { glow, rect, line, ramp } from './render.js'
import { floor } from './sectors.js'
import { drawLessonStation } from './solo-scene.js'

export const lessonTrigger=228
const ports=[272,308,344,380,416]
const top=36, speed=200, period=.12
const unit=u=>Math.min(1,Math.max(0,u))
const smooth=u=>u*u*(3-2*u)

// One stream per port. A bolt remains the same object through approach,
// waiting, retry and crossing. The shield counts each contact only once.
function volley(y) {
  return ports.map(x=>({x,y,spent:false}))
}
export function fireField(kind) {
  const shots=[]
  for(let y=top;y<floor;y+=period*speed)shots.push(...volley(y))
  return {cloak:kind==='cloak',shots,clock:0,next:period,contacts:[],exitX:444}
}

// The game clock stops while the player reads. Only this clock advances.
// A menu pause stops calling tick altogether, so it freezes both.
export function moveField(f,dt) {
  f.clock+=dt
  const shots=f.shots
  let end=0
  for(const b of shots) {
    b.y+=speed*dt
    if(!b.spent && b.y<floor)shots[end++]=b
  }
  shots.length=end
  if(f.clock+1e-9>=f.next) {
    shots.push(...volley(top+(f.clock-f.next)*speed))
    f.next+=period
  }
  while(f.contacts.length && f.clock-f.contacts[0].at>.18)f.contacts.shift()
}

export function meetField(g) {
  const {lessonField:f,p}=g
  if(p.hidden)return
  for(const b of f.shots) {
    if(Math.abs(p.x-b.x)>=9 || Math.abs(p.y-(p.crouch?8:16)-b.y)>=(p.crouch?9:16))continue
    b.spent=g.hurt(p,{source:b})
    if(b.spent)f.contacts.push({x:b.x,y:b.y,at:f.clock})
  }
}

export function fieldGone(g) {
  return !g.lesson && (g.room.index>0 || g.camera>ports.at(-1)+22)
}

function nozzle(c,x,t,ice,low) {
  const y=top
  const hot=ice?'#ff517a':'#ff8034'
  rect(c,'#111120',x-5,-2,10,y-6)
  rect(c,ice?'#386080':'#745643',x-3,-2,2,y-8)
  rect(c,'#10131e',x-13,y-16,26,13)
  rect(c,ramp(c,x-12,y,24,0,ice?'#89bce5':'#a48664','#333841','#121726','#48545e'),x-12,y-15,24,9)
  for(const side of [-1,1]) {
    rect(c,'#090f1a',x+side*9-2,y-13,4,5)
    rect(c,ice?'#89e9ff':'#ffb539',x+side*9-1,y-12,2,2)
  }
  rect(c,'#111322',x-6,y-9,12,10)
  rect(c,'#5c6471',x-4,y-8,8,5)
  rect(c,hot,x-4,y-3,8,2)
  rect(c,'#fff4c1',x-2,y-2,4,1.5)
  glow(c,hot,x,y,11,8,low?.36:.42+.18*Math.cos(2*Math.PI*t/period))
}

function scorch(c,x,t,ice,reduced) {
  const color=ice?'#f36398':'#ff872b'
  rect(c,'#17121d',x-12,floor-1,24,4)
  rect(c,'#81554a',x-8,floor,16,1.2)
  for(let i=0;i<5;i++)rect(c,'#131523',x-8+i*4,floor+1+i%3,2.7,1.1)
  glow(c,color,x,floor-1,14,6,.5)
  if(reduced)return
  const phase=(t-(floor-top)/speed)/period
  const u=phase-Math.floor(phase)
  for(let j=0;j<3;j++){
    const a=u*(.72+j*.14)
    const px=x+(j-1)*a*9,py=floor-1-(4+j*1.8)*4*a*(1-a)
    line(c,j?'#ffd991':color,.9,px,py,px+1.6*(j-1),py+1.2)
  }
}

function scan(c,f,p,reduced) {
  const x=344+86*Math.sin(f.clock*1.73)
  const lost=p.hidden && Math.abs(p.x-x)<30
  const color=lost?'#6bf9ff':'#ff6689'
  const end=lost?p.y-42:floor
  c.save()
  c.globalAlpha=lost?.38:.64
  line(c,color,.8,344,top,x,end)
  if(!reduced) {
    c.fillStyle=lost?'#77f9ff2b':'#ff569225'
    c.beginPath()
    c.moveTo(344,top)
    c.lineTo(x-11,end);c.lineTo(x,end);c.fill()
  }
  glow(c,color,x,end,10,4,.8)
  if (lost)for(let i=0;i<3;i++) {
    const left=p.x-12+(i%2?4:0)
    line(c,'#bcffff',1,left,p.y-26+i*9,left+12,p.y-26+i*9)
  }
  c.restore()
}

function drawField(c,g,reduced) {
  const {lessonField:f,lesson}=g
  const t=f.clock,ice=f.cloak,tint=ice?'#ff3a72':'#ff5c29'
  rect(c,'#1d1423',ports[0]-16,floor-1,176,6)
  for(let i=0;i<22;i++)line(c,ice?'#b33b59':'#b6692b',2,258+i*8,floor+4,262+i*8,floor)
  for(const x of ports) {
    nozzle(c,x,t,ice,reduced)
    scorch(c,x,t,ice,reduced)
  }
  if(ice && lesson)scan(c,f,g.p,reduced)
  for(const b of f.shots) {
    if(b.spent)continue
    const {x,y}=b
    rect(c,'#38131dd9',x-1.65,y-5,3.3,7.5)
    rect(c,tint,x-1.25,y-5,2.5,7)
    rect(c,'#fff5b8',x-.65,y-1,1.3,3)
    if(!reduced)rect(c,ice?'#ffa1c480':'#ffb5597a',x-.65,y-9,1.3,5)
  }
  if(!lesson)return
  for(const hit of f.contacts) {
    const u=(t-hit.at)/.18
    c.save()
    c.globalAlpha*=1-u
    c.strokeStyle='#ffdf72'
    c.lineWidth=1.4
    c.beginPath()
    c.ellipse(hit.x,hit.y,4+9*u,2+4*u,0,0,Math.PI*2)
    c.stroke()
    c.restore()
  }
  const x=f.exitX
  rect(c,'#193035',x-2,floor-42,4,43)
  rect(c,'#81ffd2',x-1,floor-42,2,42)
  c.fillStyle='#81ffd2'
  c.beginPath()
  c.moveTo(x+1,floor-42);c.lineTo(x+17,floor-35);c.lineTo(x+1,floor-29);c.fill()
}

function drawPatrol(c,g,reduced) {
  const e=g.lesson.target
  if(g.lesson.phase==='approach'){
    const u=smooth(unit((g.p.x-124)/102))
    // Keep the far pass clear of the neon tower. The lamp sweeps the
    // background, then goes dark as the same craft enters firing range.
    const night=g.stageId==='neon_harbor'
    const far=1-u,t=reduced?0:g.time
    const x=e.x+far*((night?54:30)+12*Math.sin(t*1.8))
    const y=e.y-far*(66+5*Math.cos(t*1.95))
    const scale=.75+.25*u
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    if(far>0){
      const look=-17+9*Math.sin(t*2.6)
      c.globalAlpha=far
      c.fillStyle=ramp(c,-2,5,look,54,'#fffaadbb','#ffd77154','#ffd55800')
      c.beginPath()
      c.moveTo(-4,5)
      c.lineTo(look-18,62)
      c.lineTo(look+12,62)
      c.lineTo(0,5)
      c.fill()
      for(const jet of [-8.5,8.5])glow(c,'#48eaff',jet,8,5,6,.84)
      c.globalAlpha=1
    }
    c.translate(-e.x,-e.y)
    drawRobot(c,e,g.time,true)
    glow(c,'#ff752d',e.x-2,e.y+1,9,7,.65*far)
    c.restore()
    return
  }
  drawRobot(c,e,g.time,true)
  c.strokeStyle='#ffe284'
  c.lineWidth=1
  c.strokeRect(e.x-18,e.y-12,36,24)
}

export function drawTraining(c,g,reduced) {
  if(g.lessonField)drawField(c,g,reduced)
  if(!g.lesson)return
  drawLessonStation(c,g.lesson)
  if(g.lesson.target)drawPatrol(c,g,reduced)
}
