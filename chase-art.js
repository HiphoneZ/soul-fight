import { glow, line, ramp, rect, drawHealth } from './render.js'
import { panorama } from './chase-gorge.js'
import { laneY, carrierWidth, wheelX, roadScale, roadOffset, rampWidth, rampHeight, bounded, smooth, stepRate, luHearts, plateStrength, shieldTicks, repairTicks, plateX, gunBaseX, guardFloor, guardBarrel } from './chase.js'
import { roadSight, supplies, sectors, chaseLength, gunships } from './chase-course.js'
import { sprite, shade, oval, label, polygon, rotorcraft, transport, truck, enemyCar } from './chase-rig.js'

export { loadChaseArt } from './chase-rig.js'
const color={lin:'#7affeb',lu:'#ffbe58',qin:'#b2f7b2',helan:'#ff877d'}
const names={lin:'林汐',lu:'陆骁',qin:'秦望',helan:'赫岚'}
const wrap=(v,n)=>v-Math.floor(v/n)*n

export function bubble(c,pilot,text,x,y,tailX=x,tailY=y+15,large=false) {
  const size=large?10.5:8.7
  c.font='700 '+size+'px "Microsoft YaHei", sans-serif'
  const w=Math.min(475,Math.ceil(c.measureText(text).width)+size*3.5+14)
  const h=large?23:17.5
  x=bounded(x,w*.5+6,506-w*.5)
  const left=x-w/2
  const edge=color[pilot]
  const apex=bounded(tailX,left+9,left+w-9)
  const attach=y+(tailY>=y?h/2:-h/2)
  polygon(c,edge,apex-3,attach,apex+3,attach,apex+bounded(tailX-apex,-4,4),
    attach+bounded(tailY-attach,-6,6))
  c.beginPath()
  c.roundRect(left,y-h/2,w,h,3.5)
  c.fillStyle='#071626f5'
  c.fill()
  c.strokeStyle=edge
  c.lineWidth=.8
  c.stroke()
  label(c,names[pilot],left+6,y,size,edge)
  rect(c,edge+'80',left+size*2.65+4,y-size*.55,.6,size*1.1)
  label(c,text,left+size*3.2+4,y,size,'#fff4e1','left',600)
}

function windmill(c,x,y,h,t) {
  polygon(c,'#5b6584',x-2,y,x-1,y-h,x+1.5,y-h,x+3,y)
  polygon(c,'#fddeb7',x+1,y,x+.3,y-h,x+1.3,y-h,x+2.5,y)
  c.save()
  c.translate(x,y-h)
  c.rotate(.75*t+x*.04)
  for (let i=0;i<3;i++) {
    polygon(c,'#e0daea',-.8,0,-2,-h*.28,1,-h*.7,2,-h*.7,1,0)
    polygon(c,'#cf6b65',.4,-h*.6,1,-h*.7,2,-h*.7,1.8,-h*.6)
    c.rotate(2*Math.PI/3)
  }
  oval(c,'#57597b',0,0,2,2)
  c.restore()
}

export function water(c,t,y=130) {
  for (let i=0;i<54;i++) {
    const x=wrap(i*113.21-t*(3+i%5),542)-20
    const yy=y+(i%9-4)*2.35+Math.sin(t*2+i)*1.1
    rect(c,i%3?'#c8fafe67':'#ffe2aa9e',x,yy,3+i%9,.54)
  }
}

