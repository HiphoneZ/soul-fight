import { floor } from './sectors.js'

const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
const ease=x=>{const k=limit(x,0,1);return k*k*(3-2*k)}
const lerp=(a,b,p)=>a+(b-a)*p

export function dockMount(g) {
  const e=g.challenge.target
  e.x=g.end+382
  e.y=floor-38
  e.lift=86
  e.hoist={reach:-106,y:164,turn:-1,jaw:.15,torch:0,collar:0,rail:g.end+250}
}

export function dockCore(e){return [e.x+20,floor-91]}

// The two links, the valve and the teeth share pivots. The boom stays on
// one rail when the operator changes sides. Only the wrist turns over.
export function dockJoints(e) {
  const h=e.hoist
  const sx=e.x-13,sy=floor-91
  const x=e.x+h.reach,y=h.y
  const bend=57-ease((Math.hypot(x-sx,y-sy)-59)/85)*37
  const ex=lerp(sx,x,.47)+(y-sy)*h.turn*.26
  const ey=lerp(y,sy,.5)-bend
  return {sx,sy,ex,ey,x,y,tooth:x+50*h.turn}
}

export function dockPorts(e){
  const {x,y}=dockJoints(e),h=e.hoist
  return [[x+h.turn*(14+35*h.torch),y+6+h.torch*14],dockCore(e)]
}

export function dockHit(e,x,y,w,h){
  const j=dockJoints(e)
  const pad=Math.min(w,h)
  const near=(ax,ay,bx,by,r)=>{
    const dx=bx-ax,dy=by-ay
    const k=limit(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1)
    return Math.hypot(x-ax-k*dx,y-ay-k*dy)<r+pad
  }
  return Math.abs(x-e.x)<51+w && y>=floor-31-h && y<=floor+h ||
    near(e.x-26,floor-30,e.x+8,floor-91,21) ||
    near(j.sx,j.sy,e.x+22,j.sy,20) ||
    near(j.sx,j.sy,j.ex,j.ey,13) || near(j.ex,j.ey,j.x,j.y,10) ||
    near(j.x,j.y,j.tooth,j.y,13)
}

// A round touches the steel collar just before the valve. Only count a
// direct trajectory into the red centre, never a hit on the long links.
export function hitsValve(e,shot){
  const dx=e.component[0]-shot.x,dy=e.component[1]-shot.y
  if(Math.hypot(dx,dy)>21 || dx*shot.vx+dy*shot.vy<0)return false
  return Math.abs(dx*shot.vy-dy*shot.vx)<11*Math.hypot(shot.vx,shot.vy)
}

export function dockAim(e) {
  const c=e.combat
  return [limit(c.targetX+e.face*34,e.arena.x0+12,e.arena.x1-12),limit(c.targetY,106,224)]
}

export function dockMotion(e,dt,age,t){
  const c=e.combat,h=e.hoist
  const warning=c.phase==='windup',attacking=c.phase==='attack',counter=c.phase==='counter'
  const swing=attacking && !c.special && !c.even
  const weld=(warning || attacking) && c.even && !c.special || counter
  const ready=warning && !c.special && !c.even
  const [end,y]=swing || ready?dockAim(e):[0,0]
  const travel=swing?ease((age-.32)/.40)*(1-ease((age-1.13)/.59)):0
  const hit=swing?ease((age-.54)/.18)*(1-ease((age-1.06)/.28)):0
  const wind=ready?ease(t*1.55):swing?1-ease((age-.32)/.28):0
  const lift=c.special && (warning || attacking)?1:0
  const reach=e.face*(weld?89:103-38*wind-19*lift)
  const height=weld?(counter?156:189):c.interrupted?213:161-25*lift
  const threshold=(ready||swing)?lerp(height,y,wind+travel*(1-wind)):height
  const move=(value,target,speed)=>value+limit(target-value,-dt*speed,dt*speed)
  h.reach=move(h.reach,lerp(reach,end-50*e.face-e.x,travel),swing?520:297)
  h.y=move(h.y,threshold,swing?314:189)
  h.turn=move(h.turn,e.face,4.8)
  h.jaw=move(h.jaw,weld?.82:swing?1-hit:ready?1:.15,6.5)
  h.torch=move(h.torch,weld?1:0,4.2)
  if(c.special && c.marks && warning)h.rail=move(h.rail,c.marks[0],501)
  h.collar=move(h.collar,c.phase==='recovery'?1:0,6)
}

// Three separate stamp heads are attached to the same overhead bridge.
// Bottom reaches the deck at age .19, dwells, then retracts clear.
export function plateStop(room,x) {
  let stop=floor
  for(const p of room.platforms){
    if(x+16>=p.x && x-16<=p.x+p.w)stop=Math.min(stop,p.y)
  }
  return stop
}

export function plateBottom(t,i,stop) {
  const u=t-.18*i
  const plunge=limit((u-.04)/.15,0,1)
  return 77+(stop-78)*plunge*plunge*(1-ease((u-.25)/.19))
}
