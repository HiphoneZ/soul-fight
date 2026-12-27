import { roof, tankWalk } from './rail-route.js'

// World coordinates let a trailing pilot complete a jump after the leader
// has entered the next room. The camera never supplies a landing surface.
export function trainGaps(rooms) {
  // Include the incoming lip on checkpoint retry, even though that car
  // is no longer part of the playable collision set.
  const decks=rooms.flatMap(r=>r.platforms.filter(s=>s.ground))
  const foot=x=>decks.find(s=>x>=s.x && x<=s.x+s.w).y
  return rooms.flatMap(r=>r.pits.map(({x,w})=>({x,w,left:foot(x),right:foot(x+w)})))
}

function couplingAt(g,x) {
  return g.rail.gaps.find(gap=>x>gap.x+5 && x<gap.x+gap.w-5)
}

export function trainFooting(g,p) {
  if(p.ground || p.missedCar || p.vy<0)return
  const gap=couplingAt(g,p.x)
  if(!gap)return
  // Walking off a roof must not catch a lower step on the next car.
  // A jump between the two lower decks still has its normal arc.
  const end=gap.x+gap.w
  const left=p.takeoffX<gap.x+gap.w/2
  const landing=left?gap.right:gap.left
  if(p.y<p.takeoffY && p.y<landing)return
  const returnX=left?gap.x-24:end+24
  p.missedCar={gap,returnX,returnY:p.takeoffY}
  p.crossing=null
  p.dash=0
}

export function recoverOnTrain(g,p) {
  // Holding a direction through the rescue must not spend a second life.
  const towardGap=p.missedCar.returnX<p.missedCar.gap.x?1:-1
  if(p===g.p) {
    if(p.moving && p.face===towardGap)p.heldAfterFall=towardGap
    if(!g.rail.jumpTip) {
      g.message('车厢之间　·　按 K 跳过',1.35)
      g.rail.jumpTip=true
    }
  }
  p.x=p.missedCar.returnX
  p.y=p.missedCar.returnY
  p.ground=true
  p.vy=p.jumps=p.dash=0
  p.dropLadder=false
  p.missedCar=null
}

// TAB can hand an airborne hero back to the companion AI. Finish the
// jump in the launch direction even if the new leader is still behind.
export function handOffJump(g,previous,next) {
  // A fast leader may have scrolled the trailing rider out of frame.
  // Reframe on takeover instead of snapping their feet to the camera.
  if(next.x<g.camera+11)g.camera=next.x-30
  previous.heldAfterFall=0
  next.crossing=null
  if(!previous.hp || previous.ground || previous.missedCar)return
  const gap=couplingAt(g,previous.x)
  if(!gap)return
  const direction=previous.takeoffX<gap.x+gap.w/2?1:-1
  previous.crossing={direction,target:direction>0?gap.x+gap.w+22:gap.x-22}
}

// Decide each tick near a lip. Retain the run-up across the opening even
// if targeting an enemy would normally make the companion turn around.
export function crossCoupling(g,p,keys,press) {
  if(p.missedCar)return
  const leader=g.p
  if(p.crossing) {
    const {direction,target}=p.crossing
    if(!p.ground) {
      keys.delete('s')
      keys.delete(direction>0?'a':'d')
      if(direction*(target-p.x)>0 || direction*(leader.x-p.x)>42)
        keys.add(direction>0?'d':'a')
      else keys.delete(direction>0?'d':'a')
      press.delete('k')
      if(p.takeoffY>roof && p.jumps===1 && p.vy>0 && p.y>roof-8)press.add('k')
      return
    }
    p.crossing=null
  }
  // A companion who dodged while the player kept running can use the
  // normal dash. Reserve the full slide and braking distance on solid roof.
  if(leader.x-p.x>93 && p.y<=roof && !p.dropLadder) {
    keys.delete('a')
    keys.delete('s')
    keys.add('d')
    press.delete('k')
    if(p.ground && p.recharge<=0 && leader.x-p.x>118 &&
       !g.rail.gaps.some(h=>h.x>=p.x-6 && h.x<p.x+115))press.add('l')
  }
  for(const gap of g.rail.gaps) {
    const end=gap.x+gap.w
    if(p.x<gap.x-48 || p.x>end+48)continue
    const past=leader.x>=end, before=leader.x<=gap.x
    const inGap=p.x>gap.x && p.x<end
    const direction=inGap?(leader.x>=gap.x+gap.w/2?1:-1):p.x<=gap.x?1:-1
    const approach=direction>0?gap.x-p.x:p.x-end
    const following=leader.moving && leader.face===direction && !leader.missedCar
    const committed=direction>0?past || following && leader.x>gap.x:
      before || following && leader.x<end
    const forward=direction>0?'d':'a'
    if(!committed && !inGap) {
      if(approach<17)keys.delete(forward)
      return
    }
    // Land a dodge or a drop before starting a fresh jump from the lip.
    if(!p.ground) {
      if(approach<16 && !inGap)keys.delete(forward)
      return
    }
    if(p.y>roof && p.y!==tankWalk)return
    if(p.dash>0)return
    keys.delete('s')
    keys.delete(direction>0?'a':'d')
    keys.add(forward)
    if(approach<Math.min(35,132-gap.w)) {
      p.crossing={direction,target:direction>0?end+22:gap.x-22}
      press.add('k')
    } else press.delete('k')
    return
  }
}
