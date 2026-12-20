import { piece, fighterFrame, drawMainGun } from './solo-art.js'
import { enterDeck } from './entry-art.js'
import { glow, rect, line, ramp } from './render.js'
import { drawStride } from './sprites.js'
import { floor } from './sectors.js'
import { launchFrames, launchLift, launchTravel } from './martial-frames.js'
import { brawlHealth, ultimateTiming, rearContact } from './brawl.js'
import { breakout, cleaverStrike, linCounter, twinStance, twinStrike, twinCatch } from './brawl-motion.js'
import { flurryCooldown } from './flurry.js'
import { shipBlade } from './shipblade.js'
import { drawSignature, drawThrow, flyingKicks, fallen, techniqueFrame, techniquePose, kneeLift } from './martial-art.js'

const rows = {scrapper:0,baton:4,wardenGuard:8,shade:12}
const heights = [43,40,41,46,42,30,31,41,42,43,51,37]
const feet = [0.51,0.39,0.43,0.5,0.34,0.43,0.42,0.49,0.49,0.39,0.52,0.39]
const poses = {jab:1,hook:2,kick:4,rise:3,sweep:5,air:6}
const tint = (b) => b.lin?'#64faff':'#ffb330'
const ease = n=>Math.min(1,Math.max(0,n))

function arc(c,x,y,r,from,to,width,color) {
  c.beginPath()
  c.arc(x,y,r,from,to)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function shadow(c,x,y,w) {
  c.fillStyle='#061125bb'
  c.beginPath()
  c.ellipse(x,y,w,2.2,0,0,Math.PI*2)
  c.fill()
}

function enemyPose(e,striking) {
  if (e.kind==='baton') return striking?3:e.swing?2:e.blocking?1:0
  return (e.armed?2:0) + Number(striking)
}

// Foot pivots are independent of the weapons. The two thrusts have most
// of their width in front of the body, while the raised pose leans back.
const swordPoses = {
  dao: [[44,0.46],[42,0.33],[49,0.60],[40,0.30]],
  staff:[[47,0.39],[68,0.53],[48,0.65],[46,0.30]],
  boarders:[[50,0.48],[42,0.33],[41,0.52],[40,0.425]]
}

// Guard relative to the same actor pivot used for the feet.
const swordGrip = {
  dao:[[8.8,-23,-0.6],[33.4,-23.7,0],[-9.3,-44,3.05],[22.3,-11.2,0.25]],
  boarders:[[-6.1,-44,-0.33],[31.5,-26.3,0]]
}
function armedPose(c,group,index,flash=false) {
  const [height,pivot]=swordPoses[group][index]
  const hand = swordGrip[group] && swordGrip[group][index]
  if (hand) shipBlade(c,...hand,'grip')
  fighterFrame(c,group+index,0,0,height,pivot,flash)
  if (hand) shipBlade(c,...hand,'edge')
}

function heldBlade(c,kind,x,y,angle,w,flip=1) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(1,flip)
  if (kind===0) shipBlade(c,6,0,0)
  else piece(c,'sidearms'+kind,w*0.368,0,w,w*(kind===0?0.174:0.168))
  c.restore()
}

function carry(c,p,t) {
  const i=p.ground?Math.floor(t*14)%4:4
  const [x,y,backX,backY]=luHands[i]
  if (i===2) heldBlade(c,0,backX,backY,Math.PI+0.25,39,-1)
  drawStride(c,p,t)
  if (i!==2) heldBlade(c,0,x,y,-0.35+Math.sin(t*15)*0.14,39)
}
const luHands=[[13,-26],[14,-28],[10,-24,-15,-26],[14,-27],[11,-23]]

function crewPose(c,e,striking,h,hit=false) {
  const frame=enemyPose(e,striking)
  if (e.kind==='baton') return armedPose(c,'staff',frame,hit)
  if(e.armed && e.kind!=='wardenGuard')
    return armedPose(c,'boarders',(e.kind==='shade'?2:0)+Number(striking),hit)
  fighterFrame(c,'crew'+(rows[e.kind]+frame),0,0,h,striking?0.39:0.49,hit)
  if(e.kind==='wardenGuard') {
    if(e.armed) {
      if (striking) heldBlade(c,2,20,-25,0.05,30)
      else heldBlade(c,2,-3,-20,-0.31,30)
    } else {
      const [x,y,dx,dy]=striking?[15,-27,24,-3]:[0,-21,15,-22]
      line(c,'#0b1225',4,x,y,x+dx,y+dy)
      line(c,'#6379a2',2.3,x,y,x+dx,y+dy)
      line(c,'#a8eafa',1,x+dx*0.2,y+dy*0.2,x+dx,y+dy)
    }
  }
}

