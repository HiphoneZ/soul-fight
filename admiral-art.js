import { floor } from './sectors.js'
import { beacon, limit, mountPart, oval, pieces, smooth } from './machine-parts.js'
import { line, rect, glow } from './render.js'
import { salvoNozzle, solveSuit } from './admiral.js'

export function fitArmor(art){
  art.suit={
    ...pieces(art.mantle,{
      officer:[161,0,593,445,231,397],
      broken:[982,0,626,445,253,397],
      short:[217,449,477,438,46,41],fly:[964,480,790,336,49,94]
    }),
    ...pieces(art.arsenal,{
      sash:[189,57,495,464,233,97],guard:[918,16,380,483,239,42],
      pack:[186,536,489,460,89,292],gunner:[945,532,367,447,164,402]
    }),
    ...pieces(art.limbs,{
      saber:[10,20,952,237,798,121],
      gun:[1025,21,488,239,378,125],
      thigh:[202,313,604,357,540,113],
      boot:[1005,265,341,417,226,31],
      upper:[114,703,604,287,501,129],
      forearm:[881,729,553,253,481,130]
    })
  }
}

function link(c,part,a,b,pitch,gain,hit){
  const girth=part.h<300?.069:.061
  const dx=a[0]-b[0],dy=a[1]-b[1]
  const k=Math.hypot(dx,dy)*gain/part.w
  c.save()
  c.translate(...a)
  c.rotate(Math.atan2(dy,dx)+pitch)
  c.scale(k,Math.max(girth,Math.min(.085,k)))
  c.drawImage(hit?part.hit:part.normal,-part.px,-part.py,part.w,part.h)
  c.restore()
}

function leg(c,art,b,hot,hit) {
  const {hip,knee,x,y}=b
  const bearing=Math.atan2(knee[0]-x,y-knee[1])
  const h=Math.hypot(knee[0]-x,y-knee[1])
  const boot=hot?art.guard:art.boot
  c.save()
  c.translate(...knee)
  c.rotate(bearing*.58)
  c.scale(1.16,1)
  mountPart(c,boot,0,0,hot?h*.9:h*.91)
  c.restore()
  link(c,art.thigh,hip,knee,.294,1.694,hit)
  if(hot)glow(c,'#ff4617',knee[0],knee[1],10,7,.33)
}

function brace(c,art,arm,elbow,hand,hit){
  link(c,art.upper,arm,elbow,.096,1.563,hit)
  link(c,art.forearm,elbow,hand,0,1.273,hit)
}

// Stretch only the blade. The guard, gauntlet and pommel keep their
// original dimensions at the wrist. The bright tip is the combat endpoint.
function longSaber(c,part,j,hot,live,hit){
  const image=hit?part.hit:part.normal
  const scale=71.5/part.w
  const h=part.h*scale
  const y=-part.py*scale
  const seam=642,point=12
  const joint=(seam-part.px)*scale,grip=(part.w-seam)*scale
  const top=(164-part.py)*scale
  const width=Math.sqrt(j.length*j.length-top*top)
  const sx=seam*image.width/part.w
  const start=point*image.width/part.w
  c.save()
  c.translate(...j.wrist)
  c.rotate(j.sword+Math.atan2(top,width))
  c.drawImage(image,start,0,sx-start,image.height,-width,y-1.55,width+joint+.36,h+3.1)
  c.drawImage(image,sx,0,image.width-sx,image.height,joint,y,grip,h)
  if(live){
    line(c,hot?'#ff9b48':'#ff6472',2.5,-width+.6,top,-Math.min(82,width*.74),5.1,-26,4.7)
    line(c,'#fff7c5',.92,-width,top,-Math.min(79,width*.70),4.68,-25,4.31)
    glow(c,hot?'#ff9922':'#ff2a49',-width,top,12,6,.83)
  }
  c.restore()
}