export function horizon(c,a,m,t) {
  const sea=(img,u)=>{
    c.drawImage(img,-bounded(u,0,1)*112,-32,624,218)
  }
  const blend=(img,start,end,u)=>{
    if (m<start) return
    c.save()
    c.globalAlpha=smooth(Math.min(1,(m-start)/(end-start)))
    sea(img,u)
    c.restore()
  }
  if (m<485) sea(a.port,m/515)
  if (m<1010) blend(a.sea,363,485,(m-395)/690)
  if (m>=942 && m<1630) {
    c.save()
    c.globalAlpha=smooth(bounded((m-942)/68,0,1))
    const x=-wrap((m-942)*8.9,512)
    c.drawImage(a.tunnel,x,-15,512.2,205)
    c.drawImage(a.tunnel,x+512,-15,512.2,205)
    c.restore()
  }
  if (m<2320) blend(a.breaker,1550,1630,(m-1560)/780)
  if (m<3480) blend(a.port,2190,2320,(m-2200)/1250)
  if (m<4120) blend(a.fleet,3343,3480,(m-3345)/820)
  if (m<4420) blend(a.sea,3985,4120,(m-3950)/720)
  // The sea opens into an inlet. Follow the coast from the cranes to the
  // waterfall, then meet the very same cliff and flock used at the tunnel.
  if (m>4310 && m<4800) {
    const progress=smooth(bounded((m-4320)/407,0,1))
    const w=823,h=w*a.estuary.height/a.estuary.width
    c.save()
    c.globalAlpha=smooth(bounded((m-4310)/110,0,1))
    c.drawImage(a.estuary,-(w-512)*progress,133-h*.666,w,h)
    c.restore()
  }
  if (m>4690) {
    c.save()
    c.globalAlpha=smooth(bounded((m-4690)/110,0,1))
    panorama(c,a,0,t)
    c.restore()
  }
  if (m<960 || m>1600 && m<4410) water(c,t,124)
  if (m>1600 && m<2260) {
    for (let i=0;i<56;i++) {
      const x=wrap(67.9*i-405*t,545)
      const y=wrap(86.2*i+178*t,260)
      line(c,'#bddfff68',.45,x,y,x-10,y+6)
    }
  }
  if (m>2210 && m<2900) {
    const phase=bounded(Math.min(m-2210,2900-m)/56,0,1)
    c.save()
    c.globalAlpha=phase
    rect(c,'#1e2035',0,111,512,7)
    rect(c,'#b5b5ae',0,110,512,1.5)
    for (let x=-wrap(m*7.9,77);x<540;x+=77) {
      rect(c,'#2b344c',x,117,6,27)
      line(c,'#2f3a56',2,x+2,135,x+23,116)
    }
    const lead=670-(m-2210)*1.28
    sprite(c,a,'locomotive',lead,111,34)
    glow(c,'#fff5bf',lead+75,95,20,6,.73)
    for (let i=0;i<8;i++) {
      const x=lead-113-i*75
      if (x> -45 && x<560) sprite(c,a,'wagon',x,111,30)
    }
    c.restore()
  }
  if (m>340 && m<962) {
    for (let i=0;i<6;i++) {
      const x=474+(380+i*85-m)*1.64
      if (x>=-40 && x<552) windmill(c,x,131,37+i%3*7,t+i*5)
    }
  }
  if (m>3530 && m<3750) {
    const px=140+(3653-m)*3.65
    sprite(c,a,'tug',px,145+Math.sin(t*2),48)
  }
  if (m>4010 && m<4135) {
    const x=514-(m-4010)*5.6
    oval(c,'#0c153465',x,125,64,4)
    glow(c,'#ffc358',365,93,111,77,.27)
  }
}

export function pavement(c,a,d,t,bridge=false) {
  const offset=wrap(d+75,512)
  for(let x=-75-offset;x<583;x+=512)c.drawImage(a.pavement,x,140,512.3,148)
  for (let x=-128-wrap(d,64);x<=590;x+=64) {
    rect(c,'#111d32',x,133,3,14)
    rect(c,'#f8b363',x,133,1,11)
    rect(c,'#ede0ba',x-1,133,5,1)
    if (bridge) {
      line(c,'#111e34',1,x,132,x+32,146,x+64,132)
      glow(c,'#ffc144',x,136,9,7,.53+Math.sin(t*6+x)*.1)
    }
  }
  line(c,'#08173a',1.8,-74,135,588,135)
  line(c,'#ffcd83',.8,-74,134,588,134)
  line(c,'#101c31',1.2,-74,141,588,141)
  for (let x=-175-wrap(d,175);x<590;x+=175) {
    for (let i=0;i<9;i++) {
      const w=14+Math.sin(t*4+i*10)*8
      rect(c,'#ffd68229',x+4*Math.sin(i*65),155+i*11,w,.7)
    }
  }
}

function roadside(c,a,r) {
  const m=r.m/2
  const d=r.m*roadScale
  for (const [i,site] of [265,869,3930,4680,4725,4774].entries()) {
    const x=102+(site-m)*4.4
    if (x< -50 || x>562) continue
    const on=site-m<78
    rect(c,'#0c1d34',x-12,126,33,20)
    rect(c,'#a8a697',x-12,125,33,1.8)
    sprite(c,a,'worker',x+9,126,23)
    rect(c,'#23354c',x-3,96,4,31)
    rect(c,'#be8067',x-5,96,9,7)
    rect(c,on?'#ffed9f':'#594736',x-4,97,7,4)
    if (on) glow(c,'#ffaf24',x,99,20,17,.86)
    if (i>=3) {
      const u=smooth(bounded((m-4650-(i-3)*18)/39,0,1))
      c.save()
      c.translate(x+6,126)
      c.rotate(-1.05*(1-u))
      rect(c,'#242945',0,-6,99,7)
      rect(c,'#f9b453',0,-7,99,2)
      for (let j=1;j<=9;j++) line(c,'#606784',1,j*10-8,0,j*10-4,-6,j*10,-1)
      c.restore()
    }
  }
  pavement(c,a,d,r.time,m>3380 && m<3990 || m>4620)
  // Reflectors mark the last straight into the ferry terminal.
  if (m>=4650) for (let x=249-wrap(d,42);x<512;x+=42) {
    const y=215
    line(c,'#ffda76dc',1.8,x,y-3,x+7,y,x,y+3)
    glow(c,'#ffb830',x,y,17,7,.36)
  }
}

