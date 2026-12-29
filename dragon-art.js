import { rect,line,glow,ramp } from './render.js'
import { railLabel, railSprite } from './rail-atlas.js'
import { cargoHeight,cargoWidth,dragonX,rackX,rackY,hoistTime,breach,breachTip,waveDistance,gun,discharge,sweepGun } from './rail-boss.js'
import { rotary } from './rail-gun.js'
import { floor } from './sectors.js'
import { footboard, engineOffset } from './rail-freight.js'
import { roof, railIntro, engineWidth, railLine, perch } from './rail-route.js'
import { engineLength, shellDepth, core, bearing } from './rail-engine.js'
import { steelFace, locomotive, drawMagnet, deployMagnet, socket } from './rail-gear.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const curve=x=>{const v=clamp(x);return v*v*(3-2*v)}
// Scoring can restart the director clock. A stopped locomotive cannot
// restart with it, including when the arrival has been skipped.
const wreckAge=g=>g.rail.arrival.done?10:g.time-g.rail.arrival.at

const scale=engineWidth/engineLength
const pivotX=g=>g.end+dragonX+(bearing-core-shellDepth/2)*scale
const mountY=railLine-160*scale
const engineRear=g=>g.end+engineOffset

function magnet(c,g,art,x,y,u) {
  // The shoulder follows the scaled shell. The magnetic tip remains in
  // world space, in contact with the cargo or the panel being ripped up.
  c.save()
  c.translate(0,mountY-119)
  drawMagnet(c,art,pivotX(g),x,y-(mountY-119),u,Math.sin(g.time*2.5),!g.result)
  c.restore()
}

function stepBoard(c,g) {
  c.save()
  c.translate(g.end+dragonX,railLine)
  c.scale(scale,scale)
  c.translate(-dragonX,-railLine)
  footboard(c,false)
  c.restore()
}

function container(c,art,x,y,w,h,cracked=false) {
  const left=x-w/2,top=y-h
  // Leave the magnet clear above the contact point and keep the lit lip
  // directly over the physical cargo platform, including during a lift.
  steelFace(c,'#3c2432',left+w-5,top,left+w,top+4,left+w,y,left+w-5,y-3)
  railSprite(c,art,'iron',cracked?3:2,left,top,w-4,h)
  line(c,'#ffa85b',1,left+w-5,top+1,left+w,top+4,left+w,y)
  for(let j=1;j<=3;j++)rect(c,'#160f22',left+w-4,y-j*5,3,2)
  rect(c,'#ffe199',left+2,top+1,w-8,1)
}

function cradle(c,g,art,raised) {
  if(!raised)return
  const x=g.end+rackX+177
  c.save()
  c.beginPath()
  c.rect(x-34,rackY-44,68,48)
  c.clip()
  c.translate(0,(1-raised)*36)
  for(const dx of [-22,22]){
    rect(c,'#190f1c',x+dx-6,rackY-1,12,9)
    rect(c,'#c17540',x+dx-6,rackY,12,1.5)
  }
  container(c,art,x,rackY,cargoWidth,cargoHeight)
  c.restore()
}

// The sensor and the sealed socket enter view before the camera pulls back.
export function loadingAhead(c,g,reduced) {
  const art=g.image.extras
  locomotive(c,art,engineRear(g),railLine,engineWidth,reduced?0:g.rail.driveAngle,false)
  socket(c,pivotX(g),mountY,0)
  stepBoard(c,g)
}

