import { line, rect, glow, ramp } from './render.js'
import { drawRobot } from './sprites.js'
import { drawRigs } from './siege-rigs.js'
import { clamp01, ease, mix } from './siege-machines.js'

const gold='#ffdc84',cyan='#88fff1',red='#ff7352'

function bucket(c,x,y,u,t){
  c.save()
  c.translate(x,y)
  c.rotate(-u*1.91)
  line(c,'#081d2d',3,-9,7,-5,-3,4,-3,9,7)
  line(c,'#e1eff6',1.2,-9,7,-5,-3,4,-3,9,7)
  c.beginPath()
  c.moveTo(-12,5);c.lineTo(12,5);c.lineTo(8,23);c.lineTo(-8,23)
  c.closePath()
  const band=c.createLinearGradient(-12,0,12,0)
  for(const [stop,color] of [[0,'#24405b'],[.28,'#dfedf7'],[.45,'#87aabd'],[.8,'#426485'],[1,'#86b5cf']])band.addColorStop(stop,color)
  c.fillStyle=band;c.fill()
  c.strokeStyle='#0c1722';c.lineWidth=1.8;c.stroke()
  line(c,'#25354b',2.5,-10,11,10,11)
  line(c,'#bad1e4',1,-9,12,9,12)
  line(c,'#163553',3,-9,21,9,21)
  line(c,'#f5fcfe',1,-8,20,8,20)
  c.beginPath()
  c.ellipse(0,5,12,3.6,0,0,Math.PI*2)
  c.fillStyle=t<1.25?'#4af3ff':'#0c2a47'
  c.fill()
  c.strokeStyle='#e6f8ff';c.lineWidth=1.5;c.stroke()
  c.restore()
}
function droppedBucket(c,w){
  const m=w.machine,b=m.spill
  if(!b)return
  const dt=w.t-b.at
  if(dt>.88)return
  const u=ease((b.t-.55)/.32)-ease((b.t-1.27)/.33)
  const x=b.x-18-20*u-133*dt,y=b.y-20-5*u
  const free=y-74*dt+327*dt*dt
  const py=free>225?225-9*Math.abs(Math.sin((free-225)*.06)):free
  c.save()
  c.globalAlpha*=1-ease((dt-.65)/.23)
  bucket(c,x,py,u+dt*4,2)
  if(b.t<1.23)for(let i=0;i<24;i++){
    const sx=x+dt*(i*6-65)
    const sy=y+dt*(317*dt-75+Math.sin(i*12)*70)
    if(sy<246)rect(c,i%2?'#d3faff':'#51cdf4',sx,sy,2.2,2.6)
  }
  c.restore()
}

function douseBarrel(c,w){
  const t=w.t-w.machine.at
  const u=ease((t-.55)/.32)-ease((t-1.27)/.33)
  const x=-18-20*u,y=-20-5*u
  // The handle pivots around the loader's hands. The water leaves the
  // low rim and falls onto the hot sleeve below the catwalk.
  line(c,'#102134',4,-16,-21,x+u*16,y-3)
  line(c,'#dcbb7a',1.7,-16,-21,x+u*16,y-3)
  bucket(c,x,y,u,t)
  if(t<.775 || t>1.62)return
  for(let i=0;i<39;i++){
    const born=.775+i*.013
    const age=t-born
    if(age<0 || age>.31)continue
    // Reconstruct the point on the moving lip where each drop left.
    const q=ease((born-.55)/.32)-ease((born-1.27)/.33)
    const a=-q*1.91
    const px=-18-20*q-12*Math.cos(a)-5*Math.sin(a)
    const py=-20-5*q-12*Math.sin(a)+5*Math.cos(a)
    const dx=px-age*(149+7*Math.sin(i*3.2))
    const dy=py+age*(463*age-18)
    if(dy>20)continue
    line(c,i%2?'#acfaff':'#29bce2',i%2?2.8:4,dx,dy,dx+2.4,dy+(.27-13*age))
  }
  if(t>=1.02){
    for(let i=0;i<15;i++){
      const u=((t-1.02)*4+i/15)%1
      rect(c,'#c6faff',-72+Math.sin(i*14)*u*19,19-14*Math.sin(u*Math.PI),2,2)
    }
  }
}