function crescents(c,a,hot,t){
  const trail=a.trail
  if(trail.length<2)return
  const tint=hot?'#ff691c':'#f62257'
  c.save()
  const alpha=c.globalAlpha
  c.lineCap='round'
  for(let i=1;i<trail.length;i++){
    const p=trail[i-1],q=trail[i]
    const [x,y]=p.edge,[u,v]=q.edge
    const k=limit(1-(t-q.t)/.14)
    // A swept band, not a disk centred on a moving shoulder.
    const ax=x+(p.wrist[0]-x)*.68*k,ay=y+(p.wrist[1]-y)*.68*k
    const bx=u+(q.wrist[0]-u)*.68*k,by=v+(q.wrist[1]-v)*.68*k
    const band=c.createLinearGradient(u,v,bx,by)
    band.addColorStop(0,hot?'#ffdd76':'#fff4c4')
    band.addColorStop(.19,tint)
    band.addColorStop(1,tint+'00')
    c.globalAlpha=alpha*.85*k
    c.fillStyle=band
    c.beginPath()
    c.moveTo(x,y);c.lineTo(u,v);c.lineTo(bx,by);c.lineTo(ax,ay)
    c.closePath()
    c.fill()
    c.globalAlpha=alpha*k
    line(c,tint,6*k,x,y,u,v)
    line(c,'#fff8cb',2.25*k,x,y,u,v)
    if(i%4===0){
      c.globalAlpha=alpha*k*.38
      line(c,'#ffd9ac',.9,u,v,bx,by)
    }
  }
  c.restore()
}

function slipstream(c,a,t,hot){
  const exit=hot?'#ff7f31':'#fa4c68'
  for(let n=0;n<2;n++){
    const {x,y}=a.joints.legs[n]
    const l=(n?55:39)*a.dash
    const base=x+8,sy=y-9
    for(const [ink,w] of [['#f3364266',8],[exit,3.2],['#ffecb5',1.1]]){
      line(c,ink,w,base,sy,base+l*(.74+n*.12),sy+3)
    }
    glow(c,exit,base,sy,23,9,.8)
    for(let i=0;i<7;i++){
      const u=(t*4+i*.14)%1
      const X=base+u*56,Y=-1-Math.sin(u*Math.PI)*(i%4+1)*2
      line(c,i%2?'#ffca63':'#ff8944',1.3-u,X,Y,X+7,Y-1)
    }
  }
}

function cloak(c,art,a,t,hot,reduced){
  const j=a.joints
  const f=Math.max(a.drag,Math.min(1,Math.abs(a.lean)*.038))
  const gust=reduced?0:Math.sin(t*6)*.038+Math.sin(t*12)*.018
  const x=j.near[0]+1,y=j.near[1]-1
  c.save()
  c.translate(x,y)
  c.rotate(.09+gust-.73*f)
  mountPart(c,art.short,0,0,74+f*7)
  c.restore()
  if(f>.07 || hot){
    c.save()
    c.translate(x-2,y+4)
    c.rotate((1-f)*.43+gust*.83)
    mountPart(c,art.fly,0,0,hot?88+12*f:59+34*f)
    c.restore()
  }
}