function crane(c,g,art,e,reduced) {
  const {time:t,rail:a,end}=g
  const move=e.combat.move,age=t-e.combat.at
  const d=a.cargo
  let x=end+211,y=101+2*Math.sin(t*3)
  const rack=end+rackX
  if(g.entering && !g.director.retry){
    const deploy=g.director.age(g)-railIntro.release
    cradle(c,g,art,curve((deploy-1.13)/.65))
    c.save()
    c.translate(0,mountY-119)
    deployMagnet(c,art,pivotX(g),deploy,y-(mountY-119),reduced?0:Math.sin(t*2.5))
    c.restore()
    return
  }
  const back=a.returned && t-a.returned.at<.68
  if(d || back) {
    // Reuse the shelf loaded in the opening shot. Its rollers lower
    // the spare container to the pick point before the boom takes it.
    for(let k=0;k<12;k++) {
      const sx=rack-30+k*19
      rect(c,'#1b1726',sx,rackY,20,6)
      rect(c,'#a56447',sx,rackY+1,19,2)
      rect(c,'#f3b969',sx+1,rackY,10,1)
      rect(c,'#21202d',sx+9,rackY+1,6,4)
      rect(c,'#b6a9a7',sx+10,rackY+1,4,2)
    }
    if(back) {
      const v=curve((t-a.returned.at-.09)/.59)
      container(c,art,rack+177*v,rackY,cargoWidth,cargoHeight,a.returned.hp<=3)
    }
  }
  if(d) {
    const dx=d.x-cargoWidth/2
    if(!d.landed && age>.65 && d.x<end+323) {
      const marked=d.locked && !reduced
      const ink=marked?'#ff4033':'#ffae47'
      const opacity=marked?.32+.08*Math.sin(t*23):.21
      c.save()
      c.globalAlpha=opacity
      rect(c,ink,dx,d.y,cargoWidth,d.base-d.y)
      c.restore()
      for(const side of [dx,dx+cargoWidth]) {
        line(c,ink,1.4,side,d.y,side,d.base)
        line(c,'#fff1a4',1,side,d.base-8,side,d.base)
      }
      rect(c,ink,dx,d.base-5,cargoWidth,5)
      for(let i=5;i<cargoWidth-6;i+=11)
        line(c,'#842322',3,dx+i,d.base,dx+i+5,d.base-5)
      if(d.locked)glow(c,'#ff4437',d.x,d.base-3,53,12,.67)
    }
    container(c,art,d.x,d.y,cargoWidth,cargoHeight,d.hp<=3)
    if(d.landed && !d.lifting) {
      rect(c,'#ffdd8a',dx,d.base-cargoHeight,cargoWidth,1.5)
      if(d.flank && (!a.truck || a.truck.y+18===d.base))railLabel(c,'掩体',d.x,d.base-39,'#a7faff')
    }
    const wait=d.flank?5.56:4.05
    const release=!d.landed || d.lifting?0:curve((t-d.landed)*1.8)*curve((wait-hoistTime-t+d.landed)*1.8)
    if(age<.43) {
      const transit=curve(age/.34)
      x+=transit*(rack-x)
      y+=(rackY-cargoHeight-y)*curve(age/.43)-22*Math.sin(Math.PI*transit)
    } else {
      x=d.x+release*(end+270-d.x)
      y=d.y-cargoHeight+release*(108-d.y+cargoHeight)
    }
  } else if(move==='tear' && e.combat.phase==='attack') {
    const tear=a.rip
    const grab=curve((age-.23)*2.3)
    const strain=curve((age-.67)/.51)
    const pull=curve((age-1.18)/.49)
    const reset=curve(age/.32)
    const from=back?rack:end+211
    const center=tear.x+tear.w/2
    x=from+(center-from)*reset+pull*31
    y=(back?rackY-cargoHeight:y)*(1-reset)+109*reset+grab*(roof-109)-strain*7-66*pull
    if(age>=breach.warn) {
      x=center+31*(1-curve((age-breach.warn)/.43))
      y=breachTip(age)
      drawBreach(c,g,center,age,reduced)
    }
    if(!a.torn) {
      for(let i=0;i<7;i++)rect(c,'#ff5a29',tear.x+i*9,roof-4,6,5)
      if(age<1.08)railLabel(c,'撕裂警告',x,roof-22,'#ffbe82')
      if(grab===1) {
        glow(c,'#ff7441',x,roof,39,15,.32+strain*.41)
        for(const sign of [-1,1]){
          const bolt=x+sign*30
          line(c,'#ffe076',1.4,bolt-6,roof-2,bolt,roof+2,bolt+4,roof-6)
          if(!reduced)for(let j=0;j<5;j++){
            const s=(t*5+j*.2)%1
            line(c,'#ffb75e',1.1,bolt+sign*s*11,roof-18*s,bolt+sign*s*17,roof-24*s)
          }
        }
      }
    }
  } else if(back) {
    const u=curve((t-a.returned.at)/.56)
    x=rack+(x-rack)*u
    y=(rackY-cargoHeight)*(1-u)+y*u-15*Math.sin(Math.PI*u)
  } else if(move==='tear' && e.combat.phase==='recovery') {
    const u=curve(age/.62)
    x+=(1-u)*(a.rip.x+a.rip.w/2-x)
    y+=(1-u)*(95-y)
  } else if(a.brake) {
    x-=curve((t-a.brake.at)*1.5)*56
    y+=12*Math.sin((t-a.brake.at)*Math.PI)
  } else if(move==='brake') {
    x-=56*(1-curve(age/.54))
  } else if(g.result==='win') {
    const u=curve(wreckAge(g)*1.14)
    x=end+211+143*u
    y=101+18*u
  }
  magnet(c,g,art,x,y,clamp((end+295-x)/209))
}

