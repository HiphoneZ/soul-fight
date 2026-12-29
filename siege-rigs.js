import { glow, line, ramp, rect } from './render.js'
import { cannonPose, cannonLine, lineY, lockTime, spinTime, cartCooldown, machineTargets, sweepPosition, winches, clamp01, mix, ease,
  cannonHeat, nozzleFlash, reloadTime, returnTime, coverDelay, burstTime, brakePins, gunApron, apronTop, shoulder, shoulderBurst } from './siege-machines.js'

const amber='#ffbe48',red='#ff4c26',ice='#9bfffc'
function oval(c,x,y,rx,ry,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  c.fill()
}
function hub(c,x,y,r,angle){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  for(let j=0;j<5;j++){
    c.rotate(Math.PI*.4)
    rect(c,'#192538',-.8,-r,1.6,1.7)
    rect(c,'#cadbec',-.6,-r,1.2,.8)
  }
  c.restore()
}

function vapor(c,x,y,t,scale=1){
  if(t<0 || t>.83)return
  for(let j=0;j<9;j++){
    const u=clamp01(t*1.65-j*.046)
    if(!u || u===1)continue
    const r=scale*(6+u*19)
    glow(c,'#c3e6ff',x+Math.sin(3.64*j)*u*27*scale,y-u*(35+j*3),r,r*1.3,(1-u)*.8)
  }
}

// Both dashed edges enclose the actual danger band. The player can read
// the committed angle even in reduced motion, with no flashes or camera shake.
function lane(c,x,y,dy,r,locked){
  const color=locked?red:amber
  c.save()
  c.beginPath()
  c.moveTo(0,y+dy-r)
  c.lineTo(x,y-r)
  c.lineTo(x,y+r)
  c.lineTo(0,y+dy+r)
  c.fillStyle=color+'26'
  c.fill()
  c.setLineDash(locked?[13,3]:[6,5])
  for(const side of [-1,1]){
    const z=y+r*side
    line(c,'#1a1124d8',3,0,z+dy,x,z)
    line(c,color,1.7,0,z+dy,x,z)
  }
  c.setLineDash([])
  for(let i=23;i<x-15;i+=44){
    const u=y+dy*(1-i/x)
    line(c,color,1.6,i+4,u-4,i,u,i+4,u+4)
  }
  c.restore()
}
function sights(c,w){
  for(const part of machineTargets(w)){
    const {x,y,hp}=part
    glow(c,'#00ffd8',x,y,20,19,.64)
    rect(c,'#041328',x-5,y-5,10,10)
    rect(c,'#087381',x-4,y-4,8,8)
    rect(c,ice,x-3,y-1,6,2)
    rect(c,ice,x-1,y-3,2,6)
    for(const i of [-1,1])for(const j of [-1,1]){
      line(c,'#031626',3.4,x+i*4,y+j*8,x+i*8,y+j*8,x+i*8,y+j*4)
      line(c,ice,1.6,x+i*4,y+j*8,x+i*8,y+j*8,x+i*8,y+j*4)
    }
    for(let j=0;j<hp;j++)rect(c,ice,x-4+j*5,y+8,3,2)
  }
}

function shell(c,a,x,y,angle,length=54){
  c.save()
  c.translate(x,y)
  c.rotate(angle-Math.PI/2)
  c.drawImage(a.shell,-length*.21,-length/2,length*.42,length)
  c.restore()
}

