import { line, rect, ramp, glow } from './render.js'

export const clamp=x=>Math.max(0,Math.min(1,x))
export const ease=(t,a,b)=>{
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export const mix=(a,b,k)=>a+(b-a)*k
export function poly(c,color,...p) {
  c.beginPath()
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
}
export function oval(c,color,x,y,w,h){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fill()
}
export function plate(c,image,pan=0,zoom=1,dy=0) {
  const k=Math.max(512/image.width,288/image.height)*zoom
  const w=image.width*k,h=image.height*k
  c.drawImage(image,(512-w)*(.5+pan),(288-h)*(.5+dy),w,h)
}
export function frame(c,img,b,x,foot,h,face=1,axis=.5) {
  const w=b[2]*h/b[3]
  c.save()
  c.translate(x,foot)
  c.scale(face,1)
  c.drawImage(img,...b,-axis*w,-h,w,h)
  c.restore()
}
// Feet and wrist coordinates vary with the action. In particular, center
// the stance on the planted foot, never on the extended arm or the scarf.
const pilots=[
  [61,5,181,312],[380,7,179,310],[682,8,175,308],[998,11,196,306],
  [10,353,319,266],[360,324,274,295],[659,324,241,295],[984,323,233,295],
  [66,630,173,308],[376,631,178,307],[674,631,233,307],[991,630,188,307],
  [11,951,312,276],[373,949,247,299],[681,949,172,299],[976,949,243,299]
]
const hip=[.59,.59,.59,.52,.38,.37,.44,.46,.59,.6,.50,.57,.43,.44,.54,.43]
export function pilot(c,art,i,x,y,h,face=1){
  frame(c,art.pilots,pilots[i],x,y,h,face,hip[i])
}
const admirals=[
  [29,13,389,408],[551,11,320,409],[928,15,382,406],[1426,8,318,413],
  [8,465,430,408],[478,452,394,421],[967,450,332,424],[1322,451,446,422]
]
export function admiral(c,art,i,x,foot,h) {
  frame(c,art.admiral,admirals[i],x,foot,h,1,[.41,.24,.4,.26,.51,.36,.29,.50][i])
}
export function lamp(c,x,y,color,k=1,size=1) {
  if(k<=0)return
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  glow(c,color,0,0,22,20,.73*k)
  glow(c,color,0,0,41,4,.83*k)
  c.globalAlpha*=k
  line(c,'#f3ffff',1.15,-8,0,8,0)
  oval(c,'#fff',0,0,2.4,2.4)
  c.restore()
}
export const flash=t=>Math.max(...[[0,.16],[.38,.54],[.78,1.47]].map(([a,b])=>ease(t,a,a+.04)*(1-ease(t,b,b+.14))))
export const beats=(offset=0)=>[[offset+.04,'lampDot'],[offset+.42,'lampDot'],[offset+.82,'beaconTone']]


// The same energy ships are visible from shore, the flagship and the
// home port. Set the shadow and wake from the actual hull width.
const boats={rescue:[31,447,470,230],supply:[565,422,671,256]}
export function ferry(c,art,t,x,y,h,kind,face=1){
  const crop=boats[kind]
  const w=h*crop[2]/crop[3]
  const base=y+.45*Math.sin(t*2.1+x*.12)
  oval(c,'#f5fbf8ac',x,base,w*.53,h*.06)
  oval(c,'#0c3b5b96',x,base+1,w*.46,h*.04)
  frame(c,art.port,crop,x,base,h,face)
  for(let j=0;j<10;j++){
    const d=j%3+1
    rect(c,j%2?'#e5f6ffae':'#ffbd7a7c',x+(Math.cos(j*47)+Math.sin(t+j)*.15)*w*.44,base+1+(j*d)%7,1+w*.04*d,.5)
  }
}

export function weather(c,t,low,snow=false){
  if(low)return
  c.save()
  for(let layer=0;layer<2;layer++){
    const count=layer?56:116
    c.beginPath()
    for(let j=0;j<count;j++){
      const v=layer?1.5:1
      const x=((j*83+layer*41-(snow?83:125)*t*v)%544+544)%544-7
      const y=(j*j*1.992+j*334.22+t*v*(snow?52:428))%312-12
      c.moveTo(x,y)
      if(snow)c.lineTo(x+1.8*v,y-1.2*v)
      else c.lineTo(x+v*2.6,y-v*9.2)
    }
    c.strokeStyle=layer?'#c4ebff7d':'#cedcff61'
    c.lineWidth=snow?layer?1.35:.78:layer?.72:.45
    c.stroke()
  }
  c.restore()
}

export function deck(c,t,x,y,w,wet=false) {
  c.save()
  c.translate(x,y)
  poly(c,ramp(c,0,-14,0,21,'#304b63','#6894b5','#1f3752','#132038'),12,-13,w,-13,w+17,6,-3,6)
  for(let i=6;i<w;i+=29){
    line(c,'#121e34',.7,i+10,-12,i,6)
    line(c,'#b2daff95',.55,i+11,-11,i+2,5)
    rect(c,'#ffce73',i+5,-8,13,1.5)
    if(wet){
      const a=i%4===0
      glow(c,a?'#ffad48':'#5ad9ff',i,1,24,3,.5)
      rect(c,'#b4eaff9e',i,Math.cos(i+t*4)*2,10,.7)
    }
  }
  rect(c,'#0b1629',-3,5,w+10,16)
  rect(c,'#0b1629',-3,62,w+10,7)
  rect(c,'#455f75',-3,63,w+10,1.2)
  for(let i=0;i<w;i+=40){
    rect(c,'#264262',i-3,7,39,11)
    line(c,'#5e87a6',1.4,i-3,7,i+35,7)
    rect(c,'#0d192b',i+3,11,25,4)
    for(const u of [0,31])oval(c,'#96b5cd',i+u,12,1.05,1.05)
    line(c,'#25344d',6,i,22,i+38,65)
    line(c,'#56758b',1,i-2,22,i+36,64)
    line(c,'#334763',5,i,65,i+38,22)
  }
  c.restore()
}