export function drawCrew(c,g,e){
  if(e.arrival){
    const approach=ease((g.time-e.entryTime)/.24)
    if(approach<1){
      const foot=e.y+14
      c.translate(e.x,foot)
      c.scale(.67+.33*approach,.67+.33*approach)
      c.translate(-e.x,-foot)
      c.globalAlpha*=.26+.74*approach
    }
    if(!e.sight && !(e.recoilUntil>g.time))return false
  }
  if(e.role==='low' || e.role==='rifle' || e.landedRush || e.reserve){
    const low=e.role==='low'
    const warn=!!e.sight && g.watch.phase==='fight'
    const x=e.x+e.face*(low?23:17),y=e.y+(low?4:-5)
    drawRobot(c,low?{...e,y:e.y-4,kind:'sniper',locked:warn}:e,g.time,true)
    if(warn)glow(c,'#ffbb28',x,y,15,12,.99)
    if(e.recoilUntil>g.time)glow(c,'#ff8733',x,y,16,8,.96)
    return true
  }
  const w=g.watch.battle,t=w.t
  const pushing=w.number===4 && w.machine.mode==='push'
  let pose=e.loose || e.tumble>0 || e.flank?'pilot':e.role
  if(pose==='rigger')pose=w.machine.mode==='wreck'?'pilot':'captain'
  if(pose==='load' || pushing && e.slot!==2 && (pose==='brace'||pose==='brake'))pose='push'
  if(pose==='brake' && w.machine.number>=2)pose='brace'
  const frame=g.image.extras.siege.crew[pose]
  if(!frame)return false
  c.save()
  c.translate(e.x,e.y+14)
  c.scale(-e.face,1)
  const turn=e.tumble||0
  if(turn>0 && turn<1){
    c.translate(0,-16)
    c.rotate(turn*Math.PI*2)
    c.translate(0,16)
  }
  if(e.captain && pose==='pilot')c.scale(1.2,1.2)
  const kick=e.recoilUntil>g.time
  const work=pose==='push'||pose==='aim'||pose==='brace'
  if(pushing && (pose==='push'||e.slot===2))c.translate(1.6*Math.sin(t*22),-Math.abs(Math.sin(t*12))*2)
  if(pushing && e.slot===2)c.rotate(.18)
  c.rotate(kick?.1:work?Math.sin(t*12+e.slot)*.045:0)
  c.drawImage(e.hit>.025?frame.hit:frame.img,-frame.w/2,-frame.h,frame.w,frame.h)
  if(w.number===4 && w.machine.mode==='douse' && w.machine.carrier===e)douseBarrel(c,w)
  if(pose==='captain' && (e.burstTarget||kick)){
    // Keep the signal flag aloft. The free hand raises a sidearm to the
    // muzzle position used by the three bullets, aimed at the last sighting.
    c.save()
    c.translate(1,-21)
    if(!kick)c.rotate(-.65*ease((e.cool-.13)/.23))
    line(c,'#1d1420',5,0,-3,-3,1,-9,1)
    line(c,'#ac7a45',3,0,-3,-3,1,-9,1)
    line(c,'#21141c',2.5,-10,3,-11,-1,-16,-1)
    line(c,'#9daebf',1,-10,-2,-16,-2)
    if(!kick)glow(c,'#ffaf34',-16,-1,10,8,.93)
    c.restore()
  }
  if(pose==='aim' && e.burstTarget && !kick)glow(c,'#ffaf34',-16,-22,10,8,.93)
  if(kick)glow(c,'#ffac2f',-16,-22,16,9,.96)
  c.restore()
  return true
}