// Project the two perpendicular faces of the truck in the same local
// coordinate system. The front axle, trunnion and bore all turn about one
// pivot. At zero yaw the entire side has zero projected width.
function turnTruck(c,w,a){
  const m=w.machine,back=!w.intro
  const age=back?w.t-m.departed:w.t
  const push=back?1-ease((age-.69)/.66):ease((age-.86)/.66)
  const yaw=(back?1-ease(age/.78):ease((age-1.52)/1.24))*Math.PI/2
  const s=Math.sin(yaw),f=Math.cos(yaw)
  const scale=.43+.57*push
  const x=465+((back?m.from:373)-465)*s
  const lift=(211-(back?m.pivot:211))*s+10*f
  const height=211-lift
  const foot=248-(1-push)*26
  c.save()
  if(back)c.globalAlpha*=clamp01(push*2.8)
  if(!s){
    c.beginPath()
    c.rect(422,129,86,119)
    c.clip()
  }
  c.translate(x,foot)
  c.scale(scale,scale)
  c.translate(0,-248)
  // Axles sit behind the bumper. Both end treads and the near-side
  // hubs are projected from the same axle centers.
  const front=-83*s,rw=36*f
  oval(c,0,246,89*s+rw,4,'#051529bf')
  for(const axle of [53,0,-53]){
    for(const side of [-1,1]){
      if(axle!==-53 && side===-1)continue
      const axleX=axle*s+side*26*f
      const edge=axleX-9*f
      const width=18*f
      rect(c,'#0a111e',edge,222,width,25)
      oval(c,edge,234.5,12*s,12.5,'#0a111e')
      if(side<0){
        oval(c,edge+width,234.5,12*s,12.5,'#0a0f18')
        oval(c,edge+width,234.5,9*s,9,'#223044')
        oval(c,edge+width,234.5,6*s,6,'#0b1624')
      }
      if(f>.001)c.drawImage(a.bumper,side<0?8:224,89,72,78,edge-12*s,227,width,21)
    }
  }
  rect(c,'#101a29',front-rw,219,166*s+rw+24*f,11)
  if(s>.001){
    // At an oblique angle the bumper occludes the near corner of the
    // chassis. Both faces meet at the tread, without a second wheel row.
    const near=35*f,rise=5*f
    c.save()
    c.globalAlpha*=ease(s/.36)
    c.drawImage(a.base,-89*s+near,201+rise,178*s,47-rise)
    for(const offset of [-53,0,53])if(s>.55)hub(c,offset*s+near,234,6*s,x/13)
    c.restore()
  }
  if(f>.001)c.drawImage(a.bumper,0,0,304,103,front-rw,206,2*rw,26)
  for(const side of [-1,1]){
    const dx=side*(25*s+15*f)
    line(c,'#172337',10,dx,222,dx,height)
    line(c,'#a0b8cc',5,dx,221,dx,height)
    line(c,'#eb9c29',4,dx+1,222,dx+1,216)
  }
  c.translate(0,height)
  if(back)c.rotate(m.angle*s)
  const block=-31*s,hw=32*f
  // The pressure tanks form one rounded crown. Anchor them to the axis
  // instead of displaying a second pair on the end plate as it turns.
  const corner=block+22*f
  const span=82*s+54*f
  rect(c,'#0b1222',block-28*f,-16,span-6,27)
  c.drawImage(a.tube,130*4,0,82*4,17*4,block-hw,-31,span,17)
  if(s>.001)c.drawImage(a.tube,130*4,16*4,82*4,31*4,corner,-15,82*s,31)
  if(f>.001)c.drawImage(a.receiver,0,42,256,94,block-hw,-16,2*hw,31)
  if(m.blown){
    oval(c,block-1,-2,9+f*20,15,'#151c25')
    glow(c,amber,block-5,-2,17,17,.48)
    c.restore()
    return
  }
  // Project adjacent strips of the continuous cylinder. The near lip
  // obscures the forward end while the rear stays in its socket.
  const close=back?.26:1
  const tubeY=-1-f*9
  if(s>.001){
    for(let d=26;d<154;d+=4){
      const z=1+close*1.11*f*f*((d+2)/154)**2
      const y=tubeY*(d+2)/154
      c.drawImage(a.tube,(157-d)*4,0,16,47*4,-(d+4)*s,y-29*z,4*s+.42,47*z)
    }
  }
  const r=17*(1+close*1.11*f*f)
  const rx=r*Math.hypot(f,.35*s)
  if(s>.001)c.drawImage(a.tube,0,0,28,47*4,-161*s,tubeY-29*r/17,7*s,47*r/17)
  c.globalAlpha*=clamp01(f*8)
  c.drawImage(a.bore,-154*s-rx,tubeY-r,2*rx,2*r)
  c.restore()
}

