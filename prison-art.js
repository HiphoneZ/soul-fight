import { line, rect, glow, ramp } from './render.js'
import { drawHero, drawRobot } from './sprites.js'
import { linCounter, twinCatch } from './brawl-motion.js'
import { fighterFrame } from './solo-art.js'
import { drawSiege, siegeCaptions, watchGate } from './siege-art.js'

const unit=x=>Math.min(1,Math.max(0,x))
const cyan='#85fff1',gold='#ffdf8d',red='#ff836f'
function text(c,str,x,y,color,size=11){
  c.fillStyle=color
  c.textAlign='center'
  c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  c.fillText(str,x,y)
}
function panel(c,x,y,w,h,color){
  c.beginPath()
  c.roundRect(x,y,w,h,4)
  c.fillStyle='#061425f2'
  c.fill()
  c.strokeStyle=color
  c.lineWidth=1
  c.stroke()
}
function cover(c,r,t){
  if(!r.hp)return
  const x=r.x,y=r.y
  rect(c,'#07101c',x-21,y-27,42,27)
  rect(c,ramp(c,x,y-26,0,24,'#7fabc2','#223b52','#12273c'),x-19,y-25,38,23)
  for(const a of [-15,15])rect(c,'#0b2037',x+a-2,y-24,4,23)
  for(let j=0;j<r.hp;j++)rect(c,'#ffc55f',x-10+j*4,y-17,3,5)
  if(t-r.hitAt<.1)rect(c,'#ffe5b977',x-20,y-25,40,25)
}
function fallen(c,e,age,t){
  c.save()
  c.translate(e.x,248-10*unit(age/.44))
  c.rotate(-e.face*unit(age/.44)*1.55)
  drawRobot(c,{...e,x:0,y:-14,hit:0,stride:null,cool:1},t,true)
  c.restore()
}
// Industrial weigh plates run only along the lower lane. The exposed
// springs, pilot lights and the alarm share the same footprint as the switch.
function pressureFloor(c,g,reduced){
  const s=g.watch,{left,right}=s.plate
  const cleared=s.phase==='won' || s.phase==='open' || s.phase==='quiet' || s.phase==='slip'
  const tripped=s.pressX && !cleared
  const color=cleared?'#7affc9':tripped?'#ff5033':'#ffbc39'
  const t=g.time-s.at
  const pulse=reduced?1:.77+.23*Math.cos(t*(tripped?21:5))
  const count=12,w=(right-left)/count
  const y=248
  c.save()
  if(s.walkways)c.globalAlpha*=1-s.walkways
  rect(c,'#071323',left-4,y-2,right-left+8,12)
  line(c,'#597996',1.3,left-3,y+9,right+3,y+9)
  for(let i=0;i<count;i++){
    const x=left+w*i
    const hit=tripped && s.pressX>=x && s.pressX<x+w
    const down=hit?3:0
    rect(c,'#3a536a',x+1,y+4,w-2,4)
    for(const dx of [3,w-6]){
      rect(c,'#122033',x+dx,y,3,7)
      for(let j=down;j<7;j+=2)rect(c,'#98b6ca',x+dx,y+j,3,1)
    }
    rect(c,'#132239',x,y-2+down,w-1,5)
    rect(c,hit?red:'#a5c1d0',x,y-2+down,w-1,1)
    for(let n=0;n<3;n++)line(c,color,1.5,x+3+n*7,y+1.7+down,x+6+n*7,y-1+down)
    rect(c,'#091627',x+7,y+4,w-14,4)
    rect(c,color,x+8,y+5,w-16,1.7)
    if(tripped || !reduced && i===Math.floor(t*7)%count)glow(c,color,x+w/2,y+5,14,9,pulse*.84)
  }
  for(const x of [left,right]){
    rect(c,'#081221',x-4,y-22,8,22)
    rect(c,'#5b738a',x-3,y-20,2,19)
    rect(c,'#102235',x-6,y-27,12,8)
    rect(c,color,x-4,y-25,8,4)
    glow(c,color,x,y-23,16,16,pulse*.82)
  }
  const x=left+24
  line(c,'#1a2c3d',3,left,y-24,left,y-45,x,y-45)
  rect(c,'#101c29',x-29,y-57,58,20)
  rect(c,color,x-28,y-56,56,18)
  rect(c,'#1b232d',x-27,y-55,54,16)
  text(c,cleared?'解除警戒':tripped?'压感报警':'压感警戒',x,y-43,color,11)
  if(tripped && t<1.16)glow(c,'#ff431a',s.pressX,y,53,28,pulse)
  c.restore()
}

