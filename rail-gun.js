import { glow, line, ramp, rect } from './render.js'
import { steelFace as face } from './rail-gear.js'
import { recede } from './rail-engine.js'
import { gun, gunPose } from './rail-boss.js'

const ink='#100e1b'
const tShots=gun.fire
const brass=['#ffdb96','#e89649','#824438','#52232a','#c57742']
const steel=['#dbd8c8','#6a7489','#34384d','#181829','#4e3c43']
const chrome=['#a7a49b','#f8d7a7','#8290a1','#474965','#2b2c42','#141724','#513c45']
const red=['#ffaf66','#ad4b32','#7d282b','#311622','#793533']

function fade(t,a,b){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

function oval(c,x,y,rx,ry,fill,edge,w=1){
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  c.fillStyle=fill
  c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}

// Depth goes right and down at the same slope as the rear wall. Transform
// it into gun coordinates so tilting the barrel never tilts the axle.
function depthAxis(angle) {
  const cs=Math.cos(angle),sn=Math.sin(angle)
  return {x:cs+sn/recede,y:cs/recede-sn}
}

// A tube has two projected circular ends. The silhouette follows their
// common tangents, including on the short blued-steel retaining collars.
function endFace(c,d,x,r,fill,edge=ink,width=1) {
  c.save()
  c.transform(d.x,d.y,0,1,x,0)
  oval(c,0,0,r,r,fill,edge,width)
  c.restore()
}

function tube(c,d,x,end,r,colors,cap) {
  const a=Math.atan2(1,d.y),span=(end-x)/d.x
  const h=r*Math.hypot(1,d.y)
  c.beginPath()
  c.save()
  c.transform(d.x,d.y,0,1,x,0)
  c.arc(0,0,r,a,a+Math.PI)
  c.arc(span,-span*d.y,r,a+Math.PI,a+2*Math.PI)
  c.restore()
  c.closePath()
  c.fillStyle=ramp(c,0,-h,0,h*2,...colors)
  c.fill()
  c.lineWidth=1
  c.strokeStyle=ink
  c.stroke()
  endFace(c,d,x,r,cap)
}

// The armour is a bevelled box. Expose both its hot top surface and
// the dark left return instead of rotating a flat rectangular decal.
function receiver(c,d,slide) {
  const rear=5,front=-10-28*slide
  const l=front+4,t=-12,b=12
  const dx=d.x*9,dy=d.y*9
  c.save()
  c.translate(dx,dy)
  const vx=-2*dx,vy=-2*dy
  face(c,ink,front-1,t+2,front+vx-1,t+vy+3,l+vx,t+vy-1,rear+vx,t+vy-1,
    rear+2,t-1,rear+4,b+1,l,b+1,front-1,b-2)
  face(c,ramp(c,0,t+vy,0,-vy,'#5e2d36','#c8643c','#f8ad68'),
    l,t,l+vx,t+vy,rear+vx,t+vy,rear,t)
  face(c,'#843429',front,t+3,front+vx,t+3+vy,l+vx,t+vy,l,t)
  face(c,'#39202b',front,t+3,front+vx,t+3+vy,front+vx,b-3+vy,front,b-3)
  face(c,ramp(c,0,t,0,b-t,'#a34632','#77312c','#4c2330','#271522','#773534'),
    front,t+3,l,t,rear,t,rear+3,t+4,rear+3,b-3,rear,b,l,b,front,b-3)
  line(c,'#ffd693',1,l+vx,t+vy,l,t,rear,t)
  line(c,'#da7648',1,front,b-3,l,b,rear,b)
  if(slide>.4) {
    for(let x=l+3;x<rear-3;x+=4.5){
      line(c,'#45252c',2.1,x-1,t-1,x+vx+2,t+vy+1.4)
      line(c,'#e78a56',.58,x,t-1,x+vx+3,t+vy+1.4)
    }
    const w=-l-5
    rect(c,ink,l+1,t+2,w,18)
    rect(c,ramp(c,0,-9,0,16,'#714044','#3a232e','#1b1925'),l+2,t+3,w-2,15)
    for(let x=l+3;x<l+w-7;x+=6) {
      face(c,'#ffe29c',x,-8,x+3,-8,x+8,-1,x+5,-1)
      line(c,'#ba743d',1.15,x+5,-1,x+8,-1)
    }
    rect(c,'#b86143',l+3,4,w-6,1)
    rect(c,'#f95733',l+4,3,5,2)
    rect(c,'#ffde9c',l+4,3,4,.6)
    for(const x of [l+1,l+w])for(const y of [-9,8]){
      oval(c,x,y,1.33,1.33,'#4d3438',ink,.7)
      rect(c,'#fff0c1',x-.72,y-.92,1.15,.65)
    }
  }
  c.restore()
}

// Index each barrel on the firing line, including the longer gaps
// between bursts. Each round starts at the face of its actual bore.
function barrelPack(c,d,tip,t,hot,reduced,slide) {
  const i=tShots.findLastIndex(at=>at<=t)
  const first=i<0?tShots[0]:tShots[i]
  const interval=i<0||i===tShots.length-1?tShots[1]-tShots[0]:tShots[i+1]-first
  const phase=Math.max(0,i)+(Math.max(1.32,Math.min(t,tShots.at(-1)+.32))-first)/interval
  const spin=reduced?0:fade(t,.87,1.32)*phase*(Math.PI*2/3)
  const orbital=9.6, start=Math.PI-Math.atan(d.y)
  const center=tip-orbital*d.x*Math.cos(start)
  const bores=[]
  for(let i=0;i<3;i++) {
    const a=start+spin+i*2*Math.PI/3
    const z=orbital*Math.cos(a)
    bores.push({z,x:d.x*z,y:orbital*Math.sin(a)+d.y*z})
  }
  bores.sort((a,b)=>a.z-b.z)

  const drum=center+6
  const joint=drum+32*slide
  if(slide>.08) {
    // The feed sleeve telescopes from the armour under the rear clamp.
    if(joint<-32) {
      tube(c,d,joint,-23,11.3,steel,'#4c3031')
      for(let u=joint+4;u<-34;u+=6)tube(c,d,u,u+2,11.7,chrome,'#5d5254')
    }
    tube(c,d,joint,joint+7,14.5,red,'#57242b')
    tube(c,d,joint-2,joint+1,14.8,brass,'#a46846')
    tube(c,d,drum,joint,4.2,steel,ink)
    for(const b of bores) {
      c.save()
      c.translate(b.x,b.y)
      tube(c,d,drum,joint+1,3.5,chrome,'#1c1a24')
      for(let k=0;k<3;k++) {
        const px=joint-4-k*3.4
        if(px>drum)line(c,'#1e1c2a',1.5,px,-2.7,px+.5,-.65)
      }
      line(c,'#091322',.84,drum+1,2,joint-1,2)
      c.restore()
    }
  }

  tube(c,d,center,drum+2,15.35,steel,'#7a5240')
  tube(c,d,center,center+3,15.8,brass,'#bc7844')
  endFace(c,d,center-.25,14.15,ramp(c,0,-15,0,30,'#ab704e','#4f3534','#211824','#482832'),ink,1.1)
  endFace(c,d,center-.55,4.25,'#715144',ink,1.1)
  endFace(c,d,center-1,2.5,'#1e1926','#ce9f63',.86)
  for(const b of bores) {
    c.save()
    c.translate(b.x,b.y)
    // A recessed black bore, a metallic inner barrel and a heat-tinted lip.
    tube(c,d,center-2,center+2,5,steel,'#39232a')
    tube(c,d,center-4,center-1.8,4.5,chrome,hot>.55?'#ffae51':'#c08657')
    endFace(c,d,center-4,3.4,'#491825',hot>.4?'#ff6927':ink,.8)
    endFace(c,d,center-4.2,2.77,'#080917','#1b0d13',.3)
    if(hot>.02){
      c.globalAlpha*=hot
      endFace(c,d,center-4.2,2.3,'#f45119','#ffae3f',.7)
      endFace(c,d,center-4.5,1.15,'#ffe993','#ff8915',.53)
    }
    c.restore()
  }
}

// Each guide follows the receding end wall. The little piston lifts the
// breech above the edge of the step after the carriage reaches the outside.
function gunCarriage(c,sx,sy,x,y,open) {
  const a=gun.seatX,b=gun.seatY
  c.save()
  c.globalAlpha*=open
  oval(c,a,b,12,15,'#0c0e1b',ink,2)
  oval(c,a,b,9,12,'#271620','#aa5534',1.5)
  for(const d of [-7,7]){
    const u=b+d,v=sy+d
    line(c,ink,7,a,u,sx,v)
    line(c,'#7a5145',4.6,a,u,sx,v)
    line(c,'#efb26a',1.4,a,u-1.5,sx,v-1.5)
    const mid=(a+sx)/2,h=(u+v)/2
    line(c,'#354056',3.8,mid,h,sx,v)
    line(c,'#c9e0e7',1.6,mid,h-1,sx,v-1)
    if(sx-a>9) {
      line(c,ink,4,mid+1,h-3,mid-1,h+3)
      line(c,'#c57940',2.1,mid+1,h-3,mid-1,h+3)
      line(c,'#ffe2ae',.88,mid,h-3,mid-1,h)
    }
  }
  face(c,ink,sx-11,sy-11,sx+3,sy-8,sx+5,sy+7,sx+1,sy+13,sx-12,sy+8)
  face(c,'#87372b',sx-9,sy-8,sx+1,sy-6,sx+2,sy+7,sx-1,sy+10,sx-10,sy+6)
  for(const sign of [1,-1]){
    const ax=sx-4+sign*5,ay=sy+4-sign*4,bx=x+sign*7,by=y+5
    line(c,ink,8,ax,ay,bx,by)
    line(c,sign>0?'#864230':'#485167',5,ax,ay,bx,by)
    line(c,sign>0?'#ffb653':'#f7e0ad',1.4,ax-1,ay,bx-1,by)
  }
  oval(c,sx-4,sy+2,5.5,6,'#a5613e',ink,1.8)
  oval(c,sx-4,sy+2,2.75,3,'#281924','#f0b961',1.1)
  c.restore()
}

function bearing(c,d) {
  // The near trunnion covers the lifting fork. Its two rims have the
  // same projected separation as the top and side of the breech.
  const x=d.x*9,y=d.y*9
  oval(c,x-3*d.x,y-3*d.y,10.8,10.8,'#4b3434',ink,1.9)
  oval(c,x,y,10.6,10.6,ramp(c,0,y-11,0,22,...brass),ink,1.2)
  oval(c,x,y,8.7,8.7,ramp(c,0,y-8,0,16,...steel),ink,1)
  for(let n=0;n<6;n++){
    const a=n*Math.PI/3
    oval(c,x+7*Math.cos(a),y+7*Math.sin(a),1.05,1.05,'#d3b277',ink,.54)
  }
  oval(c,x+1.5*d.x,y+1.5*d.y,5.25,5.25,'#c57d48',ink,1.2)
  oval(c,x+2*d.x,y+2*d.y,3.56,3.56,'#241c2b','#ffd990',.7)
  line(c,'#d88a52',1,x,y+2.3,x+3.1,y-.66)
}

// Keep the overlapping rims and tubes on a small 3x surface. Only the
// rotating pack is read back as one image. Aim, smoke and fire stay on stage.
const nose=gun.range+11, rotorWidth=nose+36, radius=26
export function prepareRotor() {
  const layer=document.createElement('canvas')
  layer.width=rotorWidth*3
  layer.height=2*radius*3
  const c=layer.getContext('2d',{willReadFrequently:true})
  c.scale(3,3)
  c.translate(nose,radius)
  return c
}

export function rotary(c,time,barrel,reduced,rotor) {
  const t=time-barrel.at
  const {x,y,sx,sy,angle,reach,open}=gunPose(barrel,time)
  if(!open)return
  gunCarriage(c,sx,sy,x,y,open)
  const hot=fade(t,1.15,tShots[0])*(1-fade(t,tShots.at(-1),tShots.at(-1)+.45))*(1-fade(time,barrel.stowAt,barrel.stowAt+.18))
  let kick=0
  for(let i=0;i<barrel.fired;i++){
    const age=t-tShots[i]
    kick+=8*(1-Math.exp(-age*108))*(1-fade(age,.032,.11))
  }
  c.save()
  c.translate(x,y);c.rotate(angle)
  c.globalAlpha*=open
  c.scale(1,.62+.38*open)
  const axis=depthAxis(angle)
  const d={x:axis.x*.74,y:axis.y*.74}
  const a=4-reach+kick
  const extension=(reach-14)/(gun.range-14)
  receiver(c,axis,extension)
  rotor.clearRect(-nose,-radius,rotorWidth,2*radius)
  barrelPack(rotor,d,a,t,hot,reduced,extension)
  c.drawImage(rotor.canvas,-nose,-radius,rotorWidth,2*radius)
  bearing(c,axis)
  const between=barrel.fired===3||barrel.fired===6
  if(barrel.tracking && time<barrel.stowAt && t>1.08 && (t<tShots[0]||between)){
    const q=between?fade(t,tShots[barrel.fired-1],tShots[barrel.fired-1]+.17):fade(t,1.08,1.48)
    glow(c,'#ff6b13',a,0,13+q*13,12+q*8,q*.86)
    for(let u=0;u<q*(barrel.distance-reach);u+=9)line(c,'#ff7545',1.37,-reach-u,0,-reach-u-5,0)
    if(q>.9) {
      const at=-barrel.distance
      for(const d of [-1,1])line(c,'#ffc661',1.15,at+8,d*5,at,d*5,at,d*10)
    }
  }
  for(let i=0;i<barrel.fired;i++){
    const age=t-tShots[i]
    if(age<0||age>.91)continue
    if(!reduced && age<.5) {
      const px=-15-38*age,py=10-31*age+217*age*age
      c.save()
      c.translate(px,py)
      c.rotate(age*15)
      rect(c,'#110e1b',-5,-2.3,10,4.6)
      rect(c,'#c27d32',-4,-1.6,8,3.2)
      rect(c,'#ffea91',-4,-1.5,8,1)
      rect(c,'#f8bc55',2,-2.1,1.6,4.2)
      c.restore()
    }
    if(age<.165){
      const pulse=1-fade(age,.042,.165)
      c.save();c.translate(a-4,0);c.scale(pulse,pulse)
      glow(c,'#ff964a',-11,0,52,33,.85)
      face(c,'#f55121',2,0,-19,-14,-16,-6,-43,-2,-22,2,-29,13,-12,8)
      face(c,'#ffce52',1,-6,-15,-10,-12,-5,-36,-1,-8,8,2,4)
      face(c,'#fffede',2,4,-25,0,1,-6)
      c.restore()
    }
    if(!reduced)for(let j=0;j<6;j++){
      const px=-reach-age*(28+j*7),py=-5-age*(32+7*j)+Math.sin(i+j)*5
      c.save();c.globalAlpha=.36*(1-fade(age,.2,.78))
      oval(c,px,py,3+age*10,2.6+age*9,j%2?'#d8bca7':'#4b4251')
      c.restore()
    }
  }
  c.restore()
}
