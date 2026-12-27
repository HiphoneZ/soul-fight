// Contact-confirmed I attacks in the hidden arenas. Each row places both
// fighters on the same 60 Hz timeline. Signed separation lets Lin vault
// through her opponent without two independently clamped paths at the rail.
function key(at,pose,gap,travel,lift,enemyLift,reaction,hit) {
  return {at,pose,gap,travel,lift,enemyLift,reaction,hit}
}
function blow(damage,stop,height,cue,power=7) {
  return {damage,stop,height,cue,power}
}

// Shoulder, straight, turning elbow, knee, launcher, hammer and ground slam.
const lu=[
  key( 0, 1, 54,  0, 0, 0,0,blow(3,3,43,'heavy')),
  key( 5, 2, 57,  9, 0, 0,0),
  key( 9, 3, 64, 10, 0, 0,1,blow(3,2,48,'jab')),
  key(13, 4, 56, 18, 0, 0,1),
  key(18, 5, 45, 18, 0, 0,1,blow(3,3,66,'hammerHit')),
  key(23, 6, 48, 28, 0, 0,0),
  key(27, 7, 48, 28, 0, 2,0,blow(3,3,52,'heavy')),
  key(32, 8, 56, 36, 0, 0,0),
  key(38, 9, 48, 36, 1,11,1,blow(4,4,77,'hammerHit',10)),
  key(43,10, 56, 45,23,46,1),
  key(49,11, 58, 53,54,62,1),
  key(54,12, 48, 58,64,57,0,blow(6,5,40,'heavy',10)),
  key(58,13, 46, 65,54,45,2),
  key(63,13, 42, 71,29,20,2),
  key(67,14, 39, 74, 0, 0,3,{...blow(8,8,10,'hammerHit',14),shield:true}),
  key(74,14, 61, 96, 0, 9,3),
  key(81,15, 83,118, 0, 0,3),
  key(85,15, 86,121, 0, 0,3)
]

// Low, high, spinning heel, one-hand launch, cross-over knee, three
// airborne kicks and a delayed descending heel.
const lin=[
  key( 0, 2, 68,  0, 0, 0,0,blow(2,2,18,'jab')),
  key( 4, 3, 58,  6, 0, 0,0),
  key( 8, 4, 48,  6, 0, 0,1,blow(2,2,75,'heavy')),
  key(12, 1, 64, 13, 0, 0,1),
  key(15, 5, 69, 13, 0, 0,0,blow(2,2,49,'jab')),
  key(19, 6, 69, 20, 0, 0,0),
  key(24, 7, 46, 20, 0, 5,1,blow(2,3,67,'hammerHit')),
  key(28, 8, 26, 26,76,12,1),
  key(30, 8,  0, 29,99,14,1),
  key(32, 8,-20, 31,84,14,1),
  key(35, 9,-41, 34,31,13,0,blow(3,3,48,'heavy')),
  key(39, 3,-57, 26,37,24,0),
  key(42,10,-68, 22,43,31,1,blow(3,2,63,'jab')),
  key(46,11,-59, 13,49,42,1),
  key(50,12,-68, 10,51,43,0,blow(3,3,46,'heavy')),
  key(54,11,-61,  2,55,44,0),
  key(58,10,-70, -2,56,43,1,blow(4,3,68,'hammerHit',10)),
  key(64,13,-58,-11,63,39,1),
  key(70,14,-56,-15,49,27,2,blow(7,8,33,'hammerHit',14)),
  key(75,14,-77,-32,23, 1,3),
  key(79,15,-93,-45, 0, 8,3),
  key(85,15,-99,-51, 0, 0,3),
  key(88, 1,-99,-51, 0, 0,3)
]

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const mix=(a,b,u)=>a+(b-a)*u

export function finisherDamage(isLin) {
  return (isLin?lin:lu).reduce((total,k)=>k.hit?total+k.hit.damage:total,0)
}

export function finisherTrack(p,e) {
  const dx=Math.sign(e.x-p.x) || p.face
  return {keys:p.skin==='lin'?lin:lu, index:0, frame:0, dx, origin:e.x, fromY:e.y, damage:0}
}

export function sampleFinisher(s,p,e) {
  const {keys,frame,dx}=s
  if (frame>=keys[s.index+1].at) s.index++
  const a=keys[s.index], b=keys[s.index+1]
  const u=b?(frame-a.at)/(b.at-a.at):0
  const next=b || a
  const gap=mix(a.gap,next.gap,u)*dx
  const x=s.origin+mix(a.travel,next.travel,u)*dx
  // Keep the pair together when the last strike would push either one out.
  e.x=clamp(x,58+Math.max(0,gap),454+Math.min(0,gap))
  p.x=e.x-gap
  const catchHeight=s.fromY*Math.max(0,1-frame/9)
  p.y=mix(a.lift,next.lift,u)+catchHeight
  e.y=mix(a.enemyLift,next.enemyLift,u)+catchHeight
  p.face=gap<0?-1:1
  e.face=-p.face
  if (a.at===frame && a.hit) {
    s.damage+=a.hit.damage
    return a.hit
  }
}