function launchRamp(c,a,r,x,y,d,lane) {
  const scale=bounded(1-Math.max(0,d-16)*.0048,.56,1)
  const w=rampWidth*scale, h=rampHeight*scale
  c.save()
  c.globalAlpha=bounded((130-d)/24,0,1)
  shade(c,x-w/2,y,w*.54)
  sprite(c,a,'ramp',x-w/2,y+1,h+1,1,w)
  for (let k=0;k<7;k++) {
    const p=(k+.52)/7
    glow(c,'#33ffc8',x-w*(1-p),y-3-h*p*.66,10,4, .52+.29*Math.sin(r.time*12-k))
  }
  if (d>17 && r.driver) {
    const px=bounded(x-w/2,208,482)
    const at=r.lane===lane
    rect(c,'#09192aea',px-19,y-h-14,38,12)
    label(c,at?'↗  飞跃':'↗  跳台',px,y-h-8,7.5,at?'#76ffc1':'#c5eddb','center')
  }
  c.restore()
}

function roadItems(c,a,r,lane) {
  const road=r.route
  for (let i=Math.max(0,r.nextRoad-4);i<road.length;i++) {
    const item=road[i]
    const distance=item.m-r.m
    if (distance>roadSight) break
    if(item.lane!==lane)continue
    const followsRamp=i>0 && road[i-1].kind==='ramp' && road[i-1].lane===item.lane
    const x=wheelX+roadOffset(distance,item.kind==='ramp' || followsRamp)
    if (x< -40 || i<r.nextRoad && supplies.has(item.kind)) continue
    const y=laneY(item.lane)
    const kind=item.kind
    const good=supplies.has(kind)
    const jump=kind==='ramp'
    const tint=good?kind==='engine'?'#6bcbff':kind==='fuel'?'#ffd05c':'#d7eeff':jump?'#6affcd':'#ff594a'
    if (jump) {
      launchRamp(c,a,r,x,y,distance,item.lane)
      continue
    }
    const z=kind==='wreck'?24:good?20:21
    shade(c,x,y,good?13:23)
    glow(c,tint,x,y-4,good?23:26,10,good ? .47 : .24)
    const y1=y-(good?2+1.4*Math.sin(r.time*4+i):0)
    if (kind==='gate') {
      const h=5+23*smooth(bounded((76-distance)/41,0,1))
      rect(c,'#121526',x-18,y-2,36,3)
      rect(c,'#b23232',x-15,y-h,30,h-2)
      for (let j=-14;j<15;j+=8) line(c,'#ffc47a',2.3,x+j,y-3,x+j+4,y-h)
      rect(c,'#262637',x-18,y-h-3,36,5)
      for (let j=-1;j<=1;j++) {
        rect(c,'#ff4e22',x+j*10-2,y-h-2,4,2.2)
        glow(c,'#ff6931',x+j*10,y-h,8,6,.8)
      }
    } else if (kind==='wave') {
      const h=12+8*Math.sin(r.time*5+i)
      polygon(c,'#22a2bfec',x-27,y,x-5,y-h,x+9,y-h-4,x+22,y+1)
      for (let j=0;j<15;j++) {
        const u=wrap(r.time*1.7+j*.261,1)
        const dx=24*u-12, dy=h+6*Math.sin(j*4+u*3)
        oval(c,'#b8ecffdc',x+dx,y-dy,3,2.7)
        line(c,'#fffdec',.8,x+dx,y-dy,x+dx-3,y-dy+3)
      }
    } else if (kind==='crate') {
      const base=y-83*smooth(bounded((distance-22)/48,0,1))
      line(c,'#18253d',1.4,x,0,x,base-33)
      sprite(c,a,'sling',x,base,37)
      line(c,'#ff784f',1.3,x-23,y,x+23,y)
      label(c,'▼',x,y+3,7,'#ffab62','center')
    } else sprite(c,a,kind,x,y1,z)
    if (distance<0) continue
    if (good) {
      polygon(c,tint,x-3,y1-24,x+3,y1-24,x,y1-21)
      if (r.driver && (item.urgent || distance<96)) {
        if (item.urgent) rect(c,tint,x-12,y-36,24,11)
        rect(c,'#06162a',x-11,y-35,22,9)
        label(c,kind==='fuel'?'油箱':kind==='engine'?'机芯':'钢板',x,y-30.5,6.8,tint,'center')
      }
    } else if (!jump && (r.lane===item.lane || r.targetLane===item.lane) && !r.flight) {
      const rgb=r.frame%48<26?'#ff5324':'#ffd369'
      for (const offset of [-1,1]) {
        glow(c,rgb,x+offset*8,y-21,10,7,.75)
        rect(c,'#fff6a1',x+offset*8-1,y-22,2.5,1.6)
      }
      if (x>232) {
        const start=Math.max(217,x-127)
        rect(c,ramp(c,start,0,x,0,'#ff5a2000','#ff532454'),start,y-4,x-start,7)
        for (let j=x-26;j>start;j-=15) line(c,rgb,1.2,j+3,y-3,j,y,j+3,y+3)
      }
    }
    if (distance<6 && y<r.base-10) {
      rect(c,'#071427',216,y-6,11,12)
      label(c,good?'+':jump?'↗':'!',221,y,9,tint,'center')
    }
  }
}