function sign(c,x,y,angle){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  rect(c,'#091429',-4,-2,55,19)
  rect(c,'#ffc755',-3,-1,53,17)
  rect(c,'#192334',-2,0,51,15)
  c.fillStyle='#ffdc78'
  c.font='bold 10px "Microsoft YaHei",sans-serif'
  c.textAlign='center'
  c.fillText('限高  3 m',23,11)
  for(const i of [0,47])rect(c,'#d9dced',i,1,2,2)
  c.restore()
}
// The gate occupies one gap between two permanent ice shelves. Both
// leaves, the chipped paint and the placard use this same physical frame.
const center=465,top=94
function gate(c,g,reduced){
  const s=g.watch,w=s.battle,art=g.image.extras.siege
  const wave=w?w.number:0
  const final=wave===4,age=final && w.intro?w.t:9
  const clock=g.time
  const wreck=final && !w.intro && (w.machine.mode==='depart'||w.machine.mode==='gone')
  const tear=s.breached?1:wreck?ease((w.t-w.machine.departed-.18)/.63):0
  const split=final?ease((age-.92)/.49):0
  const damage=wave>2 || wave===2 && (!w.intro || w.t>1.05)
  const shake=reduced?0:final && age<1.12?Math.sin(age*57)*Math.sin(age*9)**2:0
  c.save()
  c.translate(center+shake,top)
  // The lintel and both wings belong to the permanent background plate.
  // The recessed tunnel, its lights and the ice stay behind the broken hinges.
  const hole=43
  if(!s.breached && !final){
    c.save()
    c.beginPath()
    c.rect(-hole,35,2*hole,119)
    c.clip()
    for(let i=0;i<2;i++){
      const shift=(i?1:-1)*ease(s.aperture)*(hole+1)
      c.drawImage(art.leaves[i],-hole+i*hole+shift,35,hole,119)
    }
    c.restore()
  }
  if(tear<1){
    for(const side of [-1,1]){
      c.save()
      c.translate(side*(44+split*1.5)+tear*112,35)
      c.rotate(side*.058*split+tear*.27)
      rect(c,'#071224',-2,0,4,119)
      rect(c,'#4c667e',-1,1,1.6,117)
      for(const j of [2,57,104]){
        rect(c,'#081326',-3,j,6,10)
        rect(c,'#687692',-2,j+1,4,8)
        rect(c,'#eec28a',-1,j+1,1,7)
        if(split)rect(c,'#070e20',0,j+4,2,3)
      }
      c.restore()
    }
    if(damage){
      for(let j=0;j<6;j++)line(c,j%2?'#f1a23c':'#322528',1,-53,106+j*1.9,-43,101+j*1.5)
    }
    if(!final || age<.55){
      const swing=damage?.43+.09*Math.sin(clock*4):0
      const droop=wave===2 && w.intro?ease((w.t-1.04)/.3):1
      sign(c,-23,15,swing*droop)
    }
    const alert=g.challenge.alarm && s.phase!=='open'
    for(const side of [-1,1]){
      const x=side*51
      const pulse=reduced?.49:.59+.33*Math.cos(clock*11)
      if(alert)glow(c,'#ff4715',x,-1,28,32,pulse)
    }
  }
  c.restore()
  if(final && age>=.55 && age<1.54){
    const u=clamp01((age-.55)/.61)
    sign(c,442-75*u,107+115*u*u,.44+1.24*u)
  }
  if(wreck){
    const m=w.machine,u=ease((w.t-m.departed-.59)/.71)
    sign(c,mix(532,m.landing,u),233-29*Math.sin(Math.PI*u),-.06-6.28*(1-u))
  }
}

export function watchGate(c,g,reduced){
  c.save()
  c.translate(g.watch.bay,0)
  gate(c,g,reduced)
  c.restore()
}