export function drawWatchRoom(c,g,reduced){
  const s=g.watch,t=g.time-s.at,left=s.left
  c.save()
  watchGate(c,g,reduced)
  if(s.walkways!==1)pressureFloor(c,g,reduced)
  if(s.phase==='observe'||s.phase==='patrol'){
    const x=s.base+92
    rect(c,'#0b2136',x-12,215,24,33)
    rect(c,'#6389a6',x-10,217,20,3)
    rect(c,'#196383',x-7,223,14,13)
    rect(c,cyan,x-5,226,10,2)
    glow(c,cyan,x,213,21,26,.48)
    const y=205+(reduced?0:Math.sin(t*4)*2)
    line(c,cyan,2,x-6,y,x,y-7,x+6,y,x,y+7,x-6,y)
    rect(c,'#fff',x-2,y-2,4,4)
  }
  if(g.challenge.alarm && !s.ledges && s.phase!=='open'){
    const pulse=reduced ? .35:.4+.24*Math.sin(t*8)
    for(const e of s.lamps){
      glow(c,'#ff3226',e.x,88,113,88,pulse)
      if(e.hp)rect(c,'#ff5431',e.x-5,65,10,3)
    }
    rect(c,'#e6322018',g.camera,0,512,248)
  }
  if(left!==undefined && s.phase!=='open'){
    const start=s.phase==='signal'
    const up=s.phase==='won'?unit((t-3.1)*1.6):0
    if(s.walkways){
      c.save()
      drawSiege(c,g,reduced)
      c.restore()
    }
    const close=start?unit((t-1.69)*3.7):1-up
    rect(c,'#142738',left,0,11,248*close)
    for(let j=0;j<13;j++)rect(c,'#ff905a',left+3,(j*19-246)+248*close,5,10)
    // Marching columns are behind the bars, never an extra row of hitboxes.
    if(start && t>1.6 && t<7.9){
      c.save()
      c.globalAlpha=unit((t-1.6)/.41)*(1-unit((t-7.15)/.75))
      for(const y of [210,225]){
        rect(c,ramp(c,0,y,0,13,'#4a637d','#1b324b','#101c2e'),left+172,y,316,14)
        line(c,'#b0c9db',1,left+172,y,left+488,y)
        for(let j=180;j<480;j+=17)rect(c,'#0b2135',left+j,y+4,12,2)
      }
      for(let i=0;i<14;i++){
        const a=t-1.6-i*.115
        if(a<0)continue
        const x=left+475-Math.min(1,a*.63)*(88+i%7*32)
        c.save()
        c.globalAlpha*=.87*unit(a*4)
        c.translate(x,210+Math.floor(i/7)*15)
        c.scale(.78,.78)
        drawRobot(c,{kind:'guard',hit:0,x:0,y:-14,face:-1,cool:1,stride:a<1.59?a*3%1:null},g.time,true)
        c.restore()
      }
      c.restore()
    }
    c.save()
    if(start)c.translate(0,28*(1-unit((t-1.96)*2.6)))
    for(const r of g.room.covers)cover(c,r,g.time)
    c.restore()
  }
  for(const f of s.fallen)fallen(c,f.e,g.time-f.at,g.time)
  if(s.phase==='down'){
    c.translate(g.p.x,g.p.y-10*unit(t/.38))
    c.rotate(-1.48*unit(t/.4))
    drawHero(c,{...g.p,x:0,y:0,safe:0},g.time,true)
  }
  c.restore()
}
export function drawWatchHero(c,g){
  const {watch:s,p}=g,t=g.time-s.at
  if(!['cut','follow','cross','jump','leap','quiet','won','signal'].includes(s.phase))return false
  c.save()
  c.translate(p.x,p.y)
  c.scale(p.face,1)
  if(s.phase==='leap' && !p.ground){
    c.translate(0,-16)
    c.rotate(2*Math.PI*unit(t/.91))
    fighterFrame(c,'twin-step8',0,16,32,.48)
  }else if(s.phase==='quiet'||s.phase==='leap'){
    fighterFrame(c,'twin-step7',0,0,27,.52)
  }else if(s.phase==='signal'||s.phase==='won'){
    const raise=s.phase==='signal' && t>4.8
    const angle=s.phase==='won' ? .44+.15*Math.sin(5*t):raise?-.16:0
    drawHero(c,{...p,x:0,y:0,angle,safe:0,useCaptured:false},g.time,true)
    if(raise)line(c,'#42b8cf',2,-5,-22,-11,-15,-5,-12)
  }else{
    if(s.phase==='cut'||s.phase==='cross'){
      linCounter(c,true,t)
      if(t>.22 && t<.48){
        c.strokeStyle='#abfff0'
        c.lineWidth=1.6
        c.beginPath()
        c.ellipse(9,-18,21,13,-.64,-1.6,1.32)
        c.stroke()
        glow(c,cyan,16,-17,17,11,.57)
      }
      if(s.phase==='cut' && t>.19 && t<.5){
        line(c,'#18253b',3,2,-23,12,-27,17,-24)
        line(c,'#6acabd',1,2,-24,12,-28,17,-25)
      }
    }else twinCatch(c,s.phase==='follow')
  }
  c.restore()
  return true
}
function prompt(c,x,y,key,portion=1){
  c.beginPath()
  c.arc(x,y,15,0,Math.PI*2)
  c.fillStyle='#041428'
  c.fill()
  c.strokeStyle=portion<.33?red:cyan
  c.lineWidth=2.5
  c.beginPath()
  c.arc(x,y,14,-Math.PI/2,Math.PI*(portion*2-.5))
  c.stroke()
  text(c,key,x,y+5,'#ffffff',15)
}