function fighter(c,e,t) {
  if (e.entry && e.entry.phase==='warning') return
  const entering=e.entry ? ease((t-e.entry.startedAt-0.35)/0.4) : 1
  const wind=e.swing ? ease((t-e.swing.at)/e.swing.duration) : 0
  const danger=e.swing && e.swing.red
  const striking = t-e.struckAt<0.21 || wind>0.9
  const h=e.kind==='baton'?45:e.kind==='shade'?39:41
  const x=e.x, y=e.y+14
  if (e.launch) {
    shadow(c,x,floor,14)
    fallen(c,e.kind,2,x,y-17,e.launch.dx,(e.launch.frame-14)*.018,1,e.hit>.035)
    rect(c,'#14162a',x-11,y-40,22,3)
    rect(c,'#ff835f',x-10,y-39,20*e.hp/e.max,1.5)
    return
  }
  if (t<e.downUntil) {
    shadow(c,x,floor,20)
    const tipping=t<e.downUntil-0.36
    fallen(c,e.kind,tipping?2:3,x,floor-(tipping?17:8),-e.face,0,1,e.hit>0.03)
    if (e.hp) {
      rect(c,'#14162a',x-11,floor-26,22,3)
      rect(c,'#ff835f',x-10,floor-25,20*e.hp/e.max,1.5)
    }
    return
  }
  if (e.hidden) {
    for(let i=0;i<4;i++) {
      const s=(t*4+i)%4, px=x-e.face*s*7
      glow(c,'#9870ff',px,y-1,10,4,1-s/4)
      rect(c,'#d2bcff',px-2,y-1-i%2*2,4,1.3)
    }
  } else if (Math.abs(y-floor)<4) shadow(c,x,floor,15)
  c.save()
  c.translate(x,y)
  c.scale(e.face*(0.78+entering*0.22),0.78+entering*0.22)
  if (e.hidden) c.globalAlpha=0.24+0.06*Math.sin(t*24)
  if (e.crouchBlock && e.blocking) c.scale(1,0.71)
  if (danger) {
    glow(c,'#ff173e',0,-19,42,44,0.88)
    glow(c,'#ff3936',15,-29,22,20,0.92)
  }
  if (e.stun>0) {
    // Leave the torso at the point of contact until the hit freeze ends.
    const lean=Math.min(.63,e.stun*1.04)*ease(1-e.hit/.07)
    c.translate(0,-15*Math.sin(lean))
    c.rotate(-lean)
  }
  else if (wind) {c.translate(wind>0.85?5:-wind*4,0); c.rotate(wind>0.85?0.22:-wind*0.21)}
  else if (!e.blocking && !striking) {
    const stride=Math.sin(t*16+e.origin)
    c.translate(stride*0.75,-Math.abs(stride)*1.3)
    c.rotate(stride*0.048)
  }
  crewPose(c,e,striking,h,e.hit>0.02)
  if (e.blocking) {
    const light=t-e.guardHit<0.2
    arc(c,-1,-21,21,-1.05,1.05,light?1.8:1.05,light?'#ffffff':'#6ce6ff')
    arc(c,-1,-21,23,-0.65,0.65,.6,'#1f84ff99')
    glow(c,'#3e98ff',18,-21,10,22,0.68)
  }
  if (danger) {
    const perfect = e.swing.due-t <= 17/60
    const v=perfect?'#fff8c2':'#ff4b53'
    const d=10-4*wind
    line(c,'#461724',4,17-d,-29,17+d,-29)
    line(c,v,1.8,17-d,-29,17+d,-29)
    line(c,v,1.8,17,-29-d,17,-29+d)
    rect(c,'#fc2044',-4,-h-15,8,13)
    rect(c,v,-1,-h-13,2,6)
    rect(c,v,-1,-h-6,2,2)
  } else if (wind>0.28) glow(c,'#ffad31',16,-21,10,10,wind)
  c.restore()
  if (!e.hidden && e.hp<e.max && e.hp>0) {
    rect(c,'#14162a',x-11,y-h-4,22,3)
    rect(c,'#ff835f',x-10,y-h-3,20*e.hp/e.max,1.5)
  }
}