function drawBreach(c,g,center,age,reduced) {
  const step=age-breach.warn
  if(age<breach.impact) {
    const charge=clamp(step/(breach.drop-breach.warn))
    rect(c,'#ff432335',center-26,roof,52,floor-roof)
    for(const side of [-1,1]) {
      const edge=center+side*26
      line(c,'#ff6f32',1.2,edge,roof,edge,floor-3)
      for(let k=1;k<=4;k++){
        const x=edge+side*k*9
        line(c,'#ffa249',1.4,x-3*side,floor-8,x,floor-5,x-3*side,floor-2)
      }
    }
    for(let j=0;j<3;j++) {
      const v=roof+9+j*17+(reduced?0:step*49%17)
      line(c,'#ff9648',2,center-10,v,center,v+6,center+10,v)
    }
    rect(c,'#ff5231',center-26,floor-4,52,4)
    rect(c,'#fff4a4',center-26,floor-4,52*charge,2)
    railLabel(c,'冲击波　↑ 跳',g.end+140,floor-44,'#ffd08b')
    return
  }
  for(const dir of [-1,1]) {
    const x=center+dir*waveDistance(age)
    if(x<g.end-9 || x>g.end+330)continue
    glow(c,'#ff631f',x,floor-10,23,15,.88)
    for(let i=0;i<4;i++){
      const sx=x-dir*i*6
      const h=(20-i*4)+(reduced?0:2*Math.sin(age*39+i))
      line(c,i?'#ff7425':'#fff5a2',3,sx-dir*8,floor,sx,floor-h,sx+dir*4,floor)
    }
  }
}

function shedPlate(c,g,e,reduced) {
  const delta=g.time-g.rail.plateAt
  if(delta<0 || delta>1.13)return
  const u=delta/1.13
  // The second baffle breaks loose and drops behind the locomotive.
  c.save()
  c.globalAlpha=1-curve((u-.67)/.33)
  c.translate(e.x-44-103*u,e.y-22+256*u*u-248*u)
  c.rotate(-u*(reduced?.44:4.6))
  steelFace(c,'#221528',-17,-22,10,-20,17,-10,11,16,-9,23,-17,13)
  steelFace(c,'#9e3b2f',-15,-20,8,-18,15,-10,9,14,-7,20,-15,12)
  line(c,'#ffbc66',1.5,-13,-19,7,-17,13,-10)
  for(let k=0;k<5;k++){
    const y=k*5-12
    rect(c,'#2c1e2d',-12,y,20,4)
    rect(c,'#bc7455',-10,y,18,1)
  }
  for(const x of [-12,8])rect(c,'#ffb477',x,-17,2,2)
  c.restore()
}

