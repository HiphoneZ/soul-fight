import { drawActors,prepareFighters } from './versus-actors.js'
import { ringScene } from './duel-art.js'
import { readArt } from './solo-art.js'
import { rect,glow,line,ramp,surface } from './render.js'
import { cast,halls } from './versus-roster.js'

const floor=248,tau=Math.PI*2
const unit=n=>Math.min(1,Math.max(0,n))
const amber='#ffbd4b',blue='#50edff',red='#ff4551',white='#fff9dc'
const colors=[amber,blue]
const family='"Microsoft YaHei","PingFang SC",sans-serif'
function label(c,value,x,y,size,color=white,align='center',display=false){
  c.save()
  c.font=(display?'italic 1000 ':'bold ')+size+'px '+(display?'Arial Black,Arial,':'')+family
  c.textAlign=align
  c.lineJoin='round'
  c.lineWidth=display?3.6:1.9
  c.strokeStyle='#060a15'
  c.strokeText(value,x,y)
  c.fillStyle=color;c.fillText(value,x,y)
  c.restore()
}
function poly(c,ink,...p){
  c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath()
  c.fillStyle=ink;c.fill()
}
function ring(c,x,y,w,h,color,weight=1){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,tau)
  c.lineWidth=weight
  c.strokeStyle=color
  c.stroke()
}
function shadow(c,f,tint){
  const width=Math.max(18,41-f.y*.19)
  glow(c,'#020719',f.x,floor+1,width+12,9,.92)
  ring(c,f.x,floor+1,width,4,tint+'b0',1.1)
  poly(c,tint,f.x-4,254,f.x+4,254,f.x,258)
}

let portraits,backdrops
export async function loadMenuArt(){
  if(!portraits){
    const [atlas,...scenes]=await Promise.all(['versus-portraits',...halls.map(h=>'p4-'+h.art)].map(readArt))
    portraits=atlas
    backdrops=scenes
  }
  return {portraits,backdrops}
}

function photo(c,id,x,y,size,side){
  const i=cast[id].art,z=portraits.width/3
  c.save()
  c.translate(x+size/2,y)
  if(!!side!==(id==='helan'))c.scale(-1,1)
  c.drawImage(portraits,i%3*z+2,Math.floor(i/3)*z+2,z-4,z-4,-size/2,0,size,size)
  c.restore()
}
export async function loadArena(ids,index){
  await Promise.all([loadMenuArt(),prepareFighters(ids)])
  const art=halls[index].art
  const scene=surface(540,304,3,c=>{
    c.imageSmoothingQuality='high'
    c.drawImage(backdrops[index],0,0,540,304)
  })
  const faces=ids.map((id,i)=>surface(29,29,3,c=>photo(c,id,0,0,29,i)))
  return {art,scene,faces}
}