function boarder(c,a,r,e) {
  const out=e.exposure
  if (e.fall) {
    const u=e.fall/42
    c.save()
    c.globalAlpha=bounded(3*(1-u),0,1)
    sprite(c,a,u<.46?'stagger':'down',e.x-19*u,e.y+11+12*u-5*Math.sin(u*Math.PI),u<.46?23:14)
    c.restore()
    return
  }
  const aiming=e.warning>0 && e.warning<120 || Boolean(e.volley) || r.frame-e.fired<5
  const lean=aiming && e.lean
  const pose=out<.27?'duck':out<.74?'stepOut':e.flash?'stagger':
    lean?'upShot':aiming && e.deckAim?'aim':!aiming && e.attacked?'brace':'ready'
  const h=(pose==='duck'||pose==='brace')?18:pose==='stepOut'?21:e.deck?28:26
  c.save()
  const foot=e.y+11
  if (out<1) {
    c.beginPath()
    c.rect(e.x-15,foot-24,20+10*out,24)
    c.clip()
    c.globalAlpha=.8+.2*out
  }
  sprite(c,a,pose,e.x,foot,h,pose==='stepOut'?-1:1)
  if (e.flash) glow(c,'#ffdf92',e.x,e.y,10,9,.65)
  if (aiming) {
    if (e.deckAim && !r.driver && !e.cover) {
      polygon(c,'#ff4052',e.x-4,e.y-24,e.x+4,e.y-24,e.x,e.y-18)
      polygon(c,'#ffe8a6',e.x-2,e.y-23,e.x+2,e.y-23,e.x,e.y-20)
    }
    const f=r.frame-e.fired<5?1:e.warning?1-e.warning/120:.4
    const muzzle=foot-guardBarrel(e)
    glow(c,'#ff7928',e.x-9,muzzle,3+6*f,3+4*f,f)
    if (f>.55) oval(c,'#fff1ae',e.x-9,muzzle,1.4,1)
  }
  c.restore()
}

function winch(c,r,e) {
  const motor=e.kind==='carrier'
  const u=1-e.support/(motor?50:30)
  const x=motor?e.x+62:100,y=motor?e.y+22:r.base-25
  const tx=x+(e.x-x)*u,ty=y+(e.y+(motor?12:0)-y)*u-Math.sin(u*Math.PI)*9
  if (motor) {
    rect(c,'#07182e',x-5,y-21,10,23)
    for (let k=0;k<3;k++) line(c,'#f4c24b',2,x-4,y-16+6*k,x+4,y-20+6*k)
    glow(c,'#ffe079',x,y-21,10,8,.84)
  }
  line(c,'#101c29',1.7,x,y,tx,ty)
  line(c,'#d0e1dd',.72,x,y,tx,ty)
  oval(c,'#ffa531',tx,ty,3.8,2)
  glow(c,'#ffc677',tx,ty,6,4,.65)
}

// Keep the same seated pairs while the opening shot pulls back to the road.
export function occupiedCarrier(c,a,lane,x,y,spin,seats) {
  transport(c,a,lane,x,y,carrierWidth,spin)
  c.save()
  c.globalAlpha=.49
  for (let j=0;j<seats;j++) for(let row=0;row<2;row++) {
    const px=x+6-j*17,py=y-guardFloor(row)-2
    sprite(c,a,'brace',px,py-1,12.5)
    rect(c,'#ffc856',px-3,py-12,2.4,.7)
  }
  c.globalAlpha=1
  for(let row=0;row<2;row++){
    const py=y-guardFloor(row)
    rect(c,'#181926',x-35,py-3,45,3)
    line(c,'#8e7252',.6,x-35,py-3,x+10,py-3)
  }
  c.restore()
}

function motorWell(c,a,e) {
  const f=e.exposure,x=e.x,y=e.y
  // Two sliding guards expose the shaft before the reticle becomes solid.
  c.save()
  c.translate(x,y)
  line(c,'#19151c',8,12,4,25,4)
  line(c,'#d49948',2,12,3,24,3)
  rect(c,'#13151f',-12,-12,25,24)
  sprite(c,a,'motor',0,11,22)
  for(const side of [-1,1]){
    const sx=side*f*10+(side>0?0:-11)
    rect(c,'#33291e',sx,-12,11,24)
    rect(c,'#846e42',sx+.5,-11.4,9,21.5)
    rect(c,'#27242a',sx+1,-10,8.5,18)
    for(let i=0;i<3;i++)line(c,'#c1964b',1.2,sx+1,i*5-5,sx+9,i*5-8)
    const px=side*(13+(1-f)*6)
    const tone=e.inRange?'#ffe994':'#a89477'
    line(c,tone,1,px-side*3,-11,px,-11,px,11,px-side*3,11)
  }
  if(e.inRange)glow(c,e.flash?'#fff9ce':'#ffa538',0,0,15,12,e.flash?.99:.47)
  c.restore()
}