// A solid hinged apron extends from the front axle. The two brake rods
// connect the fasteners above the skirt to the calipers below the tube.
function gunPlate(c,w){
  const m=w.machine,x=m.x,top=apronTop
  const u=w.intro?ease((w.t-2.76)/.61):1
  if(m.blown || !u)return
  const edge=gunApron(x)
  for(const [i,at] of brakePins.entries()){
    const bx=x+at
    line(c,'#141b24',5,bx,192,bx,214,x-51+i*54,234)
    line(c,m.brakes[i]?'#d79a49':'#536279',2,bx,192,bx,214,x-51+i*54,234)
    rect(c,'#081829',bx-6,186,12,13)
    rect(c,m.brakes[i]?'#92aab9':'#462412',bx-4,188,8,9)
    rect(c,m.iced===i?ice:m.brakes[i]?'#2e3844':'#100f12',bx-2,190,4,5)
  }
  c.save()
  c.translate(edge,248)
  c.scale(1,u)
  const y=top-248
  line(c,'#0b1527',7,0,-12,19,-23,31,-23)
  line(c,'#abb9b7',3,0,-12,19,-23,31,-23)
  rect(c,'#0c1423',-7,y,15,-y)
  rect(c,'#68849a',-6,y+1,12,-y-3)
  rect(c,'#293847',-3,y+2,8,-y-5)
  rect(c,'#d4f7ff',-6,y+2,1,-y-6)
  rect(c,'#0f1721',-7,y+9,15,28)
  for(let j=0;j<4;j++)line(c,amber,3,-5,y+14+6*j,6,y+11+6*j)
  hub(c,0,y+5,3,0)
  hub(c,0,-7,3,0)
  c.restore()
}

function shoulderGuns(c,w,reduced){
  const m=w.machine,t=w.t-m.at
  const ready=shoulderBurst[m.mode]
  const warning=ready && !m.belt && t>.04
  for(const i of [0,1]){
    const {x,y}=shoulder(m,i)
    const flare=clamp01(1-(w.t-m.portAt)/.068)
    const end=x-18+3*flare
    rect(c,'#081725',x-10,y-6,18,13)
    rect(c,'#526175',x-9,y-5,16,11)
    rect(c,'#d89a34',x-6,y-7,14,2)
    rect(c,'#ffde78',x-6,y-7,11,1)
    rect(c,'#303d4a',x+8,y-5,3,10)
    for(const d of [-3,2]){
      rect(c,'#0e1c2c',end,y+d-2,19,5)
      rect(c,'#9eaaba',end+1,y+d-1,15,1.4)
      rect(c,'#80381f',end+4,y+d+1,6,1)
      rect(c,'#b47631',end+1,y+d-2,2,4)
      rect(c,'#a7a5a3',end+6,y+d-2,1,4)
    }
    hub(c,x,y,5,w.t*.6)
    if(warning){
      glow(c,amber,end,y,15,12,reduced?.48:.7+Math.sin(t*18)*.25)
      rect(c,'#ffea95',end-1,y-4,2,8)
    }
    if(flare>0)glow(c,'#ff962f',end-3,y,22,11,flare*(reduced?.3:1))
  }
}

function hotTube(c,w,reduced){
  const m=w.machine,h=cannonHeat(m)
  if(!h)return
  c.save()
  c.globalAlpha*=h
  const luminous=reduced?.42:.64+.12*Math.sin(w.t*15)
  glow(c,'#fd3110',-96,0,159,48,h*luminous)
  for(let j=0;j<7;j++){
    const x=-154+j*16.4
    const y=12+(j%3)*.9
    line(c,'#ff3307',2.5,x,-y,x+11,-y,x+13,-y+2)
    line(c,'#ffa331',1.3,x,-y,x+11,-y)
    line(c,'#ff550e',2,x,y,x+11,y)
    rect(c,'#ff714455',x,-y+3,12,2*y-5)
    if(h>.72){
      line(c,'#ffeb94',1.4,x-1,-y+2,x+2,0,x-1,y-2)
      const age=(w.t*1.62+.133*j)%1
      const sx=x+6*Math.sin(j*6+age*4),sy=-y-age*29
      rect(c,age<.5?'#fffeb6':'#ff9440',sx,sy,1.4,2)
    }
  }
  glow(c,'#ff571a',-158,0,26,42,luminous)
  c.restore()
}

