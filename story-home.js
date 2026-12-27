import { line,rect,ramp,glow } from './render.js'
import { ease,mix,oval,frame,ferry,flash,lamp } from './story-stage.js'
import { drawMainGun } from './solo-art.js'

// All deck coordinates use the top of the stone apron. The cargo's upper
// eye and the pulley at the tip of the boom determine the hoist cable.
export function unload(c,art,t,clock,low){
  const quay=art.landing
  const arrive=ease(t,.07,3.89)
  const base=224
  const bow=mix(357,239,arrive)
  ferry(c,art,clock,bow,base-2,43,'supply',-1)
  if(!low && arrive<1){
    for(let k=0;k<4;k++)line(c,'#cffbffb4',1,bow+49,base-7+k,bow+59+54*(1-arrive),base-6+k*1.6)
  }
  for(let k=0;k<24;k++){
    const x=k*14+3*Math.sin(clock*1.4+k)
    rect(c,k%3?'#19233b6e':'#f4a95369',x,253+(k%3)*5,6+k%6,.7)
  }
  c.drawImage(quay,40,479,1459,202,-27,base-10.3,342,47.35)
  // The lower right of this atlas rectangle belongs to the sling.
  c.save()
  c.beginPath()
  c.rect(-20,148,184,31)
  c.rect(-20,179,160,46)
  c.clip()
  frame(c,quay,[49,11,1016,426],73,base,75)
  c.restore()
  const down=ease(t,1.12,3.51)
  const eye=base-59+down*29.5,tip=154.8
  oval(c,'#30203288',tip,base,19+6*down,1.7+down)
  for(const dx of [-1,1])line(c,'#322033',1,tip+dx,157,tip+.35*dx,eye)
  rect(c,'#332035',tip-2,eye-3,4,4)
  rect(c,'#ffc861',tip-1,eye-2,1.4,1.6)
  frame(c,quay,[1009,102,458,335],tip,eye+29.5,31.6)
  const wave=down>.93
  oval(c,'#45223a86',112,base,14,1.3)
  if(wave)frame(c,quay,[154,698,169,312],110,base,34,1,.47)
  else frame(c,quay,[444,732,274,278],110,base,30,1,.37)
  const walk=low?1:ease(t,0,4.25)
  const px=85-115*walk
  const leg=low?0:Math.floor((85-px)/7)%2
  oval(c,'#42203b8a',px,base+2,10,1.3)
  frame(c,quay,leg?[1166,710,203,301]:[826,710,208,301],px,base+2,32)
  for(const [x,y] of [[6,258],[64,259],[136,258],[195,255],[238,257],[292,258],[311,258]]){
    const d=2*Math.cos(clock*2+x)
    line(c,'#6ee5f799',.87,x-7-d,y,x+8+d,y)
    line(c,'#f4d394bf',.56,x-3+d,y+2,x+10+d,y+2)
  }
  if(!low)glow(c,'#ffbf50',23,163,6,5,.45+.38*Math.sin(clock*3.4))
}

const cook=[
  [29,621,462,362],[524,621,462,362],[1050,621,462,362]
]
function kitchen(c,art,i,t,phrase,since,clock){
  const store=art.kitchen
  oval(c,'#26172994',397,206,101,6)
  glow(c,'#ffa155',397,201,94,44,.47)
  frame(c,store,[64,18,724,500],402,207,145)
  // The order is on the second phrase. Hold the ladle up if the player
  // advances at the first opportunity. Drain it on Lin's last line.
  const lift=i===3 && phrase ? since<.11?0:since<.41?1:2 :
    i===4?t<.54?2:t<.85?1:0:0
  const potX=438, ledge=166
  const origin=potX-(lift===2?350:353)*.144
  c.drawImage(store,...cook[lift],origin,ledge-49.5,462*.144,362*.144)
  c.drawImage(store,97,382,650,31,306.6,167.56,188.5,8.99)
  for(const x of [312,492])glow(c,'#ff9633',x,114,22,21,.41)
  for(let i=0;i<11;i++){
    const u=(clock*.57+i/11)%1
    c.save()
    c.globalAlpha=.32*(1-u)
    oval(c,'#ffefca',potX+2+Math.sin(u*8-clock)*4,148-20*u,3+u*1.5,2+u*3.8)
    c.restore()
  }
}