function heroFrame(c,p,index) {
  if (index>=8) {
    if (p.pilot==='lin') return twinCatch(c,index===11)
    return armedPose(c,'dao',index-8)
  }
  fighterFrame(c,p.pilot+index,0,0,heights[index],feet[index])
}

function hero(c,g,reduced) {
  const {p,brawl:b,time:t} = g
  const ult=t-b.ultimate
  const tone=tint(b)
  const a=b.attack
  const action=b.execution
  const twin=b.lin && b.blade
  if (p.ground) shadow(c,p.x,p.y,17)
  if (b.rage===100) {
    glow(c,tone,p.x,p.y-21,28,35,.25+.07*Math.sin(15*t))
    if (!reduced) for (let i=0;i<5;i++) rect(c,tone+'ab',p.x-16+i*8,p.y-((t*40+i*13)%34),.8,1.6)
  }
  c.save()
  c.translate(p.x,p.y)
  c.scale(p.face,1)
  if (b.stun>0) c.rotate(-.18)
  if (p.safe>0 && p.safe<1.61 && !action && ult>1 && Math.floor(t*16)%2===0) c.globalAlpha=.78
  if (action) {
    const age=t-action.at
    if (b.lin) linCounter(c,b.blade,age)
    else if (b.blade) heroFrame(c,p,age<.22?8:age<.31?10:age<.42?9:age<.55?11:8)
    else {
      c.translate(4*Math.sin(Math.PI*age/.65),0)
      heroFrame(c,p,age<.17?7:age<.30?2:age<.45?1:age<.54?2:0)
    }
  } else if (ult<ultimateTiming.lock) {
    breakout(c,b,ult,tone,p.ground,reduced)
  } else if (twin && (!a || a.name!=='recoil' && a.name!=='heel')) {
    if (a) twinStrike(c,a,t-a.at,p)
    else twinStance(c,p,b,t)
  } else if (a) {
    const age=t-a.at
    const blade=b.blade && !['air','kick','heel','sweep','knee','recoil'].includes(a.name)
    const u=ease(age/a.duration)
    c.translate(Math.sin(u*Math.PI)*5,0)
    if (blade) {
      cleaverStrike(c,a,age,p,heroFrame)
    } else {
      const tech=techniquePose(p.pilot,a.name,age,a.start,a.end)
      if (a.name==='knee') c.translate(0,-kneeLift(age,a.start,a.end))
      if (a.name==='back' && rearContact(a,age)) c.scale(-1,1)
      if (b.blade) sheathe(c,b.lin)
      if (tech) techniqueFrame(c,tech[0],tech[1],0,0,1)
      else heroFrame(c,p,age>=a.start?poses[a.name]:7)
    }
  } else if (p.dash>0) {
    if (b.blade) sheathe(c,false)
    fighterFrame(c,b.lin?'p4-form6':'p4-form2',0,0,30,.44)
  } else if (p.guard || p.crouch || b.stun>0) {
    if (p.crouch) c.scale(1,0.7)
    heroFrame(c,p,b.blade?8:7)
  } else if (!p.ground || p.moving) {
    if (b.blade) carry(c,p,t)
    else drawStride(c,p,t)
  } else {
    c.scale(1,1+Math.sin(t*7)*0.012)
    heroFrame(c,p,b.blade?8:0)
  }
  if (p.guard && !action && !a && ult>=ultimateTiming.lock)
    arc(c,-1,p.crouch?-15:-20,p.crouch?17:23,-1.05,1.05,t-b.blockAt<.2?1.8:.9,'#7efbffcf')
  c.restore()
}