// Both auxiliary muzzles are fixed to the recoil slide.
function coaxials(c,w,reduced){
  const m=w.machine
  for(const s of [-1,1]){
    const y=s*11
    rect(c,'#0d1c27',-144,y-3,40,6)
    rect(c,'#8294a3',-142,y-2,37,2)
    rect(c,'#e4c07d',-130,y+1,13,1)
    for(const x of [-146,-136,-114]){
      rect(c,'#152334',x,y-4,6,8)
      rect(c,'#64768a',x+1,y-3,4,6)
      rect(c,'#bfc6c9',x+1,y-3,3,1)
      rect(c,'#cb6a26',x+1,y+1,3,1)
    }
    rect(c,'#ffb752',-145,y-2,1.4,4)
    if((m.mode==='push' || m.mode==='douse') && w.t-m.at<coverDelay)
      glow(c,amber,-145,y,18,11,reduced ? .52 : .78)
    if(nozzleFlash(m,w.t))glow(c,'#ff9d34',-145,y,21,9,reduced?.28:.91)
  }
}

function shattered(c,w,a,reduced){
  const m=w.machine,age=w.t-m.burstAt,t=clamp01(age/burstTime)
  // Rigid pieces shear apart at the sleeve and tumble under gravity.
  for(const [j,x] of [-161,-117,-77].entries()){
    const width=[44,40,41][j],v=Math.max(0,age-j*.035)
    const dy=(j===2?-205:-126-j*39)*v+302*v*v
    const y0=m.pivot+(x+width/2)*Math.sin(m.angle)
    let y=y0+dy
    if(y>232)y=232-13*Math.abs(Math.sin((y-232)/41))*Math.max(0,1-t)
    const px=m.x+x+width/2-v*(141-j*29)
    c.save()
    c.globalAlpha*=1-ease((t-.74)/.26)
    c.translate(px,y)
    c.rotate(m.angle+(j%2?-1:1)*v*(4.2+j))
    c.drawImage(a.tube,(161+x)*4,0,width*4,47*4,-width/2,-31,width,47)
    line(c,'#ff8034',3,width/2,-12,width/2-4,2,width/2,11)
    c.restore()
  }
  const flash=1-ease(t/.6)
  const x=m.x-69,y=m.pivot-10
  if(flash){
    glow(c,'#f24012',x,y,225,165,flash*(reduced?.36:.94))
    glow(c,'#ffe286',x,y,120,94,flash*(reduced?.31:1))
    for(let j=0;j<(reduced?10:32);j++){
      const a=j*2.4,v=18+109*ease(t/.65)*(j%5+7)/10
      const dx=Math.cos(a)*v,dy=Math.sin(a)*v*.78
      line(c,j%2?'#ff9d32':'#fffcc1',flash*3,x+dx*.74,y+dy*.74,x+dx,y+dy)
    }
  }
  for(let j=0;j<5;j++)vapor(c,x-38+j*16,y,age-j*.054,1.48)
  glow(c,amber,m.x-31,y+8,38,37,.63)
}