// The two shoulder points rotate with the chest. Hands, hit shape and actual
// projectile sockets come from the same pose; there is no screen-space cut.
export function armored(c,art,a,t,hot,hit,open,reduced){
  const j=a.joints
  cloak(c,art,a,t,hot,reduced)
  mountPart(c,art.pack,j.near[0]-3,j.near[1]+4,32,-.15-.16*a.dash)
  if(a.dash>.05&&!reduced){
    slipstream(c,a,t,hot)
    const px=j.near[0]+18,py=j.near[1]+2
    for(let i=0;i<2;i++){
      line(c,'#ff6b2b8c',7,px,py+i*11,px+24*a.dash,py-5+i*10)
      line(c,'#ffef90',2.7,px,py+i*11,px+19*a.dash,py-4+i*10)
      glow(c,'#ff6842',px,py+i*11,18,14,.76*a.dash)
    }
  }
  leg(c,art,j.legs[1],hot,hit)
  brace(c,art,j.shoulder,j.farElbow,j.wrist,hit)
  longSaber(c,art.saber,j,hot,a.live,hit)
  const [hx,hy]=j.belt
  oval(c,hx,hy+3,15,10,'#271735')
  mountPart(c,art.sash,hx,hy,32,j.tilt*.3,hit)
  leg(c,art,j.legs[0],hot,hit)
  if(a.guide<.34)brace(c,art,j.near,j.nearElbow,j.butt,hit)
  mountPart(c,hot?art.broken:art.officer,hx,hy,hot?76:72,j.tilt,hit)
  if(a.guide>=.34)brace(c,art,j.near,j.nearElbow,j.butt,hit)
  mountPart(c,art.gun,...j.butt,31.8,j.barrel-.04,hit)
  const [x,y]=j.upper
  glow(c,hot?'#ff5e17':'#f51642',x,y,13,13,hot?.69:.31)
  if(open){
    const [vx,vy]=j.vent
    beacon(c,vx,vy,3.8,'#ffcc64',.86)
    if(!reduced){
      for(let i=0;i<5;i++){
        const u=(t*2+i*.8)%1
        const q=vx+3+u*18,h=vy-u*u*13
        line(c,'#dffaffbf',2*(1-u),q,h,q+2,h-2,u*4+q,h-5)
      }
    }
    const s=7+a.guard*3
    for(let i=0;i<4;i++){
      const angle=i*1.571+t*1.5
      c.strokeStyle='#ffde71'
      c.lineWidth=1.25
      c.beginPath();c.arc(x,y,s,angle,angle+1.04);c.stroke()
    }
    glow(c,'#ffcf38',x,y,17,17,.75)
    oval(c,x,y,3.9,3.9,'#fff6ae')
  }
  if(a.draw>.18 || hot){
    const {edge:[ex,ey]}=j
    glow(c,hot?'#ff5622':'#ff2457',ex,ey,10,10,a.draw*.59+.21)
    if(a.draw>.76)line(c,'#ffe4a1',1.1,ex-5,ey,ex+5,ey,ex,ey,ex,ey+6,ex,ey-6)
  }
  if(a.kick>0){
    const {bore:[bx,by]}=j
    glow(c,'#ffa25f',bx,by,17,15,a.kick)
    beacon(c,bx,by,2.7,'#ff973a',a.kick)
  }
}

function arrive(g,e,old){
  const age=g.director.age(g)
  const f=g.director.rise(g)
  const t=old?age:age-.8
  const down=old?smooth(age/.77):smooth((t-.26)/.19)*(1-smooth((t-.51)/.28))
  const load=old?smooth((age-.7)/.58):1
  const a={...e.suit,hip:down*(old?1.4:1)*(old?1-smooth((age-1.29)/.57):1),lean:old?-13*down*(1-load):3.5*down}
  const hot=e.info.overload && (!old || age>1.08)
  const extra=old?0:-(1-smooth(f*1.21))*211
  solveSuit({suit:a,info:{overload:hot},y:e.y,x:e.x,face:e.face})
  return {a,extra,hot}
}

export function ceilingGuns(c,g){
  const art=g.image.extras.suit,e=g.challenge.target
  const b=e.combat
  const aiming=b && b.move==='salvo' && (b.phase==='windup'||b.phase==='attack')
  const edge=e.arena.x0
  rect(c,'#130e20',edge,34,512,6)
  rect(c,'#594355',edge,35,512,2)
  for(let i=0;i<3;i++){
    const [x,y]=salvoNozzle(e,i)
    const firing=aiming && e.beams && e.beams.some(ray=>ray[0]===x)
    const ready=aiming && e.tell && e.tell.some(ray=>ray[0]===x)
    const lift=(aiming?0:10)+(e.info.overload?4:0)
    rect(c,'#231725',x-6,34,12,14)
    rect(c,'#834f45',x-5,35,10,2)
    mountPart(c,art.gunner,x,y-lift,23.7)
    if(e.info.overload)continue
    if(ready||firing){
      beacon(c,x,y,3.6,firing?'#fff3b1':'#ef374c',.9)
      if(ready){
        const tx=b.marks[i]
        line(c,'#ffd778',2,tx-9,236,tx,241,tx+9,236)
        rect(c,'#fa4f42',tx-11,244,22,2)
      }
      glow(c,'#ff642d',b.marks[i],floor-2,firing?27:12,6,firing?.96:.61)
    }
  }
}

