import { beside } from './story-dialogue.js'
import { prepareAtlas } from './solo-art.js'
import { rect, line, glow, ramp } from './render.js'
import { score } from './score.js'
import { clamp,ease,oval,frame,poly,pilot,ferry,lamp,plate,flash,beats } from './story-stage.js'
import { atTable, unload } from './story-home.js'
import { assault,watchGlass } from './story-pier.js'
import { escape } from './cell-break.js'
import { reunion, bridge } from './story-bridge.js'

const paired=[
  [28,36,531,380],[625,36,529,380],[1212,36,535,380]
]

function coast(c,art,time,landing,establish) {
  c.drawImage(art.harbor,0,0,512,288)
  if(!landing)rect(c,ramp(c,0,0,0,247,'#6015484a','#ff87343d','#87173559'),0,0,512,288)
  const x=418,y=88
  const sweep=Math.cos(time*1.4)
  const dz=40*Math.sin(time*1.4)
  poly(c,ramp(c,x,y,260*sweep,1,'#fff4a385','#fff9bb00'),x,y-3,x,y+3,x+330*sweep,y+dz+37,x+330*sweep,y+dz-37)
  lamp(c,x,y,'#ffef81',.63+.26*Math.sin(time*1.4),.86)
  for(let i=0;i<5;i++){
    const py=60+Math.sin(time*.75+i)*6+i*6
    const px=(i*21+time*11)%460+17
    const a=Math.sin(time*5+i)*2.6
    line(c,'#352237',.85,px-4,py+a,px,py+1,px+4,py+a)
  }
  for(let j=0;j<52;j++){
    const py=148+j*1.2
    const k=5+j%10
    const px=(j*j*73+time*2)%280+17
    rect(c,'#fffdd171',px,py+Math.sin(j*18+time)*.8,k,.58)
  }
  const arrival=landing?ease(establish,0,3.96):0
  for(let i=0;i<3;i++){
    const y=152+8*i
    const target=landing?120+i*54:225-69*i
    ferry(c,art,time,target+(i===2?45*(1-arrival):0),y,11+i*2.5,'supply',-1)
  }
  ferry(c,art,time,landing?383:95,landing?176:164,18,'rescue')
}
function stoop(c,art,time){
  rect(c,ramp(c,0,211,0,67,'#4f2c3a','#95575a','#7b464a','#4a3142'),-6,210,536,95)
  for(let j=0;j<4;j++){
    const y=213+j*13+j*j*1.65
    const pitch=46+12*j
    rect(c,'#412a388c',-5,y,526,1.5)
    rect(c,'#f5b16d88',-5,y+2,526,.8)
    for(let x=j%2?-10:4;x<537;x+=pitch){
      line(c,'#57323ecc',1,x,y,x+(x-256)*.041,y+12+j*3)
      for(let k=0;k<6;k++) {
        const nx=x+3+(k*13+j*16)%38
        rect(c,k%3?'#eb9e694a':'#4e27344f',nx,y+4+(k*k+13*x)%9,2+k%4,.8)
      }
    }
  }
  glow(c,'#ffb867',251,225,119,39,.32)
  c.drawImage(art.steps,0,171,1774,321,-8,119,528,95.54)
  for(const x of [20,492])glow(c,'#ffa449',x,136,24,24,.6+.07*Math.sin(time*3))
}
function promise(c,art,i,t,time,low){
  const move=i===0?ease(t,.32,2.81):1
  const close=i===1?.21*ease(t,.17,1.28):i===2?.08:0
  c.save()
  if(!low){
    const zoom=1.33-.33*move+close
    c.translate(-404*(zoom-1)+150*close,-82*(zoom-1)-63*close)
    c.scale(zoom,zoom)
  }
  coast(c,art,time,false,0)
  if(i===2)lamp(c,96,151,'#68ffdf',flash(t-.55),.69)
  c.translate(0,19+(1-move)*191)
  stoop(c,art,time)
  const pose=i===0?0:i===1?t<.92?1:2:i===2?2:1
  const x=254,y=205,h=130+Math.sin(time*3.2)*.76
  oval(c,'#160e24ac',x,204,113,7)
  frame(c,art.oath,paired[pose],x,y,h)
  if(i===1){
    if(pose===1){
      lamp(c,x-9,y-h*.53,'#ffae3c',flash((t-.11)*2.6),1)
    }else {
      const pulse=flash(t-1.14)
      lamp(c,x-2,y-h*.52,'#ffc34a',pulse,1.15)
      lamp(c,x+18,y-h*.41,'#4afcff',pulse,1.18)
    }
  }
  if(i===0&&t>1.7)lamp(c,260,141,'#fcdfa8',.67*clamp(1-Math.abs(t-2.76)*4),.63)
  const mark=i===1?beside(c,'right',350,114,295):i===3?beside(c,'left',152,104,213):null
  c.restore()
  return mark
}