const reach=[[46,48,518,790],[631,48,518,790],[1215,48,518,790]]
function tableSignal(c,art,time){
  // Snap to contact on the three existing sound cues. The third tap is
  // held against the wood for the entire long pulse.
  let pose=0
  for(const [start,end] of [[0,.16],[.38,.54],[.78,1.47]]){
    if(time>=start-.045 && time<end+.126)pose=time>=start+.026 && time<end+.025?2:1
  }
  frame(c,art.tap,reach[pose],274,224,164)
  if(pose!==0){
    const wrist=pose===2?[257,154]:[254,142]
    lamp(c,...wrist,'#45f1ff',flash(time),1.13)
  }
}

function tapReflection(c,time,low) {
  const dt=time-(time<.38?0:time<.78?.38:.78)
  const k=flash(time)
  if(!k||dt<.026)return
  glow(c,'#5debff',266,179.5,21,4,.64*k)
  if(low)return
  const u=ease(dt,.03,.28)
  c.save()
  c.globalAlpha=1-u
  c.beginPath()
  c.ellipse(266,179.5,3+14*u,1+3*u,0,0,Math.PI*2)
  c.strokeStyle='#9bffff'
  c.lineWidth=.84
  c.stroke()
  c.restore()
}

const sitting=[
  [31,480,520,388],[611,477,507,391],[1207,470,520,399]
]
export function atTable(c,art,i,t,clock,low,phrase,since){
  rect(c,ramp(c,0,193,0,100,'#7d493c','#bd7653','#774134'),-1,193,514,100)
  for(let k=0;k<10;k++){
    const y=191+k*6+k*k*.85
    rect(c,'#3c2430',0,y,512,1.2)
    rect(c,'#f0b15c',0,y+1.35,512,.7)
    for(let x=(k*47)%115;x<512;x+=123){
      line(c,'#492937',.94,x,y,x+(x-250)*.04,y+6+1.7*k)
      for(let j=0;j<9;j++)rect(c,j%2?'#ffbf6042':'#511f2749',x-13+j*9,y+3+j*j%5,4+j%8,.76)
    }
  }
  kitchen(c,art,i,t,phrase,since,clock)
  const reveal=i===2&&!low?ease(t,0,.64):1
  const tap=i===2 && t>=.82
  oval(c,'#24192b80',218,228,133,23)
  for(const x of [164,271]){
    for(const dx of [-24,24])rect(c,'#392133',x+dx-4,169,8,50)
    rect(c,'#783d32',x-40,163,80,11)
    rect(c,'#ffc474',x-40,163,80,1.5)
  }
  if(tap){
    frame(c,art.oath,[611,477,290,391],171,224,164)
    tableSignal(c,art,t-1)
  }else{
    const pose=i===2?0:i===3&&!phrase?1:2
    frame(c,art.oath,sitting[pose],218,224,164+Math.sin(clock*3)*.53+11*(1-reveal))
    if(i===3)lamp(c,163,151,'#ffc858',flash(t-.03),.83)
  }
  // The order has not been served yet. The tea and chopsticks stay on
  // the table from the first tap to the shutter.
  frame(c,art.kitchen,[830,293,617,247],218,243.25,66)
  if(tap)tapReflection(c,t-1,low)
  oval(c,'#23142799',113,244,13,2.7)
  c.save()
  c.translate(113,244)
  c.rotate(-1.015-.64*(1-reveal))
  drawMainGun(c,'lu',34,0,70)
  c.restore()
}
