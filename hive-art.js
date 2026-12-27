import { floor } from './sectors.js'
import { line, glow, ramp, rect } from './render.js'
import { beacon, joint, mountPart, oval, pieces, piston, smooth, limit } from './machine-parts.js'
import { hinge, petalAngle, homeAngle } from './hive.js'

const tau=2*Math.PI
const amber='#ffdd85'
export function prepareHive(art){
  art.pods=pieces(art.hangars,{
    body:[517,0,499,895,250,708],
    sting:[650,875,230,149,117,7],
    left:[16,203,442,812,390,77],
    right:[1079,203,444,812,45,78]
  })
}

// Two old tree-top winches carry the overhead beam. The trolley rides
// the lower rim. Both cable strands terminate in the brass lifting eye.
export function canopyBeam(c,art){
  const y=28
  for(const x of [70,258,442])c.drawImage(art.branch,x-103,-17,206,72)
  rect(c,'#150f25',55,y,404,10)
  rect(c,ramp(c,0,y,0,9,'#ffe2ad','#7e4b43','#232038','#795236'),55,y+1,404,7)
  for(let x=60;x<457;x+=14){
    rect(c,'#25152a',x,y+2,10,4)
    rect(c,amber,x-3,y+2,1.2,1.3)
  }
  for(const x of [70,258,442]){
    joint(c,x,y+4,6)
    rect(c,'#342036',x-4,y+10,8,3)
  }
}

export function relayAntenna(c,r,t,age){
  const platform=r.platforms.find(p=>p.x===r.x0+252)
  const x=platform.x+8,y=platform.y
  const live=smooth((age-.35)/.36)
  const top=y-19-9*live
  rect(c,'#1a1628',x-7,y-6,17,6)
  rect(c,'#d3a25e',x-5,y-5,13,1.8)
  piston(c,x,y-4,x,top,5)
  for(const side of [-1,1])line(c,amber,1,x,top+6,x+side*7,top-1)
  if(live>0){
    const to=x-4
    for(const [ink,w] of [['#cd003160',11],['#ff2655',4],['#ffedcd',1.5]])
      line(c,ink,w,x,top,to,top-top*live)
    glow(c,'#ff2640',x,top,18,16,live)
    for(let i=0;i<3;i++){
      const v=((age*1.25+i/3)%1)*live
      oval(c,x-4*v,top*(1-v),4+v*5,1,'#ffd0ae')
    }
  }
  beacon(c,x,top,3.8,live?'#ff263b':'#98ffa5',live||.39+.17*Math.sin(4*t))
}

function suspension(c,x,end,age) {
  const y=35,step=Math.min(1,age*4)
  const cap=Math.max(y+10,end)
  const stop=cap-step*(cap-y-8)
  for(const side of [-1,1]){
    const from=x+side*7,to=x+side*2
    line(c,'#101326',3.2,from,y+4,to,stop)
    line(c,side<0?'#f7c887':'#b78563',1.1,from-.5,y+3,to-.5,stop)
    if(age)line(c,'#eea967',1,to,stop,to+side*2,stop+4)
  }
  rect(c,'#170e24',x-18,y-7,36,14)
  rect(c,'#683771',x-16,y-6,32,11)
  for(const side of [-1,1]) {
    const xx=x+side*11
    joint(c,xx,y-1,5.7,'#d89155')
    const a=x/5
    line(c,'#ffdc93',1.2,xx,y-1,xx+3*Math.cos(a),y-1+3*Math.sin(a))
  }
  rect(c,'#ffc35d',x-5,y-4,10,1.5)
  rect(c,'#2c1539',x-4,y-2,8,4)
  beacon(c,x,y+.5,2,age?'#ff4b33':'#cdff66',.77)
}

function iris(c,x,y,open,hot,exposed){
  c.save()
  c.translate(x,y)
  const q=limit(1-open)
  oval(c,0,0,17.6,14.4,'#98ed4328')
  c.save()
  c.beginPath()
  c.arc(0,0,17,0,tau)
  c.clip()
  for(let j=0;j<6;j++){
    c.save()
    c.rotate(j*tau/6)
    c.translate(0,-15*(1-q))
    c.beginPath()
    c.moveTo(-9,-12)
    c.lineTo(-5,-16)
    c.lineTo(7,-15)
    c.lineTo(10,-11)
    c.lineTo(1,0)
    c.lineTo(-1,.8)
    c.closePath()
    c.fillStyle=ramp(c,0,-16,0,16,'#f39be1','#80348e','#3d224a','#170d2d')
    c.fill()
    c.strokeStyle='#190e2a'
    c.lineWidth=.94
    c.stroke()
    line(c,j%2?'#eda14d':'#ffda67',1.15,-8,-11.6,-4.8,-14.2,4,-13.6)
    if(q>.3)rect(c,'#a3fc59',0,-10,1.4,4)
    c.restore()
  }
  c.restore()
  if(open>.3){
    const color=hot?'#fffbc4':exposed?'#ffcd3f':'#b4ff73'
    glow(c,color,0,0,27,24,open*(hot?.87:.53))
    if(exposed)for(let j=0;j<4;j++) {
      c.rotate(Math.PI/2)
      line(c,'#25102c',4,-9,-13,-13,-13,-13,-9)
      line(c,color,1.7,-9,-13,-13,-13,-13,-9)
    }
  }
  c.restore()
}

