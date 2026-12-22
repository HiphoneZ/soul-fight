import { rect, line, glow } from './render.js'

// These guards already belong to the room. Keep their landing positions,
// targetability and active-frame events identical to a regular port arrival.
const warn=.68, descent=.92
const clamp=n=>Math.max(0,Math.min(n,1))
const ease=n=>clamp(n)**2*(3-2*clamp(n))

export function stageRope(unit,type) {
  const port={x:unit.x,y:type==='canopy'?52:115,type}
  unit.entry={port,phase:'waiting'}
}

export function advanceRope(g,e) {
  const entry=e.entry, port=entry.port
  if (entry.phase==='waiting') {
    if (e.origin>=g.room.x1 || e.origin>g.camera+452) return
    entry.startedAt=g.time
    entry.phase='warning'
    e.y=port.y
    g.ropes.push({port,at:g.time,bottom:e.base+14})
    return 'warning'
  }
  const t=g.time-entry.startedAt
  if(t<warn) return
  const u=clamp((t-warn)/descent)
  e.y=port.y+(e.base-port.y)*ease(u*1.12)
  if(u===1) {
    delete e.entry
    e.enteredAt=g.time
    return 'active'
  }
  if(entry.phase==='warning') {
    entry.phase='entering'
    return 'entering'
  }
}

// The pulley remains on its branch, even when the guard has already left.
export function canopy(c,r,art) {
  for(const e of r.enemies) if(e.rappel==='canopy')
    c.drawImage(art.branch,e.x-r.x0-92,-11,184,65)
}

const poses=[[150,459,279,536,90],[561,459,346,496,177],[1112,531,344,452,48]]
export function drawRopes(c,g,t,reduced) {
  const sheet=g.image.extras.drop
  for(const {port,at,bottom} of g.ropes) {
    const age=t-at
    const canopy=port.type==='canopy'
    const arrived=ease(age/.51), gone=ease((age-warn-descent)/.68)
    const drop=clamp((age-warn)/descent)
    const x=port.x
    const top=canopy?31:port.y-12-(1-arrived)*90-gone*124
    const sx=x+(canopy?0:130*(1-arrived)-125*gone)
    if(!canopy) {
      c.drawImage(sheet,67,8,1435,405,sx-92,top-38,182,51)
      for(const delta of [-45,48]) {
        const flicker=reduced?0:Math.sin(t*41)*3
        glow(c,'#f4c781',sx+delta,top+13,12,19+flicker,.58)
        rect(c,'#fff3b891',sx+delta-5,top+12,10,1)
      }
    }
    if (age<.32) continue
    const u=ease((age-.32)/.41)*(1-ease((age-warn-descent)/.28))
    const end=top+(bottom-top-2)*u
    for (const [color,w] of [['#22191c',2.7],['#d9a55b',1.25]]) line(c,color,w,sx,top,sx,end)
    if (age<warn) {
      const flash=1-Math.abs(Math.sin(age*17))*.66
      glow(c,'#ff4b21',x,bottom-1,23,7,flash)
      for (let side of [-1,1]) line(c,'#ffbc81',1,x+13*side,bottom-2,x+8*side,bottom-2,x+8*side,bottom-5)
    }
    if(age<warn || drop>=1) continue
    const frame=drop<.42?0:drop<.84?1:2
    const [x0,y0,w,h,hand]=poses[frame]
    const height=[47,42,33][frame],scale=height/h
    const y=top+21+(bottom-top-21)*ease(drop*1.12)
    const left=frame===2 ? x-w*scale*.48 : x-hand*scale
    c.drawImage(sheet,x0,y0,w,h,left,y-height,w*scale,height)
  }
}
