import { play } from './audio.js'
import { pincerStep, pincerRest } from './pincer.js'
import { bossPorts } from './bosses.js'
import { applyEnemyHit } from './combat.js'
import { equipment } from './equipment.js'

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const lerp=(from,to,k)=>from+(to-from)*clamp(k,0,1)
function phase(e,g,name,duration) {
  e.combat={phase:name,at:g.time,duration,fired:0,from:e.x,height:e.y,componentHp:4,
    aim:g.p.x,hot:e.hp<=e.info.hp,face:e.face}
  e.beams=e.tell=e.electrodes=e.component=null
  e.lane=null
}
function recovery(g,e,extended) {
  g.challenge.conducting=false
  const before=e.pose
  phase(e,g,'recovery',extended?4.5:e.info.recovery)
  Object.assign(e.combat,{before,shorted:extended})
  e.pose={...before,release:0,rush:false,curtain:0}
  e.round++
  e.flash=0
}

export function triggerBossDevice(g,d,element) {
  const s=g.challenge, e=s.target
  if (g.entering || g.result || d.spent || equipment[g.info.tools[0]].element!==element) return
  if (d.id!=='sluice' && (!s.conducting || s.lastEgg===e.round || e.combat.componentHp===0)) return
  s.lastEgg=e.round
  s.used++
  if(d.id==='groundRod')d.fallSide=Math.sign(d.x-g.p.x)||g.p.face
  d.spent=true
  d.at=g.time
  const last=s.used===s.devices.length
  if(last) {
    if(d.id==='sluice')pincerRest(g,e,true)
    else recovery(g,e,true)
    s.conducting=false
    for(const shot of g.shots) if(shot.bossShot) shot.hp=0
    s.interruptedAt=g.time
  }
  g.shake=last?7:4
  const damage=e.info.hp*(d.id==='sluice'?0.5:0.25)
  g.message(d.id==='sluice'?'泄洪冲击  ·  瞄准软腹':last?'二次反噬  ·  瞄准金环':'反噬成功  ·  再找下一个节点',1.6)
  g.burst(e.x,e.y,23,'#bcfeff',67)
  g.emit('bossEgg',{boss:e,device:d})
  applyEnemyHit(g,e,{kind:'environment',egg:true,owner:g.p,damage,x:e.x,y:e.y})
  play('shortCircuit')
}

function round(g,e,x,y,vx,vy,traits={}) {
  e.flash=0.1
  g.shots.push({x,y,vx,vy,enemy:true,bossShot:true,...traits})
}
function fan(g,e,x,y,angle,count,spread,speed,traits) {
  for(let i=0;i<count;i++) {
    const a=angle+spread*(i-(count-1)/2)
    round(g,e,x,y,Math.cos(a)*speed,Math.sin(a)*speed,traits)
  }
  play('volley')
}

const ease=u=>u*u*(3-2*u)
const ramp=v=>ease(clamp(v,0,1))

// The plane reels out its own electrode. The four arresting posts are
// permanent pieces of the runway. Both contacts and sparks use these spans.
export function harborLeads(x,hot){
  return [[x+34,hot?236:177,x+215,hot?236:177],[x+280,hot?175:236,x+485,hot?175:236]]
}

function gunBeat(g,e,wind,u,beat,x,y,spread,speed){
  const c=e.combat
  const due=wind?(1-u)*c.duration+.12*2.16:(beat-u)*c.duration
  if(due>.4)return
  if(!c.point)c.point=[g.p.x,g.p.y-16]
  const aim=Math.atan2(c.point[1]-y,c.point[0]-x)
  e.pose.fan=[x,y,aim,due,spread]
  if(!wind && due<=0){
    fan(g,e,x,y,aim,3,spread,speed,{electric:true})
    c.fired++
    c.point=null
  }
}

function hunter(g,e,index,u,wind,hot) {
  const c=e.combat, x=g.end
  const left=e.round%2===0,side=left?-1:1
  const goal=x+(left?387:127)
  const turn=wind && c.face!==side
  const bank=turn?ramp(u/.38):1
  e.face=bank<.5?c.face:side
  if(wind) {
    e.x=lerp(c.from,goal,ease(u))
    e.y=lerp(c.height,index===1?137:107,ease(u))
  }
  const sweep=wind?ramp(u*2.8):1
  e.pose={sweep,bank,release:0,hot}
  if(index===0){
    const links=harborLeads(x,hot)
    if (!wind) {
      const run=ramp(u*1.28)
      e.x=lerp(c.from,x+(left?117:393),run)
      e.y=107+(hot?90:75)*Math.sin(run*Math.PI)
      e.pose.rush=u>.12 && u<.69
    }
    if (c.componentHp>0) {
      g.challenge.conducting=true
      const drop=wind?sweep:1
      e.component=[e.x+e.face*8,e.y+16+7*drop]
      e.electrodes=links
      if (wind || u<.3) e.tell=links
      else if (u<.89) {
        e.beams=links
        if (!c.fired) { play('beam'); c.fired++ }
      }
    }
  }else if(index===1) {
    if(!wind){
      e.x=c.from+side*Math.sin(u*Math.PI)*116
      e.y=137+Math.sin(u*Math.PI*2)*34
    }
    if(c.fired===3)return
    const [mx,my]=bossPorts(e)[0]
    gunBeat(g,e,wind,u,.12+c.fired*.34,mx,my,.29,143)
  }else if(!wind) {
    const run=ease(u)
    e.x=lerp(c.from,x+(left?117:393),run)
    if(hot && u>.62){
      e.y=107+85*Math.sin((u-.62)*Math.PI/.38)
      e.pose.rush=u<.91
    }
    if(c.fired===3)return
    const beat=.15+c.fired*.31
    if(beat-u<.17){
      if(!c.drop){
        // The projected deck marker is fixed before the bomb leaves its
        // hardpoint. A side step after the lock is enough.
        const exit=lerp(c.from,x+(left?117:393),ease(beat))+side*8
        c.drop=clamp(g.p.x+(c.fired===1?side*38:0),Math.max(exit-89,x+16),Math.min(exit+89,x+496))
      }
      e.pose.drop=c.drop
    }
    if(u>=beat){
      const mx=e.x+e.face*8,my=e.y+22
      const gravity=378,vy=36
      const fall=(Math.sqrt(vy*vy+2*gravity*(248-my))-vy)/gravity
      const landing=c.drop
      round(g,e,mx,my,(landing-mx)/fall,vy,{bomb:true,gravity,landing})
      c.fired++
      c.drop=0
      play('hatch')
    }
  }
}