function door(c,g,e,side,art,t,hit,opening){
  const b=e.combat,h=e.hive
  const [x,y]=hinge(e,side)
  const theta=g.entering?-side*(homeAngle+opening*(h.angle-homeAngle)):petalAngle(e,side)
  const jam=h.lock===side
  c.save()
  c.translate(x,y)
  c.rotate(theta)
  mountPart(c,side<0?art.left:art.right,0,0,52,0,hit)
  joint(c,0,0,5.3,amber)
  const px=side*26,py=65
  if(jam){
    for(const yy of [py-3,py+1]){
      line(c,'#230922',4,px-11,yy+4*side,px+12,yy-5*side)
      line(c,'#ff6c27',2,px-11,yy+4*side,px+12,yy-5*side)
      line(c,'#ffffb2',.72,px-11,yy+4*side,px+12,yy-5*side)
    }
    glow(c,'#ff6323',px,py,23,11,.39+h.flash)
  }else if(!g.entering && b){
    const queued=g.enemies.some(v=>v.entry && v.entry.port.type==='hive' && v.entry.port.side===side)
    const wind=b.phase==='windup' && !b.special
    const attack=b.phase==='attack' && !b.special && b.even && b.fired<3
    const ready=wind || attack && (e.hp<=2*e.info.hp || (b.fired%2===0?side<0:side>0)) || b.phase==='counter'
    if(queued || ready || b.phase==='pressure'){
      const pulse=.72+.25*Math.sin(t*(queued?20:14))
      const color=queued?'#c2ff4f':'#ff4e22'
      glow(c,color,px,py,22,18,pulse)
      for(const i of [-1,0,1])beacon(c,px+side*i*6,py+i*3,2.8,color,pulse)
    }
  }
  c.restore()
}

// Once the pivots break the leaves fall independently. Keep the outer
// lip of each rigid sprite on the floor after its first short rebound.
function fallenDoor(c,e,art,side,age,reduced){
  const part=side<0?art.left:art.right
  const [a,b]=hinge(e,side)
  const flight=side<0?.59:.69
  const k=limit(age/flight),after=age-flight
  const spin=smooth(k)
  const angle=petalAngle(e,side)*(1-spin)-side*1.02*spin
  const width=52
  const reach=Math.max(...[[38,85],[19,75],[side<0?10:11,65.7],[5,48],[3,30]].map(([u,v])=>
    Math.sin(angle)*side*u+Math.cos(angle)*v))
  const x=a+side*spin*25
  const bounce=after>0 && after<.26?6*Math.sin(after*Math.PI/.26):0
  const y=b+(floor-reach-b)*k*k-9*4*k*(1-k)-bounce
  oval(c,x+side*38,floor,43,3*k,'#150e29b9')
  mountPart(c,part,x,y,width,angle)
  joint(c,x,y,5.5,'#b48251')
  if(after>0 && after<.37 && !reduced) {
    const v=after/.37
    for(let i=0;i<12;i++){
      const u=(i*3.13)%1
      rect(c,'#fff8a1',x+side*49+(u-.5)*119*v,floor-84*u*v*(1-v),1.3,2)
    }
  }
}

export function drawHive(c,g,e,t,reduced=false){
  const {x,y,hive:h,combat:b}=e,art=g.image.extras.pods
  const age=g.result==='win'?Math.max(0,t-g.director.clearAt):0
  const fall=limit(age/.71)
  const dy=fall*fall*(204-y)
  const k=g.entering?smooth(g.director.rise(g)):1
  const descent=-(1-k)*213
  const opening=g.entering?smooth((g.director.age(g)-(g.director.retry?.18:1.04))/.28):1
  const cy=y+22
  const hit=e.hp>0 && e.hit>.049
  const talk=b && b.phase==='windup' && b.special
  c.save()
  c.beginPath()
  c.rect(g.end,0,512,floor)
  c.clip()
  if(k>0) {
    const w=36+Math.max(0,y-99)*.39
    oval(c,x,floor,w,4*k,'#0a1528a3')
  }
  suspension(c,x,cy-74+descent,age)
  if(k>0){
    c.save()
    c.translate(0,dy+descent)
    if(age){
      c.translate(x,cy)
      c.rotate(-fall*.24)
      c.translate(-x,-cy)
    }
    // The center stinger retracts into the socket before lowering.
    mountPart(c,art.sting,x,cy+20-18*smooth((y-168)/25),26)
    if(!age)for(const side of [-1,1]){
      const [a,v]=hinge(e,side)
      piston(c,x,cy-29,a+side*15,v+24,9)
    }
    mountPart(c,art.body,x,cy,58,0,hit)
    if(!age){
      for(const side of [-1,1])door(c,g,e,side,art,t,hit,opening)
      iris(c,x,cy,h.iris,e.coreHit>0,b && b.phase==='recovery')
      if(talk){
        const u=limit((t-b.at)/.82)
        for(let i=0;i<14;i++){
          const a=i*tau/14+b.burstAngle,r=45-15*u
          line(c,'#cfff75',1.5,x+r*Math.cos(a),cy+r*Math.sin(a),x+(r+4)*Math.cos(a),cy+(r+4)*Math.sin(a))
        }
        glow(c,'#b8ff50',x,cy,36,32,u*.94)
      }
      if(e.hp<=e.info.hp*2)line(c,'#190f2d',2,x+4,cy-62,x-3,cy-49,x+4,cy-40,x+1,cy-27)
      if(e.hp<=e.info.hp)glow(c,'#ff594a',x+3,cy-41,14,18,reduced?.5:.53+.31*Math.sin(t*12))
    }else {
      glow(c,'#ff4421',x,cy,36,40,.72)
      if(!reduced)for(let j=0;j<15;j++){
        const a=(age*1.6+j*.78)%1
        glow(c,'#1f162a',x+18*Math.cos(j*2)+a*19,cy-a*97,11+a*8,10+a*12,.51*(1-a))
      }
    }
    c.restore()
    if(age)for(const side of [-1,1])fallenDoor(c,e,art,side,age,reduced)
  }
  c.restore()
}