// The simulation owns these event times. The painter never advances the
// match, changes input, selects attacks or rolls a random number.
export class Feedback{
  constructor(){
    this.time=0
    this.flashes=[]
    this.tags=[null,null]
    this.shake=0
    this.focus=0
    this.camera=0
    this.tally=[0,1].map(()=>({hits:0,chain:0,guards:0,damage:0}))
  }
  age(dt,game){
    this.time+=dt
    this.flashes=this.flashes.filter(v=>this.time-v.at<v.life)
    this.shake=Math.max(0,this.shake-dt*22)
    this.focus=Math.max(0,this.focus-dt*1.7)
    const [a,b]=game.fighters
    const offset=Math.min(9,Math.max(-9,((a.x+b.x)*.5-256)*.12))
    this.camera+=(offset-this.camera)*Math.min(1,dt*6)
  }
  cue(type,p,m,value,target){
    if(!p)return
    const i=p.i,at=this.time
    const tag=(title,color,time=.63)=>{this.tags[i]={title,at,color,time}}
    const add=(x,y,color,kind,power,life=.25)=>this.flashes.push({x,y,color,kind,power,at,life})
    switch(type){
      case 'move':
        if(m.name==='super'){tag(p.profile.super,amber,1.13);this.focus=1}
        if(m.name==='step')add(p.x,floor-2,p.color,'dust',19)
        if(m.overdrive)tag('过载冲锋','#ffb46e',.49)
        if(m.name==='followcut')tag(m.title,'#ff9466',.7)
        if(m.phase)add(p.x,floor-2,'#ba9aff','mist',23,.54)
        break
      case 'bind':
        if(m.name!=='super'){
          tag(m.launch?'空中追击':m.title,p.color,.77)
          this.focus=.55
        }
        break
      case 'reverse':tag('借力反摔',p.color);break
      case 'armor':tag('扛击','#ffd787',.43);add(p.x,184-p.y,'#ffae52','guard',12);break
      case 'break':tag('破防！','#ff8739');this.shake=3;add(target.x,floor-target.y-58,'#ff8836','hit',18);break
      case 'counter':tag('反击！',amber,.57);break
      case 'vent':tag('过热 · 散热中','#ff7259',1.1);break
      case 'clash':add(p.x+p.face*20,floor-54,'#fff5b9','guard',14);break
      case 'land':case 'down':add(p.x,246,'#c8dfef','dust',type==='down'?18:9);break
      case 'hit':case 'guard':{
        const block=type==='guard',stats=this.tally[i]
        if(block)this.tally[1-i].guards++
        else{
          stats.hits++
          stats.chain=Math.max(stats.chain,p.combo)
          stats.damage+=value
        }
        const h=target.down?18:target.low||m.level==='low'?19:m.level==='sky'?42:52
        const x=target.x+Math.sign(p.x-target.x)*Math.min(18,Math.abs(p.x-target.x)*.4)
        add(x,Math.max(46,floor-target.y-h),block?'#8de5ff':p.color,block?'guard':'hit',block?8:7+Math.min(14,value))
        if(!block)this.shake=Math.max(this.shake,value>11?3.1:value>5?1.65:.9)
        break
      }
    }
  }
}

