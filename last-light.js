// The last radio lines overlap the rising core and the answering lights.
import { play, mechanicalSound } from './audio.js'
import { glow, line, rect, ramp } from './render.js'
import { admiral, clamp, deck, ease, frame, lamp, mix, oval, pilot, plate, poly } from './story-stage.js'
import { piece } from './solo-art.js'
import { drawFall, drawHarbor } from './sun-art.js'

const crownRaised=10.66
const luAnswered=10.22
const bridge=[
  [.24,'snap',-.12],[.83,'metalDoor'],[1.32,'boot',.23],[2.46,'hatch'],
  [2.83,'synchronize'],[3.08,'lin','各船注意，舵交还给你们了。',2.29],
  [5.54,'lift',.59],[6.67,'shear',.71],[7.36,'metalDoor'],[7.66,'earth',.32],
  [8.16,'command','黑日核心已切入人工驾驶。',2.62]
]
const lighthouse=[
  [.51,'ripHull',.47],[1.37,'out',.52],[1.79,'rush'],[2.39,'crash',.46],
  [3.74,'surf',.54],[4.72,'lampDot'],[5.1,'lampDot'],[5.5,'beaconTone'],
  [6.46,'seaBreeze',-.33],[7.57,'lin','驾驶舱的信号还在！落点是南堤。',2.78],
  [9.54,'seaBreeze',.47],
  [10.57,'lu','师父，我们去南堤截他！',2.18]
]
export function beginLastLight(g) {
  const sea=g.info.finalBattle
  g.lastLight={sea,at:g.time,step:0,done:false,length:sea?12.87:10.92,
    lu:{x:g.end+(sea?108:78),y:234,lift:86},lin:{x:g.end+(sea?167:166),y:236,lift:92}}
  g.skillCutIn=null
  g.comboStartedAt=-Infinity
  g.gravityWell=null
  g.pressureHits=null
  for(const p of g.party){
    p.safe=p.angle=p.dash=p.flash=p.cooldown=0
    p.weld=null
    p.crouch=false
  }
}
export function stepLastLight(g,press){
  const f=g.lastLight,t=g.time-f.at,d=g.director
  const cues=f.sea?lighthouse:bridge
  const dialogue=t>=(f.sea?luAnswered:crownRaised)
  if(t>=f.length || (dialogue && (press.has('confirm') || press.has('j') || press.has('k')))){
    f.done=true
    d.bubbles.clear()
    d.transmission=null
    d.clearAt=g.time
    d.skipCount=false
    if(g.firstGrowth)d.growthCue.at=g.time
    for(const p of g.party){
      p.x=f[p.pilot].x
      p.y=248
      p.vy=0
      p.ground=true
    }
    return
  }
  if(f.step<cues.length && t>=cues[f.step][0]){
    const [,key,v,len]=cues[f.step++]
    if(key==='command')d.radio(g,key,v,len)
    else if(len)d.say(g,key,v,f[key],len)
    else if(typeof v==='number')mechanicalSound(key,v)
    else play(key)
  }
}

const cracked=[71,70,545,466],empty=[660,67,557,470]
const cabin=[105,591,443,611],reach=[639,646,571,546]
function bridgeFloor(c,g,t,low) {
  const a=g.image.extras
  const dark=ease(t,7.31,7.69)
  plate(c,a.window,.1,.996)
  rect(c,ramp(c,0,0,0,265,'#20042508','#16092b44','#0d071aeb'),0,0,512,288)
  if(t>7.17){
    const u=ease(t,7.31,crownRaised)
    c.save()
    c.beginPath()
    c.rect(27,28,460,176)
    c.clip()
    c.translate(272,423-u*295)
    c.rotate(-.55+u*.67)
    c.drawImage(a.crown,-222,-222,444,444)
    c.restore()
    rect(c,'rgba(14,6,32,'+dark*.48+')',0,0,512,288)
  }
  for(const x of [16,134,374,496]) {
    const w=x<90||x>400?21:8
    const h=198
    line(c,'#090916',w+8,x-9,0,x+6,28,x,h)
    line(c,'#4e2948',w,x-9,0,x+6,28,x,h)
    line(c,'#161326',w*.67,x-9,0,x+6,28,x,h)
    for(const k of [31,155,172]){
      rect(c,'#090913',x-w/2-5,k,w+10,9)
      if(!dark)rect(c,'#ff4756',x-w/2-2,k+1,w+5,1.3)
    }
  }
  line(c,'#251434',9,0,191,512,191)
  line(c,'#8b4879',2,0,188,512,188)
  for(let i=0;i<10;i++){
    const x=i*57
    rect(c,'#0b0c19',x,194,53,29)
    if(!dark){
      rect(c,'#e73c4e',x+4,197,32,2)
      glow(c,'#ff2138',x+18,197,26,9,.38)
    }
  }
  deck(c,t,-16,237,546,true)
  if(t>7.25)rect(c,'rgba(6,4,23,'+dark*.33+')',0,195,512,93)
  for(let k=0;k<5;k++){
    const x=10+k*114
    const blink=low ? .45 : .53+Math.sin(t*10)*.22
    glow(c,dark?'#80d9ff':'#ff3246',x,244,30,5,blink)
  }
}