function wingPose(gap,tilt,height,hot){
  return {
    left:{pivotX:-20,pivotY:3,angle:tilt,dx:20-gap,dy:height},
    right:{pivotX:27,pivotY:3,angle:-tilt,dx:gap-27,dy:height},
    gap,tilt,height,hot
  }
}

// Below the left HUD the fragile emitter remains visible throughout its
// pass. The middle of the screen stays clear for the countdown and bars.
function clearHud(e,x){
  const tip=e.x-x-20+e.pose.left.dx
  e.pose.left.dy+=ramp((180-tip)/49)*ramp((178-e.y)/52)*56
}

function kite(g,e,index,u,wind,hot) {
  const c=e.combat,x=g.end
  const dir=e.round%2===0?1:-1
  e.face=-1
  const goal=index===2?256+dir*105:256+dir*42
  if(wind) {
    e.x=lerp(c.from,x+goal,ease(u))
    e.y=lerp(c.height,105,ease(u))
  }
  const opening=wind?ramp(u/.82):1
  const gap=lerp(39,index===0?116:index===2?79:131,opening)
  const tilt=.10+.18*opening+.08*Math.sin(g.time*5)
  const height=-4-opening*(index===1?21:10)
  if(index===2 && !wind)e.x=x+256+dir*105*Math.cos(u*Math.PI)
  e.pose=wingPose(gap,tilt,height,hot)
  clearHud(e,x)
  const [[lx,ly],[rx,ry]]=bossPorts(e)
  if(index===1) {
    if(c.fired===3)return
    const [mx,my]=c.fired%2?[rx,ry]:[lx,ly]
    gunBeat(g,e,wind,u,.12+c.fired*.32,mx,my,.34,152)
    return
  }
  if(c.componentHp<=0)return
  g.challenge.conducting=true
  const apex=clamp(c.aim,x+goal-88,x+goal+88)
  const edge=Math.sign(c.aim-apex)
  if(index===0 && (hot || edge))e.pose.returnArc=apex
  const paths=index===0?[[lx,ly,apex,243,rx,ry]]:[[lx,ly,lx+13,245],[rx,ry,rx-13,245]]
  e.component=dir>0?[lx,ly]:[rx,ry]
  if(wind || u<.22)e.tell=paths
  else if(u<.87){
    e.beams=paths
    if(!c.fired){play('beam');c.fired=1}
    if((hot || edge) && index===0 && u>.65 && c.fired===1){
      for(const side of hot?[-1,1]:[edge])round(g,e,apex,235,side*116,0,{electric:true,life:1.7})
      c.fired++
    }
  }
  e.pose.curtain=index===2?-dir:0
}

function descend(g,e,c){
  const k=ramp((g.time-c.at)/.43)
  const falcon=e.info.model==='kite'
  const low=falcon?223:221
  e.y=lerp(c.height,low,k)
  e.face=c.face
  const old=c.before
  if(falcon)e.pose=wingPose(lerp(old.gap,39,k),lerp(old.tilt,.23,k),lerp(old.height,-4,k),c.hot)
  else e.pose={sweep:lerp(old.sweep,0,k),bank:1,hot:c.hot}
  if(falcon)clearHud(e,g.end)
  e.pose.release=k
  e.pose.shorted=c.shorted
  if(c.shorted && !c.landed && k===1){
    c.landed=true
    play('hammerHit')
    g.shake=3.5
    g.burst(e.x,246,16,'#88efff',68)
  }
}

export function soloBoss(g,e,dt) {
  if(e.info.model==='crab')return pincerStep(g,e,dt)
  const {time:t}=g
  if (!e.combat) phase(e,g,'windup',1.16)
  const c=e.combat, model=e.info.model
  const index=e.round%3
  const u=clamp((t-c.at)/c.duration,0,1)
  const hot=c.hot
  e.flash=Math.max(0,(e.flash||0)-dt)
  e.coreHit=Math.max(0,(e.coreHit||0)-dt)
  e.tell=e.beams=null
  g.challenge.conducting=false
  if(c.phase==='recovery') {
    // The exposed core must overlap the standing rifle ray (y=231).
    descend(g,e,c)
    if (u>=1) phase(e,g,'windup',e.hp<=e.info.hp ? .97 : 1.22)
    return
  }
  if(c.componentHp===0) {
    recovery(g,e,false)
    return
  }
  const wind=c.phase==='windup'
  if (model==='hunter') hunter(g,e,index,u,wind,hot)
  if (model==='kite') kite(g,e,index,u,wind,hot)
  if (u<1) return
  if (wind) {
    const {aim,point,componentHp}=c
    phase(e,g,'attack',index===0?1.92:2.16)
    Object.assign(e.combat,{aim,point,componentHp,hot})
    play('rush')
  } else recovery(g,e,false)
}