function sideMarker(c,f,other){
  const m=f.move
  if(m&&m.phase&&m.age>5&&m.age<21)return
  const outward=Math.sign(f.x-other.x)|| (f.i?1:-1)
  const drift=Math.max(0,33-Math.abs(f.x-other.x))*.55
  const x=Math.min(493,Math.max(19,f.x+outward*drift))
  const top=f.down?60:f.low?91:f.skin==='helan'?116:113
  const y=Math.max(55,floor-f.y-top)
  const color=colors[f.i],w=f.i?14:11
  poly(c,'#060f21d9',x-w,y-11,x+w,y-11,x+w-2,y+1,x-w-2,y+1)
  poly(c,color,x-4,y+1,x+4,y+1,x,y+5)
  label(c,f.i?'CPU':'1P',x,y-2,8.5,color)
}
function mark(c,f,low){
  const m=f.move
  if(!m)return
  const {age,start,end}=m
  if(m.phase && age<start){
    const x=f.x,dir=m.dir
    const trace=unit((age-6)/15)
    const far=m.from+dir*95
    ring(c,x,floor-2,12+7*trace,3,'#ecceff',1.1)
    if(!low){
      for(let j=0;j<7;j++){
        const u=(.83*trace+j*.161)%1
        glow(c,m.cross?'#b2abff':'#b8bce6',m.from+(far-m.from)*u,floor-15-j*4,32,13,.32)
      }
    }
    line(c,'#c391ff',2,m.from,floor-1,x,floor-1)
    if(age>12){
      const tip=m.to
      for(const d of [-1,1])line(c,'#f5e6ff',1.4,tip+9*d,240,tip+14*d,245,tip+9*d,249)
    }
  }
  if(m.ring){
    for(let j=0;j<m.times.length;j++){
      const delay=age-m.times[j]
      if(delay< -32||delay>10)continue
      const x=m.marks[j],r=m.ring
      if(delay<0){
        const k=unit(1+delay/24)
        glow(c,'#2cffb7',x,246,r*1.48,7,.4+.41*k)
        ring(c,x,246,r,5,'#86ffde',1.5)
        ring(c,x,246,Math.max(1,r*k),4,'#fffcbd',1)
        for(const dir of [-1,1])line(c,'#70ffc2',1,x+dir*r,242,x+dir*r,233-k*31)
        if(m.times.length>1)label(c,j===2?'长':'短',x,229,9,'#beffdd')
      }else{
        const k=unit(1-(delay-6)/4)
        const y=floor-198*unit((delay+1)/3)
        c.save();c.globalAlpha=k
        const x1=x-r,w=r*2
        rect(c,ramp(c,x1,0,w,0,'#43ebba14','#60ffd28f','#f6ffddce','#60ffd28f','#43ebba14'),x1,y,w,floor-y)
        for(const offset of [-r,-2,2,r])line(c,offset===2?white:'#a1ffde',1.7,x+offset,y,x+offset,floor)
        glow(c,'#37ffc8',x,244,45,15,.8)
        c.restore()
      }
    }
  }
  const dir=f.face
  if(m.level==='burst'&&age<end){
    const dx=dir>0?499:13
    if(age<start){
      c.save()
      c.setLineDash([6,6])
      line(c,'#ff7458',1,f.x+dir*33,192,dx,192)
      c.restore()
    }
    const heat=m.fired?unit(1-(age-start-(m.fired-1)*7)/5):age/start*.85
    glow(c,'#ff6d29',f.x+dir*35,192,19,12,heat)
  }
  if((m.armor||m.airArmor)&&age>=3&&age<end){
    const tx=f.x+dir*22,cy=(m.airArmor?160:187)-f.y
    glow(c,'#ffd075',tx,cy,25,31,.46)
    ring(c,tx,cy,15,21,'#ffe4ac',1.5)
  }
  if(m.level==='counter' && age<end){
    for(const i of [-1,1])ring(c,f.x+dir*32,191,13+4*i,31+3*i,'#8ffff2a1',1.45)
  }
}
function front(c,f,low){
  const m=f.move,y=floor-f.y
  if(f.guard||f.block){
    c.save()
    c.translate(f.x,y-(f.low?34:48));c.scale(f.face,1)
    c.beginPath();c.arc(1,0,f.low?34:44,-1.1,1.1)
    c.lineWidth=f.block?2.5:1.4
    c.strokeStyle=f.block?white:'#80d8ffd4';c.stroke()
    if(f.block)glow(c,'#8ecaff',39,-3,19,34,.58)
    for(let i=0;i<f.braced;i++)line(c,'#ff9b36',2,28,i*8-7,33,i*8-4,28,i*8-1)
    c.restore()
  }
  if(f.safe>0)ring(c,f.x,y-2,29,4,'#fff3c577')
  if(!m)return
  const {age,start,end,reach}=m
  const grab=m.level==='hold'||m.level==='sky'
  const warn=grab||m.level==='break'||m.name==='super'
  if(warn&&age<start){
    const x=f.x+f.face*26,cy=y-(grab?70:57)
    const color=grab?red:m.level==='break'?'#ff9123':f.color
    const size=10+7*(1-age/start)
    glow(c,color,x,cy,33,35,low ? .48 : .77)
    ring(c,x,cy,size,size,color,1.7)
    c.beginPath();c.arc(x,cy,size,-Math.PI*.5,age/start*tau-Math.PI*.5)
    c.strokeStyle='#fff6d6';c.lineWidth=2;c.stroke()
    if(grab)for(const v of [-1,1])line(c,white,1.6,x+v*5,cy-4,x+v*2,cy,x+v*5,cy+4)
    else line(c,white,1.95,x-5,cy,x+5,cy)
  }
  if(m.edge && age>start-2 && age<end+4 && !low && reach){
    const a=unit((age-start+2)/(end-start+6)),d=f.face
    const bottom=m.low||m.name==='sweep'
    const h=y-(bottom?13:m.anti?84:52)
    const length=reach-(f.skin==='helan'?0:13)
    c.save()
    c.translate(f.x,h);c.scale(d,1)
    c.globalAlpha=Math.sin(a*Math.PI)*.81
    const fwd=f.skin==='captain'||f.skin==='staff'||m.name==='drive'&&f.skin!=='helan'
    for(let j=0;j<3;j++){
      c.beginPath()
      const tilt=m.anti?-1:1
      const depth=fwd?4:33
      c.moveTo(13,-tilt*depth+j*1.6)
      c.quadraticCurveTo(length*.6,(bottom?4:-tilt*depth)+j*1.9,length,tilt*(a-.55)*depth)
      c.strokeStyle=j===0?'#fff7db':f.color;c.lineWidth=j===2?1:2;c.stroke()
    }
    c.restore()
  }
}

