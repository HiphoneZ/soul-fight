import { line, glow } from './render.js'
import { floor } from './sectors.js'
import { joint, oval, beacon, piston, pieces, mountPart, limit, smooth } from './machine-parts.js'
import { bladeSeat, skyPod, sentryCore, windMuzzle } from './airfoil.js'

const gold='#ffe68c'
export function skyRig(art){
  art.vanes={
    ...pieces(art.feathers,{
      chest:[532,0,460,1024,235,611],
      left:[0,251,481,710,437,82],
      right:[1056,251,480,710,41,82]
    }),
    ...pieces(art.turbine,{
      barrel:[68,89,638,359,552,175],
      fan:[933,19,452,466,226,228],
      pod:[54,515,655,482,329,393],
      blade:[791,597,728,365,360,113]
    })
  }
}

export function wingDisc(c,b,art,t){
  const {x,y,side}=b
  const angle=side*(b.age*9-1.27)
  glow(c,'#5abcff',x,y,21,18,.64)
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.beginPath()
  c.arc(0,0,15,.86,4.44)
  c.strokeStyle='#9aeeffce'
  c.lineWidth=1.2
  c.stroke()
  c.restore()
  mountPart(c,art.blade,x,y,30,angle)
  glow(c,gold,x,y,4,4,.89)
}

function engine(c,x,y,t,power,reduced) {
  const pulse=reduced?1:.82+.17*Math.sin(t*42)
  const length=power*(15+9*pulse)
  for(const sign of [-1,1])line(c,'#516fff86',3.7,x+sign*3,y,x+sign*2,y+length*.45,x,y+length)
  line(c,'#9ceaff',3,x,y,x,y+length*.66)
  line(c,'#fffcd4',1.5,x,y,x,y+length*.42)
  glow(c,'#30cffa',x,y+5,15,22,power*.74)
}

function plume(c,e,art,side,high,hit,t,fall,reduced) {
  const a=e.vane
  const x=e.x+side*(side<0?22:19.3)
  const y=e.y+(high?-24:13)
  const radius=high?48:35
  const stroke=reduced?0:Math.sin(t*(high?6.5:5.8))*.046
  const angle=-side*((high?.02:.19)+a.spread*(high?.71:.56)+stroke+.56*fall)
  const length=high?15:9
  const px=x+side*length,py=y+(high?-6:3)
  piston(c,x,y,px,py,8)
  mountPart(c,side<0?art.left:art.right,px,py,radius,angle,hit)
  joint(c,px,py,high?5:4,gold)
  const f=radius/480
  const tx=side*416*f,ty=593*f
  const u=px+tx*Math.cos(angle)-ty*Math.sin(angle)
  const v=py+tx*Math.sin(angle)+ty*Math.cos(angle)
  if(fall)return
  glow(c,'#ff3c23',u,v,5.5,5.5,.64)
  if(a.spread>.48 && !reduced) {
    const n=limit(1-a.spread)*.9
    for(let j=1;j<=4;j++){
      const age=(t*2.2+j*.25)%1
      line(c,'#a4eaff69',.7,u+side*age*10,v+3+age*12,u+side*(5+age*8),v+8+age*19+n*5)
    }
  }
}

function guns(c,e,art,t,reduced){
  const a=e.vane,b=e.combat
  const x=e.x+a.x,y=e.y+a.y
  const laser=b && (b.phase==='counter'||!b.special && (b.phase==='windup'||b.phase==='attack'))
  const release=laser && e.beams
  const [sx,sy]=windMuzzle(e)
  const ax=e.x+Math.sign(a.x)*16
  piston(c,ax,e.y+8,x,y,12)
  piston(c,ax,e.y-2,x,y,4)
  const span=Math.hypot(y-e.y-6,x-ax)
  if(span>23){
    c.save()
    c.translate(ax,e.y+6)
    c.rotate(Math.atan2(y-e.y-6,x-ax))
    line(c,'#262044',15,3,0,span*.43,0)
    line(c,'#b8c8f4',11,3,0,span*.43,0)
    line(c,'#fffcee',3,2,-3,span*.43,-3)
    for(let n=0;n<2;n++){
      const u=span*.43-n*6
      line(c,'#5b3544',3,u,-7,u,7)
      line(c,'#f4c36c',1.6,u,-7,u,7)
    }
    joint(c,span,0,6,'#c6beae')
    c.restore()
  }
  joint(c,ax,e.y+5,6,'#92bcef')
  mountPart(c,art.barrel,x,y,39,a.angle)
  c.save()
  c.translate(sx,sy)
  c.rotate(a.angle)
  c.scale(.63,1)
  mountPart(c,art.fan,0,0,12.4,reduced?0:a.wheel)
  c.restore()
  if(laser){
    const k=release?1:.66
    glow(c,release?'#fff789':'#ffc13a',sx,sy,20,17,k)
    oval(c,sx,sy,3,4,release?'#ffffdc':'#ffbd41')
    if(release && !reduced) for(let j=0;j<6;j++){
      const u=(t*3.9+j/6)%1,r=4+11*u
      c.save()
      c.translate(sx-u*74*Math.cos(a.angle),sy-u*74*Math.sin(a.angle))
      c.rotate(a.angle)
      c.beginPath()
      c.ellipse(0,0,r*.22,r,0,0,6.284)
      c.strokeStyle='#fffda480'
      c.lineWidth=1.5-u
      c.stroke()
      c.restore()
    }
  }
  if(!b || !b.special || b.pattern!==1 || b.phase==='recovery')return
  for(const high of [true,false]){
    const [x,y]=bladeSeat(e,high)
    const rest=high?a.up:a.down
    joint(c,x,y,7,'#b3d1f8')
    if(rest<=0){
      mountPart(c,art.blade,x,y,29,e.face*1.27)
      glow(c,'#9effff',x,y,14,13,.61)
    }
  }
}