function reactor(c,g,e,art,reduced) {
  const {rail:a,time:t}=g
  const state=e.combat
  const open=state.phase==='recovery' && !g.result
  const age=t-state.at
  const cool=open?Math.min(curve(age*5),curve((state.length-age)*4)):0
  const levels=Math.ceil(e.hp/e.info.hp)
  const power=g.result==='win'?clamp(1-wreckAge(g)):1
  const x=e.x,y=e.y
  c.save()
  c.beginPath()
  c.arc(x,y,34,0,Math.PI*2)
  c.clip()
  c.save()
  c.translate(x,y)
  c.rotate(reduced?0:a.drive)
  c.drawImage(art.engine,484,287,331,332,-34,-34,68,68)
  c.restore()
  rect(c,'#060b1a',x-5,y-5,10,10)
  if(!power)rect(c,'#122039dd',x-35,y-35,70,70)
  else {
    glow(c,e.coreHit>0?'#fff595':'#45ffff',x,y,43,43,power*(.33+.45*cool))
    const pulse=levels===1&&!reduced?.5+.5*Math.sin(t*13):0
    glow(c,e.coreHit>0?'#ffffff':'#00c9ff',x,y,17+9*pulse,17+9*pulse,power)
    rect(c,'#e8feff',x-3,y-3,6,6)
  }
  const lock=g.entering&&!g.director.retry?curve((g.director.age(g)-railIntro.release)/.43):1
  const stuck=(levels<=1?20:levels===2?6:0)+22*(1-lock)
  for(const side of [-1,1]) {
    const sx=x+side*(25+25*cool+stuck)-15
    rect(c,'#080d1e',sx,y-33,30,66)
    for(let j=0;j<6;j++) {
      const top=y-32+j*11
      rect(c,'#804248',sx+1,top,28,10)
      rect(c,'#3a2737',sx+3,top+2,24,6)
      rect(c,'#bd8169',sx+1,top,28,1)
      rect(c,side===1?'#f29d57':'#45cdf4',sx+7,top+3,14,1)
    }
  }
  c.restore()
  if(open || e.coreHit>0)glow(c,e.coreHit>0?'#ffdd48':'#24eaff',x,y,63,51,.27)
  if(open && !state.interrupted) {
    const onRoof=g.p.ground && g.p.y===roof && e.hp===e.max
    railLabel(c,onRoof?'黄格栅 S+K 下穿打核心':'核心暴露',x,y-50,'#6bfffc')
  }
}

function crossingArc(c,g,e,reduced) {
  const {time:t,end}=g,state=e.combat
  const cue=state.arc || state
  const age=t-cue.at
  const hot=state.phase==='attack' && (state.move==='sweep' || Boolean(state.arc))
  const ready=g.entering&&!g.director.retry?curve((g.director.age(g)-railIntro.release-.31)/.63):1
  const x=end+sweepGun.x,y=hot?177+(cue.y-sweepGun.offset-177)*curve(age/.29):177
  if(!ready || g.result)return
  c.save()
  c.translate(x+4,178)
  c.scale(ready,ready)
  c.translate(-x-4,-178)
  const top=roof-sweepGun.offset-5
  line(c,'#100f24',15,x,top,x,238)
  line(c,'#a56b56',9,x,top,x,238)
  for(let sy=top+2;sy<236;sy+=7.6)rect(c,'#3a2531',x-4,sy,8,4)
  for(let j=0;j<3;j++){
    const dx=x-10+j*6
    rect(c,'#190d20',dx-4,y-12,8,24)
    const loaded=hot && j>=cue.pulses
    rect(c,loaded?'#ec442d':'#a54b38',dx-3,y-10,6,20)
    rect(c,loaded?'#fff483':'#f19367',dx-2,y-7,3,14)
  }
  glow(c,hot?'#ff1a23':'#ff5213',x-9,y,23,19,hot?.88:.46)
  c.restore()
  if(!hot)return
  if(cue.flash && t-cue.flash<.08){
    glow(c,'#ff9f35',x-13,y,19,9,reduced?.44:.9)
    line(c,'#fff9be',2,x-21,y,x-12,y)
  }
  const progress=clamp(age/cue.warn)
  const left=cue.firing?cue.x:x-progress*sweepGun.x
  for(let sx=x-15;sx>left && sx>end;sx-=16) {
    const color=cue.firing?'#e88030':'#fa4439'
    rect(c,'#591728',sx-12,cue.y-4,14,5)
    rect(c,color,sx-11,cue.y-3,12,3)
    rect(c,'#ffe280',sx-8,cue.y-2,6,1)
  }
  if(!cue.firing) {
    // The safe read line is above both standing silhouettes and the
    // amber shield. Leave the warning strip at the true collision height.
    const label=cue.y===floor?'下层扫射　↑ 跳':cue.y===roof?'上层扫射　↓ 穿':'梯级扫射'
    railLabel(c,label,end+228,cue.y-54,'#ffb580')
    for(let j=0;j<5;j++){
      const hx=x-68*(j+1)+21*(1-progress)
      line(c,'#ffe67d',2,hx+6,y-4,hx,y,hx+6,y+4)
    }
  } else {
    for(let j=1;j<=9;j++) {
      const stretch=reduced?14:12+4*Math.sin(t*34+j*.74)
      rect(c,'#ff3e23a3',cue.x+j*4,y+3-stretch/2,3,stretch)
    }
    glow(c,'#ff2014',cue.x,y,42,36,.94)
    line(c,'#ff441e',6,cue.x+5,y-14,cue.x-4,y,cue.x+5,y+15)
    line(c,'#fffda6',2.8,cue.x+5,y-14,cue.x-4,y,cue.x+5,y+15)
  }
}

