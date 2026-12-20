import { play } from './audio.js'
import { bossPorts } from './bosses.js'
import { applyEnemyHit } from './combat.js'
import { equipment } from './equipment.js'

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const lerp=(from,to,k)=>from+(to-from)*clamp(k,0,1)
function phase(e,g,name,duration) {
  e.combat={phase:name,at:g.time,duration,fired:0,from:e.x,height:e.y,componentHp:4,
    aim:g.p.x,aimY:g.p.y-16}
  e.beams=e.tell=e.electrodes=e.component=null
  e.lane=null
}
function recovery(g,e,extended) {
  phase(e,g,'recovery',extended?4.5:e.info.recovery)
  e.pose={release:1}
  e.round++
  e.flash=0
}

export function triggerBossDevice(g,d,element) {
  const s=g.challenge, e=s.target
  if (g.entering || g.result || d.spent || equipment[g.info.tools[0]].element!==element) return
  if (d.id!=='sluice' && (!s.conducting || s.lastEgg===e.round)) return
  s.lastEgg=e.round
  s.used++
  d.spent=true
  d.at=g.time
  const last=s.used===s.devices.length
  if(last) {
    recovery(g,e,true)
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

function hunter(g,e,index,u,wind,hot) {
  const c=e.combat, x=g.end
  const even=e.round%2===0
  const side=even?-1:1
  const goal=x+(even?387:127)
  e.face=side
  const angle=Math.sin(g.time*6.1)*0.09
  e.pose={left:{pivotX:-1,pivotY:0,angle},right:{pivotX:13,pivotY:1,angle:-angle}}
  if(wind) {
    e.x=lerp(c.from,goal,u)
    e.y=lerp(c.height,index===1?139:107,u)
  }
  if(index===0){
    const upper=hot?236:177
    const lower=hot?175:236
    const links=[[x+34,upper,x+215,upper],[x+280,lower,x+485,lower]]
    if (!wind) {
      e.x=lerp(c.from,x+(even?117:393),u*1.28)
      e.y=105+77*Math.sin(Math.min(1,u*1.28)*Math.PI)
      e.pose.rush=u<0.74
    }
    if (c.componentHp>0) {
      g.challenge.conducting=true
      e.component=[e.x+e.face*8,e.y+20]
      e.electrodes=links
      if (wind || u<0.3) e.tell=links
      else if (u<0.89) {
        e.beams=links
        if (!c.fired) { play('beam'); c.fired++ }
      }
    }
  } else if(index===1 && !wind) {
    e.x=c.from+side*Math.sin(u*Math.PI)*121
    e.y=132+Math.sin(u*6.28)*34
    if (c.fired<3 && u>=0.05+c.fired*0.34) {
      const [mx,my]=bossPorts(e)[0]
      const aim=Math.atan2(c.aimY-my,c.aim-mx)
      fan(g,e,mx,my,aim,3,0.29,143,{electric:true})
      c.fired++
    }
  } else if (!wind) {
    e.x=lerp(c.from,x+(even?117:393),u)
    if(c.fired<3 && u>0.08+c.fired*0.31) {
      round(g,e,e.x,e.y+16,0,193,{bomb:true,wait:0.64})
      c.fired++
      play('hatch')
    }
    if(hot && u>0.69) { e.y=108+75*Math.sin((u-0.69)*10);e.pose.rush=true }
  }
}

function crab(g,e,index,u,wind,hot) {
  const c=e.combat, x=g.end
  e.face=c.aim>x+256?1:-1
  const goal=x+(e.face<0?391:121)
  e.pose={jaw:{pivotX:-42,pivotY:-19,angle:wind?u*0.34:Math.sin(u*9)*0.27},
    right:{pivotX:45,pivotY:9,angle:Math.sin(g.time*7)*0.1}}
  if(wind) {
    e.x=lerp(c.from,goal,u)
    e.y=lerp(c.height,index===1?152:208,u)
    if(index===0) e.lane=[goal,x+(e.face<0?80:432),56]
    if(index===2) e.tell=[[-95,0,95].map(n=>clamp(c.aim+n,x+30,x+482)).flatMap(px=>[px,232])]
    return
  }
  if(index===0) {
    e.x=lerp(c.from,x+(e.face<0?102:410),u*1.46)
    if (hot && u>0.7) {
      e.x-=e.face*(u-0.7)*295
      e.pose.jaw.angle=-0.48
    }
  } else if(index===1){
    e.y=150-23*Math.sin(u*3.14)
    if(c.fired<3 && u>0.06+c.fired*0.31) {
      const [px,py]=bossPorts(e)[0]
      round(g,e,px,py,e.face*93,34-c.fired*45,{bubble:true,hp:2,life:4.3,
        splitAt:hot?g.time+1.17:0})
      play('bubble');c.fired++
    }
  } else if(!c.fired){
    e.pose.jaw.angle=-0.49
    for(const offset of [-111,0,111]) {
      const px=clamp(c.aim+offset,x+23,x+489)
      round(g,e,px,246,0,-271,{wait:0.8,geyser:true})
      round(g,e,px+13,38,0,94,{wait:1.29,gravity:325,rock:true})
    }
    g.shake=4
    play('stomp')
    c.fired++
  }
}

function kite(g,e,index,u,wind,hot) {
  const c=e.combat, x=g.end
  const dir=e.round%2===0?1:-1
  e.face=-1
  if(wind) {
    e.x=lerp(c.from,x+245+dir*60,u)
    e.y=lerp(c.height,105,u)
  }
  const spread=(index===0?97:index===2?56:123)*(wind?u:1)
  const tilt=0.18*Math.sin(g.time*6)
  e.pose={left:{pivotX:-19,pivotY:0,angle:tilt,dx:-spread},right:{pivotX:21,pivotY:0,angle:-tilt,dx:spread}}
  if(index===2 && !wind) e.x=x+256+dir*121*Math.cos(u*Math.PI)
  const [[lx,ly],[rx,ry]]=bossPorts(e)
  if(index===1) {
    if (!wind && c.fired<3 && u>0.04+c.fired*0.32) {
      const [mx,my]=c.fired%2?[rx,ry]:[lx,ly]
      fan(g,e,mx,my,Math.atan2(c.aimY-my,c.aim-mx),3,0.34,152,{electric:true})
      c.fired++
    }
    return
  }
  if (c.componentHp<=0) return
  g.challenge.conducting=true
  const paths=index===0 ? [[lx,ly,c.aim,243,rx,ry]] : [[lx,ly,lx+13,245],[rx,ry,rx-13,245]]
  e.component=[lx,ly]
  if(wind || u<0.22) e.tell=paths
  else if(u<0.87) {
    e.beams=paths
    if(!c.fired){play('beam');c.fired=1}
    if (hot && index===0 && u>0.65 && c.fired===1) {
      for(const side of [-1,1]) round(g,e,c.aim,235,side*96,0,{electric:true,life:1.1})
      c.fired++
    }
  }
}

export function soloBoss(g,e,dt) {
  const {time:t}=g
  if (!e.combat) phase(e,g,'windup',1.16)
  const c=e.combat, model=e.info.model
  const index=e.round%3
  const u=clamp((t-c.at)/c.duration,0,1)
  const hot=e.hp<=e.info.hp
  e.flash=Math.max(0,(e.flash||0)-dt)
  e.coreHit=Math.max(0,(e.coreHit||0)-dt)
  e.tell=e.beams=null
  g.challenge.conducting=false
  if(c.phase==='recovery') {
    // The exposed core must overlap the standing rifle ray (y=231).
    e.y=lerp(c.height,model==='kite'?223:221,u*4.5)
    e.face=g.p.x<e.x?-1:1
    if (u>=1) phase(e,g,'windup',hot?0.97:1.22)
    return
  }
  if(c.componentHp===0) {
    recovery(g,e,false)
    return
  }
  const wind=c.phase==='windup'
  if (model==='hunter') hunter(g,e,index,u,wind,hot)
  if (model==='crab') crab(g,e,index,u,wind,hot)
  if (model==='kite') kite(g,e,index,u,wind,hot)
  if (u<1) return
  if (wind) {
    const {aim,aimY,componentHp}=c
    phase(e,g,'attack',index===0?1.92:2.16)
    Object.assign(e.combat,{aim,aimY,componentHp})
    play('rush')
  } else recovery(g,e,false)
}