function smoke(c,x,y,time){
  c.save()
  for(let i=0;i<15;i++){
    const u=(i/15+time*.42)%1
    c.globalAlpha=(1-u)*.37
    oval(c,i%3?'#241e39':'#6a3e4c',x+33*u+Math.sin(u*9+time*2)*4,y-u*69,2+u*22,3+u*14)
  }
  c.restore()
}
function shellBurst(c,t,low){
  if(t>.92)return
  const x=274,y=216
  const f=ease(t,.04,.84)
  c.save()
  c.globalAlpha=1-f
  glow(c,'#ff8932',x,y-7,51,33,low?.25:.77)
  for(let j=0;j<3;j++){
    const u=(t+.06*j)/1.06
    c.strokeStyle=j?'#74c8efa1':'#fff9dc'
    c.lineWidth=1.48-j*.28
    c.beginPath()
    c.ellipse(x,y,7+49*u,2+9*u,0,0,Math.PI*2)
    c.stroke()
  }
  if(!low){
    for(let j=0;j<17;j++){
      const k=Math.sin(7.13*j)
      const v=178+(j*41%135)
      const dx=k*t*76
      const h=Math.max(0,v*t-355*t*t)
      const w=(2+j%6)*(1-f)
      const mid=x+dx*.57
      poly(c,j%3?'#98defcb3':'#fffbe6be',x-w,y,mid-2,y-h*.72,x+dx,y-h,mid+1,y-h*.5,x+w,y)
      oval(c,'#e3ffffb3',x+dx,y-h,w*.43,w*.55)
      const q=Math.max(0,t-.056)
      const gy=y-q*(v+37)+349*q*q
      if(gy<y)oval(c,'#fafffffa',x+q*k*107,gy,.78,1.73)
      oval(c,'#b7f5ff9a',x+k*34*t,y-1,3+j%5,1.45+j%4)
    }
  }
  c.restore()
}

function outerHarbor(c,art,t,clock,low){
  const k=ease(t,.12,2.32)
  const turn=ease(t,.4,1.81)
  plate(c,art.pier,low?.05:.15-.20*k,1.22)
  rect(c,ramp(c,0,0,0,288,'#5b132d4d','#2f113a4d','#080e25af'),0,0,512,288)
  const x=178+61*k,base=223+2*k
  shellBurst(c,t,low)
  // Turn the launch about its waterline, keeping the foam on the sea.
  const tilt=low?-.04:-.052-.043*Math.cos(6*t)*(1-turn)
  const fore=x+56
  const level=base-1.25
  c.save()
  c.translate(x,level)
  c.scale(1,-.42)
  c.rotate(tilt)
  c.globalAlpha=.21
  frame(c,art.port,[31,447,470,230],0,3,74)
  c.restore()
  c.save()
  c.beginPath()
  c.rect(x-120,0,256,level)
  c.clip()
  c.translate(x,base+4)
  c.rotate(tilt)
  frame(c,art.port,[31,447,470,230],0,0,74)
  glow(c,'#ff6e39',-38,-25,21,17,.83)
  smoke(c,-38,-27,clock)
  smoke(c,-41,-16,clock+.55)
  lamp(c,9,-61,'#73ffcf',flash(t-.1),.99)
  c.restore()
  for(let j=0;j<13;j++){
    const d=low?0:(clock*1.32+j/13)%1
    const left=x-61-(16+95*turn)*d
    const y=level-1+(j%4)*1.41
    line(c,j%3?'#a1cdebab':'#f8f3de',1,left,y,left+13,y-1,left+28,y)
  }
  for(let j=0;j<24;j++){
    const run=low?0:(clock*1.36+j*.21)%1
    const x1=fore-j*5
    const y1=level-(j<5?4-j:0)+Math.sin(13*j+clock)*.6
    oval(c,j%3?'#ceffffff':'#82d6ffaa',x1-run*9,y1,2+j%4,.7+run*.38)
    if(!low && j<9)oval(c,'#f9feff',fore+3+4*Math.sin(41*j)-14*run,y1-20*run*(1-run),.73,1.28)
  }
  for(let j=0;j<25;j++){
    const dx=(j*71)%116-66
    const y=base+5+j*.71
    rect(c,j%4?'#88abda93':'#d2fff6af',x+dx+Math.sin(clock*2+j)*5,y,j%7+7,.69)
  }
}

