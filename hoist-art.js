import { rect, line, glow } from './render.js'
import { beacon, joint, limit, mountPart, oval, pieces, piston, smooth } from './machine-parts.js'
import { dockCore, dockJoints, dockPorts, plateBottom, plateStop } from './hoist.js'
import { floor } from './sectors.js'

export function buildHoist(art){
  art.hoist={
    ...pieces(art.slew,{
      base:[1,18,878,982,432,967,[0,0,779,0,779,650,845,650,878,715,878,982,0,982]],
      beam:[789,265,747,354,694,227]
    }),
    ...pieces(art.forging,{
      top:[44,10,684,472,596,271],bottom:[823,78,686,377,596,124],
      nozzle:[7,582,850,356,757,233],ballast:[998,482,384,532,187,78]
    })
  }
}

function catenary(c,a,b,d,e,f,g){
  c.beginPath()
  c.moveTo(a,b)
  c.quadraticCurveTo(d,e,f,g)
  for(const [color,width] of [['#160f20',5],['#693240',3],['#be7152',.9]]){
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
}

function shoulder(c,e,t,hit,dead){
  const [x,y]=dockCore(e)
  const h=e.hoist
  const fractured=!dead && e.hp<=e.max*.5
  const open=dead?0:h.collar
  const cold=!!e.combat && e.combat.interrupted
  const light=dead?'#b14531':cold?'#94faff':open?'#fff979':fractured?'#ff773c':'#59e8d9'
  oval(c,x,y,16,16,'#1a1826')
  oval(c,x,y,15,15,'#594a52')
  oval(c,x,y,12+open,12+open,'#0a222a')
  beacon(c,x,y,9+open*3,light,dead?.13:open*.95+.41)
  for(const side of [-1,1]) {
    c.save()
    c.translate(x+side*(3.8+open*(fractured?8:4)),y)
    if(fractured)c.rotate(side*.17)
    if(side<0)c.scale(-1,1)
    for(const [color,w,r] of [['#211524',6.8,10],['#ab6541',5,10],['#ffce7a',1,12]]){
      c.beginPath()
      c.arc(0,0,r,-1.23,1.23)
      c.lineWidth=w
      c.strokeStyle=hit?'#ffbaa7':color
      c.stroke()
    }
    for(let i=-1;i<=1;i++){
      const a=i*.86
      joint(c,10*Math.cos(a),10*Math.sin(a),1.9)
    }
    c.restore()
  }
  if(fractured)for(const sign of [-1,1]){
    const k=sign*(14+5*open)
    line(c,'#47192a',2,x+k,y-9,x+k-4,y-3,x+k+1,y-1,x+k-2,y+4)
    line(c,'#ffe478',.88,x+k-1,y-9,x+k-5,y-3,x+k,y-1,x+k-3,y+4)
  }
  if(!dead && (e.coreHit>0 || open))glow(c,light,x,y,26,26,.42+open*.3+.16*Math.sin(t*9))
}

function cylinder(c,part,ax,ay,bx,by,w,hit){
  const dx=ax-bx,dy=ay-by,len=Math.max(1,Math.hypot(dx,dy))
  const angle=Math.atan2(dy,dx)
  piston(c,ax,ay,bx,by,w)
  const cut=Math.min(1,len/(w*2))
  // Keep end bearings round when the inner piston telescopes.
  mountPart(c,part,ax,ay,Math.min(w*3.62,len*1.26),angle,hit)
  joint(c,bx,by,Math.min(11,w*.54)*cut,'#ad7447')
}

function jaw(c,art,h,x,y,hit,live){
  const gap=h.jaw,torch=h.torch
  c.save()
  c.translate(x,y)
  c.scale(-h.turn,1)
  mountPart(c,art.nozzle,16*(1-torch),4+torch*9,35+torch*23,-.14*torch,hit)
  mountPart(c,art.bottom,0,0,62,.117-gap*.30,hit)
  mountPart(c,art.top,0,0,62,.327+gap*.36,hit)
  if(live){
    line(c,'#ff892e',1.3,-49,2+gap*12,-52,-2-gap*9)
    glow(c,'#ff5b11',-46,0,20,19,.73)
    glow(c,'#ffd36c',-48,-2,9,8,.7)
  }
  c.restore()
  joint(c,x,y,8)
  if(live)beacon(c,x,y,4,'#fe4121',.91)
}

function fragments(c,g,j,art,t,age){
  const u=limit(age/.64),v=limit((age-.64)/.49)
  const door=g.end+304
  const x=j.x+(door-j.x)*u
  const y=j.y+(215-j.y)*u-72*u*(1-u)
  for(const d of [-1,1]){
    c.save()
    c.translate(x+(46*v-6)*d,y+19*v-28*v*(1-v))
    c.rotate(u*(d>0?.72:-.48)+d*v*2.5)
    c.scale(-g.challenge.target.hoist.turn,1)
    mountPart(c,d<0?art.top:art.bottom,0,0,(1-.45*u)*62,.22)
    c.restore()
  }
  if(age<.64){
    glow(c,'#ff7230',x,y,18,15,.8)
    return
  }
  if(v<1) {
    glow(c,'#ff7128',door,209,59,61,1-v)
    for(let i=0;i<27;i++){
      const a=i*7
      const f=1-v
      const x=door+Math.cos(a)*(17+v*45)
      const y=208+Math.sin(a)*(9+32*v)+v*v*30
      line(c,i%2?'#ffdd80':'#ff7023',f*2,x,y,x+Math.cos(a)*6,y+Math.sin(a)*6)
    }
  }
}

export function drawHoist(c,g,e,t,reduced){
  const art=g.image.extras.hoist
  const h=e.hoist,j=dockJoints(e)
  const b=e.combat
  const hit=e.hit>.048
  const intro=g.entering
  const end=g.result==='win'
  const age=end?t-g.director.clearAt:0
  const drop=smooth((age-.09)/.93)
  const f=intro?smooth(g.director.rise(g)):1
  const u=intro&&!g.director.retry?g.director.age(g)-.8:-1
  const bash=u<0?0:smooth((u-.46)/.28)*(1-smooth((u-.78)/.33))
  const ignite=u<.84?0:smooth((u-.84)/.34)*(1-smooth((u-2.36)/.51))
  const wobble=end||reduced?0:Math.sin(t*12)*.55
  const frozen=g.challenge.devices[0].clean && !g.challenge.triggered
  const sparks=!!e.welding || e.hotFloor || ignite>0 || b && b.phase==='counter'
  const x=e.x
  c.save()
  c.beginPath()
  c.rect(g.end,0,512,floor)
  c.clip()
  if(intro || end){
    const slot=intro?1-smooth((u-.53)/.32):smooth(age/.11)*(1-smooth((age-.87)/.44))
    oval(c,x-33,floor-2,105*slot,6*slot,'#100b1d')
    line(c,'#d65a22',1.9,x-33-102*slot,floor-5,x-33+102*slot,floor-5)
  }
  oval(c,x,floor-2,68,4,'#090c1bdb')
  c.translate(0,(1-f)*157+drop*198)
  const {sx,sy,ex}=j
  const ey=j.ey+28*bash+wobble
  const wy=j.y+(224-j.y)*bash
  catenary(c,sx+10,sy-19,x-28,ey-42,ex,ey)
  catenary(c,ex,ey,j.x-16*h.turn,ey+63,j.x,wy)
  mountPart(c,art.base,x,floor,112,0,hit)
  shoulder(c,e,t,hit,end)
  cylinder(c,art.beam,sx,sy,ex,ey,26,hit)
  piston(c,sx-5,sy+6,ex-5,ey+16,6)
  joint(c,sx,sy,11)
  cylinder(c,art.beam,ex,ey,j.x,wy,19,hit)
  piston(c,ex-2,ey+9,j.x+7,wy+7,4)
  joint(c,ex,ey,11)
  const broken=b && b.componentHp===0
  beacon(c,ex,ey,6,broken?'#683337':frozen?'#a1ffff':e.component?'#ff4c23':'#ffa033',e.component?.82:.27)
  if(frozen || b && b.interrupted){
    for(let n=0;n<=8;n++){
      const v=n/8
      const cx=sx+(ex-sx)*v,cy=sy+(ey-sy)*v
      glow(c,'#78fcff',cx,cy,11,17,.32)
      line(c,'#a5fbff',1.25,cx-2,cy+6,cx+1,cy+11,cx-2,cy+14+n%4)
    }
  }
  if(!end){
    const grip=ignite?{...h,torch:ignite,jaw:.15+.8*ignite}:h
    jaw(c,art,grip,j.x,wy,hit,e.clawSweep||bash>.8)
    if(sparks){
      const [tx,ty]=dockPorts(e)[0]
      const gx=ignite?j.x+h.turn*(14+35*ignite):tx
      const gy=ignite?wy+6+14*ignite:ty
      glow(c,'#ff6422',gx,gy,25,18,.78)
      beacon(c,gx,gy,3.8,'#ffe484',.93)
      if(ignite){
        line(c,'#ffba48',2,gx,gy,gx-4*ignite,gy+22*ignite)
        line(c,'#ffffff',1,gx,gy,gx-3*ignite,gy+18*ignite)
      }
      if(!reduced)for(let i=0;i<8;i++){
        const v=(t*2.7+i*.16)%1
        const px=gx+Math.sin(i*6.67)*v*15
        const py=gy+v*v*24
        line(c,i%3?'#ff9f38':'#fff39a',1.2-v,px,py,px+1,py+3)
      }
    }
  }
  c.restore()
  if(end)fragments(c,g,j,art,t,age)
}

function hammer(c,art,x,y,armed,impact){
  piston(c,x,48,x,y-13,7.2)
  rect(c,'#111324',x-12,45,24,12)
  rect(c,'#ad6938',x-10,47,20,6)
  mountPart(c,art.ballast,x,y-26.3,21.9)
  rect(c,'#100f21',x-18,y-3,36,4)
  rect(c,'#916253',x-17,y-3,34,1)
  rect(c,armed?'#ff5426':'#af9f92',x-17,y-2,34,2)
  if(armed)beacon(c,x,y-10,3.1,'#ff5d29',.73)
  if(impact)glow(c,'#ff872e',x,y,31,12,.84)
}

export function gantry(c,g,e,t){
  const {hoist:rig}=g.image.extras
  const b=e.combat
  const active=b && b.special && !g.result
  const press=active && b.phase==='attack'
  const warn=active && b.phase==='windup'
  const u=press?(t-b.at)/2.04:0
  const left=g.end
  rect(c,'#0c1524',left,41,512,9)
  for(let i=0;i<512;i+=32){
    rect(c,'#744539',left+i,43,30,4)
    rect(c,'#c99055',left+i,43,30,1)
    rect(c,'#221832',left+i+4,44,3,2)
  }
  for(let i=0;i<3;i++){
    const x=e.hoist.rail+[0,97,-97][i]
    const goal=active && b.marks?b.marks[i]:x
    const stop=plateStop(g.room,goal)
    const y=plateBottom(u,i,stop)
    const dangerous=warn || press && u<.25+i*.18
    const striking=press && u>=.19+i*.18 && u<.25+i*.18
    if(dangerous) {
      if(!striking){
        c.save()
        c.setLineDash([3.2,3])
        line(c,'#ffb34b',1,goal,Math.max(77,y),goal,stop-2)
        c.restore()
      }
      const light=striking?'#ff4f23':'#ffc96a'
      rect(c,'#ed563a56',goal-17,stop-9,34,8)
      rect(c,light,goal-17,stop-2,34,2)
      for(const d of [-1,1])line(c,light,1.4,goal+d*11,stop-16,goal,stop-10,goal-d*11,stop-16)
    }
    hammer(c,rig,x,y,dangerous,striking)
  }
  rect(c,'#110f20',left,floor-5,512,6)
  rect(c,'#967a65',left,floor-4,512,2)
  for(let i=12;i<512;i+=23){
    rect(c,'#422b32',left+i,floor-5,6,4)
    rect(c,'#ffbe62',left+i+1,floor-5,3,1)
  }
}

export function cutWeight(c,g,d,t){
  const x=d.x,at=d.spent?t-d.at:0
  const cold=g.challenge.devices[0].clean
  const drop=limit(at/.31)**2
  const y=108+36*drop
  const snap=d.spent?91-smooth(at/.5)*41:y
  piston(c,x,44,x,snap,3)
  if(d.spent){
    piston(c,x,94+31*drop,x,y,3)
    if(at<.49)glow(c,'#ffd261',x-(d.cut>111?15:0),d.cut,16,17,1-at*2)
  }else{
    rect(c,cold?'#99feff':'#ffb841',x-5,91,10,6)
    glow(c,cold?'#68faff':'#ff9529',x,94,16,15,cold?.81:.31)
  }
  if(!d.spent){
    line(c,'#0d1320',4,x,90,x-16,108,x-16,170)
    line(c,cold?'#fff991':'#bb7540',1.6,x,90,x-16,108,x-16,170)
    joint(c,x-16,108,4.2)
    if(cold)for(let i=0;i<6;i++)beacon(c,x-16,119+i*10,1.7,'#faff9c',.77)
  }
  for(const sign of [-1,1]){
    piston(c,x+sign*21,122,x+sign*21,175,3.7)
    rect(c,'#201324',x+sign*21-3,163,6,9)
  }
  rect(c,'#261622',x-23,174,46,6)
  rect(c,cold?'#91fcff':'#dc7a40',x-20,174,40,1.6)
  mountPart(c,g.image.extras.hoist.ballast,x,y,26)
  if(d.spent&&at>=.31&&at<.71)glow(c,'#ffbc35',x,174,39,18,1-(at-.31)*2.5)
}