// Use the same scene, animation poses, camera and HUD as the forward pass.
export function drawWatchRewind(c,g,reduced){
  const {history,rewind:r}=g.watch
  const frame=history[r.index]
  const u=r.elapsed/r.duration
  frame.draw(c,0,reduced)
  c.save()
  const mix=Math.sin(Math.PI*u)
  if(!reduced){
    const wash=ramp(c,0,0,512,0,'#16c8ff66','#265eca12','#16c8ff05','#37f8ff49')
    c.globalAlpha=mix
    rect(c,wash,0,0,512,288)
    for(let i=0;i<26;i++){
      const x=512-((r.elapsed*(330+13*i)+127*i)%610)
      const y=33+(i*113)%225
      line(c,'#bcffff78',.65,x,y,x+7+(i%6)*6,y)
    }
    c.globalAlpha=1
    rect(c,'rgba(184,255,255,'+(.28*(1-unit((1-u)*10)))+')',0,0,512,288)
  }
  c.translate(0,-185)
  panel(c,173,249,166,29,cyan)
  for(const x of [192,201]){
    c.beginPath();c.moveTo(x,255);c.lineTo(x-8,261);c.lineTo(x,267);c.fillStyle=cyan;c.fill()
  }
  text(c,'时光倒流',241,265,cyan,12)
  text(c,'−'+Math.max(0,frame.time-g.watch.entry.time).toFixed(1)+' s',305,265,'#e7fffd',11)
  rect(c,'#39546a',182,272,148,2)
  rect(c,cyan,182,272,148*(1-u),2)
  c.restore()
}

