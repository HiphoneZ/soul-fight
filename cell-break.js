import { beside } from './story-dialogue.js'
import { glow, line, ramp, rect } from './render.js'
import { piece,prepareAtlas } from './solo-art.js'
import { mechanicalSound } from './audio.js'
import { score } from './score.js'
import { clamp, ease, lamp, pilot, plate, weather, deck, flash, beats } from './story-stage.js'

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

function chamber(c,art,t,low) {
  const img=art.lockup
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
  rect(c,ramp(c,0,254,0,50,'#122139','#173350','#081625'),0,254,512,52)
  for(let x=-30;x<575;x+=54) {
    line(c,'#0b1527',5,x,265,x+36,299)
    line(c,'#3c5875',2.5,x+2,265,x+38,299)
    line(c,'#39546f',5,x,299,x+36,265)
    rect(c,'#39668d',x+42,265,3,34)
  }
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
  figure(c,art.cast,guard,guard===6?104:99,(guard===6?96:guard===5?114:107)+bob)
  figure(c,art.cast,lin,339+flinch,113-bob)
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

  if(t<.45)rect(c,'rgba(2,6,17,'+(1-t/.45)+')',0,0,512,288)
}

function blackout(c,art,t,clock,low){
  const drift=low?0:71*ease(t,0,3.48)
  plate(c,art.prison,drift/155-.22)
  const points=[[-53,50],[110,76],[247,94],[354,108],[435,115],[496,119],[550,121],[597,123]]
  for(let i=points.length-1;i>0;i--){
    const [px,y]=points[i],x=px-drift,k=1.2/(.8+.25*i)
    const [bx,by]=points[i-1]
    const u=t-(i*.41-.1)
    c.save()
    c.translate(x,y)
    c.scale(k,k)
    for(let j=0;j<7;j++){
      const w=6+j*1.6
      line(c,'#091a34',3.2,-w,j*22,w,(j+1)*22,w,j*22,-w,(j+1)*22,-w,j*22)
      line(c,'#6994ac',.8,-w,j*22,w,(j+1)*22,w,j*22)
    }
    for(const v of [0,21]){
      rect(c,'#0a1e33',-27,v,54,5)
      rect(c,'#75a3c3',-27,v,54,1)
      for(const dx of [-22,22])for(let j=0;j<3;j++)rect(c,'#eeac56',dx,v+5+j*2.8,4,1.3)
    }
    c.restore()
    for(const dy of [0,21]){
      c.beginPath()
      c.moveTo(x,y+dy*k)
      c.quadraticCurveTo((px+bx)*.5-drift,y+(dy+38)*k,bx-drift,by+dy*k)
      c.lineWidth=k*2.5;c.strokeStyle='#0b1c35';c.stroke()
      if(u<0){
        c.strokeStyle='#7bd9ff'
        c.lineWidth=k*.88;c.stroke()
      }
    }
    if(u<0)lamp(c,x,y,'#7cf6ff',.6,k*.64)
    if(u>=0 && u<.42){
      const s=u/.42
      lamp(c,x,y,'#87e9ff',1-s,low?1:2.5*k)
      if(!low)for(let j=0;j<3;j++){
        const h=Math.sin(clock*66+j)*18
        line(c,'#aeffff',1.4,x,y,x+h,y+18,x-4,y+14+j*5,x+h*1.4,70+y)
      }
    }
  }
  rect(c,'rgba(1,9,22,'+.73*ease(t,2.87,3.5)+')',0,0,512,288)
  weather(c,clock,low,true)
}
function corridor(c,art,i,t,clock,low){
  const dark=i<9, k=dark?1:i===9?1-ease(t,0,1.23):0
  const light=i===7?flash(t-.24):0
  const zoom=1+k*(low?.4:.65)
  const breath=low?0:Math.sin(clock*3)*.66
  plate(c,art.lockup,-.17,1+.1*k)
  rect(c,'rgba(0,5,14,'+(.14+k*.84)+')',0,0,512,288)
  if(!dark)for(let j=0;j<6;j++){
    const s=i>9?1:ease(t,j*.16,j*.16+.23)
    glow(c,'#80daff',464-j*82,52,64,176,.44*s)
    rect(c,'rgba(212,255,255,'+s+')',441-j*82,33,40,2)
  }
  c.save()
  c.translate(256,122)
  c.scale(zoom,zoom)
  c.translate(-256,-124+40*k)
  deck(c,low?0:clock,-12,208,532)
  const x=211+22*k, y=208
  const touching=i===8&&t<1.5
  const pose=i===7?11:touching?9:i===10?10:8
  pilot(c,art,pose,x,y,148+breath)
  if(dark){
    rect(c,'rgba(1,6,17,'+(i===7?.61-.14*light:.39)+')',0,0,512,288)
    if(i===7){
      lamp(c,x+21,y-99,'#45eeff',.54+.46*light,1.25)
      glow(c,'#0ee8ff',x+17,y-111,33,31,.22+.28*light)
    }else if(touching){
      lamp(c,x-5,y-130,'#68faff',ease(t,.12,.62),.59)
    }
  }
  c.restore()
  if(i===7)rect(c,'rgba(0,0,0,'+(1-ease(t,0,.44))+')',0,0,512,288)
  if(i===7||i===8)return beside(c,'right',300,113,231)
  if(i===10)return beside(c,'right',286,95,213)
}
const effect=name=>pan=>mechanicalSound(name,pan)
const steps=[-.26,-.1,.08,.26,.44,.6,.73]
const chamberStart=[0,0,2.61,5.4,10.68,12.79,14.8]
// Keep the original 14.80 s interrogation and 5.55 s of darkness. A
// reader may stay longer on a line without replaying a hit or a sound.
const lengths=[3.5,2.61,2.79,5.28,2.11,2.01,5.55,2,1.52,1.26,.63]
export const escape={
  images:{prison:'p2-prison',lockup:'p2-lockup',cast:'cellcast',pilots:'story-pilots'},
  prepare:()=>prepareAtlas('works'),
  action:lengths,
  read:[...lengths.slice(0,7),6,10.65,3.67,3.48],
  sound:i=>({ambience:'prison_escape',music:i>=6&&i<=8?null:score.escape,dark:i>=6&&i<=8}),
  subtitle(i,t,words){
    if(i===1&&t<.53||i===7&&t<1.35||i===9&&t<.63)return ''
    return words
  },
  cues:{
    0:[.31,.72,1.13,1.54,1.95,2.36,2.77].map(at=>[at,'shortCircuit']),
    1:[[1.89,effect('whip')],[2.08,effect('snap')]],
    2:[[1.56,effect('whip')],[1.75,effect('snap')]],
    6:[[.001,effect('out')],[.34,effect('fall')],[1.03,effect('crash')],[2.25,effect('cuff')],[2.49,effect('cuff')],[2.8,effect('chain')],
      ...[3.33,3.7,4.04,4.35,4.66,4.96,5.26].map((at,i)=>[at,effect('boot'),steps[i]])],
    7:beats(.24),9:[[.01,'metalDoor'],[.65,'ping']]
  },
  draw(c,art,i,t,clock,low){
    if(!i)return blackout(c,art,t,clock,low)
    if(i<6) {
      rect(c,'#06111e',0,0,512,288)
      c.save()
      c.translate(0,-9)
      chamber(c,art,chamberStart[i]+Math.min(t,lengths[i]),low)
      c.restore()
      if(i===3)return beside(c,'left',287,104,337)
      if(i===5)return beside(c,'left',478,102,487)
      return beside(c,'right',160,98,99)
    }else if(i===6)rect(c,'#000',0,0,512,288)
    else return corridor(c,art,i,t,clock,low)
  }
}
