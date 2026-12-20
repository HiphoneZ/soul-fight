const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const mix=(a,b,k)=>a+(b-a)*k
const unit=k=>clamp(k,0,1)
const ease=k=>k*k*(3-2*k)

// Check the two physical directions before reducing them to a movement axis.
// Require a new key edge so holding the chord through a landing never rethrows.
export function throwInput(keys,press) {
  return keys.has('a') && keys.has('d') && keys.has('j') &&
    !keys.has('s') && !keys.has('w') && !keys.has('k') &&
    (press.has('a') || press.has('d') || press.has('j'))
}

// [60 Hz frame, horizontal offset from pivot, centre height, tumble angle].
// The thrower translates toward the clinch first. At a wall this makes room
// for the opponent on the other side without teleporting either actor.
const heave=[
  [0,0,18,0], [5,27,18,0], [10,17,15,-0.18], [16,15,39,0.05],
  [21,3,54,0], [25,-5,55,-0.05], [29,-21,49,-0.49]
]
// Lin plants one foot and winds up twice before the final half turn. Both
// the street and the arena sample the same orbit, including the rail bounds.
const gripFrame=8, spinRelease=80, radius=37

function swing(s,frame) {
  const k=unit((frame-gripFrame)/(s.release-gripFrame))
  const turns=2.5*k*(.61+.39*k)
  const a=turns*Math.PI*2
  const lift=ease(unit(frame/gripFrame))
  s.whoosh=Math.floor(turns)>Math.floor(s.turns)
  s.turns=turns
  s.view=Math.round(turns*12)%12
  s.px=mix(s.from,s.pivot,lift)
  s.ex=mix(s.tx,s.pivot+s.dx*s.scale*radius*Math.cos(a),lift)
  s.height=s.scale*mix(18,26+10*Math.sin(a),lift)
  s.pose=frame<4?0:1
  s.victim=frame<gripFrame?0:1
}

export function throwTrack(lin,dx,x,tx,left,right,scale=1) {
  const release=lin?spinRelease:heave.at(-1)[0]
  const impact=release+(lin?13:11)
  const pivot=lin ? clamp(x+dx*5*scale,left+radius*scale,right-radius*scale)
    : clamp(x+dx*6*scale,left+(dx>0?30:0)*scale,right-(dx<0?30:0)*scale)
  const landing=clamp(pivot-dx*(lin?104:82)*scale,left,right)
  return {lin,dx,scale,from:x,tx,left,right,pivot,landing,release,impact,turns:0,
    name:lin?'回燕引摔':'撼山背摔',frame:0,px:x,ex:tx,height:18*scale,
    angle:0,pose:0,victim:0}
}

export function sampleThrow(s,frame) {
  const {lin,dx,scale,from,tx,pivot,release,impact}=s
  s.frame=frame
  if (lin && frame<=release) {
    swing(s,frame)
    return false
  }
  s.px=lin?pivot:mix(from,pivot,ease(unit(frame/(release-6))))
  if (frame<release) {
    let i=0
    while (frame>=heave[i+1][0]) i++
    const [at,x,y,a]=heave[i]
    const [until,toX,toY,toA]=heave[i+1]
    const k=(frame-at)/(until-at)
    const start=i?x:(tx-from)*dx/scale
    s.ex=clamp(s.px+dx*scale*mix(start,toX,k),s.left,s.right)
    s.height=scale*mix(y,toY,k)
    s.angle=mix(a,toA,k)
    s.pose=frame<5?0:frame<12?1:frame<18?2:frame<24?3:4
    s.victim=frame<12?0:1
  } else {
    const [,x,y,a]=heave.at(-1)
    const k=unit((frame-release)/(impact-release))
    const start=clamp(pivot+dx*scale*(lin?-radius:x),s.left,s.right)
    s.ex=mix(start,s.landing,k)
    s.height=scale*(mix(lin?26:y,8,k*k)+(lin?6:1)*k*(1-k)*4)
    s.pose=frame<release+5?5:frame<impact+5?6:7
    s.victim=frame>=impact?3:k<0.36?1:2
    s.angle=lin ? Math.sin(k*Math.PI)*.83 : a*(1-k)-Math.PI*k+(s.victim===1?0:Math.PI)
  }
  return frame>=impact+11
}