export function drawWatchOverlay(c,g,cam,reduced){
  const {watch:s,p}=g,t=g.time-s.at,z=reduced?1:s.zoom
  const screen=x=>256+(x-cam-256)*z
  const hero=screen(p.x)
  c.save()
  function bubble(x,line,color=cyan,y=152){
    const w=line.length*12+20
    const u=Math.max(8+w/2,Math.min(504-w/2,x))
    panel(c,u-w/2,y-20,w,31,color)
    text(c,line,u,y,color,12)
    const tip=Math.min(u+w/2-10,Math.max(u-w/2+10,x))
    c.fillStyle=color
    c.beginPath()
    c.moveTo(tip-4,y+11);c.lineTo(tip+4,y+11);c.lineTo(tip,y+18);c.fill()
  }
  function hint(line){
    panel(c,106,76,300,23,'#436f8e')
    text(c,line,256,92,cyan,11)
  }
  if(s.dialogue){
    const [,,speaker,line]=s.dialogue
    bubble(screen(s.guards[speaker].x),line,gold)
  }
  if(s.phase==='observe'){
    if(t>=7.57)bubble(hero,'看来得想个稳妥的办法过去……')
  }else if(s.phase==='patrol' && s.target){
    prompt(c,screen(s.target.x),175,'E')
  }else if(s.phase==='follow'){
    bubble(screen(s.second.x),'？　老张？',gold,115)
    prompt(c,screen(s.second.x),172,'J',unit(1-t/s.wait))
  }else if(s.phase==='jump'){
    prompt(c,hero,165,'K',unit(1-t/.8))
    hint('K   跃过灯光和压感板')
  }else if(s.phase==='quiet')bubble(hero,'嘘——')
  else if(s.phase==='signal'){
    if(t<1.4){
      const u=unit((t-.42)/.88)
      const x=screen(s.flareX),y=213
      if(s.caller && t<.87)line(c,'#ffc09d',4,screen(s.caller.x),218,x+6,207)
      if(!s.caller && !s.pressX){
        const lamp=s.lamps[1]
        const u=unit(t*3)
        const x=screen(lamp.x)
        c.beginPath()
        c.moveTo(x,87);c.lineTo(hero-35,248);c.lineTo(hero+35,248);c.closePath()
        c.fillStyle='#ff2b274f'
        c.fill()
        glow(c,'#ff3226',hero,226,48,40,u*.9)
        c.strokeStyle=red
        c.lineWidth=2
        c.strokeRect(hero-22,198,44,51)
      }else if(s.caller && t>.42){
        for(let i=0;i<17;i++){
          const q=Math.max(0,u-i*.024)
          glow(c,i?'#ff4c20':'#fff1a4',x+q*80,y-232*q,i?6:14,i?9:14,(1-i/17)*.9)
        }
      }
      if(s.pressX)bubble(x,'压感报警！全员增援！',red,135)
      else bubble(s.caller?x:hero,s.caller?'敌袭！请求支援！！':'探照锁定！全员增援！',red,126)
    }else if(t>4.23 && t<6.42)bubble(hero,t<4.85?'喂！':'你们被我包围了！',cyan,150)
    else if(t>=6.42 && (t<7.22 || s.awaiting)){
      bubble(206,'？',gold,166);bubble(297,'？',gold,166)
    }else if(t>=7.22)bubble(406,'……开火！！！',red,137)
  }else if(s.phase==='down' && t>.52){
    bubble(t<2.32?289:389,t<2.32?'她刚才说什么来着？':'好像是……包围我们？',gold,133)
  }else if(s.phase==='won'){
    bubble(hero,t<1.58?'都说了……':'你们被我包围了。')
  }else if(s.phase==='fight'){
    siegeCaptions(g,bubble,hint)
    for(const e of g.gate.alive)if(e.captain && !s.battle.intro && !e.tumble){
      rect(c,'#210e1e',screen(e.x)-21,e.y-43,42,6)
      rect(c,red,screen(e.x)-20,e.y-42,40*e.hp/e.max,4)
      text(c,'队长',screen(e.x),e.y-46,gold,10)
    }
  }
  c.restore()
}
