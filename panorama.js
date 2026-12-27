import { ramp, surface } from './render.js'

const W=512, H=288
const overlap=84

// Registration in the 84 px shared by neighbouring paintings. Use the
// actual corner post, bulkhead or pipe as the edge, not a translucent
// copy of the room. Leaves and coastline have a softer, wider border.
const jamb={
  'p2-yard':25, 'p2-pier':77, 'p2-quay':77,
  'p2-bunker':32, 'p2-shutters':13, 'p2-magnet':23, 'p2-rooftop':22,
  'p2-panopticon':30, 'p2-lockup':48, 'p2-armory':9,
  'p2-lab':17, 'p2-vent':55, 'p2-prison':31, 'p2-hoist':9,
  'p2-reefglass':10, 'p2-rust':64, 'p2-ballast':12, 'p2-sluice':25,
  'p2-cables':10, 'p2-tesla':24, 'p2-relay':19, 'p2-thunder':15,
  'p3-ribcage':10, 'p3-dryhold':12,
  'p3-reels':9, 'p3-funicular':35, 'p3-uplink':11, 'p3-cloudsea':52,
  'p3-hoist':43, 'p3-furnace':19, 'p3-keel':34,
  'p3-observatory':21, 'p3-passage':13, 'p3-gyroscope':17, 'p3-darksun':13,
  'p3-collection':6, 'p3-fresnel':10
}
const foliage={
  'p2-cliffs':21, 'p2-falls':17, 'p2-reef':26, 'p2-channel':35,
  'p3-badlands':21, 'p3-relay':23, 'p3-wetlands':17, 'p3-canopy':24
}

// Paint a short joint once on load. Its position and both adjacent
// landmarks share the same camera transform for the entire journey.
function stitch(a,b,plates) {
  const from=a.art, to=b.art
  let x=jamb[to]
  if(from==='p2-shutters')x=75
  if(from==='p3-reels')x=68
  if(from==='p3-dryhold')x=64
  const steel=x!==undefined
  if(!steel)x=foliage[to]
  const r=steel?1.5:Math.min(x,21)
  return surface(overlap,H,3,c=>{
    c.drawImage(b.image,0,0,b.w,H)
    c.globalCompositeOperation='destination-in'
    c.fillStyle=ramp(c,x-r,0,r*2,0,'#0000','#0002','#0008','#000e','#000')
    c.fillRect(0,0,overlap,H)
    c.globalCompositeOperation='destination-over'
    c.drawImage(a.image,overlap-a.span,0,a.w,H)
    if(from==='city'){
      // The cargo ship is cropped by the left edge of its painting. Let
      // the harbour's existing gantry pass in front of that cut hull.
      const truss=plates.find(p=>p.art==='p2-magnet').image
      c.globalCompositeOperation='source-over'
      c.drawImage(truss,44,0,189,606,5,0,65,211)
      c.fillStyle=ramp(c,0,206,0,22,'#0a102600','#0a142c','#060d2200')
      c.fillRect(5,206,65,22)
    }
    if(steel){
      c.globalCompositeOperation='source-over'
      const d=Math.min(15,x,overlap-x)
      c.fillStyle=ramp(c,x-d,0,2*d,0,'#060a1500','#060b1828','#050811c9','#060b1828','#060a1500')
      c.fillRect(0,0,overlap,H)
    }
  })
}

// Anchor each landmark at its room group's midpoint. Only the centre
// of the last painting is needed when the camera parks in the boss room.
export function panorama(plates) {
  const keys=[{cam:0,x:0}]
  let left=0
  for (const [i,p] of plates.entries()) {
    p.w=Math.max(W,Math.round(p.image.width*H/p.image.height))
    // Let the shipyard supply the moon and its reflection. The original
    // city has another moon painted into its right-hand end.
    p.span=p.art==='city'?392:p.w
    // The dawn horizon must match the next shot from edge to edge.
    if(i && p.art!=='p3-horizon'){
      left-=overlap
      p.join=stitch(plates[i-1],p,plates)
    }
    p.x=left
    const last=i===plates.length-1
    const cam=last?p.end-W:(p.start+p.end-W)/2
    if(cam>0 && p.span>=W)keys.push({cam,x:left+(p.w-W)/2})
    left+=p.span
  }
  // Borrow room from longer neighbours rather than moving a short
  // vista as fast as the ground. Keep the endpoints fixed.
  const last=keys.length-1
  const travel=Math.min(1.5,keys[last].cam/keys[last].x)
  for(let i=last-1;i>0;i--){
    const next=keys[i+1],p=keys[i]
    p.cam=Math.min(p.cam,next.cam-travel*(next.x-p.x))
  }
  for(let i=1;i<last;i++){
    const prev=keys[i-1],p=keys[i]
    p.cam=Math.max(p.cam,prev.cam+travel*(p.x-prev.x))
  }
  // Short rooms get less screen time. Match the two scroll speeds at
  // each landmark so the skyline does not jerk or reverse as we pass it.
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i]
    const speed=(b.x-a.x)/(b.cam-a.cam)
    a.speed=i===1?speed:2*a.speed*speed/(a.speed+speed)
    b.speed=speed
  }
  keys.at(-1).speed*=.5
  return keys
}

export function scrollAt(keys,cam) {
  for(let i=1;i<keys.length;i++) {
    const a=keys[i-1],b=keys[i]
    if(cam>b.cam)continue
    const span=b.cam-a.cam,u=Math.max(0,(cam-a.cam)/span)
    const v=1-u
    return a.x+(b.x-a.x)*u*u*(3-2*u)+u*v*span*(v*a.speed-u*b.speed)
  }
  return keys.at(-1).x
}

export function drawPanorama(c,image,cam,detail) {
  const offset=scrollAt(image.stops,cam)
  for(const p of image.plates){
    const x=p.x-offset
    if(x+p.span<=0 || x>=W)continue
    c.drawImage(p.image,x,0,p.w,H)
    if(detail)detail(p,-x)
    if(p.join && x+overlap>0)c.drawImage(p.join,x,0,overlap,H)
  }
}