function convoy(c,a,r) {
  const spin=r.m*roadScale
  const w=r.disabled<3?84:84+38*smooth(bounded((457-r.rivalX)/58,0,1))
  shade(c,r.rivalX,r.rivalY,w*.52)
  enemyCar(c,a,r.rivalX,r.rivalY,w,spin/7)
  for (const v of r.convoy) {
    roadItems(c,a,r,v.lane)
    if (v.gone) continue
    const {x,y,lane,skid,remaining,unit:e}=v
    shade(c,x,y,carrierWidth*.49)
    if (skid) {
      const shoulder=smooth(Math.min(1,skid/(47+16*lane)))
      const length=Math.min(141,skid*1.65)
      const width=carrierWidth*(1-shoulder*.12)
      for (const k of [-2,1]) line(c,'#11111cba',1.5,x-31,y+k,x-31+length,y+k+3*shoulder)
      for (let i=0;i<17;i++) {
        const u=wrap(r.time*1.9+i/17,1)
        if (u>skid/40) continue
        oval(c,'rgba(44,39,47,'+(.78*(1-u))+')',x-60-u*55,y-56-28*u+8*shoulder+4*Math.sin(i*5),
          4+11*u,4+7*u)
      }
      transport(c,a,lane,x,y,width,spin/10.5,skid)
      glow(c,'#ff681a',x-65,y-63+8*shoulder,24,19,.69+.18*Math.sin(r.time*32))
      for (let i=0;i<11;i++) {
        const u=wrap(skid*.06+.256*i,1)
        line(c,'#ffb845',.84,x-34-u*22,y-2-u*(i%4),x-40-u*16,y-3-u*4)
      }
      continue
    }
    // Only remove a pair from the seats when they actually deploy.
    occupiedCarrier(c,a,lane,x,y,spin/10.5,Math.min(3,(v.crew.length-v.released)/2))
    for(const guard of v.decks) if(guard) {
      boarder(c,a,r,guard)
      if (guard.support) winch(c,r,guard)
    }
    if (e) {
      motorWell(c,a,e)
      if (e.support) winch(c,r,e)
    }
    // The counter moves with its carrier and leaves the stripes visible.
    const left=x-78
    const exposed=e && e.kind==='carrier'
    const width=exposed?38:26.5
    const py=y-94
    rect(c,'#07101df5',left,py,width,10)
    if (exposed) {
      label(c,'机芯',left+2,py+5,6.8,'#ffe698')
      rect(c,'#782d30',left+18,py+3,17,4)
      rect(c,'#ffbd3d',left+18,py+3,17*e.hp/e.maxHp,4)
    } else {
      label(c,'兵',left+3,py+5,6.7,'#ffcf79')
      label(c,String(remaining).padStart(2,'0'),left+23,py+5,7.9,'#fff4cf','right')
    }
  }
}

function airborne(c,a,r) {
  for (const e of r.enemies) {
    const {x,y}=e
    if (e.kind==='blackFalcon') {
      if(e.hp>0) {
        rotorcraft(c,a,e,r.time,r.frame)
      }
    } else if (e.kind==='escort') {
      c.save()
      c.translate(x,y)
      c.rotate(e.fall*.1+Math.sin(r.time*5)*.08)
      sprite(c,a,'drone',0,11,22,e.angle===1?-1:1)
      glow(c,e.flash?'#ffebb1':'#ff3731',0,1,11,8,e.flash ? .94 : .43)
      c.restore()
    }
    if (e.kind==='escort' && e.warning) {
      const power=1-e.warning/180
      c.save()
      c.setLineDash([3,4])
      line(c,'#ff9a77',.55+power*.43,x,y,128,e.aimY-24)
      c.restore()
      const end=e.aimY
      const hue=power>.68?'#ff6853':'#ffd186'
      rect(c,'#d121222b',46,end-2,165,7)
      line(c,hue,1,44,end-4,44,end+4,212,end+4,212,end-4)
      glow(c,'#ff493b',x,y,9+power*6,7+power*4,.85)
      if (e.angle) label(c,e.angle===1?'↖':'↑',x+22,y+4,11,hue,'center')
    }
  }
}

function tracers(c,r) {
  for (const s of r.shots) {
    const dx=s.vx/(s.mg?640:575),dy=s.vy/(s.mg?640:575)
    const tint=s.mg?'#ffb348':'#70f3ff'
    line(c,tint,1.85,s.x-dx*9,s.y-dy*9,s.x,s.y)
    line(c,'#fff8da',.86,s.x-dx*4,s.y-dy*4,s.x,s.y)
    glow(c,tint,s.x,s.y,6,4,.65)
  }
  incoming(c,r,false)
}