function effect(c,v,now,low){
  const u=unit((now-v.at)/v.life)
  const {x,y,color,kind,power}=v
  c.save()
  c.globalAlpha=1-u
  c.translate(x,y)
  if(kind==='dust'||kind==='mist'){
    if(!low)for(let n=0;n<7;n++){
      const t=n/6
      glow(c,color,(2*t-1)*power*(1+u),-1-u*(n%3+1)*3,10,5+u*4,.35)
    }
  }else{
    const reach=power*(.6+u)
    glow(c,color,0,0,reach*1.7,reach*1.7,.84)
    if(kind==='guard')ring(c,0,0,reach,reach,color,2)
    else{
      for(let i=0;i<(low?4:9);i++){
        c.rotate(2.4)
        const d=reach*(.8+(i%3)*.34)
        poly(c,i%2?color:white,d*u*.54,-1.3,d,0,d*u*.54,1.5)
      }
    }
  }
  c.restore()
}

function meter(c,x,y,w,h,value,ink){
  rect(c,'#030815',x-1.5,y-1.5,w+3,h+3)
  rect(c,'#26334b',x,y,w,h)
  rect(c,ink,x,y,w*unit(value),h)
  rect(c,'#ffffff70',x,y,w*unit(value),1)
}

function status(c,session,f,i,feedback){
  const color=colors[i],x=i?512:0,dir=i?-1:1
  const align=i?'right':'left'
  const text=(v,u,y,size,ink)=>label(c,v,x+dir*u,y,size,ink,align)
  c.save()
  c.translate(x,0);c.scale(dir,1)
  poly(c,'#050917df',3,5,237,5,224,29,207,29,199,42,3,42)
  poly(c,'#10182d',5,7,233,7,223,25,5,25)
  line(c,color,1.1,5,6,235,6,224,27,41,27)
  rect(c,color,8,9,31,31)
  rect(c,'#3b1526',42,11,180,11)
  rect(c,'#f84655',42,11,1.8*f.red,11)
  rect(c,f.hp<=25?'#ff7039':color,42,11,1.8*f.hp,11)
  rect(c,'#fff6c3c7',42,11,1.8*f.hp,2)
  for(let q=1;q<10;q++)rect(c,'#0d102258',42+q*18,11,.85,11)
  for(let j=0;j<2;j++){
    const sx=182+j*11
    poly(c,j<session.wins[i]?'#ffe175':'#3d4454',sx,29,sx+4,34,sx,39,sx-4,34)
    if(j<session.wins[i])glow(c,amber,sx,34,9,11,.7)
  }
  poly(c,'#050917e5',3,278,3,263,176,263,187,282,3,282)
  meter(c,9,269,146,8,f.charge/100,f.charge===100?'#fbea6f':color)
  for(let j=1;j<5;j++)rect(c,'#080a21',9+j*29.2,269,1.5,8)
  if(f.cd>0)meter(c,57,260,50,2.5,1-f.cd/71,'#b4dbff')
  if(f.skin==='helan'){
    rect(c,'#0a1124db',8,44,86,10)
    meter(c,32,47,58,4,f.heat/100,f.heat>=60?'#ff5c39':'#ffbc46')
  }
  c.restore()
  c.drawImage(session.assets.faces[i],i?474:9,10,29,29)
  text(i?'CPU':'1P',43,38,8.5,color)
  text(f.profile.name,64,38,10.3,white)
  if(f.skin==='pilot'||f.skin==='staff')text(f.profile.style,92,38,8,'#e3e7f7')
  label(c,Math.ceil(f.hp),x+dir*59,20.6,10,white,'center',true)
  if(f.skin==='helan')text('热量',11,52,7.7,f.heat>=60?'#ff886e':'#ffe39b')
  if(f.flurry>0)text('六连 '+Math.ceil(f.flurry/60)+'秒',10,53,8,'#c2dbff')
  if(f.cd>0)text('L  闪避',14,262,8,'#bddafa')
  if(f.charge===100)label(c,i?'MAX':'I 必杀',x+dir*83,277,9,white)
  else label(c,Math.round(f.charge),x+dir*168,277,9,color)
  const tag=feedback.tags[i]
  const show=tag&&feedback.time-tag.at<tag.time
  if(f.combo>=2 && f.comboTime>0){
    label(c,String(f.combo),x+dir*46,91,22,color,'center',true)
    label(c,'连击',x+dir*72,90,11.5,white)
  }
  if(show)text(tag.title,18,69,11,tag.color)
}

