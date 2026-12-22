import { glow, line, ramp, rect } from './render.js'
import { piece } from './solo-art.js'
import { play, cellSound } from './audio.js'

const off = 14.8, power = 20.35, end = 27.5
// Use simulation time. In particular, skipping or pausing cannot leave a
// timeout armed to drop the weight after the fight has already started.
const cues = [
  [1.89,'whip'],[2.08,'snap'],[4.17,'whip'],[4.36,'snap'],
  [off,'out'],[15.14,'fall'],[15.83,'crash'],[17.05,'cuff'],[17.29,'cuff'],[17.6,'chain'],
  [18.13,'boot',-.26],[18.5,'boot',-.1],[18.84,'boot',.08],[19.15,'boot',.26],
  [19.46,'boot',.44],[19.76,'boot',.6],[20.06,'boot',.73],
  [power,'on'],[21.05,'radio'],[24.02,'escape']
]

export function advanceCell(g,scene,t,skip) {
  if (skip) {
    g.director.bubbles.clear()
    g.director.transmission = null
    if (scene.dark) {
      scene.dark = false
      g.stageMusic()
    }
    return true
  }
  while (scene.beat < cues.length && t >= cues[scene.beat][0]) {
    const [,event,pan] = cues[scene.beat++]
    if (event==='out' || event==='on') {
      scene.dark = event==='out'
      g.stageMusic()
    }
    if (event==='radio') g.director.radio(g,'herlan','全狱切备用电，封锁跨海通道！',2.82)
    else if (event==='escape') g.say('lin','省得摸黑了！去黑潮军械库抢把枪！',g.p,3.43)
    else if (event==='on') play('metalDoor')
    else cellSound(event,pan)
  }
  return t >= end
}

const clamp = n=>Math.max(0,Math.min(n,1))
const frames = [
  [112,15,244,421],[550,15,255,421],[997,15,249,421],[1431,22,249,410],
  [77,461,319,391],[500,449,312,405],[905,493,392,361],[1382,479,320,375]
]
function figure(c,image,i,x,h) {
  const b=frames[i], w=b[2]*h/b[3]
  c.fillStyle='#010817c0'
  c.beginPath()
  c.ellipse(x,245,43,5.4,0,0,Math.PI*2)
  c.fill()
  c.drawImage(image,...b,x-w/2,246-h,w,h)
}

function speak(c,x,y,tail,words,color,source) {
  c.save()
  c.font='bold 13px "Microsoft YaHei",sans-serif'
  const w=c.measureText(words).width+25
  const left=x-w/2, right=x+w/2
  c.shadowColor='#020718b0'
  c.shadowBlur=7
  c.fillStyle='#071323f5'
  c.strokeStyle=color
  c.lineWidth=1
  c.beginPath()
  c.roundRect(left,y-24,w,32,6)
  c.fill()
  c.shadowBlur=0
  c.stroke()
  c.beginPath()
  const base = Math.max(left+13,Math.min(right-13,tail))
  c.moveTo(base-6,y+7.4)
  c.lineTo(tail,y+19)
  c.lineTo(base+5,y+7.4)
  c.fill()
  c.stroke()
  c.textAlign='center'
  c.fillStyle='#fff'
  c.fillText(words,x,y-3.2)
  if (source) {
    c.font='bold 9px "Microsoft YaHei",sans-serif'
    c.fillStyle=color
    c.fillText(source,x,y-30)
  }
  c.restore()
}

function lash(c,dt) {
  // Curves attach to the two successive baton grips. The tip rolls forward
  // before the lash straightens, then sags and coils back to the guard.
  const prep=dt<-.145
  const open=clamp((dt+.145)/.145)
  const relax=clamp((dt-.044)/.42)
  const ax=prep?90:151, ay=prep?134:178
  const tip=prep?48+9*Math.sin(dt*11):184+137*open-134*relax
  const h=prep?215+dt*67:96+82*open+60*relax
  c.beginPath()
  c.moveTo(ax,ay)
  if (prep) c.bezierCurveTo(23,122,15,168,tip,h)
  else c.bezierCurveTo(205,178-66*(1-open)+58*relax,tip-23,h-69*(1-open)+11*relax,tip,h)
  c.strokeStyle='#160f18'
  c.lineWidth=2.7
  c.stroke()
  c.strokeStyle='#be7652'
  c.lineWidth=.95
  c.stroke()
  if (dt>=0 && dt<.145) {
    const s=dt/.145
    for (let i=0;i<5;i++) {
      const a=1.9+i*.55
      const dx=Math.cos(a),dy=Math.sin(a)
      line(c,'#ffdfa0',1-s*.75,319+dx*s*15,178+dy*s*15,319+dx*(9+9*s),178+dy*(9+9*s))
    }
  }
}