function yard(c,w,a){
  const n=w.number,t=w.t,m=w.machine
  const out=n===4
  const age=out && w.intro?t:9
  const bent=out && m.number
  // Railings in the distance crumple outward when the first shell exits.
  const bars=bent?1:0
  for(let i=0;i<32;i++){
    const x=i*16,dx=bars*(7+Math.sin(i*1.9)*14)
    line(c,'#10273cc7',3,x,248,x-1,213,x+dx,186)
    line(c,'#9bbacf66',1,x+dx+1,186,x,213)
  }
  for(const y of [188,210]){
    line(c,'#172f46',4,0,y,180,y+bars*14,439,y)
    line(c,'#89aec7',1,0,y-2,180,y-2+bars*14,439,y-2)
  }
  if(n>=3 || n===2 && (!w.intro || t>1.05)){
    for(const y of [245,247])line(c,'#82a8be',1,318,y,509,y)
  }
  if((n===2 && w.intro && t>1.04 && t<1.53)||out && age>.86 && age<1.68){
    const u=out?(age-.86)/.82:(t-1.04)/.49
    for(let i=0;i<24;i++){
      const x=440-u*(i%6)*20,y=194-90*Math.sin(Math.PI*u)*Math.cos(i*2.37)+40*u
      line(c,i%2?'#ffc433':'#fff4bf',1,x,y,x+6,y-3)
    }
  }
  if(w.exitAt && n===1){
    const x=mix(535,397,(t-w.exitAt)/.33)
    c.save()
    c.translate(x,162)
    c.rotate(-.11)
    rect(c,'#59341e',0,0,76,31)
    rect(c,'#f8edc9',2,2,72,27)
    rect(c,'#51667a',28,-3,21,8)
    c.fillStyle='#392316'
    c.font='bold 11px "Microsoft YaHei",sans-serif'
    c.textAlign='center'
    c.fillText('目标人数   1',38,21)
    c.restore()
  }
  if(w.exitAt && n===2){
    for(let i=0;i<18;i++){
      const u=(t-w.exitAt+i/18)%1
      rect(c,'#ceefff',256+Math.sin(i*14)*98,40+u*u*137,1+i%4,3)
    }
  }
  if(w.exitAt && n===3){
    const u=t-w.exitAt
    const x=mix(455,536,(u-.73)/.52)
    const s=a.crew.brake
    c.drawImage(s.img,x-12,214,27,34)
    line(c,'#ffca47',2,x-8,229,x-8,mix(219,122,u/.54))
    for(let i=0;i<10 && i*9<Math.min(104,u*182);i++)line(c,'#633720',1,x-10,225-i*9,x-6,225-i*9)
  }
}

// Keep the panel surfaces in front of the muzzle while it pries them
// apart. A stuck leaf breaks loose and skids across the ice.
function splitPanels(c,a,t){
  if(t>1.89)return
  const pressure=ease((t-.18)/.11)+ease((t-.54)/.11)
  const opening=ease((t-.86)/.52)
  const falling=ease((t-1.18)/.71)
  for(let i=0;i<2;i++){
    const side=i?1:-1
    c.save()
    c.translate(center+side*(pressure*1.7+opening*56+falling*41),top+94+falling*44)
    c.rotate(side*(opening*.34+falling*1.18))
    if(falling>.75)c.globalAlpha*=1-ease((falling-.75)/.25)
    c.drawImage(a.leaves[i],i?0:-43,-59,43,119)
    if(t>.54){
      c.scale(side,1)
      line(c,'#141724',1.5,4,-27,16,-16,10,-8,24,4)
      line(c,'#d69e6e',.8,4,-26,16,-15,10,-7,24,5)
    }
    c.restore()
  }
  if(t>.89){
    const u=clamp01((t-.89)/.76)
    for(let i=0;i<23;i++){
      const x=475-u*(30+i%6*21),y=182+u*129*Math.sin(i*49)+u*u*121
      if(y<249)line(c,i%2?'#ff9c2b':'#fff6c9',1,x,y,x+6,y+2)
    }
  }
}