function drawScene(c,g,cam,reduced) {
  const {p,brawl:b,time:t} = g
  const scene = b.sequence
  const age=t-scene.at
  if (scene.kind==='armory') {
    if (scene.phase !== 'take') {
      c.save()
      c.translate(p.x,p.y)
      heroFrame(c,p,age<0.19?11:8)
      c.restore()
      glow(c,'#ca89ff',p.x+31,p.y-23,44,39,0.6)
      return
    }
    const a=ease(age*1.55)
    c.save()
    c.translate(p.x,p.y)
    heroFrame(c,p,a<0.56?11:0)
    glow(c,'#cb84ff',14,-23,64,48,1-a*0.5)
    c.translate(17,-20-Math.sin(a*Math.PI)*32)
    c.rotate((a-1)*3.14)
    drawMainGun(c,p.pilot,0,0,b.lin?21:34)
    c.restore()
    return
  }
  if (scene.kind==='blackout') {
    if (age<4.12) {
      rect(c,'#112033',p.x-15,206,31,38)
      rect(c,'#758698',p.x-17,206,4,42)
      rect(c,'#8498ab',p.x+13,206,4,42)
      if (age<2.98) {
        fighterFrame(c,'lin7',p.x,p.y,36)
        line(c,'#777c81',4,p.x-16,226,p.x+17,226)
      } else hero(c,g,reduced)
      if (age<3.05) {
        c.save();c.translate(154,248);c.scale(-1,1)
        fighterFrame(c,'crew'+(Math.floor(age*3)%2?9:8),0,0,44)
        c.restore()
      }
      const weight=93+124*ease((age-2.83)*5)**2
      line(c,'#182236',3,154,0,154,82)
      piece(c,'magnetHook',154,46,54,70)
      piece(c,'ballast',154,weight,68,65)
    } else hero(c,g,reduced)
    if (age>2.91 && age<4.5) {
      rect(c,'#020817'+Math.floor(222*ease((4.45-age)*1.4)).toString(16).padStart(2,'0'),cam-6,-6,525,301)
      c.fillStyle='#cffdff'
      c.font='bold 13px "Microsoft YaHei",sans-serif'
      c.fillText('三十秒后  ·  备用电源启动',cam+172,136)
    }
    if (age>=3.8 && age<=5)
      for(let i=0;i<6;i++) if (age>3.8+i*0.13) glow(c,'#b2faff',43+i*85,57,87,160,0.49)
    return
  }
  const rush=ease(age/0.58)
  const throwback=ease((age-1.07)*2.1)
  const enemy=p.x+161-(b.lin?117:104)*rush+throwback*102
  rect(c,'#050e21a3',cam-5,-5,522,300)
  const zoom = Math.min(ease(age*2.1),ease((1.6-age)*3.4))
  c.save()
  c.translate(p.x+21+(cam+256-p.x-21)*zoom,p.y-25-zoom*46)
  const scale = reduced ? 1 : 1+0.94*zoom
  c.scale(scale,scale)
  c.translate(-p.x-21,-p.y+25)
  glow(c,tint(b),p.x+18,p.y-30,73,72,0.27)
  c.save()
  c.translate(enemy,p.y-Math.sin(Math.PI*rush)*(b.lin?12:68)-Math.sin(Math.PI*throwback)*30)
  c.rotate(throwback*1.83)
  c.scale(-1,1)
  if (age<0.78) armedPose(c,'boarders',(b.lin?2:0)+Number(age>=0.49))
  else fighterFrame(c,b.lin?'crew12':'crew0',0,0,42)
  c.restore()
  c.save()
  c.translate(p.x,p.y)
  heroFrame(c,p,age<0.52?0:age<0.83?7:age<1.04?2:age<1.38?4:8)
  if (age>0.72 && age<1.38) {
    const u=ease((age-0.72)/0.66)
    const lift=Math.sin(u*Math.PI)
    c.translate(17,-28-lift*33)
    if (b.lin) {
      heldBlade(c,1,10+12*lift-14*u,2+2*u,u*6.28-.92,24)
      heldBlade(c,1,-8-16*lift-16*u,-4-lift*7+10*u,Math.PI-u*6.28-.72,24,-1)
    } else shipBlade(c,11-17*u,-3,u*6.28-3.79)
  }
  if (age>0.55 && age<0.96) glow(c,'#fff2a7',16,-28,22,26,0.93)
  c.restore()
  c.restore()
}

function sheathe(c,lin) {
  if (lin) {
    heldBlade(c,1,-4,-20,3.42,23,-1)
    heldBlade(c,1,-3,-18,3.16,23,-1)
  } else heldBlade(c,0,3,-17,2.79,38,-1)
}

function kicked(c,e,s) {
  const pose=s.guarded?2:s.release?3:s.count%2===1?0:1
  const h=(e.kind==='baton'?42:e.kind==='shade'?37:39)*(pose===3?0.8:1)
  const x=e.x, y=e.y+14
  c.save()
  c.translate(x,y)
  c.scale(-s.dx,1)
  if (s.guarded) {
    glow(c,'#459aff',7,-23,16,22,0.65)
    arc(c,-4,-20,17,-1.16,1.13,s.age<2?2:1,'#c2faff')
  }
  fighterFrame(c,'flurry-impact'+(rows[e.kind]+pose),0,0,h,0.49,e.hit>0.039)
  c.restore()
  rect(c,'#121122',x-11,y-h-6,22,3.2)
  rect(c,s.guarded?'#6aebff':'#ff8855',x-10,y-h-5,20*e.hp/e.max,1.4)
}