function cannon(c,w,a,reduced){
  const m=w.machine,x=m.x,y=m.pivot
  const t=w.t-m.at,age=w.t-m.fired
  if(m.mode==='gone')return
  if(w.intro && w.t<2.76 || m.mode==='depart')return turnTruck(c,w,a)
  if(!w.intro && (m.mode==='track'||m.mode==='lock')){
    const ray=cannonLine(w)
    lane(c,ray.x,ray.y,lineY(ray,0)-ray.y,ray.radius,m.mode==='lock')
  }
  if((m.mode==='push'||m.mode==='douse') && t<coverDelay){
    const ray=cannonLine(w)
    lane(c,ray.x,211,0,18,false)
  }
  if(!w.intro && m.number){
    for(const i of [-54,-48,46,52]){
      line(c,'#22455e',2,373+i,247,x+i,247)
      line(c,'#f0fbff',1,373+i,246,x+i,246)
    }
  }
  oval(c,x,246,94,4,'#072032bb')
  // Sliding cradle and two hydraulic rams hinge at the trunnion.
  for(const i of [-1,1]){
    line(c,'#091322',13,x+i*36,224,x+i*19,y)
    line(c,'#738495',9,x+i*36,224,x+i*19,y)
    line(c,'#e8fafb',2,x+i*36-2,224,x+i*19-2,y)
    line(c,'#ca5e0c',11,x+i*35,224,x+i*28,(y+226)/2)
    line(c,amber,3,x+i*35+1,224,x+i*28+1,(y+226)/2)
  }
  c.drawImage(a.base,x-89,201,178,47)
  for(const offset of [-53,0,53])hub(c,x+offset,234,6,x/13)
  if(m.mode==='push'){
    // The cable runs taut while the team hauls the carriage away from the wall.
    const tow=ease(t/.34)-ease((t-returnTime+.4)/.4)
    line(c,'#101a22',4,x-104,236,x-65,237,x+62,226)
    line(c,'#d4b778',1.4,x-104,236,x-65,237,x+62,226)
    const end=Math.min(485,x+68+38*tow)
    line(c,'#09131f',5,x+55,225,end,225,end,216)
    line(c,'#aebfc1',2,x+55,225,end,225,end,216)
    for(const wheel of [-53,0,53])vapor(c,x+wheel,246,(t-.21)*.61,.63)
  }
  const charge=m.mode==='lock' ? clamp01(t/lockTime(m)) : 0
  c.save()
  c.translate(x,y)
  c.rotate(m.angle)
  c.translate(m.kick,0)
  if(m.blown)c.drawImage(a.tube,125*4,0,87*4,47*4,-36,-31,87,47)
  else{
    c.drawImage(a.tube,-161,-31,212,47)
    hotTube(c,w,reduced)
    coaxials(c,w,reduced)
  }
  hub(c,0,0,9,m.angle*17)
  if(charge>0){
    for(let i=0;i<3;i++){
      const on=charge>(i+.3)/3
      const px=-129+20*i
      line(c,'#311e22',4,px,-13,px+3,-6,px+3,7,px,11)
      line(c,on?'#fff896':'#974023',2,px,-13,px+3,-6,px+3,7,px,11)
      if(on)glow(c,red,px,0,17,25,.82)
    }
    glow(c,'#ff440f',-155,-1,10+24*charge,22+28*charge,.83)
    oval(c,-154,-2,3+charge*2,11,charge<.76?red:'#fff8cb')
  }
  c.restore()
  if(m.blown){
    shattered(c,w,a,reduced)
    return
  }
  gunPlate(c,w)
  if(m.mode==='douse'){
    const up=ease(t/.44)-ease((t-1.59)/.49)
    c.save()
    c.translate(0,246*(1-up));c.scale(1,up)
    for(let i=0;i<2;i++){
      const at=x-27+i*24
      line(c,'#10243a',5,at,246,at,174)
      line(c,'#93a4ba',2,at,246,at,174)
    }
    for(let i=0;i<7;i++)rect(c,'#839ca8',x-28,179+i*10,26,2)
    c.restore()
    if(m.splashed){
      for(let i=0;i<4;i++)vapor(c,x-104+i*9,195,t-.98-i*.13,1.05)
    }
  }
  // A shell is rolled, lifted and turned into the open breech, on the
  // opposite side of the pivot to the projectile emerging at the muzzle.
  const feed=w.intro?(w.t-2.76)/1.01:m.mode==='load' && m.number?t/(reloadTime(m)*.85):-1
  if(feed>=0 && feed<1){
    const u=clamp01(feed)
    const sx=mix(538,Math.min(477,x+80),u*2)-ease((u-.69)/.31)*35
    const sy=mix(218,y,(u-.42)/.57)-24*Math.sin(Math.PI*u)
    shell(c,a,sx,sy,mix(Math.PI/2,m.angle,(u-.15)/.6),59)
  }
  if(m.shell){
    const b=m.shell,py=lineY(b,b.x)
    glow(c,'#ff4514',b.x+13,py,81,b.radius*1.6,.91)
    for(let i=0;i<14;i++){
      const dy=Math.sin(7.7*i+age*16)*b.radius*.86
      const right=b.x+41+i*2
      line(c,i%2?'#ffb32b':'#ffffbf',2,b.x+8,py+dy,right,lineY(b,right)+dy*.9)
    }
    shell(c,a,b.x,py,Math.atan(b.slope),66)
  }
  if(age<1.05){
    const nose=cannonPose(m)
    if(age<.29){
      glow(c,'#ffb330',nose.x-6,nose.y,91,78,(1-age/.29)*(reduced?.19:.98))
      glow(c,'#fff8df',nose.x,nose.y,65,42,(1-age/.29)*(reduced?.19:.92))
    }
    vapor(c,nose.x,nose.y,age-.1,1.7)
    vapor(c,x+21,y-11,age,.78)
    for(let j=0;j<64;j++){
      const u=clamp01(age*1.21-(j%5)*.06)
      rect(c,'#e6faffc9',(j*137.3)%512+u*9,32+235*u*u,1+j%5,1+j%3)
    }
    if(m.number===2){
      c.save()
      c.translate(470-age*95,226+103*age*age-130*age)
      c.rotate(age*13)
      rect(c,'#6b2f15',-6,-3,12,6)
      rect(c,'#ffd178',-5,-3,10,3)
      c.restore()
    }
  }
}

