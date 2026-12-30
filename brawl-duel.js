import { play } from './audio.js'
import { createEnemy } from './enemies.js'
import { floor } from './sectors.js'
import { entryProgress } from './rooms.js'
import { stepFeet, brawlScale, footCycle } from './stride.js'

const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
const unit=x=>clamp(x,0,1)
const ease=u=>u*u*(3-2*u)
export const officerNames={captain:'押运队长',instructor:'近卫教官'}

// The two sentries belong to the regular wave. The officer has a separate
// outcome and health bar and is never eligible for an instant execution.
export function enterShowdown(g) {
  const {brawl:b,p,room:r,time:t}=g
  // Step back from the crate as the captain drops off the truck. At the
  // prison the instructor emerges from the gate on the hero's far side.
  const dx=b.lin && p.x-r.x0>264?1:-1
  const door=b.lin?r.spawnPorts.find(port=>port.id==='a').x:r.props[0].x-33
  const retreat=b.lin?door+dx*clamp(Math.abs(p.x-door),82,138):Math.min(p.x,r.x0+185)
  const x=clamp(retreat-dx*125,r.x0+90,r.x1-90)
  const e=createEnemy(door,floor-14,b.lin?'instructor':'captain',g.info)
  Object.assign(e,{duelist:true,face:dx,duelPose:b.lin?1:2,gateLift:b.lin?0:1,y:b.lin?floor-14:floor-41,armed:true,id:3,base:floor-14,
    stun:0,slide:0,enteredAt:t,readyAt:t+1.43,tries:0,turn:0,kicks:0,
    hidden:false,blocking:false,guardUntil:0,downUntil:0,openedUntil:0,chain:0,highHits:0,
    riposteAt:-3,guardHit:-1,struckAt:-1,recoverAt:-1,recoverUntil:0,hurtAt:-2,step:0})
  b.showdown={phase:'enter',at:t,enemy:e,door,x,from:p.x,retreat,center:p.x}
  if(b.lin)b.showdown.shutter={phase:'warning',startedAt:t-.18}
  b.lastHit=-3
  b.scoreChain=0
  b.streak=b.lastStreak=b.call=null
  b.attack=b.buffer=null
  b.hintUntil=0
  p.face=-dx
  p.guard=p.crouch=p.moving=false
  p.dash=0
  g.enemies.push(e)
  g.emit('enemySeen',{enemy:e})
  play('hammerWind')
}

export function showdownScene(g) {
  const {brawl:b,time:t,p}=g,d=b.showdown,e=d.enemy
  const age=t-d.at
  b.buffer=null
  if(d.phase==='enter'){
    const u=unit((age-(b.lin?.56:.14))/(b.lin?.39:.65))
    const back=unit(age/.77)
    const start=p.x
    p.x=d.from+(d.retreat-d.from)*ease(back)
    p.moving=back<1 && d.from!==d.retreat
    stepFeet(p,p.moving?(p.x-start)*p.face:0,brawlScale*footCycle)
    e.x=d.door+(d.x-d.door)*ease(u)
    if(b.lin){
      // Rise behind the real gate. Only step past its sill once open.
      e.gateLift=entryProgress(t-d.shutter.startedAt)
      e.duelPose=u<1?(u && u<.5?16:1):age<1.02?3:15
      if(age>.59)d.shutter.phase='exit'
    } else {
      e.y=floor-14-27*(1-u*u)-14*4*u*(1-u)
      e.duelPose=u<1?(u<.13?2:16):age<.97?3:15
      if(u===1 && !d.landed) {
        d.landed=true
        g.burst(e.x,floor,7,'#fbe098')
        play('stomp')
      }
    }
    if(age<1.23)return
    e.duelPose=0
    d.phase='fight'
    d.at=t
    e.readyAt=t+.38
    p.safe=Math.max(p.safe,.28)
    b.hint=b.lin?'看清第二刃  ·  躲过末刺后，后 + K 挑空':'重棍落空后，后 + K 挑空  ·  W + J / K 追击'
    b.hintUntil=t+4.2
    play('rush')
    return
  }
  if(age<.68)return
  d.phase='won'
  b.cleared=true
  b.waitForJRelease=true
  b.hint='靠近'+(b.lin?'军备箱':'押运箱')+'，重新按 J 选枪'
  b.hintUntil=t+5
  play('ping')
}

