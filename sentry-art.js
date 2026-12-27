import { pieces, mountPart, oval, joint, piston, beacon, limit, smooth } from './machine-parts.js'
import { glow, rect, line, ramp } from './render.js'
import { floor } from './sectors.js'
import { mount, railY } from './sentry-duels.js'

export function buildGuard({bulwark,pistons}) {
  return {...pieces(bulwark,{
    ready:[61,5,486,601,231,591],brace:[645,79,575,523,275,515],
    shield:[75,635,386,611,248,325],barrel:[507,805,722,271,656,121]
  }),...pieces(pistons,{
    chest:[43,32,598,572,294,502],thigh:[788,54,280,549,150,78],
    leg:[195,648,244,566,137,89],foot:[670,780,510,387,394,138]
  })}
}

export function buildWarden({winch}){
  return pieces(winch,{
    hot:[17,0,600,618],frozen:[641,0,602,629],
    arm:[128,637,290,617,197,78],cart:[621,796,622,302]
  })
}

// Stance phase locks a foot to the ground. Lift the other foot and solve
// the hinged knee toward the toes. The two bar lengths are fixed.
function stride(c,s,near,d,walk,hip,hit){
  const u=(d/62+(near?.5:0))%1
  const shift=(u<.5?u*62-15.5:15.5-31*smooth(2*u-1))*walk
  const lift=u>.5?Math.sin((u-.5)*Math.PI*2)*9*walk:0
  const x0=near?7:-9,y0=hip
  const x1=(near?12:-13)+shift,y1=-8-lift
  const dx=x1-x0,dy=y1-y0,dist=Math.hypot(dx,dy)
  const out=Math.sqrt(Math.max(0,17*17-dist*dist*.25))
  const kx=x0+dx*.5-dy*out/dist,ky=y0+dy*.5+dx*out/dist
  mountPart(c,s.thigh,x0,y0,11.3,Math.atan2(x0-kx,ky-y0)-.03,hit)
  mountPart(c,s.leg,kx,ky,9.8,Math.atan2(kx-x1,y1-ky)-.13,hit)
  joint(c,kx,ky,3.5)
  mountPart(c,s.foot,x1,y1,17.2,-lift*.021,hit)
}

function shield(c,s,u,drive,hit){
  const x=-28+u*69-drive*6,y=-31+u*5
  piston(c,-7,-35,x,y,6)
  joint(c,x,y,5)
  mountPart(c,s.shield,x,y,36-u*9,-.08-.50*u-drive*.19,hit)
  if(u<.49){
    c.save()
    c.translate(x,y)
    c.rotate(-.08-.50*u-drive*.19)
    line(c,'#154e8d',2.9,10,-20,8,8)
    line(c,'#67fbff',1.3,10,-20,8,8)
    glow(c,'#26f4ff',9,-4,10,27,.76)
    c.restore()
  }
}

function shoulder(c,s,e,angle,n,hit,ruin){
  const flash=e.flash>0?e.flash/.13:0
  const x=-mount.x,y=-mount.y
  const recoil=flash*6
  c.save()
  c.translate(x,y)
  c.rotate(-angle)
  mountPart(c,s.barrel,recoil,0,54.6,0,hit)
  joint(c,0,0,3.7)
  const tip=recoil-mount.barrel
  if(e.aimMark && !ruin){
    const warm=limit(1-(e.aimMark.due-n)/.41)
    beacon(c,tip,0,2.2+warm*1.4,'#ff7323',warm)
    if(warm>.33){
      c.setLineDash([5,5])
      line(c,'#5d2531af',2.2,tip,0,-590,0)
      line(c,'#ffd47cce',.85,tip,0,-590,0)
      c.setLineDash([])
    }
  }
  if(flash>0 && !ruin){
    glow(c,'#ff8d1b',tip-4,0,23,15,flash)
    line(c,'#ffefab',2.6,tip,0,tip-15*flash,0)
    for(const side of [-1,1])line(c,'#ffc662',1.25,tip,0,tip-6*flash,5*side*flash)
  }
  c.restore()
}