function cart(c,w,a){
  const m=w.machine,x=m.x,y=m.y,t=w.t-m.at
  const active=m.mode==='fire'
  const up=m.mode==='raise'
  const heat=m.mode==='vent'
  const aimed=m.mode==='spin'||up
  const flash=w.t-m.flash<.065
  if(!w.intro && aimed)lane(c,x-57,up?m.aim:226,0,7,false)
  if(active)rect(c,'#eb411129',0,y-4,x-56,8)
  oval(c,x,246,42,3,'#081829ad')
  const delta=Math.max(0,206-y)
  const joints=1+Math.floor(delta/29)
  for(let i=0;i<joints;i++){
    const bottom=225-(delta+14)*i/joints,top=225-(delta+14)*(i+1)/joints
    for(const s of [-1,1]){
      line(c,'#0b1321',8,x-16*s,bottom,x+16*s,top)
      line(c,s===1?'#8296aa':'#dd8019',5,x-16*s,bottom,x+16*s,top)
      line(c,'#e1f7ff',1,x-16*s,bottom-2,x+16*s,top-2)
    }
    oval(c,x,(top+bottom)/2,3.3,3.3,'#222e48')
    oval(c,x,(top+bottom)/2,1.7,1.7,amber)
  }
  c.drawImage(a.cart,x-33,208,70,40)
  c.save()
  c.translate(x,y)
  if(w.intro)c.rotate(.27*Math.sin(Math.PI*clamp01((w.t-.57)/.84)))
  c.drawImage(a.gun,flash?-57:-60,-23,86,36)
  for(let i=0;i<6;i++){
    const phi=i*Math.PI/3+m.angle
    const px=-55+Math.cos(phi)*2.4,py=-4+Math.sin(phi)*6
    const on=!w.intro && (active || m.mode==='spin' && i*spinTime(m)<t*6)
    oval(c,px,py,1.8,2.6,'#030c14')
    if(on)oval(c,px,py,1.2,1.9,flash?'#fff8bd':red)
  }
  if(flash){
    glow(c,'#ff7414',-60,-3,32,21,.83)
    line(c,'#fffec7',3,-74,-1,-55,0)
  }
  if(m.mode==='off')vapor(c,6,-12,t*.83/cartCooldown)
  if(heat || m.mode==='jam'){
    for(let i=0;i<5;i++){
      const hot=heat && !m.stalled
      const v=-13+i*5
      line(c,'#1a2432',3,v,-8,v+3,-21)
      line(c,hot?'#ff8132':m.ice?ice:'#638291',2,v,-9,v+3,-21)
    }
    if(heat)vapor(c,6,-12,t*.6)
    glow(c,m.ice?'#6cffff':'#ff6c24',8,-13,26,22,.51)
  }
  c.restore()
  for(const [j,r] of m.casings.entries()){
    const u=clamp01((w.t-r.at)/.49)
    const sy=r.y+(245-r.y)*u-u*(1-u)*137-j%4
    const sx=r.x+u*(21+j%7*3)
    line(c,'#603710',3,sx-2,sy,sx+2,sy+Math.sin(u*11+j)*2)
    line(c,'#ffdc71',1.6,sx-2,sy,sx+2,sy+Math.sin(u*11+j)*2)
  }
  if(w.exitAt){
    const u=clamp01((w.t-w.exitAt)/.65)
    const sx=x+18+u*22
    line(c,'#ffe581',2,sx,203+u*u*41,sx+5,203+u*u*41+Math.sin(u*14)*3)
  }
}