export function finishShowdown(g) {
  const {brawl:b,time:t,p}=g,d=b.showdown
  d.enemy.x=clamp(d.enemy.x,g.room.x0+35,g.room.x1-35)
  d.phase='ko'
  d.at=t
  b.attack=b.buffer=b.call=null
  b.hintUntil=0
  p.guard=p.moving=p.crouch=false
  p.vy=p.dash=0
  p.y=floor
  p.ground=true
  p.face=Math.sign(d.enemy.x-p.x)||p.face
  p.safe=1
  g.emit('showdownWon',{kind:d.enemy.kind})
  play('barrageImpact')
}

export function resetOfficer(e,t) {
  e.blocking=true
  e.crouchBlock=false
  e.swing=null
  e.chain=0
  e.secondBlade=false
  e.duelPose=12
  e.downUntil=t+.32
  e.stun=.3
  e.openedUntil=0
  e.guardUntil=t+.83
  e.readyAt=t+.83
  e.kicks=0
}

export function officerHit(g,e,action) {
  const t=g.time
  e.hurtAt=t
  e.recoverUntil=e.guardUntil=0
  e.swing=null
  e.secondBlade=false
  if (!e.hp)return
  // Repeated high hits teach the officer to cover the next
  // approach. Low attacks or a throw still beat that visible stance.
  const high=action==='jab'||action==='hook'||action==='smash'||action==='drive'
  e.highHits=high?e.highHits+1:0
  if(action==='recoil'||action==='pursuit'||action==='throw'||action==='flurry'||
    action==='chainPunch'||action==='swallowDrop'||action==='ultimate')return
  e.chain=e.chain && t-e.chainAt<.58?e.chain+1:1
  e.chainAt=t
  e.slide=clamp(e.slide,-18,18)
  if (e.chain===3 || action==='sweep') {
    e.slide=54*(Math.sign(e.x-g.p.x)||g.p.face)
    resetOfficer(e,t)
    e.crouchBlock=action==='sweep'
  }
}

// Gold is a committed heavy swing, turquoise is a thrust. Neither reuses
// the red flash which promises an instant kill in the rest of the stage.
export function officerParry(g,e) {
  const {brawl:b,time:t}=g
  if(!e.crouchBlock && t-e.riposteAt<1.28){
    // A second high strike hits the crossguard, not a second riposte
    // swallowed by the player's hit protection. Keep the low lane open.
    e.guardUntil=e.readyAt=t+.5
    e.slide=-e.face*19
    return
  }
  e.guardUntil=0
  e.kicks=0
  e.face=Math.sign(g.p.x-e.x)||e.face
  e.highHits=e.crouchBlock?0:2
  b.buffer=null
  b.nextSwing=Math.max(b.nextSwing,t+.33)
  windup(g,e,'reply')
}

// A move commits to a direction and a marked impact point at wind-up.
// The reach includes the edge of the victim. The solid blade / staff ends
// a few pixels before it. Step distance is limited by the actual deck.
const moves={
  smash:{delay:.82,drive:.24,step:22,reach:50,height:48},
  jab:{delay:.43,drive:.16,step:16,reach:43,height:36},
  cut:{delay:.46,drive:.21,step:32,reach:39,height:36},
  thrust:{delay:.5,drive:.2,step:49,reach:49,height:32},
  reply:{delay:.36,drive:.16,step:32,reach:41,height:36}
}

function windup(g,e,move) {
  const {time:t,p,room:r}=g
  const {delay,drive,step,reach,height}=moves[move]
  const offset=clamp((p.x-e.x)*e.face-26,0,step)
  const to=clamp(e.x+e.face*offset,r.x0+20,r.x1-20)
  e.swing={move,at:t,due:t+delay,duration:delay,drive,from:e.x,to,end:to+e.face*reach,height}
  e.blocking=e.crouchBlock=false
  e.duelPose=move==='smash'?16:move==='thrust'?18:4
  play(move==='smash'?'hammerWind':e.kind==='instructor'?'twinAir':'swish')
}

function chargePose(s,left) {
  if(s.move==='smash')return left>.67?16:left>.32?17:left>.17?6:left>.05?18:7
  if(s.move==='thrust')return left>.16?18:left>.07?17:7
  if(s.move==='cut')return left>.19?4:left>.07?17:5
  return left<.06?5:4
}