function chamber(c,g,t,low) {
  const img=g.image.plates[0].image
  const w=306*img.width/img.height
  c.drawImage(img,256-w/2,-12,w,306)
  rect(c,ramp(c,0,0,0,250,'#001b2ba3','#0a1b3382','#041226bf'),0,0,512,288)
  rect(c,ramp(c,0,225,0,39,'#0c2337','#315679','#12223c'),0,225,512,54)
  for(let x=-4;x<530;x+=45) {
    line(c,'#05142f',1,x,226,x+(x-256)*.17,261)
    rect(c,'#b3dbef70',x+3,227,37,.65)
  }
  for(let i=0;i<2;i++) {
    const x=i?339:99
    glow(c,i?'#2de9ff':'#e77d42',x,236,108,16,.34)
    glow(c,'#77cdff',x,170,84,127,.26)
  }
  rect(c,'#071629',0,254,512,30)
  for(let x=0;x<522;x+=34){
    rect(c,'#476685',x,254,32,2)
    rect(c,'#1e3953',x+2,257,29,7)
    if(x%68===0) rect(c,'#83ddff',x+5,259,17,1)
  }

  // The magnetic face is in contact with the lifting eye, above the guard.
  const x=99+(low?0:1.5*Math.sin(t*1.52))
  piece(c,'magnetHook',x,20,83,64)
  piece(c,'ballast',x,73,91,83)
  glow(c,'#ff7d19',x,42,41,9,.78)
  line(c,'#ffbd56',1.3,x-20,41,x+20,41)
  const dt=t<3.35?t-2.08:t-4.36
  const active=dt>=-.67 && dt<.47
  const guard=active?(dt<-.145?5:6):t>10.71?7:4
  const lin=dt>=0 && dt<.43?1:t<5.62?0:t<8.49?2:3
  const flinch=low?0:clamp(1-dt/.33)*Number(dt>0)*5
  const bob=low?0:Math.sin(3*t)*.64
  figure(c,g.image.cast,guard,guard===6?104:99,(guard===6?96:guard===5?114:107)+bob)
  figure(c,g.image.cast,lin,339+flinch,113-bob)
  // Cuffs and their floor tether remain in place until the blackout.
  const wrist=[330,328,326,324][lin]+flinch
  for(let i=0;i<9;i++) {
    const px=wrist+(305-wrist)*i/9,py=195+i*5.9
    c.beginPath()
    c.ellipse(px,py,i%2?1.8:2.6,4.3,.44,0,Math.PI*2)
    c.strokeStyle='#0b1722';c.lineWidth=2.1;c.stroke()
    c.strokeStyle='#bcd8ed';c.lineWidth=.72;c.stroke()
  }
  rect(c,'#0a1625',298,244,16,4)
  rect(c,'#819cb3',299,244,14,1.2)
  glow(c,'#3cecff',wrist,191,18,8,.37)
  if(active) lash(c,dt)

  if (t>.53 && t<2.48) speak(c,193,99,143,'说不说！','#ff956d')
  if (t>2.79 && t<4.84) speak(c,208,99,143,'我再问你一遍，说不说！','#ff956d')
  if (t>5.62 && t<10.42) speak(c,331,99,326,'……你倒是问呐，都打了我两个小时了。','#7ffff0')
  if (t>10.75 && t<12.71) speak(c,201,100,144,'……我没问？','#ff956d')
  if (t>12.87) speak(c,427,90,497,'停电啦！','#ffd05a','门外')
  rect(c,'#020912',0,0,512,9)
  rect(c,'#020912',0,266,512,22)
  if(t<.54) {
    c.globalAlpha=1-t/.54
    rect(c,'#020611',0,0,512,288)
  }
}

// The chamber is a separate shot west of the playable corridor. During the
// sound bridge cut to the corridor, so relighting never includes the guard.
export function drawCell(c,g,t,low) {
  if (t>=power) return false
  c.save()
  if (t<off) chamber(c,g,t,low)
  else rect(c,'#000',0,0,512,288)
  c.restore()
  return true
}

export function restoreLights(c,t,low) {
  const elapsed=t-power
  if (elapsed>=1) return
  c.save()
  c.globalAlpha=clamp(1-elapsed/.62)
  rect(c,'#000',0,0,512,288)
  if(!low) for(let i=0;i<6;i++) {
    const k=clamp((elapsed-i*.092)*6)
    glow(c,'#abedff',44+i*85,52,88,163,.3*k)
  }
  c.restore()
}