function batteries(c,e,art,t){
  const b=e.combat
  if(!b || !b.special || b.pattern!==2 || b.phase==='recovery' || b.phase==='counter')return
  const age=t-b.at
  const k=b.phase==='windup'?smooth(age/.53):b.phase==='settle'?1-smooth(age/.36):1
  if(!k)return
  for(let i=0;i<4;i++){
    const [tx,ty]=skyPod(e,i)
    const x=e.x+(tx-e.x)*k
    const y=e.y-26+(ty-e.y+26)*k-19*Math.sin(k*Math.PI)
    const live=e.beams && e.beams.some(p=>p[0]===tx)
    const warm=e.tell && e.tell.some(p=>p[0]===tx)
    glow(c,'#84d8ff',x,y-8,27,15,.4)
    for(const side of [-1,1]){
      line(c,'#a2eafa',2,x+side*13,y-7,x+side*13,y-2)
      line(c,'#fbfff1',1,x+side*13,y-7,x+side*13,y-4)
    }
    mountPart(c,art.pod,x,y,37)
    if(live || warm){
      glow(c,live?'#fffce9':'#ff6724',x,y,16,15,.92)
      beacon(c,x,y,live?5:3,live?'#fffad4':'#ff4f20',.94)
      glow(c,'#ff9f2e',x,floor-1,live?29:15,7,live?1:.7)
      if(warm)line(c,'#ffe9a6',1.45,x-7,floor-7,x,floor-3,x+7,floor-7)
    }
  }
}

export function drawSkyGuard(c,g,e,t,reduced){
  const {vanes:art}=g.image.extras
  const age=g.result==='win'?t-g.director.clearAt:0
  if(age>1.3)return
  const fall=limit(age/1.28)**2
  const f=g.entering?smooth(g.director.rise(g)):1
  const drop=-(1-f)*230
  const {x,y,vane:a}=e
  const b=e.combat
  const hit=e.hit>.048
  const jet=unitThrust(y)
  const [cx,cy]=sentryCore(e)
  if(!f)return
  c.save()
  c.beginPath()
  c.rect(g.end,0,512,floor)
  c.clip()
  oval(c,x,floor-1,56,4.3*f,'#11122fa8')
  if(!age && !reduced){
    const kick=g.entering?.9:jet*.46
    for(const sign of [-1,1])for(let i=0;i<4;i++){
      const u=(t*2.8+i*.25)%1
      const z=x+sign*(9+u*75),h=floor-1-7*u*u
      line(c,'#b2e9ff82',.35+kick,z,h,z+sign*7,h-1,z+sign*10,h-2)
    }
  }
  c.save()
  c.translate(-38*fall,drop+fall*(372-y)-120*fall*(1-fall))
  if(age) {
    c.translate(x,y)
    c.rotate(fall*.91)
    c.translate(-x,-y)
  }
  for(const side of [-1,1]){
    plume(c,e,art,side,false,hit,t,fall,reduced)
    plume(c,e,art,side,true,hit,t,fall,reduced)
  }
  if(!age)engine(c,x-4,y+48,t,jet,reduced)
  mountPart(c,art.chest,x,cy,54,0,hit)
  if(!age)guns(c,e,art,t,reduced)
  else{
    glow(c,'#ff4821',cx,cy,44,35,.84)
    for(let j=0;j<7;j++){
      const v=(age*1.2+j/7)%1
      glow(c,'#32273d',x+Math.cos(j*21)*17-v*48,y-v*48,13+9*v,12+9*v,(1-v)*.64)
    }
  }
  if(!age && b && b.phase==='recovery'){
    const shade=e.coreHit>0?'#ffffff':'#ffe24f'
    glow(c,shade,cx,cy,26,22,.89)
    for(let j=0;j<4;j++){
      const u=j*Math.PI/2+t*.95
      c.beginPath()
      c.arc(cx,cy,11,u,u+1.09)
      c.strokeStyle='#342047';c.lineWidth=3.8;c.stroke()
      c.strokeStyle=shade;c.lineWidth=1.95;c.stroke()
    }
  }
  c.restore()
  if(!age)batteries(c,e,art,t)
  c.restore()
}
function unitThrust(y){return .26+.68*limit((181-y)/52)}