function incoming(c,r,far){
  for (const b of r.hostile) {
    if (r.frame<b.start) continue
    const behind=b.sweep && b.depth<r.ground-20
    if (far!==Boolean(behind))continue
    if (b.sweep) line(c,'#ff8339',1.9,b.x-b.dx*5,b.y-b.dy*5,b.x,b.y)
    // Start on the visible muzzle, converging to the projected path by the roof.
    const mix=b.offsetX || b.offsetY ? Math.max(0,(b.x-plateX-3)/(b.origin-plateX-3)) : 0
    const x=mix?b.x+b.offsetX*mix:b.x, y=mix?b.y+b.offsetY*mix:b.y
    glow(c,'#ff4132',x,y,10,9,.86)
    oval(c,'#f6382e',x,y,b.white?3.6:2.7,b.white?3.6:2.7)
    oval(c,b.white?'#fff':'#ffe772',x,y,1.8,1.8)
  }
}
function roadFire(c,r) {
  // The short contact shadow follows a shell already in flight. There is
  // no aim line, ground target or additional pre-fire warning.
  for(const b of r.hostile)if(b.sweep){
    oval(c,'#090e1fcc',b.x,b.depth,4.3,1.35)
    oval(c,'#ffc06399',b.x,b.depth-.45,2,1)
  }
  for(const e of r.effects)if(e.kind==='grit'){
    const u=e.age/e.life
    const x=e.x-u*29
    glow(c,'#ff9628',x,e.y,15,5,.88*(1-u))
    for(let i=0;i<5;i++){
      line(c,'#ffcd77',.85,x,e.y,x+(i-2)*u*5,e.y-27*u*(1-u)*(i%2+1))
    }
  }
}
function particles(c,a,r,offshore=false) {
  for (const e of r.effects) {
    if(e.kind==='grit' || (e.kind==='splash')!==offshore)continue
    const u=e.age/e.life
    c.save()
    c.globalAlpha=bounded((1-u)*3,0,1)
    c.translate(e.x,e.y)
    if (e.kind==='load') {
      sprite(c,a,e.item,-67*u,10-24*Math.sin(Math.PI*u),18-u*9)
    } else if (e.kind==='shell' || e.kind==='debris') {
      c.translate(-u*49,u*u*44-u*26)
      c.rotate(u*10)
      if (e.kind==='shell') rect(c,'#f8b653',0,0,2.3,1)
      else polygon(c,'#b7744f',0,0,10,2,8,6,-2,6)
    } else if (e.kind==='spark' || e.kind==='splash') {
      const water=e.kind==='splash'
      const reach=water?43:13
      glow(c,water?'#98ecff':'#ff912d',0,0,reach*.9,reach*.78,1-u)
      for (let i=0;i<9;i++) {
        const dx=Math.cos(i*4)*u*reach
        const dy=(water?-Math.abs(Math.sin(i*4)):Math.sin(i*4))*u*reach+u*u*reach*.64
        line(c,water?'#d7ffff':i%2?'#ffb932':'#fff7b2',water?2:1,dx*.63,dy*.68,dx,dy)
      }
    } else {
      const points=e.kind==='points'
      const text=points?'+'+e.amount:e.text
      const width=points?27:53
      const tint=points?color[e.by]:e.kind==='loss'?'#ff907f':'#bcffde'
      c.translate(0,-u*22)
      rect(c,'#081323d9',-width/2,-6,width,12)
      label(c,text,0,0,8,tint,'center')
    }
    c.restore()
  }
}

function sprays(c,r) {
  if (r.flight) return
  const wet=r.m>3200 && r.m<4520
  const hot=r.rush>0
  const tail=wet?74:hot?65:46
  const count=wet?44:26
  for (let i=0;i<count;i++) {
    const u=wrap(r.m*.14+i*.179,1)
    const x=128+[-61,-.6,57.4][i%3]-u*tail
    const y=r.ground-(r.foam?13:wet?10:3.4)*(1+i%3*.25)*Math.sin(u*Math.PI)
    line(c,'rgba(200,235,255,'+(.64*(1-u))+')',.72,x,y,x-3-u*6,y-u*2)
  }
  if (hot) {
    const thrust=Math.min(1,r.rush/52)
    glow(c,'#ff6130',46,r.base-13,23*thrust,6,.76)
    polygon(c,'#ffc262',48,r.base-11,48,r.base-15,46-(8+Math.cos(r.time*28)*3)*thrust,r.base-13)
  }
}

function trackDetails(c,r,lowMotion) {
  const d=r.m*roadScale
  // Passing silhouettes and pools of light give a sense of speed. They
  // stay outside the lane markings, road warnings and character faces.
  for (let i=0;i<2;i++) {
    const x=wrap(358+i*345-d*.75,720)-80
    const tunnel=r.m>1960 && r.m<3200
    if (x>560) continue
    const h=tunnel?72:64+i*16
    rect(c,'#102139',x,143-h,3,h)
    rect(c,'#ae925f',x+2,143-h,.8,h)
    rect(c,'#142239',x-2,119,7,25)
    for (let j=0;j<3;j++) rect(c,'#e9923c',x-2,120+j*7,7,3)
    line(c,'#173144',2,x+1,146-h,x+8,136-h,x+24,136-h)
    rect(c,'#ffe8ac',x+10,136-h,12,1.6)
    glow(c,tunnel?'#82efff':'#ffbd5d',x+17,137-h,21,10,.68)
    if (!lowMotion) {
      polygon(c,tunnel?'#78dfff15':'#ffdf9014',x+10,138-h,x+23,138-h,x+45,149,x-2,149)
    }
  }
  // Independent rail posts, rivets and drains in the nearest depth plane.
  const near=wrap(d*1.17,308)
  for (let x=-near;x<545;x+=308) {
    for(const pos of [x,x+123]) {
      rect(c,'#090f1e',pos,255,12,12)
      rect(c,'#495675',pos+1,255,10,3)
      rect(c,'#ffbd66',pos+3,256,6,1)
    }
    rect(c,'#18263b',x+12,259,111,4)
    rect(c,'#668192',x+12,259,111,1)
    for(let j=0;j<4;j++) {
      const a=x+176+j*15
      polygon(c,'#e1a04d',a,258,a+8,258,a+12,263,a+4,263)
    }
  }
}