function drawGuard(c,e,t,s,age){
  const n=e.cycle
  const active=e.hp>0
  const u=smooth((n-1.85)/.32)*smooth((4.77-n)/.26)
  const drive=e.rush && !e.rush.stopped?smooth((n-1.12)/.33):0
  const hit=active && e.hit>.027
  const walk=e.stepping?1:0,dist=e.travel||0
  const rest=!active?smooth(age/.38):0
  const hip=-34+Math.sin(dist*Math.PI/15.5)*walk*1.3+drive*3
  const angle=e.gunAngle||0
  c.save()
  c.translate(e.x,floor)
  c.scale(-e.face,1)
  oval(c,0,1,40,4,'#130d1f96')
  if(e.rush && n<1.48 && active){
    const length=(e.rush.to-e.x)*e.face+34
    const offset=limit((n-.82)/.66)
    for(let i=24;i<length;i+=12){
      const x=-i-6*offset
      line(c,'#381820',3.4,x,-9,x-4,-5,x,-1)
      line(c,'#ffbb54',1.6,x,-9,x-4,-5,x,-1)
    }
    glow(c,'#ff8125',-length,0,20,6,.91)
  }
  if(u>=.54 && active)shield(c,s,u,drive,hit)
  if(u>.71 || !active)mountPart(c,s.brace,2,0,74,-.075*rest,hit)
  else if(walk || drive){
    stride(c,s,false,dist,walk,hip,hit)
    stride(c,s,true,dist,walk,hip,hit)
    mountPart(c,s.chest,-2-drive*3,hip,46,-drive*.14,hit)
  }else mountPart(c,s.ready,0,0,59,0,hit)
  shoulder(c,s,e,angle+rest*.58,n,hit,!active)
  if(u<.54 || !active)shield(c,s,active?u:0,drive,hit)
  if(e.open && active){
    const x=-2,y=-38
    glow(c,'#ffa31f',x,y,18,18,.78)
    c.beginPath()
    c.arc(x,y,7+Math.sin(t*12)*.66,0,Math.PI*2)
    c.strokeStyle='#fff18b'
    c.lineWidth=.95
    c.stroke()
  }
  c.restore()
}

export function drawLintel(c,r){
  const y=railY
  rect(c,'#0b1327',r.x0,y-10,r.width,16)
  rect(c,ramp(c,0,y-8,0,y+3,'#aebdca','#454358','#181d36','#777288'),r.x0,y-9,r.width,12)
  for(let x=r.x0;x<r.x1;x+=32) {
    rect(c,'#17182b',x,y-9,2,12)
    rect(c,'#1b1f39',x+2,y-7,23,6)
    line(c,'#db963b',1.6,x+4,y-1,x+7,y-7)
    line(c,'#db963b',1.6,x+9,y-1,x+12,y-7)
    rect(c,'#e4f2f8',x+27,y-6,1,1)
  }
  line(c,'#dcf7fb',.8,r.x0,y+3,r.x1,y+3)
  line(c,'#182036',2.5,r.x0,y+6,r.x1,y+6)
}

function steelCable(c,x,y1,y2){
  line(c,'#0b0c20',3.6,x,y1,x,y2)
  line(c,'#9ca2b6',1.3,x-.3,y1,x-.3,y2)
  for(let y=y2;y>y1+3;y-=5)line(c,'#47435c',.75,x-1.4,y-2,x+1.3,y)
}

function hook(c,s,side,hookX,drop,hit) {
  const a=side*28
  const y=-2
  const end=side*hookX
  const len=Math.hypot(drop-y,end-a)
  piston(c,a,y,end,drop,5)
  c.save()
  c.translate(a,y)
  c.rotate(Math.atan2(a-end,drop-y))
  if(side<0)c.scale(-1,1)
  const w=23.5
  // The sliding piston between the shoulder and the claw grows on the
  // downstroke. Keep both machined ends rigid.
  const gap=len-42
  mountPart(c,s.arm,0,gap+1,w,0,hit)
  joint(c,0,0,7,'#90d2f4')
  c.restore()
}