function coupler(c,g,e,art,reduced) {
  const {time:t,end,rail:a}=g
  // The brake is a one-time opportunity. Its use never turns off the
  // lamps or the electric arcs of subsequent overloads.
  const cycle=a.circuit
  const x=end+322,y=225
  if(!g.result && !g.challenge.triggered && (cycle || a.coverOff)) {
    if(a.coverOff) {
      glow(c,'#13ffff',x,y,33,29,.65)
      line(c,'#272039',9,x+9,y,x-12,y)
      railSprite(c,art,'iron',1,x-20,y-9,19,19)
      rect(c,'#71ffff',x-14,y-3,7,6)
      railLabel(c,'气动推枪 →',x-20,y-25,'#ffce70')
    } else {
      rect(c,'#3d293d',x-9,y-14,17,28)
      for(const k of [-9,8])rect(c,'#ffb82b',x-7,y+k,13,4)
      railLabel(c,'切割防爆罩',x-17,y-27,'#ffe864')
    }
  }
  if(cycle && !g.result) {
    const age=t-a.circuit
    if(age<1.34) {
      const active=e.combat.vents[0]
      const prog=curve(age/.61)
      for(let px=x;px>=active.x && px>x-(x-active.x)*prog;px-=8)
        rect(c,'#53edff',px-4,239,5,1.5)
      glow(c,'#62eafa',x,230,22,17,.68)
    }
    for(const v of e.combat.vents) {
      const u=age-v.step
      if(u< -1.35 || u>.43)continue
      if(u<0) {
        for(let i=0;i<6;i++)rect(c,'#ff4f31',v.x-39+i*13,floor-5,11,4)
        for(const edge of [-40,40]) {
          const sx=v.x+edge
          line(c,'#ff5832',1.6,sx,floor-4,sx,floor-21)
          line(c,'#fff1ac',1.2,sx-3,floor-17,sx,floor-22,sx+3,floor-17)
        }
        rect(c,'#ffa83d',v.x-37,floor-8,74*(1+u/1.35),2)
        glow(c,'#ff642a',v.x,239,49,12,.52)
      } else {
        for(let j=0;j<7;j++){
          const xx=v.x-38+j*12
          const extent=reduced?43:40+5*Math.sin(t*29+j*1.67)
          line(c,'#32cfff',3,xx,floor,xx+6,224,xx-1,floor-extent)
          line(c,'#fffdea',1.3,xx,floor,xx+6,224,xx-1,floor-extent)
        }
        glow(c,'#14ddff',v.x,232,51,39,.73)
      }
    }
  }
  if(a.brake) {
    const u=t-a.brake.at
    const n=Math.min(14,Math.floor(u*31))
    for(let j=0;j<n;j++){
      const dx=x+j*13
      const yy=y-j*4+10*Math.sin(t*31+j*3)
      glow(c,'#3fffff',dx,yy,28,25,.55)
      line(c,'#dffeff',2.5,dx,yy,dx+13,y-j*4-4+10*Math.sin(t*31+j*3+3))
    }
  }
}