// A fixed length shoulder link, a telescoping ram and a rotating gauntlet.
// The last joint is positioned from the striking face, keeping the drawing
// and the swept hit region coincident at every extension.
function arm(c,a,sx,sy,x,y,angle,side,lights){
  const ux=Math.sin(angle),uy=-Math.cos(angle)
  const wristX=x+ux*46,wristY=y+uy*46
  const length=Math.hypot(wristX-sx,wristY-sy)
  const heading=Math.atan2(wristY-sy,wristX-sx)
  const theta=heading+side*Math.acos(Math.min(1,length/99))
  const ex=sx+47*Math.cos(theta),ey=sy+47*Math.sin(theta)
  line(c,'#0b1423',16,ex,ey,wristX,wristY)
  line(c,'#586878',12,ex,ey,wristX,wristY)
  line(c,'#c8ddee',6,ex,ey-2,wristX,wristY-2)
  line(c,'#ffffff',1.4,ex,ey-3,wristX,wristY-3)
  for(let i=42;i<length-84;i+=35){
    const v=i/Math.hypot(wristX-ex,wristY-ey)
    const u=ex+(wristX-ex)*v,z=ey+(wristY-ey)*v
    line(c,'#101626',5,u-2,z-7,u+2,z+7)
    line(c,'#f8a423',3,u-2,z-7,u+2,z+7)
  }
  c.save()
  c.translate(sx,sy)
  c.rotate(theta-Math.PI/2)
  c.drawImage(a.link,-20,-10,32,67)
  c.restore()
  if(lights){
    for(let i=0;i<3;i++){
      const px=ex-8+8*i
      rect(c,'#080f1d',px-3,ey-6,7,10)
      if(i<lights){
        rect(c,amber,px-2,ey-5,5,8)
        glow(c,red,px,ey,10,14,.8)
      }
    }
  }
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.drawImage(a.fist,-17.5,-55,35,56)
  c.restore()
}

function hook(c,a,x,y){
  for(const i of [-1,1]){
    line(c,'#091423',3.5,x+i*6,0,x+i*6,y+9)
    line(c,'#bedbef',1,x+i*6,0,x+i*6,y+10)
  }
  c.drawImage(a.hook,x-12,y,24,44)
}

function hoist(c,w,a){
  const m=w.machine,t=w.t
  const fall=ease((t-.32)/1.12)
  const yank=ease((t-1.52)/.42)
  const sit=ease((t-2.02)/.26)
  const bounce=Math.sin(Math.PI*clamp01((t-2.28)/.38))
  const top=mix(-138,92,fall)-yank*54+sit*63+bounce*14
  const boots=mix(-93,248,fall)-yank*38+sit*38
  const x=m.x+Math.sin(t*5)*(1-sit)*9
  hook(c,a,x,top-39)
  c.drawImage(a.legs,x-54,boots-79,109,80)
  c.drawImage(a.body,x-52,top,104,93)
  for(const s of [-1,1])arm(c,a,x+s*43,top+53,x+s*68,top+120,0,-s,0)
  if(t<1.26){
    const y=mix(32,78,t/.56)
    hook(c,a,264,y-46)
    c.save()
    c.translate(265,y+3)
    c.rotate(Math.sin(5*t)*.11)
    rect(c,'#1b1820',-30,-9,60,17)
    rect(c,'#ffcd5b',-29,-8,58,15)
    c.font='bold 11px "Microsoft YaHei",sans-serif'
    c.textAlign='center'
    c.fillStyle='#281a16'
    c.fillText('轻拿轻放',0,4)
    c.restore()
  }
  if(t>2.28)for(const side of [-1,1]){
    const u=clamp01((t-2.28)/.5)
    glow(c,'#c4f6ff',x+side*u*110,232,88,42,(1-u)*.91)
  }
}