function breakBlade(c,a,t,low){
  const hit=ease(t,.01,.26)
  const drop=ease(t,.87,1.31)
  const x=291
  c.save()
  if(!low)c.translate(Math.sin(t*64)*4*(1-hit),Math.sin(t*51)*2*(1-hit))
  oval(c,'#080518c5',x,237,111,8)
  frame(c,a.orders,drop>.64?empty:cracked,x,237,137-10*hit,1)
  if(hit>0 && !low) {
    for(let i=0;i<29;i++){
      const u=ease(t,.13,.58+i%7*.08)
      const px=230-((i*47)%128)*u,py=205-103*u*(1-u)+u*(i%4*9+6)
      c.globalAlpha=1-u
      line(c,i%2?'#fe7f31':'#fff9aa',1.45,px,py,px-5,py-2)
    }
    c.globalAlpha=1
  }
  const arc=ease(t,.14,.87)
  c.save()
  c.translate(231-108*arc,207-57*Math.sin(arc*Math.PI)+24*arc)
  c.rotate(-1.26+arc*4.52)
  poly(c,'#0c0817',-34,0,3,-8,12,-4,8,1,16,3,6,8)
  poly(c,'#ec1845',-29,0,1,-6,9,-4,4,1,11,4,4,6)
  line(c,'#ffdf79',1.4,-29,0,5,6)
  c.restore()
  if(drop) {
    const leap=drop*(1-drop)
    frame(c,a.general,[53,83,466,406],x+96*drop,204+31*drop-238*leap,67,-1)
  }
  if(!low)glow(c,'#ffbd49',224,204,94,80,Math.sin(hit*Math.PI)*.8)
}

function chart(c,x,y,t) {
  const freed=ease(t,2.72,3.15)
  c.save()
  c.translate(x,y)
  const color=freed<.5?'#ff4949':'#60ffe8'
  rect(c,'#061526e6',-62,-90,147,80)
  for(let i=-56;i<85;i+=11)line(c,'#36b6ca45',.68,i,-88,i,-10)
  for(let i=-87;i<-9;i+=10)line(c,'#36b6ca45',.68,-62,i,85,i)
  c.strokeStyle=color
  c.lineWidth=.85
  c.strokeRect(-62,-90,147,80)
  for(let i=0;i<3;i++){
    const py=-77+i*26
    const targetY=mix(-49,py,freed)
    const targetX=mix(56,78,freed)
    c.setLineDash([3,3])
    line(c,color,1.5,-49,py,-21,py,targetX,targetY)
    c.setLineDash([])
    const f=clamp((t-2.85)/3)
    const xx=mix(-29,67,f),yy=mix(py,targetY,f)
    poly(c,'#fffee2',xx-8,yy-3,xx+8,yy,xx-8,yy+3)
  }
  c.globalAlpha=1-freed
  glow(c,'#ff262a',56,-49,29,23,.91)
  line(c,'#ff3b43',2,50,-55,62,-43)
  line(c,'#ff3b43',2,62,-55,50,-43)
  c.restore()
}

