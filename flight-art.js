import { rect, line, glow } from './render.js'
import { pieces, mountPart, joint, oval, beacon, limit, smooth } from './machine-parts.js'
import { bossPorts } from './bosses.js'
import { harborLeads } from './solo-boss.js'
import { floor } from './sectors.js'

export function prepareAircraft(extra){
  if(extra.taps)extra.anchors=pieces(extra.taps,{
    tower:[55,148,795,864,419,844],
    rod:[1162,8,173,834,88,857],hinge:[1097,809,289,204,155,195]
  })
  if(extra.hull)extra.flight={
    ...pieces(extra.hull,{
      fuselage:[18,0,1497,483,901,291],
      foil:[26,524,936,498,68,132],spool:[996,532,523,459,171,140]
    }),
    ...pieces(extra.bank,{bank:[18,0,1500,540,837,284],nose:[8,562,1520,455,760,249]})
  }
  if(extra.nodes)extra.flight=pieces(extra.nodes,{
    hub:[282,5,972,530,486,295],
    left:[8,535,698,465,603,211],
    right:[838,415,698,513,91,331,[0,127,430,109,690,0,698,0,698,513,0,513]]
  })
}

export function groundUnit(c,g,d,lit){
  const {x,at,spent}=d
  const {time:t}=g
  const s=g.image.extras.anchors
  const tower=d.id==='towerTap'
  const age=spent?t-at:0
  const tilt=spent && !tower?d.fallSide*1.43*smooth(age/.26):0
  const tx=x+Math.sin(tilt)*42,ty=floor-(tower?45:6+42*Math.cos(tilt))
  oval(c,x,floor,24,3,'#060c23c2')
  c.save()
  if(spent)c.globalAlpha=.8
  if(tower)mountPart(c,s.tower,x,floor,45)
  else {
    mountPart(c,s.rod,x,floor-6,10.6,tilt)
    mountPart(c,s.hinge,x,floor,17)
  }
  c.restore()
  if(lit && !spent){
    glow(c,tower?'#ffe06c':'#f965ff',tx,ty,17,14,.9)
    if(tower){
      const wave=Math.sin(t*49)*3
      line(c,'#feffbe',1.2,x-7,ty,x-2,ty+wave,x+3,ty-wave,x+7,ty)
    }
  }else if(!spent)glow(c,'#263050',tx,ty,14,18,.69)
  if(spent && age<.45){
    const e=g.challenge.target
    const port=e.component||[e.x,e.y]
    link(c,tx,ty,port[0],port[1],2,t,false)
    glow(c,'#a4fcff',port[0],port[1],26,23,1-age/.45)
  }
}

function plume(c,x,y,w,hot){
  const color=hot?'#ff632b':'#33e9ff'
  glow(c,color,x+6,y,w+8,7,.63)
  c.fillStyle=hot?'#ff4a24bb':'#42c7ffc9'
  c.beginPath()
  c.moveTo(x,y-4)
  c.lineTo(x+w,y)
  c.lineTo(x,y+4)
  c.closePath()
  c.fill()
  line(c,'#f1ffff',1.7,x,y,x+w*.6,y)
}

function ring(c,x,y,r,e,t){
  const pose=e.pose
  const open=pose && pose.release>0
  const color=open?'#ffca41':pose && pose.hot?'#ff5945':e.info.color
  const k=open?pose.release:0
  glow(c,color,x,y,r*2.1,r*2.1,e.coreHit>0?1:.45+.33*k)
  if(!open)return
  c.save()
  c.translate(x,y)
  c.rotate(t*1.7)
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2)
    c.beginPath()
    c.arc(0,0,r+2*k,-.59,.59)
    c.strokeStyle='#ffdd72'
    c.lineWidth=1.6
    c.stroke()
    line(c,'#fff7dc',1,r-1,0,r+5,0)
  }
  c.restore()
}

export function drawPostPairs(c,g,r){
  const e=g.challenge.target
  const active=e && e.hp && e.electrodes
  const spans=harborLeads(r.x0,false)
  for(let i=0;i<2;i++)for(const end of [0,2]){
    const x=spans[i][end]
    line(c,'#101522',4,x,240,x,170)
    line(c,'#625877',1.3,x-.5,240,x-.5,170)
    rect(c,'#100f23',x-6,236,12,12)
    rect(c,'#97764b',x-4,238,8,2)
    for(const y of [177,236]){
      const ready=active && Math.abs(active[i][1]-y)<3
      joint(c,x,y,4.8,ready?'#77f3ff':'#8e89a3')
      if(ready)beacon(c,x,y,2.5,'#40edff',.91)
    }
  }
}

