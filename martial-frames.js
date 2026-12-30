// Shared 60 Hz start, active and recovery lengths for the two unarmed heroes.
export const attacks = {
  jab:   [[5,4,9], [4,4,8]],
  hook:  [[6,4,11], [5,4,10]],
  smash: [[9,5,18], [8,6,16]],
  kick:  [[8,5,13], [7,5,12]],
  heel:  [[10,5,14],[9,5,13]],
  sweep: [[7,5,14], [6,6,13]],
  air:   [[6,8,4], [6,8,4]],
  rise:  [[6,6,20], [6,6,20]],
  back:  [[10,5,15],[9,5,14]],
  drive: [[6,3,9], [6,5,13]],
  knee:  [[10,6,17],[9,6,15]],
  recoil:[[11,6,15],[10,6,14]],
  plunge:[[9,10,7], [8,10,7]]
}

// Both combat modes use the same contact for a given unarmed move.
// Weapon strikes are resolved separately. A kick stays a kick while armed.
export const unarmedHit={
  jab:'fist', hook:'hook', smash:'punch', drive:'fist', back:'punch',
  rise:'punch', plunge:'punch', kick:'kick', heel:'heel', knee:'heel',
  recoil:'boot', sweep:'heel', air:'kick'
}

// Lu keeps the slower two-handed sword thrust after picking up the blade.
export const cleaverThrust = [8,5,14]

// The road and the ring use different world scales but the same 60 Hz arc.
// Only a confirmed spinning kick can be followed by an early jump attack.
export const launchFrames=36
export const launchTravel=18
export const launchHeight=28
export function launchLift(frame,initial,scale) {
  const u=frame/launchFrames
  return (1-u)*(initial+(4*launchHeight*scale-2*initial)*u)
}

// Aim once at takeoff. A rising blade starts lower than a descending fist.
export function pursuitArc(lift,scale,start,offset) {
  const at=Math.min(launchFrames,lift.frame+start)
  const height=Math.max(3*scale,launchLift(at,lift.initial,scale)+scale*offset)
  return 2*height/(start*(22-start))
}

// Both modes use the same directional inputs. A neutral button keeps its
// current combo step. Facing is sampled at take-off or on the ground.
export function groundStrike(button,dx,face,low,neutral) {
  const fist=button==='j'
  if (low) return fist?'rise':'sweep'
  if (dx===face) return fist?'drive':'knee'
  if (dx===-face) return fist?'back':'recoil'
  return neutral
}

export const airStrike=button=>button==='j'?'plunge':'air'
export const isAirStrike=name=>name==='air' || name==='plunge'
export const punchStart=name=>name==='jab' || name==='drive' || name==='back'
export const kickStart=name=>name==='kick' || name==='heel' || name==='knee' || name==='recoil'