function keyScene(c,g,t,low){
  const a=g.image.extras
  bridgeFloor(c,g,t,low)
  if(t<1.34) {
    breakBlade(c,a,t,low)
    return
  }
  const leave=ease(t,5.47,6.69)
  const gate=ease(t,6.75,7.29)
  const x=433,y=237-leave*259
  c.save()
  c.beginPath()
  c.rect(371,0,125,239)
  c.clip()
  for(const dx of [-44,44]){
    line(c,'#1e102b',8,x+dx,0,x+dx,235)
    line(c,'#b6775c',2,x+dx-2,0,x+dx-2,235)
  }
  frame(c,a.orders,cabin,x,y,150)
  if(t<1.98) {
    const u=ease(t,1.32,1.98)
    frame(c,a.general,[52,82,466,406],361+u*72,233-41*Math.sin(Math.PI*u),68,-1)
  } else {
    if(leave<.12)admiral(c,a,3,x,y-11,92)
    else admiral(c,a,6,x,y-11,92)
  }
  if(gate>0){
    c.save()
    c.translate(385,239*gate-241)
    rect(c,'#110f23',0,0,103,241)
    for(let i=0;i<9;i++){
      rect(c,'#332139',2,27*i,99,21)
      line(c,'#764150',1.4,2,27*i+2,101,27*i+2)
    }
    for(let i=0;i<6;i++)poly(c,'#db8b31',i*17,237,i*17+6,224,i*17+14,224,i*17+8,237)
    c.restore()
  }
  c.restore()
  frame(c,a.orders,empty,332,238,70)
  glow(c,'#ff5c26',323,194,27,22,.37*(1-ease(t,2.79,4.1)))
  const off=ease(t,7.3,7.7)
  const key=ease(t,2.55,3.21)
  const run=ease(t,1.34,2.11)
  const lin=78+88*run
  oval(c,'#100b1f99',233,237,50,7)
  piece(c,'console',235,199,87,79)
  if(t<7.55) {
    c.save()
    c.globalAlpha=1-off
    chart(c,243,149,t)
    c.restore()
  }
  if(t<2.09)pilot(c,a,12,lin,233,78)
  else if(t<3.32)frame(c,a.orders,reach,lin,236,89,1,.47)
  else pilot(c,a,t<5.16?14:9,lin,235,92)
  const lu=25+45*ease(t,1.48,2.42)
  pilot(c,a,t<2.37?5:t>6.65?1:6,lu,237,92)
  const lock=key<1
  if(lock) {
    const px=mix(227,175,key)
    const py=mix(146,184,key)-Math.sin(key*Math.PI)*23
    glow(c,'#ffe451',px,py,26,31,.9)
    piece(c,'core',px,py,13,25)
  } else lamp(c,t<5.16?185:175,184,'#51ffe1',1,1.18)
  if(t>7.1 && !low)glow(c,'#f96735',433,217,66,32,(1-off)*gate)
}

function signalSea(c,g,t,low) {
  const a=g.image.extras
  plate(c,a.sky)
  drawHarbor(c,a,g.lastLight.at+t,low,t)
  drawFall(c,g,t,low)
  const show=ease(t,4.11,6.75)
  deck(c,t,-18,238,548,true)
  const p=ease(t,3.7,5.04)
  const lu=g.lastLight.lu.x-g.end,lin=g.lastLight.lin.x-g.end
  oval(c,'#10172a9b',lu,238,21,4)
  oval(c,'#10172a9b',lin,238,20,4)
  pilot(c,a,t<3.51?6:t<5.15?1:t<luAnswered?0:1,lu,237,68+p*18)
  pilot(c,a,t<3.62?15:t<5?10:t<7.46?8:14,lin,238,65+p*19)
  if(show) {
    lamp(c,lin+18,193,'#69fff6',show,.73)
    if(t>=10.1)lamp(c,lu+11,192,'#fff491',.88,.6)
  }
}
export function drawLastLight(c,g,reduced){
  const f=g.lastLight
  const t=f.done?f.length:g.time-f.at
  c.save()
  c.beginPath()
  c.rect(0,0,512,288)
  c.clip()
  if(f.sea)signalSea(c,g,t,reduced)
  else keyScene(c,g,t,reduced)
  c.restore()
}