function drawWarden(c,e,t,g,s,age) {
  const base=e.y
  const hit=e.hit>.028
  const active=e.hp>0
  const dead=active?0:limit(age/.44)
  const y=base+(floor-32-base)*dead*dead
  const n=e.cycle
  const h=e.hooks
  const score=g.challenge
  const armor=e.armorRule!=='stripped'
  const x=e.x
  const offset=h?h.offset:32
  const down=h?h.down:0
  const wind=h?h.wind:0
  const claw=34+wind*(offset-34)
  const bottom=43-down-wind*(1-down)*12
  const pivot=railY+6
  const bob=active && down===0?Math.sin(t*4)*1.6:0
  const lift=y-23+bob
  for(const side of [-1,1])steelCable(c,x+side*12,pivot,lift-dead*47)
  mountPart(c,s.cart,x,pivot,54)
  if(active && n>=2.14 && n<3.19){
    const width=offset+15
    rect(c,'#e92e324f',x-width,floor-8,2*width,8)
    line(c,'#ff9651',1.25,x-width,floor-12,x-width,floor-1,x+width,floor-1,x+width,floor-12)
    for(let dx=-width+2;dx<width-6;dx+=9)
      line(c,'#ff915ca6',2,x+dx,floor-2,x+dx+5,floor-7)
    for(const side of [-1,1]){
      const target=x+side*offset
      c.setLineDash([4,5])
      line(c,'#23132b',2.2,target,base+20,target,floor)
      line(c,'#ffaf48',1,target,base+20,target,floor)
      c.setLineDash([])
      oval(c,target,floor-2,15,3,'#9a153ccc')
      glow(c,'#ff561b',target,floor-2,19,7,.74)
      line(c,'#ffe8bb',1.4,target-4,floor-10,target,floor-6,target+4,floor-10)
    }
  }
  const depth=limit((y-142)/70)
  oval(c,x,floor,42-depth*12,4,'#04122673')
  glow(c,armor?'#ff7819':'#51cbff',x,floor,55,9,depth*.6)
  c.save()
  c.translate(x,y+bob)
  c.scale(-e.face,1)
  if(!active)c.rotate(-dead*.46)
  hook(c,s,-1,claw,bottom-dead*16,hit)
  mountPart(c,armor?s.hot:s.frozen,0,0,73,0,hit)
  hook(c,s,1,claw,bottom-dead*16,hit)
  if(active){
    glow(c,armor?'#ff6e1e':'#63f5ff',-9,11,16,17,.72+Math.sin(t*12)*.19)
    if(armor)for(let i=0;i<3;i++){
      beacon(c,-16+i*7,30,2.2,i<score.cold?'#69ffff':'#ff982d',.74)
    }
    const pop=t-score.strippedAt
    if(!armor && pop<.55){
      for(let side of [-1,1]){
        c.save()
        c.translate(side*pop*83,156*pop*pop-60*pop)
        c.rotate(side*pop*1.7)
        c.beginPath()
        c.rect(side<0?-42:5,-21,37,45)
        c.clip()
        c.globalAlpha=1-smooth((pop-.29)/.26)
        mountPart(c,s.hot,0,0,73)
        c.restore()
      }
    }
  }
  c.restore()
}

export function drawSentry(c,e,t,g){
  const end=e.hp?0:t-g.director.clearAt
  if(e.kind==='guardian')drawGuard(c,e,t,g.image.extras.guard,end)
  else drawWarden(c,e,t,g,g.image.extras.warden,end)
}

export function drawIceVolley(c,b,t){
  if(b.hoarfrost){
    const y=b.y
    const extent=b.wait>0?19*(1-limit(b.wait/1.04)):20
    const x=b.x,tip=b.wait>0?y+extent:y+4
    c.beginPath()
    c.moveTo(x-5,tip-extent)
    c.lineTo(x-4,tip-extent*.52)
    c.lineTo(x,tip)
    c.lineTo(x+5,tip-extent*.8)
    c.lineTo(x+3,tip-extent)
    c.closePath()
    c.fillStyle='#62cafa'
    c.fill()
    c.strokeStyle='#192746'
    c.lineWidth=1.4
    c.stroke()
    line(c,'#f9ffff',1.6,x-3,tip-extent,x,tip-1)
    if(b.wait<=0)glow(c,'#71e7ff',x,tip-4,8,20,.66)
    return
  }
  c.save()
  c.translate(b.x,floor)
  c.scale(Math.sign(b.vx),1)
  for(let i=-2;i<=2;i++){
    const high=8+3*Math.sin(t*31+i)
    const x=i*6
    line(c,'#17497e',4,x-4,0,x+3,-high)
    line(c,'#8ef8ff',2.6,x-3,-1,x+3,-high+1)
    line(c,'#fff',.8,x,-4,x+4,-high)
  }
  glow(c,'#48d3ff',0,-3,25,8,.74)
  c.restore()
}