function bow(c,s,e,t,pose,age){
  const hit=e.hit>.027,live=e.hp>0
  const wing=pose.sweep,hot=pose.hot
  c.save()
  c.scale(-e.face,1)
  const bank=pose.bank
  if(bank>.06 && bank<.94){
    const front=bank>.32&&bank<.68
    mountPart(c,front?s.nose:s.bank,0,0,front?224:211,front?0:-.08,hit)
  }else{
    const flutter=.028*Math.sin(t*6)
    const rush=pose.rush
    const thrust=live?(rush?46:18)+3*Math.sin(t*31):0
    c.save()
    c.translate(-12,-6)
    c.scale(1,-1)
    mountPart(c,s.foil,0,0,78+11*wing,.06+.17*wing+flutter,hit)
    c.restore()
    if(live){
      plume(c,64,-16,thrust,hot)
      plume(c,67,3,thrust*.82,hot)
    }
    if(e.component || pose.drop){
      const drop=e.component?e.component[1]-e.y:19
      line(c,'#111427',6,-8,8,-8,drop)
      line(c,'#8deaff',1.2,-8,10,-8,drop)
      mountPart(c,s.spool,-8,drop,29,0,hit)
    }
    mountPart(c,s.fuselage,0,0,180,0,hit)
    const tilt=-.42+wing*(rush?.16:.43)+flutter
    mountPart(c,s.foil,13,10,75+18*wing,tilt,hit)
    joint(c,18,10,3.8,'#a2f1ff')
    if(live){
      const armed=pose.fan || e.flash>0
      beacon(c,-87,10,armed?4:2.3,'#ff7522',armed?.98:.65)
      if(hot)for(const x of [-54,27,35])glow(c,'#ff631e',x,-10,7,5,.77)
    }
  }
  if(live)ring(c,0,0,11,e,t)
  c.restore()
}

function link(c,a,b,x,y,z,t,hot){
  const count=Math.max(2,Math.round(Math.abs(a-x)/9))
  const color=hot?'#ff7562':'#b58aff'
  line(c,'#190c32',3,a,b,x,y)
  line(c,color,1.3,a,b,x,y)
  let u=a,v=b
  for(let i=1;i<=count;i++){
    const px=a+(x-a)*i/count
    const py=b+(y-b)*i/count+(i===count?0:Math.cos(i*1.8+z*t*14)*3)
    line(c,'#fadaff',.82,u,v,px,py)
    u=px;v=py
  }
  const w=(t*2)%1
  glow(c,color,a+(x-a)*w,b+(y-b)*w,9,4,.94)
}

function kestrel(c,s,e,t,pose,age){
  const hit=e.hit>.027,live=e.hp>0
  const ports=e.pose?bossPorts(e):[[e.x-39,e.y-1],[e.x+39,e.y-1]]
  for(const [i,side]of [[0,-1],[1,1]]){
    if(!live && side===1)continue
    const x=ports[i][0]-e.x,y=ports[i][1]-e.y
    const tilt=side*pose.tilt
    if(live)link(c,side*19,4,x,y,side,t,pose.hot)
    c.save()
    c.translate(x,y)
    if(!live)c.translate(side*age*97,140*age*age-37*age)
    c.rotate(live?0:side*age*3)
    const armed=e.component && e.component[0]===ports[i][0]
    const size=72+Math.min(1,(pose.gap-39)/60)*8
    mountPart(c,side<0?s.left:s.right,0,0,size,-tilt,hit)
    if(live){
      const glowColor=armed?'#ffae42':pose.hot?'#ff364e':'#f147f4'
      beacon(c,0,0,4.8,glowColor,e.flash>0?.95:.6)
      if(pose.curtain){
        const dir=pose.curtain
        for(let i=0;i<3;i++){
          const dx=dir*(18+9*i)
          line(c,'#ffdba5',1.1,dx,11,dx+dir*4,15,dx,19)
        }
      }
    }
    c.restore()
  }
  mountPart(c,s.hub,0,3,85,0,hit)
  if(live)ring(c,0,3,9,e,t)
}

