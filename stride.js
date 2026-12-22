// Travel is measured in world space. One cycle includes BOTH footfalls.
// A pushback, dodge or teleport is not a running step.
export const footCycle = 512
export const brawlScale = .12
export const gunScale = .103
export const duelScale = .252

export function stepFeet(actor, travel, length) {
  if (Math.abs(travel) < .001) {
    actor.stride = null
    return
  }
  const phase = (actor.stride || 0) + travel/length
  actor.stride = phase - Math.floor(phase)
}

// Smooth recovery from toe-off to heel strike. The two end samples
// establish tangent directions and are outside the evaluated interval.
export function arcAt(t,keys) {
  let i=1
  while (keys[i+1][0]<t) i++
  const [a,b,c,d]=keys.slice(i-1,i+3)
  const span=c[0]-b[0],u=(t-b[0])/span
  const blend=u*u*(3-2*u)
  return [1,2,3].map(j=>{
    const v0=(c[j]-a[j])/(c[0]-a[0])
    const v1=(d[j]-b[j])/(d[0]-b[0])
    return b[j]+(c[j]-b[j])*blend+span*u*(1-u)*((1-u)*v0-u*v1)
  })
}

// Measured in world pixels for the upright, shorter combat steps.
export const guardSteps = {scrapper:32,baton:29,wardenGuard:32,shade:35}
export const patrolSteps = {guard:19,flamer:26,arc:22,cryo:22,acid:22,air:22,lightblade:35}