export function drawBrawl(c,g,cam,reduced) {
  const {brawl:b,time:t,p} = g
  if (b.execution) {
    rect(c,'#06091a85',cam-4,-5,520,298)
    glow(c,tint(b),p.x,p.y-27,70,66,0.18)
  }
  const {flurry,toss,signatureMove}=b
  const pair=flurry || toss || signatureMove
  const belt=b.blade && (ctx=>sheathe(ctx,b.lin))
  for (const e of g.enemies) {
    if (e.x<cam-60 || e.x>cam+570 || pair && e===pair.target) continue
    if (e.entry) {
      c.save()
      enterDeck(c,g,e)
      fighter(c,e,t)
      c.restore()
    } else fighter(c,e,t)
  }
  if (flurry) {
    shadow(c,p.x,flurry.deck,14)
    if (flurry.target.hp) {
      shadow(c,flurry.target.x,flurry.deck,13)
      if (flurry.count) kicked(c,flurry.target,flurry)
      else fighter(c,flurry.target,t)
    }
  }
  if (signatureMove) {
    shadow(c,p.x,floor,14)
    if (signatureMove.count || signatureMove.lin && !signatureMove.blocked && signatureMove.frame>=5)
      shadow(c,signatureMove.ex,floor,23)
  }
  if (toss) {
    shadow(c,p.x,floor,15)
    shadow(c,toss.ex,floor,Math.max(9,21-toss.height/5))
  }
  for(const e of b.corpses) {
    const fade=(t-e.at)/0.33
    c.save()
    if (e.launch) {
      const flight=e.launch
      const elapsed=(t-e.at)*60
      const age=Math.min(launchFrames,flight.frame+elapsed)
      const h=launchLift(age,flight.initial,1)
      const dx=flight.dx
      const pos=e.x+dx*launchTravel*(age-flight.frame)/launchFrames
      const x=Math.max(g.room.x0+18,Math.min(pos,g.room.x1-18))
      c.globalAlpha=1-ease((flight.frame+elapsed-launchFrames+3)/12)
      shadow(c,x,floor,14)
      fallen(c,e.kind,age<launchFrames?2:3,x,floor-h-(age<launchFrames?17:8),dx,(age-14)*.018,1,false)
      c.restore()
      continue
    }
    if (e.fallen) {
      c.globalAlpha=1-fade
      fallen(c,e.kind,fade<0.4?2:3,e.x+e.side*fade*12,floor-(fade<0.4?17:8),-e.face,0,1,false)
      c.restore()
      continue
    }
    c.translate(e.x+e.side*fade*36,e.y-fade*(1-fade)*77)
    c.globalAlpha=1-fade
    c.rotate(fade*e.side*1.5)
    c.scale(e.face,1)
    c.translate(0,14)
    crewPose(c,e,false,40)
    c.restore()
  }
  if (b.sequence) drawScene(c,g,cam,reduced)
  else if (signatureMove) {
    const e=signatureMove.target
    drawSignature(c,signatureMove,e.kind,floor,()=>fighter(c,e,t),belt,reduced)
    if (signatureMove.count && e.hp) {
      const top=floor-(signatureMove.lin?99:57)
      rect(c,'#14162a',e.x-11,top,22,3)
      rect(c,'#ff835f',e.x-10,top+1,20*e.hp/e.max,1.5)
    }
  }
  else if (toss) drawThrow(c,toss,toss.target.kind,floor,tint(b),toss.target.hit>0.04,reduced,belt)
  else if (flurry) flyingKicks(c,flurry,p.pilot,tint(b),p.x,p.y,1,reduced,belt)
  else if (p.hp) {
    if (g.result==='win') {
      c.save();c.translate(p.x,p.y)
      heroFrame(c,p,0)
      drawMainGun(c,p.pilot,10,-20,b.lin?21:34)
      c.restore()
    } else hero(c,g,reduced)
  }
}