export function drawSiege(c,g,reduced){
  const w=g.watch.battle,a=g.image.extras.siege
  c.translate(w.left,0)
  const progress=g.watch.walkways
  c.save()
  c.globalAlpha*=progress
  yard(c,w,a)
  c.drawImage(a.deck,0,-181*(1-progress),512,248)
  c.restore()
  drawRigs(c,g,w,a,reduced)
  if(w.number===4)droppedBucket(c,w)
  if(w.number===4 && w.intro)splitPanels(c,a,w.t)
  for(const r of g.room.covers){
    if(r.flat)rect(c,'#6b95aa',r.x-w.left-21,244,42,4)
    if(r.launched){
      const u=clamp01((w.t-r.launched)/.44)
      c.save()
      c.translate(mix(r.x-w.left,22,u),235-89*Math.sin(Math.PI*u))
      c.rotate(-u*6.3)
      rect(c,'#1f3348',-19,-12,38,24)
      rect(c,'#658496',-17,-11,34,12)
      line(c,gold,2,-9,2,9,2)
      c.restore()
    }
  }
  for(const b of g.shots)if(b.dropX){
    const x=b.dropX-w.left,y=b.dropY
    c.strokeStyle=red
    c.lineWidth=1.6
    c.beginPath()
    c.ellipse(x,y-3,15,4,0,0,Math.PI*2)
    c.stroke()
  }
}

export function siegeCaptions(g,bubble,title){
  const w=g.watch.battle,t=w.t,m=w.machine,n=w.number
  const hero=g.p.x-w.left
  if(w.exitAt){
    if(n===1)bubble(419,'一个人？你们确定？',gold,92)
    if(n===2)bubble(415,'地上推不动，就从上边走！',gold,87)
    if(n===3)bubble(453,'……',gold,108)
    return
  }
  if(w.intro){
    const titles=['','','第二波　加点火力','第三波　上重装备','第四波　拆门']
    if(n!==4 || t>2.23)title(titles[n])
    if(n===2){
      if(t>.26 && t<1.4)bubble(444,'横过来！',gold,140)
      if(t>=1.4)bubble(hero,'不是说加一点吗？',cyan,142)
    }
    if(n===3 && t>1.29)bubble(299,t<1.88?'往下放！':'反了，反了！',gold,94)
    if(n===4){
      if(t<.94)bubble(411,'报告！炮进不来！',gold,80)
      if(t>.5 && t<1.43)bubble(310,'拆门！',red,132)
      if(t>=1.8 && t<2.67)bubble(428,'目标距离？',gold,84)
      if(t>=2.55 && t<3.55)bubble(349,'……十来步。',gold,109)
      if(t>=3.18 && t<4.39)bubble(hero,'你们平时拿它打什么的？',cyan,129)
      if(t>=4.39)bubble(189,'船。',gold,146)
    }
    return
  }
  // In combat the machines telegraph attacks. Keep only the crew's dialogue.
  if(n===3 && m.mode==='eject')bubble(325,'？！',gold,86)
  if(n!==4)return
  const age=t-m.at
  if(m.mode==='lock' && m.number===2 && w.crew[0].hp && age<.81)bubble(204,'稳住！',gold,91)
  if(m.mode==='push' && age>.09 && age<1.5){
    const helper=w.crew.find(e=>!e.reserve && e.hp && e.role!=='aim')
    if(helper)bubble(helper.x-w.left,m.number===3?'快！推回来！':'炮管红了！',gold,102)
  }
  if(m.mode==='douse' && m.carrier.hp){
    if(age<.87)bubble(m.carrier.x-w.left,'水来了！',gold,92)
    else if(age>1.22)bubble(m.carrier.x-w.left,'水开了！',gold,92)
  }
  if(m.mode==='rupture' && age<.8)bubble(m.x-28,'？！',red,101)
}
