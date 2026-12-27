import { line, rect, glow, ramp } from './render.js'
import { beside } from './story-dialogue.js'
import { score } from './score.js'
import { clamp,ease,mix,poly,plate,pilot,lamp,weather,deck,oval,admiral,ferry } from './story-stage.js'

// The bridge faces the same way as the final leap in storm_bridge. Put the
// hand-off at world x=247. All six contact cels pivot on the joined hands.
const pairs=[
  [16,52,615,352,313,116],[671,35,496,371,280,95],[1248,51,484,352,264,142],
  [60,554,523,298,240,139],[652,498,490,358,245,120],[1247,444,447,414,224,110]
]
const catchAt=.93, land=1.47, ground=197

function cable(c,t,low) {
  const drop=ease(t,.05,.83),rebound=ease(t,.83,1.31)
  const dx=low?0:15*Math.sin((t-1.31)*6)*rebound
  const x=90+135*drop-159*rebound+dx,y=9+71*drop-44*rebound
  for(const [color,w] of [['#101725',5],['#d3893a',2.6],['#f7bd71',.55]]){
    c.strokeStyle=color;c.lineWidth=w
    c.beginPath()
    c.moveTo(-22,-18)
    c.quadraticCurveTo(79,101*drop-55*rebound,x,y)
    c.stroke()
  }
  line(c,'#31618f',3,x-6,y-4,x+1,y+2)
  if(t<1.4){
    lamp(c,x,y,'#40d6ff',.8,.75)
    if(!low)for(let j=0;j<4;j++){
      const h=Math.sin(t*38+j*74)
      line(c,'#bcfbff',1,x,y,x+5+j,h*7+y,x+14,j*3+y,x+j*8,h*20+y)
    }
  }
}
function shield(c,t,low){
  const k=ease(t,.28,.66)*(1-ease(t,1.08,1.58))
  if(!k)return
  c.save()
  c.translate(275,142)
  c.scale(.56+.44*k,.56+.44*k)
  c.globalAlpha=k
  const start=2.59,end=5.34
  c.beginPath()
  c.arc(0,0,80,start,end)
  c.fillStyle=ramp(c,0,-80,0,110,'#ffee7e77','#ffa01f19','#ffec7011')
  c.fill()
  for(const [w,col] of [[8,'#ff982848'],[4,'#ffc444'],[1.25,'#fffbe9']]){
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  for(let j=0;j<11;j++){
    const a=start+j*.25
    c.beginPath()
    c.arc(0,0,75,a,a+.21)
    c.strokeStyle=j%3?'#ffb939':'#fff8b7'
    c.lineWidth=1.3
    c.stroke()
  }
  c.restore()
  const dt=t-.82
  if(dt<0||dt>.52)return
  lamp(c,225,80,'#ffb333',1-dt/.52,2.2)
  if(!low)for(let j=0;j<21;j++){
    const x=225+Math.sin(j*14.42)*dt*(89+j*6)
    const y=80+Math.cos(j*27)*dt*172+161*dt*dt
    line(c,j%3?'#ffcf60':'#fffdd4',1,x,y,x+(x-225)*.16,y+(y-80)*.13)
  }
}
function landing(c,art,t,clock,low){
  const sliding=ease(t,1.04,1.78)
  const x=247+sliding*24
  const u=clamp(t/catchAt)
  if(t<catchAt){
    // The fingertips approach the same point from opposite sides.
    pilot(c,art,4,x+91-27*ease(t,.18,.62),ground,87,-1)
    pilot(c,art,12,69+127*u,193-2*u-40*4*u*(1-u),82)
  }else{
    const i=t<1.11?0:t<1.37?1:t<1.55?2:t<1.88?3:t<2.15?4:5
    const [sx,sy,w,h,hx,hy]=pairs[i]
    const k=.3+(low?0:.0017*Math.sin(clock*3.5))
    const y=ground-(h-hy)*k
    c.drawImage(art.catch,sx,sy,w,h,x-hx*k,y-hy*k,w*k,h*k)
    if(i===5){
      for(let j=0;j<2;j++){
        const v=clamp(1-Math.abs(t-2.38-j*.28)/.25)
        lamp(c,x+(j?5:-5),y+7,j?'#ffb835':'#66ffff',v+.18)
      }
    }
  }
  if(t<land || low)return
  const dt=t-land
  for(const center of [234,307]){
    if(dt<.78){
      c.save()
      c.globalAlpha=1-dt/.78
      c.strokeStyle='#95edff';c.lineWidth=1.3
      c.beginPath();c.ellipse(center,197,dt*81,dt*8,0,0,Math.PI*2);c.stroke()
      c.restore()
    }
    if(dt<.62)for(let i=0;i<21;i++){
      const v=75+4*i,y=197-dt*v+dt*dt*297
      if(y<=197){
        const speed=32+Math.cos(i*73)*112
        const x=center+dt*speed
        line(c,'#b8f3ff',1,x,y,x-speed*.019,y-(-v+594*dt)*.019)
      }
    }
  }
}

function ruin(c,t,low) {
  const shift=ease(t,.06,.8)
  c.save()
  c.translate(42,197+70*shift)
  c.rotate(.65*shift)
  deck(c,t,-108,0,179,true)
  c.restore()
  if(!low)for(let i=0;i<13;i++){
    const f=Math.max(0,t-i*.026)
    const y=185-(i*13%75)*f+199*f*f
    if(y>320)continue
    c.save()
    c.translate(84+i*4+i*3*f,y)
    c.rotate(f*(i-7))
    rect(c,'#334962',-8,-3,21,9)
    rect(c,'#b4764c',-8,-3,21,1)
    c.restore()
  }
}
function redBeacon(c,clock){
  poly(c,'#131327',370,172,416,142,427,149,487,132,602,175)
  for(let x=407;x<=495;x+=44){
    const y=x===451?72:118
    for(let j=0;j<5;j++){
      const w=3+j*1.1
      line(c,'#241628',2,x-w,y+j*15,x+w,y+(j+1)*15,x+w,y+j*15,x-w,y+(j+1)*15,x-w,y+j*15)
    }
    rect(c,'#441728',x-6,y-1,12,8)
    lamp(c,x,y,'#ff1d28',.7+.3*Math.sin(clock*5),x===451?1.35:.55)
  }
}

function drawReunion(c,art,i,t,clock,low){
  const at=i?4:t,pointing=i===3||i===4
  const pan=pointing?ease(t,0,i===4?.01:1.15):0
  const zoom=i===0?1+.26*ease(t,.45,1.22)-.17*ease(t,1.24,1.73)+.15*ease(t,1.92,2.7):
    i<3?1.35:i===5?1.08:1.22-.25*pan
  const scale=low?1:zoom
  const shake=low?0:Math.max(0,1-Math.abs(at-land)/.14)*Math.cos(67*t)*2.2
  const center=pointing?226+26*pan:i===0?220+47*ease(at,.04,.89):i===5?279:252
  const y=i===0?141:i===1?124:137
  plate(c,art.storm,(center-256)*.002,1.08+.07*(scale-1),-.16)
  if(!low && i===0)rect(c,'rgba(184,228,255,'+.29*clamp(1-Math.abs(t-.83)/.19)+')',0,0,512,288)
  c.save()
  c.translate(256,128+shake)
  c.scale(scale,scale)
  c.translate(-center,-y)
  if(i>=3)redBeacon(c,low?0:clock)
  ruin(c,at,low)
  for(const x of [244,391,543]){
    rect(c,'#273957',x,154,6,46)
    line(c,'#151e37',4,x,158,x+147,158)
    line(c,'#9ea6d2',1,x,156,x+147,156)
    rect(c,'#ffc557',x,164,6,4)
    line(c,'#374360',3,x,173,x+147,173)
  }
  deck(c,low?0:clock,174,ground,516,true)
  cable(c,at,low)
  if(i<=1) {
    landing(c,art,at,clock,low)
    shield(c,at,low)
  }else{
    const breath=low?0:Math.sin(3*clock)
    const ready=i===5, turn=i===3 && t<.32
    const lin=ready?t<.5?14:15:i===2?t<1.34?9:8:turn?10:13
    const lu=ready?t<.79?6:7:i===2?0:turn?2:0
    const step=ready?ease(t,.78,1.34)*31:0
    pilot(c,art,lu,316+step,ground,128+breath,i===2||turn?-1:1)
    pilot(c,art,lin,214+step*.8,ground,119-breath)
  }
  const mark=i===1?beside(c,'right',341,103,303):
    i===2?beside(c,'left',165,117,214):
    i===3?beside(c,'left',154,110,214):
    i===5?beside(c,'right',365+40*ease(t,.78,1.34),91,316+31*ease(t,.78,1.34)):null
  c.restore()
  weather(c,clock,low)
  return mark
}

export const reunion={
  images:{storm:'p2-thunder',catch:'story-catch',pilots:'story-pilots'},
  action:[2.95,.74,.61,1.18,.51,1.45],
  sound:()=>({ambience:'storm_bridge',music:score.beacon}),
  subtitle:(i,t,line)=>i===1 && t<.56?'接住了。':line,
  cues:{
    0:[[.08,'deckSlam'],[.36,'shield'],[.83,'shortCircuit'],[.94,'hit'],[land,'stomp'],[1.57,'vent'],[2.32,'synchronize'],[2.6,'syncThird']],
    4:[[.09,'ping']],5:[[.31,'repair'],[.65,'hatch']]
  },
  draw:drawReunion
}

function bridgeWindow(c,art,time,low,step){
  const pan=9*Math.sin(time*.071)
  const w=817
  // The sun disc in the distant cloud plate defines the optical axis.
  const moon=156+pan
  c.drawImage(art.sky,moon-w*.55,0,w,270)
  const r=38
  c.save()
  c.translate(moon,57)
  glow(c,'#ff4132',0,0,82,82,.69)
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
  rect(c,ramp(c,0,-39,0,78,'#ff9962','#ed332b','#7f1629','#460c25'),-40,-40,80,80)
  for(let j=0;j<160;j++){
    const x=(19+j*33.13+time*.9)%110-55,y=(j*j*7.7)%80-40
    oval(c,j%4?'#500b2f2e':'#ffba743d',x,y,1+(j%7),.5+j%4)
  }
  glow(c,'#ffdc98',-11,-31,24,13,.72)
  c.restore()
  // The ships fall into formation in the establishing shot. Keep the
  // waterline and the moored hulls still when the tide map comes up.
  for(const [x,y,h,dx] of [[183,141,6,9],[126,145,8,10],[249,146,9,7],[307,144,7,7],
    [168,153,11,15],[295,156,13,13],[389,158,15,12],[436,170,18,21],[72,166,19,20]]){
    const u=low?1:step
    const cx=x+dx*(1-u)
    const cy=y-3*(1-u)
    if(!low && u<1) {
      for(const d of [-1,1])line(c,'#ffe3b496',.75,cx+h,cy-.4,cx+h*(2.2-u),cy+d*2*(1-u))
    }
    ferry(c,art,time,cx,cy,h,'supply',-1)
    const lit=time===0?.64:.64+.15*Math.cos(time*2+cx)
    glow(c,'#ffa34f',cx+h*.78,cy-h*.76,4.2,3,lit)
  }
  rect(c,ramp(c,0,123,0,61,'#80214600','#7313313b','#30184354'),0,123,512,62)
  poly(c,'#170e20',0,0,512,0,512,17,102,29,0,33)
  for(let j=0;j<13;j++){
    const x=j*43
    rect(c,'#422438',x,12,35,8)
    rect(c,'#ff6248',x+5,14,21,2)
  }
  for(const [x,skew] of [[16,26],[267,-55],[482,-23]]){
    const a=x+skew
    poly(c,'#110e22',x-13,0,x+12,0,a+12,193,a-13,193)
    line(c,'#77313c',1.4,x-9,20,a-9,192)
    line(c,'#ff673e',.8,x+9,23,a+8,192)
    for(let j=0;j<4;j++)rect(c,'#df5041',x+skew*(.29+j*.04)-3,58+j*7,5,1.9)
  }
  rect(c,'#110c22',0,184,512,110)
  rect(c,ramp(c,0,194,0,102,'#22152c','#4f2535','#2e1732','#1d1730'),0,194,512,98)
  for(let k=0;k<14;k++) {
    const x=k*45-41
    line(c,'#1a0e22',2,x,196,x+(x-256)*.58,292)
    line(c,'#cd564950',.9,x+2,196,x+2+(x-256)*.58,292)
  }
  for(const y of [217,246,283]) {
    rect(c,'#130d21',0,y,512,1.9)
    rect(c,'#ff646963',0,y+2,512,.75)
  }
  glow(c,'#f52f45',219,251,151,36,.39)
  for(const x of [38,476])line(c,'#ff6849',1.9,x,197,x+(x-256)*.35,252)
  line(c,'#ff7659',1.4,0,187,512,187)
  for(let j=0;j<16;j++){
    const x=j*35
    rect(c,'#643144',x,191,26,5)
    rect(c,'#ce393b',x,191,22,1.5)
  }
}
function tideMap(c,clock,focus,ebb,radio){
  c.save()
  c.translate(212,183)
  oval(c,'#210f22',0,56,104,13)
  oval(c,'#e5564c',0,53,93,10)
  oval(c,'#3f1a33',0,51,93,10)
  poly(c,ramp(c,-113,0,225,0,'#1a142b','#722f43','#32203a','#161127'),-120,13,120,13,68,56,-68,56)
  for(let j=-5;j<=5;j++) {
    line(c,'#201225',4,j*17,27,j*12,51)
    line(c,'#fe665d',.68,j*17+2,28,j*12+2,50)
  }
  for(let y=13;y>=1;y-=3)oval(c,y>6?'#40223d':'#835260',0,y,139,23)
  oval(c,'#ff6f52',0,0,137,23)
  oval(c,'#210f28',0,-1,133,21)
  for(let i=0;i<12;i++)rect(c,i%3?'#b13349':'#ffc476',-53+i*10,26,7,2)
  glow(c,'#fe2844',0,-12,158,48,.68)
  const h=-18-focus*24
  poly(c,ramp(c,0,-57,0,68,'#f3484122','#ff302766','#f1212905'),-129,h,129,h,110,10,-110,10)
  c.translate(0,h)
  c.scale(.82+.26*focus,.87+.16*focus)
  for(let j=1;j<=4;j++){
    c.beginPath();c.ellipse(0,0,j*30,j*7,0,0,Math.PI*2)
    c.strokeStyle=j===4?'#ffa185':'#ff614bb8'
    c.lineWidth=j===4?1.36:.65;c.stroke()
  }
  for(let j=-4;j<=4;j++)line(c,'#ff959052',.65,j*23,-17,j*26,17)
  const p=clock*1.52
  line(c,'#ff695e',1.4,0,0,120*Math.cos(p),28*Math.sin(p))
  for(let j=0;j<32;j++){
    const x=Math.sin(j*456.1)*90+6,y=Math.cos(j*1.6)*14-3
    line(c,'#ffd9bb',1,x,y,x+2,y-1,x+2,y+1,x-1,y)
  }
  if(focus>0){
    c.globalAlpha=focus
    const fx=-26,fy=-44+ebb*18
    for(const x of [-48,-22,7]){
      const peak=-22-x%12
      poly(c,ebb>.6?'#ed273bdb':'#9e547aaf',x-18,3,x,peak,x+12,3)
      line(c,ebb>.6?'#ff715d':'#eba5bc',.9,x-18,3,x,peak,x+12,3)
    }
    line(c,'#57f6ff',1,-84,fy+6,56,fy+6)
    poly(c,'#ffcd87',fx-22,fy-1,fx+26,fy-1,fx+18,fy+9,fx-18,fy+9)
    rect(c,'#fff1ce',fx-14,fy-6,22,5)
    rect(c,'#ffebb2',fx-12,fy-11,5,5)
    if(ebb>.85)lamp(c,fx,fy+10,'#ff2040',.84,1)
  }
  if(radio){
    for(let j=0;j<18;j++){
      const h=3+Math.sin(clock*5+j*j*74)**2*11
      rect(c,'#77fcea',-127+j*3.4,-36-h,1.8,2*h)
    }
  }
  c.restore()
}

function drawBridge(c,art,i,t,clock,low,phrase,since){
  const time=low?0:clock
  if(i>=4){
    plate(c,art.dock,low?0:.25-.27*ease(t,0,2.1))
    rect(c,'#08082d66',0,0,512,288)
    const a=374+Math.cos(time*.49)*28
    poly(c,'#ff373626',365,0,376,0,a+22,190,a-30,190)
    line(c,'#ff464d',2.5,371,0,a,190)
    glow(c,'#ff4a53',a,113,16,144,.71)
    deck(c,time,-15,201,574)
    const b=Math.sin(time*2)*.7
    pilot(c,art,6,189,202,99+b)
    pilot(c,art,i===4?13:14,273,202,93-b)
    lamp(c,i===4?320:217,i===4?127:147,i===4?'#6ffaff':'#ffbb42',.55,.7)
    return i===4?beside(c,'right',329,97,273):beside(c,'left',150,106,189)
  }
  const focus=i===0?0:i===1?ease(t,.39,1.22):1
  const ebb=i===1 && phrase===1?ease(since,.08,1.53):i>1||phrase>1?1:0
  const step=i===0?clamp((t-.09)/2.2):1
  const camera=low?0:focus*.1
  c.save()
  c.translate(-295*camera,-133*camera)
  c.scale(1+camera,1+camera)
  bridgeWindow(c,art,time,low,step)
  const pose=i===0?step<1?[0,1,2,1][Math.floor(step*8)%4]:3:
    i===1?t<.68?4:5:i===2?6:phrase?7:3
  const h=156+Math.sin(time*2)*.73
  oval(c,'#160e20bc',465-107*step,209,41,4.5)
  admiral(c,art,pose,465-107*step,210,h)
  glow(c,'#e22d46',379,173,84,60,.27)
  tideMap(c,time,focus,ebb,i===2)
  const mark=i===1?beside(c,'left',309,71,350):i===3?beside(c,'left',245,74,350):null
  c.restore()
  return mark
}
export const bridge={
  images:{admiral:'story-admiral',sky:'p3-aurora',port:'story-port',dock:'p3-berth',pilots:'story-pilots'},
  sound:i=>({ambience:i<4?'black_tide_bridge':'moonlit_shipyard',music:score.fleet}),
  action:[2.33,[1.33,1.57,.28],.8,[.74,.78,.28],.9,.68],
  cues:{0:[[.62,'crawl'],[1.1,'crawl'],[1.58,'crawl']],1:[[.54,'ping'],[1.4,'redWarn',0,1]],2:[[.05,'ping']],4:[[.22,'spark']]},
  draw:drawBridge
}
