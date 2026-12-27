import { floor } from './sectors.js'
import { play, battleMix, mechanicalSound } from './audio.js'

const clamp=n=>Math.min(1,Math.max(0,n))
const ease=u=>{
  const s=clamp(u)
  return s*s*(3-2*s)
}

// The muzzle points along the launch velocity. At a fixed flight time the
// aim point is the landing spot minus the gravity displacement.
export const flight=.83
export const gravity=390
export function aimFurnace(e,c,t) {
  let aim=0
  if(e.round%3===1){
    if(c.phase==='windup'){
      const dx=c.marked-e.x,dy=floor-e.y+1-gravity*flight*flight/2
      const target=Math.atan2(-dy,-dx)
      aim=target*ease((t-c.at)/.34)
    }else if(c.phase==='attack')aim=c.angle*(1-ease((t-c.at-.28)/.46))
  }
  e.pose.gun={pivotX:0,pivotY:-1,angle:aim}
}

export function barrelTip(e) {
  const a=e.pose.gun.angle
  return {x:e.x-49*Math.cos(a),y:e.y-1-49*Math.sin(a)}
}

// A late shield returns the live ball. A normal block, dash or a ball
// touching the ground continues to use the regular hit and wave rules.
export function ricochet(g,shot) {
  const e=g.reactor.tracked[0]
  const tip=barrelTip(e)
  const duration=Math.max(.16,Math.hypot(tip.x-shot.x,tip.y-shot.y)/600)
  g.burst(shot.x,shot.y,16,'#fff0a5',44)
  play('armorPing')
  return {x:shot.x,y:shot.y,fromX:shot.x,fromY:shot.y,vx:-shot.vx,vy:-shot.vy,
    forgeReturn:true,start:g.time,duration}
}

export function returningIron(g,b,dt){
  const e=g.reactor.tracked[0]
  const tip=barrelTip(e)
  const u=clamp((g.time-b.start)/b.duration)
  const x=b.fromX+(tip.x-b.fromX)*u
  const y=b.fromY+(tip.y-b.fromY)*u-19*4*u*(1-u)
  b.vx=(x-b.x)/dt
  b.vy=(y-b.y)/dt
  b.x=x
  b.y=y
  return u<1
}

// All measurements in world pixels. The casting, the hanging intake and
// the pressure shoe occupy different depths. Only the descending shoe and
// the foreground pump can touch the player. The casing still takes shots.
export function casting(e) {
  return {x:e.arena.x0+172+(e.x-e.arena.x0-370)*.23,y:13+(e.y-178)*.31,w:356,h:162}
}
export function ironHit(e,x,y,dx,dy){
  const b=casting(e)
  const u=x-b.x,v=y-b.y
  return u>=-dx && u<=b.w+dx && v>=65-dy && v<=b.h+dy &&
    (u>75-dx || v<144+dy && (v<99+dy || v>114-dy || u>45-dx))
}
export const stampDelay=1.1
export const stampWidth=92
const arc=.84, release=2.09, end=2.55
export function ramPose(e){
  const ram=e.ram
  const start=e.arena.x0+364
  if(!ram)return {x:start,y:floor-2,k:0}
  const {age}=ram
  const reach=ease(age/.54)*(1-ease((age-release)/(end-release)))
  const lift=ease(age/.48)*(1-clamp((age-arc)/(stampDelay-arc))**2)
  const up=ease((age-release)/.18)*(1-ease((age-release-.19)/.27))
  return {x:start+(ram.x-start)*reach,y:floor-2-133*lift-78*up,k:reach}
}
function crushDeck(g,r){
  const s=r.bridge
  r.crushedAt=g.time
  // The room and Game.platforms share the shelf, but have separate arrays.
  // Remove it from both; the next attempt rebuilds from the stage definition.
  g.room.platforms=g.room.platforms.filter(p=>p!==s)
  g.platforms=g.platforms.filter(p=>p!==s)
  for(const item of g.room.items) {
    if(item.x<s.x || item.x>s.x+s.w || item.y>s.y)continue
    r.falling={item,x:item.x,y:item.y}
  }
  const p=g.p
  if(p.ground && p.y===s.y && p.x>=s.x-5 && p.x<=s.x+s.w+5){
    p.ground=false
    p.jumps=1
  }
}
export function furnaceStep(g,e) {
  const {reactor:r,p,time}=g
  if(r.falling) {
    const {item,x,y}=r.falling
    const elapsed=time-r.crushedAt
    item.x=x+38*clamp(elapsed/.5)
    item.y=Math.min(floor-19,y-55*elapsed+370*elapsed**2)
    if(item.y===floor-19)r.falling=null
  }
  const state=e.combat
  if(!e.ram && e.round%3===0 && state.phase==='attack' && time-state.at>=1.22){
    const first=r.crushedAt===undefined
    const x=first?r.bridge.x+r.bridge.w/2:
      Math.max(g.room.x0+160,Math.min(g.room.x1-52,p.x))
    e.ram={x,at:time,age:0,first,exposed:false}
    mechanicalSound('lift',.25)
    battleMix(.51)
    if(first)g.message('炉架松动 · 跳开！',.83)
  }
  const ram=e.ram
  if(!ram)return
  const prev=ram.age
  ram.age=time-ram.at
  if(prev<.43 && ram.age>=.43)play('rivet')
  if(prev<.77 && ram.age>=.77){
    play('hammerWind')
    battleMix(.23)
  }
  const pan=(ram.x-g.room.x0-256)/376
  const sole=ramPose(e).y
  if(ram.first && r.crushedAt===undefined && ram.age>=arc && sole>=r.bridge.y){
    crushDeck(g,r)
    mechanicalSound('shear',pan)
    g.burst(ram.x,r.bridge.y,19,'#ffce6b',36)
  }
  if(prev<stampDelay && ram.age>=stampDelay){
    ram.exposed=true
    g.shake=7
    g.burst(ram.x,floor-5,25,'#ff9822',58)
    mechanicalSound('foot',pan)
    if(ram.first)g.message('巨足卡住 · 瞄准金环！',.94)
  }
  // A single sweep, including the frames that cross the shelf. Standing
  // beside a lodged foot is safe. A shield stops the hit, not the collapse.
  if(ram.age>=arc && prev<stampDelay && !ram.touched &&
    Math.abs(p.x-ram.x)<=stampWidth/2 && p.y>floor-182 &&
    p.y-(p.crouch?13:29)<=sole) {
    ram.touched=true
    g.hurt(p,{source:ram})
  }
  if(prev<stampDelay+.15 && ram.age>=stampDelay+.15)battleMix(1)
  if(ram.age>=release)ram.exposed=false
  if(ram.age>=end)e.ram=null
}

// A jet stops on the underside of a solid platform. Walking underneath it
// is still dangerous. The broken segment stops protecting on the hit tick.
export function blockGeyser(g,b) {
  for(const s of g.room.platforms){
    if(!s.ground && b.x>=s.x && b.x<=s.x+s.w && b.y<=s.y+7){
      g.burst(b.x,s.y+6,4,'#ffbd76',12)
      return true
    }
  }
  return false
}