export function impactMark(c,x,life){
  oval(c,x,floor-2,14,3,'#581823')
  oval(c,x,floor-2,11*life,2,'#ff7746')
  line(c,'#fff2ad',1.4,x-5,floor-12,x,floor-7,x+5,floor-12)
}

function targeting(c,e,pose,t){
  if(pose.returnArc && (e.tell || e.beams) && e.combat.fired<2){
    const x=pose.returnArc
    beacon(c,x,floor-5,4,'#ff8c34',.8)
    for(const side of [-1,1]){
      const dx=x+side*(10+3*Math.sin(t*15))
      line(c,'#ffcf6b',1.2,dx,floor-11,dx+side*4,floor-7,dx,floor-3)
    }
  }
  if(pose.fan){
    const [x,y,aim,due,spread]=pose.fan
    for(let i=-1;i<=1;i++){
      const a=aim+spread*i
      const l=21+26*limit(1-due/.4)
      line(c,i?'#efb265bf':'#fffdb5',.91,x,y,x+Math.cos(a)*l,y+Math.sin(a)*l)
    }
    glow(c,'#ff671e',x,y,11,11,.88)
  }
  if(pose.drop)impactMark(c,pose.drop,.7+.22*Math.sin(t*23))
  if(pose.rush){
    const x=e.x+e.face*103
    line(c,'#ffc889ba',1.3,x+e.face*7,e.y-3,x+e.face*14,e.y+6,x+e.face*7,e.y+15)
  }
}

function bridgeFlash(c,e,g,age){
  const u=limit(age/.68)
  const x=g.end+353
  if(age<.68){
    impactMark(c,x,1-u)
    // The broken wing arcs into the joint before the bridge section drops.
    const old=bossPorts(e)[1]
    const tx=old[0]+(x-old[0])*u
    const ty=old[1]+(floor-old[1])*u-93*4*u*(1-u)
    mountPart(c,g.image.extras.flight.right,tx,ty,73,u*5.9)
    glow(c,'#fb5dff',tx,ty,22,18,.72)
  }else if(age<1.1){
    const k=(age-.68)/.42
    glow(c,'#ffa043',x,floor-4,99,64,1-k)
    for(let i=1;i<=15;i++){
      const px=x+((i*71)%152-74)*k
      const py=floor-(13+i*4)*4*k*(1-k)
      line(c,'#ffe699',1.3,px,py,px+1,py+4)
    }
  }
}

export function aircraft(c,e,t,g){
  const s=g.image.extras.flight
  const manta=e.info.model==='hunter'
  const alive=e.hp>0
  const age=alive?0:t-g.director.clearAt
  const rise=g.entering?g.director.rise(g):1
  const pose=e.pose || {gap:39,tilt:.23,sweep:0,bank:g.entering && rise<.86 ? .76 : 1}
  if(!alive && !manta)bridgeFlash(c,e,g,age)
  if(age>.81)return
  const sink=age*age*280
  c.save()
  if(!alive){
    c.beginPath()
    c.rect(g.end,0,512,floor)
    c.clip()
  }else{
    const k=limit((e.y-93)/150)
    oval(c,e.x,floor,manta?79-18*k:48,3.4,'#120e266e')
    glow(c,pose.hot?'#ff5543':e.info.color,e.x,floor-1,83,12,k*.53)
  }
  c.translate(e.x+e.face*age*108,e.y+sink)
  if(!alive)c.rotate(age*e.face*1.32)
  if(manta)bow(c,s,e,t,pose,age)
  else kestrel(c,s,e,t,pose,age)
  if(!alive){
    glow(c,'#ff671b',-4,0,57,51,1)
    for(let j=1;j<=6;j++){
      const y=Math.sin(j*2.84+t*3)*16
      const x=j*12-40
      glow(c,'#ffde85',x,y,15,13,.88)
      oval(c,x,y,3.4,2.9,'#ffca6e')
    }
  }
  if(pose.shorted && pose.release>.72 && alive){
    for(let i=0;i<8;i++){
      const x=-45+(t*82+i*18)%80
      line(c,i%2?'#fff1a0':'#ffa93f',1,x,24,x+4,20+Math.sin(i+t*35)*2.1)
    }
  }
  c.restore()
  if(alive)targeting(c,e,pose,t)
}