// Use the real bent collision segments as the ridge of a tapered cut.
export function crossTrail(c,ray,reduced) {
  const side=Math.sign(ray[6]-ray[0])
  c.save()
  for(const [ink,w] of [['#ef092456',9],['#fd3d2b',5.7],['#ffb644',3.4],['#fffcdc',1.5]]) {
    c.beginPath()
    c.moveTo(ray[0],ray[1])
    for(const i of [2,4])c.lineTo(ray[i]-w*side,ray[i+1]+w)
    c.lineTo(ray[6],ray[7])
    for(const i of [4,2])c.lineTo(ray[i]+w*.45*side,ray[i+1]-w*.45)
    c.closePath()
    c.fillStyle=ink
    c.fill()
  }
  if(!reduced)for(let i=0;i<10;i++){
    const u=i*.091,j=i%2?1:-1
    const x=ray[0]+u*(ray[6]-ray[0])+j*13
    const y=ray[1]+u*(ray[7]-ray[1])
    line(c,'#ffba47',.9,x,y,x+side*6,y+7)
  }
  glow(c,'#ff4618',ray[6],ray[7],22,6,.78)
  c.restore()
}

function parry(c,e,t){
  const [x,y]=e.suit.joints.upper
  for(const lane of e.suit.lanes.values()){
    if(lane.hits<3)continue
    const angle=Math.atan2(lane.y-17-e.y-38-y,(e.x-lane.x)*e.face-x)
    guardArc(c,lane,t,x,y,31,angle)
  }
}

// The wheel carries the same guard. Match the arc to its larger radius.
export function guardArc(c,lane,t,x,y,radius,angle){
  const {shut}=lane
  const span=(shut ? 25 : Math.min(20,3.7*(lane.hits-2)))/Math.max(31,radius)
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.globalAlpha*=1-smooth((t-lane.last-.44)/.23)
  for(const [color,w] of [[shut?'#fa235678':'#ffab38ab',5.4],[shut?'#ff3853':'#ffb54c',2.4],['#ffed9b',.82]]){
    c.beginPath()
    c.arc(0,0,radius,-span,span)
    c.strokeStyle=color
    c.lineWidth=w
    c.stroke()
  }
  if(shut) {
    line(c,'#ffcc80',1.6,radius-3,-4,radius+3,0,radius-3,4)
    glow(c,'#ff5c28',radius+1,0,11,15,.78)
  }
  c.restore()
}

export function drawAdmiral(c,g,e,t,reduced) {
  const old=!!g.firstFormWreck
  const age=g.director.age(g)
  const intro=g.entering
  const {a,extra,hot}=intro?arrive(g,e,old):{a:e.suit,extra:0,hot:e.info.overload}
  c.save()
  c.beginPath()
  c.rect(g.end,0,512,floor+.8)
  c.clip()
  const y=e.y+38+extra
  const open=e.combat && (['recovery','settle','pressure'].includes(e.combat.phase) || a.guide>.86)
  oval(c,e.x,floor-1,31+Math.max(0,y-198)*.41,3.9,'#080420cf')
  if(!intro&&!reduced)crescents(c,a,hot,t)
  c.translate(e.x,y)
  c.scale(-e.face,1)
  if(y<floor-8&&!reduced){
    for(const f of a.joints.legs){
      const size=Math.min(34,floor-y-3)
      line(c,'#fa273681',7,f.x,0,f.x+6,size)
      line(c,'#ff913c',3.1,f.x,-2,f.x+6,size*.87)
      line(c,'#ffefb5',1.5,f.x,-2,f.x+4,size*.62)
    }
  }
  armored(c,g.image.extras.suit,a,t,hot,e.hit>.055,open,reduced)
  if(!intro)parry(c,e,t)
  if(intro && old && age<1.78){
    const [x,cy]=a.joints.upper
    const crack=smooth((age-.43)/.68)
    const spark=crack*(1-smooth((age-1.1)/.59))
    glow(c,'#ff5120',x,cy,46,36,spark)
    glow(c,'#fffda7',x,cy,19,21,spark)
    if(age>1.09 && !reduced){
      const u=limit((age-1.09)/.66)
      for(let i=0;i<13;i++){
        const dx=(i*29)%105-52
        const px=x+dx*u*1.77,py=cy+u*((i*43)%98-61)+85*u*u
        if(py>0)continue
        c.save()
        c.translate(px,py);c.rotate(8*u+i)
        rect(c,'#2c162d',-4,-2,9,5);rect(c,'#ff973b',-3,-2,8,1)
        c.restore()
      }
    }
  }
  c.restore()
}