export function drawBrawlHealth(c,g) {
  const {p,brawl:b,time:t}=g
  const x=35,y=11,w=82,h=13
  const critical=brawlHealth.heavy[g.stageId]+brawlHealth.redBonus
  const color=p.hp<=critical?'#ff535d':p.hp<=50?'#ffad46':'#66edbc'
  rect(c,'#b7d1db',x-0.65,y-0.65,w+1.3,h+1.3)
  rect(c,'#38182a',x,y,w,h)
  rect(c,'#b33149',x,y,w*b.redHp/p.maxHp,h)
  rect(c,ramp(c,x,y,0,h,'#fff3cd',color,color),x,y,w*p.hp/p.maxHp,h)
  for (let i=1;i<10;i++) rect(c,'#08112567',x+w*i/10,y,0.57,h)
  c.save()
  c.font='bold 10px monospace'
  c.textAlign='center'
  c.lineJoin='round'
  c.lineWidth=2
  c.strokeStyle='#06101e'
  c.fillStyle='#fff'
  const value=p.hp+' / '+p.maxHp
  c.strokeText(value,x+w/2,21)
  c.fillText(value,x+w/2,21)
  c.restore()
  if (t-b.injuredAt<0.58) {
    c.save()
    c.font='bold 10px monospace'
    c.lineWidth=2.4
    c.strokeStyle='#1f0c1b'
    c.fillStyle='#ff9b88'
    c.globalAlpha=ease((0.58-t+b.injuredAt)*7)
    const loss='−'+b.lostHp
    c.strokeText(loss,126,24-(t-b.injuredAt)*13)
    c.fillText(loss,126,24-(t-b.injuredAt)*13)
    c.restore()
  }
}

export function drawBrawlHud(c,g) {
  const {brawl:b,time:t}=g
  c.save()
  const color=tint(b)
  rect(c,'#031325eb',8,39,115,26)
  c.fillStyle=color
  c.font='bold 9px "Microsoft YaHei",sans-serif'
  const style = b.blade ? b.lin?'高频双刃':'工业大刀':'空手'
  c.fillText(style+'　'+(b.rage===100?'I 解围！':'气 '+b.rage),14,51)
  rect(c,'#343950',14,55,100,5)
  rect(c,ramp(c,14,55,100,0,color,'#fff9da'),14,55,b.rage,5)
  for (let k=10;k<100;k+=10) rect(c,'#182641',14+k,55,0.8,5)
  if (b.rage===100) glow(c,color,64,57,76,9,0.45+0.15*Math.sin(t*22))
  const remaining=b.flurryReadyAt-t
  const cooldown=b.flurryReadyAt>0 && remaining>-0.95 && !b.flurry && !g.result
  if (cooldown) {
    rect(c,'#031325ed',8,68,115,17)
    c.font='bold 8.7px "Microsoft YaHei",sans-serif'
    c.fillStyle=remaining>0?'#dbe6f9':color
    c.fillText('凌空连环踢',14,79)
    c.textAlign='right'
    c.fillStyle=color
    c.fillText(remaining>0?Math.ceil(remaining)+' 秒':'就绪',114,79)
    c.textAlign='left'
    rect(c,'#374257',14,82,100,1.5)
    rect(c,color,14,82,100*(1-Math.max(0,remaining)/flurryCooldown),1.5)
  }
  if (b.scoreChain>=2 && t-b.lastHit<1.15) {
    c.fillStyle='#ffdb86'
    c.font='italic bold 14px monospace'
    c.fillText(b.scoreChain+' HITS!',14,cooldown?101:84)
  }
  c.textAlign='center'
  if (b.call && b.call.until>t && !b.sequence) {
    c.font='italic bold 14px "Microsoft YaHei",monospace'
    c.fillStyle=b.call.color
    c.strokeStyle='#091027'
    c.lineWidth=3
    c.strokeText(b.call.label,256,104)
    c.fillText(b.call.label,256,104)
  }
  if (b.wave && !b.cleared && g.room.waves.length>1) {
    rect(c,'#09182cdd',379,32,94,14)
    c.fillStyle='#ffe5b1'
    c.font='bold 9px "Microsoft YaHei",monospace'
    c.fillText('第 '+(g.room.index+1)+' 区   '+b.wave+'/'+g.room.waves.length+' 波',426,42)
  }
  const radio=g.director.transmission
  if (b.hintUntil>t && !b.sequence && !g.artifactHold && !b.execution && !b.flurry && !b.toss && !b.signatureMove && !(radio && radio.until>t)) {
    c.font='bold 10px "Microsoft YaHei",sans-serif'
    const w=c.measureText(b.hint).width+27
    rect(c,'#061326e8',256-w/2,261,w,18)
    rect(c,color,256-w/2,261,2,18)
    c.fillStyle='#fff1c9'
    c.fillText(b.hint,256,274)
  }
  c.restore()
}