export function drawDragon(c,g,reduced) {
  const {end,image:{extras:art},rail:a,challenge:s,time:t}=g
  const e=s.target
  const braked=a.brake?clamp((t-a.brake.at)*1.65):0
  const x=engineRear(g)-braked*4
  const hot=a.brake || g.result==='win' && a.speed>0
  const power=g.result==='win'?1-clamp(wreckAge(g)*1.2):1
  const turn=reduced?0:a.driveAngle
  if(a.plateAt!==null)shedPlate(c,g,e,reduced)
  locomotive(c,art,x,railLine,engineWidth,turn,false,power)
  if(hot && !reduced)for(let i=0;i<23;i++){
    const off=(t*8+i*.283)%1,px=x+54+(i%5)*36,py=277
    line(c,i%2?'#fff9b3':'#ff8446',.8+(i%3)*.36,px-off*100,py-12*off,px-off*100-26,py-12*off-6)
  }
  c.save()
  c.translate(-braked*4,0)
  if(g.entering && !g.director.retry) {
    const elapsed=g.director.age(g)
    const progress=curve((elapsed-.32)/1.19)
    if(elapsed>.32 && elapsed<2.19) {
      const eye=end+gun.seatX,sy=gun.seatY
      const to=g.teammate.hp?g.teammate:g.p
      const lock=curve((elapsed-1.16)/.55)
      const goal=g.p.x+128*(1-progress)+(to.x-g.p.x)*lock
      const level=g.p.y-15+(to.y-g.p.y)*lock
      glow(c,'#ff3630',eye,sy,29,24,.8)
      steelFace(c,'#ff253441',eye,sy,goal,level-20,goal,level+17)
      line(c,'#ff6460',1.3,eye-5,sy,goal,level)
      glow(c,'#ff6c24',goal,level,15,19,.75)
    }
  }
  reactor(c,g,e,art,reduced)
  crane(c,g,art,e,reduced)
  if(power<1) {
    c.save()
    c.globalAlpha=1-power
    c.beginPath()
    c.ellipse(end+gun.seatX,gun.seatY,13,15,0,0,Math.PI*2)
    c.fillStyle='#151622d9'
    c.fill()
    rect(c,'#291e24',end+319,173,10,11)
    c.restore()
  }
  crossingArc(c,g,e,reduced)
  coupler(c,g,e,art,reduced)
  stepBoard(c,g)
  if(a.barrel || a.shock) {
    c.save()
    c.translate(end,0)
    if(a.barrel)rotary(c,t,a.barrel,reduced,art.rotor)
    if(a.shock)contacts(c,t-a.shock.at,reduced)
    c.restore()
  }
  if(e.hit>0)glow(c,'#ff965a',end+382,184,73,74,.22)
  if(e.hp>0 && e.hp<=320) {
    for(let i=0;i<2;i++) {
      const hx=end+378+i*113,hy=146+i*64
      line(c,'#1e1b22',3,hx-6,hy-6,hx+8,hy+3,hx+1,hy+12,hx+12,hy+18)
      glow(c,'#ff541a',hx,hy,16,17,.58+.21*Math.cos(i+t*11))
    }
  }
  c.restore()
}

function light(c,x,y,red=false){
  const color=red?'#f44039':'#7beafa'
  rect(c,ink,x-4,y-3,8,6);rect(c,color,x-3,y-2,6,3);rect(c,'#fffecb',x-3,y-2,5,1)
  glow(c,color,x,y,10,7,.6)
}
const ink='#11101f'

function contacts(c,age,reduced){
  const {x,y}=perch
  const pulse=reduced?.56:.54+.22*Math.sin(28*age)
  for(let i=0;i<5;i++) {
    rect(c,'#eb391e',x+2+11*i,y+1,10,4)
    glow(c,'#ff4c20',x+5+i*11,y,14,9,pulse)
  }
  light(c,x,y-2,true)
  light(c,x+51,y-2,true)
  if(age<discharge.warn){
    for(let u=x;u<x+57;u+=13)
      line(c,'#fff1a1',1,u,y-4,u+3,y-8,u+6,y-4)
    line(c,'#fff09c',1.25,x,y-1,x+55*age/discharge.warn,y-1)
    return
  }
  const z=Math.sin(Math.PI*(age-discharge.warn)/discharge.live)
  glow(c,'#46e9fd',x+27,y-7,58,30,.9*z)
  for(let i=0;i<4;i++){
    const u=x+2+i*14
    const arc=[u,y-2,u+5,y-z*(9+Math.cos(i*5+age*24)*4),u+10,y-5,u+14,y-14*z]
    line(c,'#30edfb',2.4,...arc)
    line(c,'#ffffff',.85,...arc)
  }
}