function resolveSwing(g,e,s,addRage) {
  const {p,time:t,brawl:b}=g
  const heavy=s.move==='smash', first=s.move==='cut', last=s.move==='thrust'
  const front=(p.x-e.x)*e.face
  const contact=front>=-7 && (p.x-s.end)*e.face<=0 && floor-p.y<s.height
  if(heavy) {
    g.burst(s.end-e.face*12,floor-2,14,'#ffbc56',65)
    g.shake=3
  }
  e.duelPose=heavy||last?7:5
  if(heavy && !contact)play('slam')
  let counterHit=false
  if(contact && p.safe<=0 && !p.dash) {
    if(p.guard && p.face===-e.face) {
      b.blockAt=t
      addRage(g,7)
      if(b.blade)play(e.kind==='instructor'?'parry':'clash')
      else play(e.kind==='instructor'?'backhand':'boot',0,true)
      g.burst(p.x+p.face*9,p.y-22,8,'#a1eaff')
    } else {
      g.hurt(p,{source:e,damage:heavy?18:last?17:first?10:12})
      addRage(g,20)
      b.stun=.25
      b.attack=b.buffer=null
      counterHit=s.move==='reply' && e.highHits>0
      if(counterHit)e.riposteAt=t
      b.knockback=e.face*(counterHit?31:14)
    }
  }
  e.swing=null
  e.stroke=s
  e.recoverAt=t
  e.recoverUntil=t+(first?.15:heavy?.85:last?.78:counterHit?.16:.42)
  e.readyAt=e.recoverUntil+.12
  e.openedUntil=first||counterHit?0:e.recoverUntil
  e.secondBlade=first
  if(!counterHit)e.highHits=0
  e.struckAt=t
  if(!first)e.turn++
}

export function officerStep(g,e,dt,addRage) {
  const {time:t,p,room:r}=g
  const lin=e.kind==='instructor'
  if (t<e.downUntil){e.duelPose=e.downUntil-t>.13?11:12;return}
  if (e.stun>0) {e.duelPose=8;return}
  const gap=Math.abs(p.x-e.x)
  const face=Math.sign(p.x-e.x)||e.face
  if (e.swing) {
    const s=e.swing, left=s.due-t
    if(left<=s.drive)e.x=s.from+(s.to-s.from)*ease(unit(1-left/s.drive))
    e.duelPose=chargePose(s,left)
    if(left<=0)resolveSwing(g,e,s,addRage)
    return
  }
  if(t<e.recoverUntil){
    const u=(t-e.recoverAt)/(e.recoverUntil-e.recoverAt)
    if(e.stroke.move==='smash')e.duelPose=u<.48?7:u<.84?19:3
    if(e.stroke.move==='thrust')e.duelPose=u<.28?7:u<.74?19:3
    return
  }
  if(e.secondBlade){
    e.secondBlade=false
    windup(g,e,'thrust')
    return
  }
  // Finish the committed swing before turning. Under pressure, keep
  // the guard up while stepping back into the middle of the platform.
  e.face=face
  if(e.highHits>=2 && t>=e.guardUntil && gap<80){
    e.guardUntil=t+.54
    e.readyAt=e.guardUntil
    e.crouchBlock=false
    e.highHits=0
  }
  e.blocking=t<e.guardUntil
  if(e.blocking) {
    e.duelPose=e.crouchBlock?3:2
    const wall=face>0?e.x-r.x0:r.x1-e.x
    if(!e.crouchBlock && (wall<110 || gap>31) && gap>18 && e.guardUntil-t<.49){
      const stride=Math.min(gap-18,dt*(lin?136:98))
      e.x+=face*stride
      e.step+=stride/9
      if(Math.floor(e.step)%2)e.duelPose=lin?16:1
    }
    return
  }
  e.crouchBlock=false
  if(t<e.readyAt){e.duelPose=0;return}
  const move=lin?'cut':e.turn%3===1?'jab':'smash'
  const reach=lin?69:move==='jab'?52:66
  if(gap>reach) {
    e.step+=dt*(lin?12:9)
    e.x+=face*dt*(lin?110:78)
    if(!lin && gap<=100){e.blocking=true;e.duelPose=2;return}
    e.duelPose=Math.floor(e.step)%2?1:16
    return
  }
  if(!lin && e.tries++%2===1) {
    e.blocking=true
    e.kicks=0
    e.duelPose=2
    e.guardUntil=t+.46
    return
  }
  windup(g,e,move)
}