function hud(c,s,game,fx){
  const clock=Math.ceil(game.remaining/60)
  poly(c,'#080c19ee',229,4,283,4,275,39,237,39)
  line(c,'#b4c7dd',1.3,229,4,237,39,275,39,283,4)
  for(const [i,f] of game.fighters.entries())status(c,s,f,i,fx)
  label(c,String(clock).padStart(2,'0'),255.5,27,23,clock<=10?'#ff6752':white,'center',true)
  label(c,'第 '+s.round+' 局',256,37,7.6,'#b9cee4')
  label(c,halls[s.hall].name+'  ·  '+s.levelName,256,278,8.4,'#e3efff')
}
function announce(c,phase,elapsed,round,result,low){
  const ready=phase==='ready'
  const msg=ready?(elapsed<.83?'ROUND '+round:'FIGHT!'):
    result.winner<0?'DRAW':result.reason==='time'?'TIME UP':'K.O.!'
  const age=ready&&elapsed>=.83?elapsed-.83:elapsed
  const k=low?1:unit(age*8)
  c.save()
  c.translate(256,113)
  if(!low)c.scale(1.15-.15*k,.63+.37*k)
  const tint=ready&&elapsed<.83?'#90f7ff':amber
  poly(c,'#080c1cd6',-100,-21,112,-21,100,20,-112,20)
  for(const d of [-1,1])for(let j=0;j<3;j++){
    const x=d*(106+7*j)
    line(c,j===0?tint:'#f6e9b177',1.7,x+6,-19,x-6,18)
  }
  label(c,msg,0,10,30,tint,'center',true)
  c.restore()
}

export function paintMatch(c,s,reduced=false){
  const {game:g,fx,assets,phase,elapsed,round}=s
  const [a,b]=g.fighters,t=fx.time
  c.save()
  c.imageSmoothingEnabled=true
  c.lineJoin='round'
  c.save()
  if(!reduced){
    c.translate(-fx.camera+Math.sin(t*187)*fx.shake,Math.cos(t*154)*fx.shake*.56)
    const zoom=1+fx.focus*.042
    if(zoom>1){
      const mid=(a.x+b.x)*.5
      c.translate(mid,floor);c.scale(zoom,zoom);c.translate(-mid,-floor)
    }
  }
  ringScene(c,{time:t,info:assets,e:b},assets.scene,reduced)
  if(fx.focus>0)rect(c,'rgba(6,10,29,'+(.26*fx.focus)+')',-14,-7,540,304)
  for(const f of g.fighters){
    shadow(c,f,colors[f.i])
    mark(c,f,reduced)
  }
  drawActors(c,g,t,reduced)
  for(const f of g.fighters)front(c,f,reduced)
  if(a.skin===b.skin){sideMarker(c,a,b);sideMarker(c,b,a)}
  for(const b of g.shots){
    const x=b.x,y=floor-b.y,dx=Math.sign(b.v)
    glow(c,'#ff5a13',x,y,19,6,.95)
    line(c,'#ff8a22',4,x-dx*14,y,x,y)
    line(c,'#fffcc1',2,x-dx*9,y,x+dx*2,y)
  }
  for(const v of fx.flashes)effect(c,v,t,reduced)
  c.restore()
  hud(c,s,g,fx)
  if(phase==='ready'||phase==='finish')announce(c,phase,elapsed,round,g.result,reduced)
  c.restore()
}