function falconStatus(c,r,e) {
  const leaving=r.m>=e.m+800
  const facing=e.inRange?['J','A+W+J','W+J'][e.angle]:leaving?'撤离':e.m+120>r.m?'切入':'转向'
  const x=362,y=39
  rect(c,'#071526f5',x,y-7,143,15)
  label(c,'黑隼'+(gunships.indexOf(e.m)+1),x+4,y+.5,7.5,'#ffe0ba')
  rect(c,'#703546',x+29,y-2,54,5)
  rect(c,'#fa604d',x+29,y-2,54*e.hp/e.maxHp,5)
  rect(c,'#ffdb8b',x+29,y-2,54*e.hp/e.maxHp,1)
  label(c,e.hp,x+98,y+.5,8,'#fff8d6','right')
  const tint=e.inRange?'#ffd566':'#9bbad8'
  rect(c,tint,x+103,y-5,37,11)
  label(c,r.driver && e.inRange?'Tab':facing,x+121.5,y+.3,7.5,'#141729','center')
}
function deckStatus(c,r,view) {
  const active=r.shield>0
  const tint=active?'#ffcc56':r.shieldWait?'#b8c3dc':'#fff09d'
  drawHealth(c,r.hp,luHearts,229,3.5,70)
  const skill=active?'免伤 '+(r.shield/stepRate).toFixed(1)+'s':r.shieldWait?'冷却 '+Math.ceil(r.shieldWait/stepRate)+'s':'光盾就绪'
  label(c,'I  '+skill,265,19,7.5,tint,'center')
  if (active) rect(c,tint,232,24,66*r.shield/shieldTicks,1)
  const repairing=r.plateRepair>0
  const rim=repairing?'#ffc271':r.sheltered?'#8affdd':r.plateHp<3?'#ff856b':'#9ad2f1'
  label(c,repairing?'抢修':'挡板',320,8.6,7.5,rim,'center')
  if(repairing) {
    label(c,Math.ceil(r.plateRepair/stepRate)+'s',320,18.5,7.5,rim,'center')
    rect(c,rim,306,24,28*(1-r.plateRepair/repairTicks),1)
  } else for(let i=0;i<plateStrength;i++)rect(c,i<r.plateHp?rim:'#374159',305+i*5,16,4,4.5)
  if (!r.driver && r.hp && (r.danger || r.ducking) && !r.flight && !r.shield && !r.safeDeck) {
    const air=r.danger==='air'
    const safe=r.sheltered && !air
    const signal=air?(r.shieldWait?'避空袭':'I 开盾'):safe?'防正面':r.plateRepair?'快躲开':!r.behindPlate?'退回去':'S 蹲下'
    const x=view.x(r.luX),y=Math.max(54,view.y(r.base-101-r.luJump))
    const hue=safe?'#7fffd4':'#ff836f'
    rect(c,'#081324ed',x-18,y-6,36,12)
    rect(c,hue,x-18,y+5,36,.85)
    label(c,signal,x,y,7.6,hue,'center')
  }
}

