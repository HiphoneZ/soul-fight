// Side-on keyframes in street pixels. Positive offset is behind the rival
// after Lin vaults over them. The boots and the target descend as one pair.
export const swallowBeats=[32,47,68,79]
// frame, Lin offset, Lin lift, target lift, target displacement, Lin pose.
// 0..7 are the vault, 8..15 the launch, knee, stamp and recovery.
const flight=[
  [ 5,-23, 0, 0, 0, 1],
  [ 8,-14,14, 0, 0, 1],
  [10, -3,26, 0, 0, 2],
  [13, -3,26, 0, 0, 3],
  [17, -3,26, 0, 0, 4],
  [20, 18,22, 0, 0, 5],
  [23, 24, 7, 0, 0, 5],
  [24, 25, 0, 0, 0, 6],
  [28, 24, 0, 0, 0, 7],
  [32, 18, 0, 6, 0, 8],
  [36, 22, 1,12,-4, 8],
  [38, 24, 3,15,-6, 9],
  [44, 20,27,23,-10,9],
  [47, 13,34,26,-12,10],
  [50, 14,38,29,-14,10],
  [53, 10,45,29,-16,11],
  [56,  6,49,30,-17,11],
  [59,  0,53,30,-18,12],
  [64,  0,53,29,-18,12],
  [67,  0,46,27,-18,13],
  [68,  0,42,26,-18,13],
  [79,  0,11, 0,-18,14],
  [85,  0,11, 0,-18,14],
  [88,  3,14, 0,-18,12],
  [92, 20,21, 0,-18,15],
  [96, 33,16, 0,-18,15],
  [101,39, 0, 0,-18,6],
  [107,39, 0, 0,-18,6]
]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const mix=(a,b,u)=>a+(b-a)*u

export function swallowPath(dx,px,ex,left,right,scale,lift,blocked) {
  const lo=dx>0?left:-right, hi=dx>0?right:-left
  // Make room for the side swap before the hand lands on the shoulder.
  const pivot=clamp(ex*dx,lo+23*scale,blocked?hi:hi-26*scale)
  return {pivot,from:px*dx,enemy:ex*dx,fromLift:lift,pose:0,index:0,
    end:blocked?27:flight.at(-1)[0],beats:swallowBeats}
}

export function sampleSwallow(s) {
  const {dx,scale,pivot,frame:f}=s
  if (s.blocked || f<5) {
    const u=Math.min(f/(s.blocked?10:5),1)
    const gap=s.blocked?20+14*clamp((f-10)/15,0,1):23
    s.ex=dx*mix(s.enemy,pivot,u)
    s.px=dx*mix(s.from,pivot-gap*scale,u)
    s.lift=s.fromLift*(1-u)
    return
  }
  while (s.index+1<flight.length && f>=flight[s.index+1][0]) s.index++
  const a=flight[s.index], b=flight[s.index+1]
  s.pose=a[5]
  const u=b?(f-a[0])/(b[0]-a[0]):0
  // Accelerate down, then hit a hard stop precisely on the deck.
  const v=a[0]===68?u*(.36+.64*u):u
  const next=b || a
  s.ex=dx*(pivot+scale*mix(a[4],next[4],v))
  s.px=s.ex+dx*scale*mix(a[1],next[1],v)
  s.lift=scale*mix(a[2],next[2],v)
  s.enemyLift=scale*mix(a[3],next[3],v)
}
