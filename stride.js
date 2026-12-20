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

// Measured in world pixels for the upright, shorter combat steps.
export const guardSteps = {scrapper:32,baton:29,wardenGuard:32,shade:35}
export const patrolSteps = {guard:19,flamer:26,arc:22,cryo:22,acid:22,air:22,lightblade:35}