function hud(c,a,r,view) {
  const {m,driver,totals,frame}=r
  rect(c,'#061424f5',0,0,512,28)
  rect(c,'#0c2238',0,27,512,1)
  for (const [i,key,value,tint] of [[0,'fuel',r.fuel,'#ffd25c'],[1,'engine',r.engine,'#65eeff'],[2,'plate',r.armor,'#afd7f2']]) {
    const x=4+i*44
    sprite(c,a,key,x+6.5,17,12)
    const col=value<=20?'#ff805e':tint
    rect(c,'#495364',x+1,20,37,2.4)
    rect(c,col,x+1,20,37*value/100,2.4)
    label(c,['油','机','甲'][i],x+14,10.5,6.8,col)
    label(c,Math.ceil(value),x+39,10.5,7.6,col,'right')
  }
  const [start,name]=sectors.findLast(([d])=>d<=m)
  label(c,name,140,9,8.1,'#fff3d1')
  label(c,Math.floor(m)+' / '+chaseLength+' m',140,19,7.2,'#add4ee')
  label(c,Math.round(r.speed),222,10,10.8,r.rush?'#ffe370':r.braking?'#ff8963':'#fff','right',900)
  label(c,r.rush?'加速':'km/h',222,20,6.5,r.rush?'#ffca57':'#b4cde5','right')
  deckStatus(c,r,view)
  if(r.falcon && r.falcon.hp)falconStatus(c,r,r.falcon)
  label(c,'机枪',353,8.6,7.5,'#cfd4de','center')
  label(c,r.ammo,353,19,9,r.ammo?'#ffcf6c':'#ff795c','center')
  for (const [i,p] of ['lin','lu'].entries()) {
    const x=375+i*43
    const active=p===r.pilot
    label(c,(active?'▶ ':'')+names[p],x,9,8,active?color[p]:'#a6b4cb')
    label(c,String(totals[p]).padStart(4,'0'),x,19,8.3,color[p],'left')
    if (active) rect(c,color[p],x,24,31,.9)
  }
  rect(c,'#ffca64',0,27,512*m/chaseLength,1.1)
  if (r.line) {
    const {pilot,text}=r.line
    const tx=view.x(pilot==='qin'?65:pilot==='lu'?r.luX:175)
    const y=Math.max(43,view.y(r.base-115))
    const danger=r.enemies.some(e=>e.angle && e.hp) || !driver && (r.ducking || r.danger)
    const pass=r.falcon
    if(pass && pass.hp) {
      const right=pass.x>169
      bubble(c,pilot,text,right?98:267,46,tx,view.y(r.base-53))
    } else bubble(c,pilot,text,danger?300:tx,danger?63:y,tx,view.y(r.base-53))
  } else if (m-start<92) {
    rect(c,'#071829ca',190,40,132,18)
    label(c,name,256,49,10,'#ffe4a4','center')
  }
  let hint=r.falcon && r.falcon.inRange && r.falcon.hp?'W / S 换道避扫射   ·   Tab 切陆骁还击':'W / S 换道   ·   沿坡起跳'
  if (!driver) {
    if (r.danger==='air' && !r.shield) hint='留意空袭！前挡板挡不住头顶和背后'
    else if (r.sheltered) hint='板挡低弹，蹲下躲高弹    ·    松开 S 还击'
    else if (r.ducking) hint='挡板抢修中，移动或开光盾'
    else if (r.mounted) hint='J 射击   W 向上   A+W 左上   S 蹲防   I 光盾   E 离架'
    else if (r.atCrate) hint='已装弹   ·   按 D 回到枪架旁，再按 E'
    else if (!r.ammo) hint=r.ammoReady?'A 到后平台补弹    ·    J 冲锋枪':'J 冲锋枪    ·    等待后方弹箱'
    else hint='A/D 走台   K 跳   J 射击   S 蹲防   I 光盾   E 架枪'
    if (r.atMount && !r.mounted && !r.ducking && !r.danger && r.frame-r.lastHit>54 && !r.shield) {
      const mountX=view.x(128+(gunBaseX-128)*Math.cos(r.pitch)+66*Math.sin(r.pitch))
      const x=mountX+38,y=view.y(r.base+(gunBaseX-128)*Math.sin(r.pitch)-96)
      const tint=r.ammo?'#ffdb83':'#fcb5a1'
      rect(c,'#0a1627ed',x-26,y-7,51,14)
      rect(c,tint,x-24,y-5,10,10)
      label(c,'E',x-19,y,8,'#112137','center')
      label(c,r.ammo?'架机枪':'弹链空',x+5,y,8,tint,'center')
      line(c,tint,.85,x-20,y+7,mountX+7,y+24)
    }
  }
  rect(c,'#061627f5',0,266,512,22)
  rect(c,color[r.pilot],0,266,3,22)
  label(c,driver?'林汐  ·  驾驶':r.mounted?'陆骁  ·  机枪':'陆骁  ·  冲锋枪',11,277,8.7,color[r.pilot])
  label(c,hint,driver || r.mounted?92:102,277,8,'#dce4f3')
  if (m<9490) {
    const ready=r.convoy.some(v=>!v.skid && v.unit && v.unit.kind==='carrier')
    label(c,ready?'打机芯':r.disabled===3?'追上赫岚':'破车 '+r.disabled+' / 3',396,277,8,ready?'#ffda70':'#ffcfb0','right')
    const pulse=frame%90<45 && !r.switches && m>966 && m<1120
    rect(c,pulse?'#ffe6a0':'#d6e7f3',411,270,25,13)
    label(c,'Tab',423,277,8.3,'#111f33','center')
    label(c,'切换'+(driver?'陆骁':'林汐'),441,277,8,'#fff')
  }
}

export function paintChase(c,r,a,lowMotion) {
  const t=r.time
  c.save()
  const bump=lowMotion?0:Math.max(r.shock/26,r.landing/33)
  c.translate(Math.sin(t*127)*1.2*bump,Math.cos(t*98)*1.4*bump)
  horizon(c,a,r.m/2,t)
  const ride=lowMotion?0:Math.max(0,r.lift-24)*.27
  const open=lowMotion?.15:.15*smooth(r.airView)
  const dx=296*open,dy=259*open+ride
  const scale=1-open
  c.translate(dx,dy)
  c.scale(scale,scale)
  const plane=r.falcon
  if(plane && plane.fall)rotorcraft(c,a,plane,t,r.frame)
  particles(c,a,r,true)
  roadside(c,a,r)
  trackDetails(c,r,lowMotion)
  convoy(c,a,r)
  airborne(c,a,r)
  roadFire(c,r)
  incoming(c,r,true)
  const y=r.base
  shade(c,128,r.ground,78-.82*r.lift)
  sprays(c,r)
  truck(c,a,r,128,y,t,{tilt:r.pitch,spin:r.m*roadScale/12.9})
  tracers(c,r)
  particles(c,a,r)
  c.restore()
  hud(c,a,r,{x:p=>p*scale+dx,y:p=>p*scale+dy})
}