function mech(c,w,a,reduced){
  const m=w.machine,t=w.t-m.at,x=m.x
  if(w.intro){hoist(c,w,a);return}
  const out=m.mode==='eject'||m.mode==='wreck'
  const collapse=out?ease((w.t-m.ejected)/.8):0
  const stuck=m.mode==='stuck'
  const drop=m.mode==='drop'
  const aim=m.mode==='aim'
  const sweep=m.mode==='sweep'
  const lift=m.mode==='lift'
  const home=m.mode==='recover'
  const crouch=collapse*43+Math.sin(w.t*3)*1.5+(stuck?8:0)
  const sy=101+crouch
  const jerk=m.turned?Math.sin(Math.PI*clamp01((w.t-m.turnAt)/.5))*11:0
  const idleX=x-62,restY=211
  let ax=idleX,ay=restY,bx=x+59,by=212,angle=0
  if(aim||drop||stuck||lift){
    const u=aim?ease(t/.78):lift?1-ease(t/.87):1
    ax=mix(idleX,m.mark,u)
    ay=stuck||lift?mix(restY,248,u):drop?mix(128,248,(t/.35)**2):mix(restY,128,u)
    if(aim||drop){
      const color=aim?amber:red
      const r=aim?mix(46,23,t/.8):23
      c.beginPath()
      c.moveTo(x-7,sy+31)
      c.lineTo(m.mark-r,248)
      c.lineTo(m.mark+r,248)
      c.fillStyle=color+'40'
      c.fill()
      oval(c,m.mark,245,r,5,color)
      oval(c,m.mark,245,r-3,3,aim?'#291d31':'#ffb438')
      line(c,color,2,m.mark,220,m.mark,248)
    }
    if(stuck && t<.5){
      for(const s of [-1,1]){
        const edge=m.mark+s*175*t
        for(let j=0;j<5;j++){
          const px=edge-j*3*s
          line(c,'#79e3ff',4,px,247,px+4*s,231+j*3)
          line(c,'#f5fffe',1.6,px+1,247,px+4*s,231+j*3)
        }
        glow(c,'#6eccff',edge,241,33,18,.66)
      }
    }
  }
  if(sweep||home){
    const u=sweep?ease(t/.63):1-ease(t/.56)
    bx=mix(bx,sweep?sweepPosition(m,t):33,u)
    by=mix(by,m.y,u)
    angle=u*Math.PI/2
    if(sweep && t<.79)lane(c,x+13,by,0,16,t>.55)
  }
  if(out)c.globalAlpha*=1-collapse*.55
  for(let i=0;i<2;i++){
    const wx=winches[i]
    if(m.boxes[i]){
      line(c,'#0d1727',3,wx,0,wx,119,x+(i?31:-31),sy+7)
      line(c,'#7794a7',1,wx-1,0,wx-1,119,x+(i?31:-31),sy+6)
      c.drawImage(a.drum,wx-15,152,30,24)
    }else{
      const twist=Math.sin(w.t*3+i*7)
      line(c,'#1c2a42',2,wx,0,wx+twist*5,82,wx+twist*18,106)
    }
  }
  if(!out)hook(c,a,x,mix(62,-49,w.t/.59))
  oval(c,x,246,78,4,'#092137aa')
  c.drawImage(a.legs,x-54,168+collapse*20,109,81-collapse*20)
  c.save()
  c.translate(x+jerk,sy+88)
  c.rotate(-collapse*.44)
  c.drawImage(a.body,-52,-88,104,93)
  if(!out)glow(c,red,-5,-58,27,11,aim?.92:.35)
  else{
    oval(c,-6,-57,16,12,'#111a28')
    vapor(c,-10,-58,w.t-m.ejected,1.3)
  }
  c.restore()
  if(!out){
    shoulderGuns(c,w,reduced)
    arm(c,a,x-43,sy+54,ax,ay,0,1,0)
    arm(c,a,x+43,sy+54,bx,by,angle,-1,sweep?Math.min(3,1+Math.floor(t/.27)):0)
    if(stuck && m.extended)glow(c,'#6deeff',ax,226,29,48,.78)
  }
}

// Keep the player readable in front of the rigs. The gun apron and the
// exposed fasteners are also physical; restore alpha before the sights.
export function drawRigs(c,g,w,a,reduced){
  if(!w.machine)return
  const {p}=g
  const m=w.machine
  const span=w.number===4?164:w.number===3?82:63
  const under=p.x-w.left>m.x-span && p.x-w.left<m.x+76 && p.y>136
  c.save()
  if(under && !w.intro && m.mode!=='depart')c.globalAlpha*=.62
  if(w.number===2)cart(c,w,a)
  if(w.number===3)mech(c,w,a,reduced)
  if(w.number===4 && (!w.intro || w.t>.89))cannon(c,w,a,reduced)
  c.restore()
  if(g.watch.phase==='fight')sights(c,w)
}
