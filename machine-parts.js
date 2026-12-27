import { surface, flashSprite, line, glow } from './render.js'

// A cutout owns the same pivot at every draw size. Prepare and flash the
// actual painted silhouette once. Coordinates stay in the source atlas.
export function pieces(image,frames) {
  const sprites={}
  for(const [name,[x,y,w,h,px=w/2,py=h/2,edge]] of Object.entries(frames)){
    const k=Math.min(1,420/Math.max(w,h))
    const normal=surface(Math.round(w*k),Math.round(h*k),1,c=>{
      c.imageSmoothingQuality='high'
      if(edge){
        c.beginPath()
        for(let i=0;i<edge.length;i+=2)c.lineTo(edge[i]*k,edge[i+1]*k)
        c.closePath()
        c.clip()
      }
      c.drawImage(image,x,y,w,h,0,0,c.canvas.width,c.canvas.height)
    })
    sprites[name]={normal,hit:flashSprite(normal),w,h,px,py}
  }
  return sprites
}

export function mountPart(c,part,x,y,width,angle=0,hit=false){
  const scale=width/part.w
  c.save()
  c.translate(x,y)
  if(angle)c.rotate(angle)
  c.drawImage(hit?part.hit:part.normal,-part.px*scale,-part.py*scale,width,scale*part.h)
  c.restore()
}

export function oval(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,Math.PI*2)
  c.fill()
}

export function joint(c,x,y,r,light='#ebb368'){
  oval(c,x,y,r,r,'#0e1021')
  oval(c,x-.5,y-1,r*.82,r*.78,light)
  oval(c,x,y,r*.68,r*.63,'#242338')
  oval(c,x-.25,y-.5,r*.36,r*.38,'#9e9cb1')
}

export function piston(c,fromX,fromY,x,y,w){
  line(c,'#090e20',w,fromX,fromY,x,y)
  line(c,'#635979',w*.7,fromX,fromY,x,y)
  line(c,'#e2d8dd',w*.18,fromX-.5,fromY-.35,x-.5,y-.35)
}

export function beacon(c,x,y,r,color,strength){
  oval(c,x,y,r*1.15,r,'#21172c')
  oval(c,x,y,r*.84,r*.78,color)
  glow(c,color,x,y,r*3.6,r*3.6,strength)
  oval(c,x-.35,y-.6,r*.41,r*.37,'#fffbe9')
}

export const limit=u=>Math.max(0,Math.min(1,u))
export const smooth=u=>limit(u)**2*(3-2*limit(u))
