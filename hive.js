// The pendant is always viewed from its marked side. Aim may change
// direction without swapping the two hatches between consecutive frames.
const clamp=x=>Math.min(1,Math.max(0,x))
const lerp=(a,b,t)=>a+(b-a)*t
export const hinge=(e,side)=>[e.x+side*14,e.y-26]
export const homeAngle=-.32

export function suspendHive(g) {
  const e=g.challenge.target
  e.x=g.end+353
  e.y=142
  e.lift=71
  e.hive={angle:.2,iris:0,lock:0,fold:0,flash:0}
}

export function petalAngle(e,side){
  const a=e.hive.angle
  const resting=Math.max(homeAngle,(e.y-175)*.012)
  const folded=Math.max(0,e.hive.fold*side)
  return -side*Math.max(resting,lerp(a,homeAngle,folded))
}

export function hivePort(e,side){
  const [x,y]=hinge(e,side)
  const angle=petalAngle(e,side)
  const ca=Math.cos(angle),sa=Math.sin(angle)
  return [x+side*26*ca-65*sa,y+side*26*sa+65*ca]
}

export const hivePorts=e=>[hivePort(e,-1),hivePort(e,1)]

export function hiveStep(e,dt){
  const b=e.combat,h=e.hive
  const open=b.phase==='recovery',attack=b.phase==='attack'
  const deploy=attack || b.phase==='windup' || b.phase==='counter' || b.phase==='pressure'
  const goal=open?.49:deploy?(b.special?.65:b.even?.26:.4):homeAngle
  h.angle=lerp(h.angle,goal,Math.min(1,dt*10))
  h.iris=lerp(h.iris,open||b.special&&attack?1:0,Math.min(1,dt*13))
  if(!deploy)h.lock=0
  h.fold=lerp(h.fold,h.lock,Math.min(1,dt*16))
  h.flash=Math.max(0,h.flash-dt)
}

export function touchesHive(e,x,y,w,h) {
  // The empty triangle between a deployed door and the heart is safe.
  const dx=Math.abs(x-e.x),dy=y-e.y
  if(dx<=26+w && dy>=-31-h && dy<=39+h)return true
  if(dx<=14+w && dy>=-47-h && dy<=-31+h)return true
  for(const side of [-1,1]){
    const [a,b]=hinge(e,side),angle=petalAngle(e,side)
    const u=(x-a)*Math.cos(angle)+(y-b)*Math.sin(angle)
    const v=(y-b)*Math.cos(angle)-(x-a)*Math.sin(angle)
    const t=clamp(v/65)
    if(v>=-4-h && v<=72+h && Math.abs(u-26*side*t)<9+7*t+w)return true
  }
  return false
}

// Reinforcements follow the moving carrier through the yellow launch
// warning. Once released they travel to their own patrol height.
export function trackHangar(e,unit){
  const {port}=unit.entry
  const [x,y]=hivePort(e,port.side)
  port.x=x
  port.y=y
  if(unit.entry.phase==='warning'){
    unit.origin=Math.max(e.arena.x0+22,Math.min(e.arena.x1-22,x+port.side*45))
    unit.base=Math.min(212,y+31)
  }
}