function capture(c,art,i,t,time,low) {
  if(i===6)return outerHarbor(c,art,t,time,low)
  const age=i===4?t:4
  const arrive=ease(age,.03,.67)
  const shock=low?0:Math.sin((age-.48)*52)*ease(age,.47,.55)*(1-ease(age,.56,.83))
  c.save()
  c.translate(shock*1.8,shock*1.1)
  plate(c,art.pier,low?-.26:-.46+arrive*.2,1.12,.47)
  rect(c,'#1c0b30a2',0,0,512,288)
  const danger=low?.29:.18+.13*Math.sin(time*8)
  glow(c,'#ff291c',103,93,182,127,danger)
  const follow=i===8?ease(t,1.09,3.15):i===9?1:0
  const escort=364+58*follow
  ferry(c,art,time,escort,177,27,'rescue')
  if(i>=7)smoke(c,escort-14,167,time)
  assault(c,art,i,t,time,low)
  if(age>.56){
    glow(c,'#ff4e1d',193,184,24,32,.67)
    smoke(c,198,182,time)
  }
  c.restore()
  if(i===4)watchGlass(c,t,low)
  if(i===9){
    rect(c,ramp(c,0,0,0,288,'#09091e21','#0a14288a','#091024ec'),0,0,512,288)
    pilot(c,art,3,246,343,299)
    lamp(c,304,151,'#ffb037',flash(t-.24),1.64)
    return beside(c,'left',165,102,255)
  }
  if(i===5)return beside(c,'left',332,75,397)
  if(i===7)return beside(c,'left',271,99,323)
}
function finalPort(c,art,i,t,time,low,phrase,since) {
  const approach=i?4.1:t
  coast(c,art,time,true,approach)
  if(i===0)unload(c,art,approach,time,low)
  if(i===0){
    const dark=1-ease(t,.12,1.6)
    rect(c,'rgba(1,4,12,'+dark+')',0,0,512,288)
    if(t<2.9){
      c.save()
      c.textAlign='center'
      c.font='bold 12px "Microsoft YaHei",sans-serif'
      c.fillStyle='#fff7d2'
      c.globalAlpha=ease(t,.04,.56)*(1-ease(t,1.66,2.73))
      c.shadowColor='#15213a';c.shadowBlur=5
      c.fillText('数 小 时 后',256,124)
      c.restore()
    }
    return
  }
  if(i===1){
    const k=low?1:ease(t,.03,.98)
    if(k<1){
      c.save()
      c.translate(0,74*k)
      unload(c,art,approach,time,low)
      c.restore()
    }
    c.save()
    c.translate(0,(1-k)*134)
    rect(c,ramp(c,0,204,0,87,'#39472c','#41552e','#23352e'),-5,202,522,105)
    for(let j=0;j<4;j++){
      const w=580+91*j
      c.drawImage(art.steps,0,626,1774,159,-22-68*j,181+j*23,w,w*.09)
    }
    c.drawImage(art.steps,0,603,1774,185,-11,151,540,56.3)
    oval(c,'#25091599',94,180,27,3)
    oval(c,'#25091599',157,184,25,3)
    pilot(c,art,0,93,180,121+.6*Math.sin(time*4))
    pilot(c,art,8,157,184,116+.61*Math.cos(time*3))
    c.restore()
    lamp(c,418,88,'#6afbdd',flash(t-.41),.87)
    return
  }
  rect(c,ramp(c,0,0,0,242,'#67362927','#4411354d','#42324af5'),0,0,512,288)
  atTable(c,art,i,t,time,low,phrase,since)
  if(i===4 && !low){
    const white=.76*clamp(1-Math.abs(t-1.94)*4)
    rect(c,'rgba(255,244,220,'+white+')',0,0,512,288)
  }
  return i===3?beside(c,'left',119,103,169):beside(c,'right',326,76,269)
}
const harbor={harbor:'story-harbor',steps:'story-steps',oath:'story-oath',port:'story-port',pilots:'story-pilots'}
export const films={
  reunion,bridge,escape,
  promise:{
    images:{...harbor,pier:'p2-pier',board:'story-boarding',admiral:'story-admiral'},
    prepare:()=>Promise.all([prepareAtlas('crew'),prepareAtlas('staff')]),
    sound:i=>({ambience:i<4?'pier':'harbor_breakout',music:i<4?score.beacon:score.breakout}),
    action:[2.95,2.93,1.8,.9,2.68,.68,.51,1.83,3.15,1.92],
    cues:{
      0:[[.02,'wave'],[2.7,'rivet']],1:[[.15,'lampDot'],[.3,'lampDot'],...beats(1.14)],
      2:beats(.55),3:[[.5,'diesel'],[.85,'diesel']],
      4:[[.03,'ice'],[.32,'doorAlarm'],[.59,'deckSlam'],[1.51,'deckGun'],[1.97,'horn']],
      6:[[.08,'ping'],[.42,'wave'],[.87,'ping']],7:beats(.19),8:[[.03,'metalDoor'],[.34,'diesel'],[1.18,'wave']],9:beats(.24)
    },
    draw(c,art,i,t,clock,low){
      const scene=i<4?promise:capture
      return scene(c,art,i,t,low?0:clock,low)
    }
  },
  horizon:{
    images:{...harbor,landing:'story-landing',kitchen:'story-kitchen',tap:'story-tap'},
    prepare:()=>prepareAtlas('signature'),
    sound:()=>({ambience:'pier',music:score.harbor}),
    action:[4.1,1.96,2.7,[1.65,.69],2.26],
    cues:{0:[[1.17,'wave'],[2.69,'horn']],1:beats(.41),2:beats(1),3:beats(.03),4:[[1.93,'latch'],[2.02,'rivet']]},
    draw:(c,art,i,t,clock,low,phrase,since)=>finalPort(c,art,i,t,low?0:clock,low,phrase,since)
  }
}
