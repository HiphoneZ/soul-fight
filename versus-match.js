import { cast } from './versus-roster.js'
import { moves } from './versus-moves.js'
import { bind,chase,stepPair } from './versus-pairs.js'
import { launchFrames,launchTravel,launchLift,groundStrike,airStrike } from './martial-frames.js'

export const pad={a:1,d:2,w:4,s:8,j:16,k:32,l:64,i:128}
export const LEFT=36,RIGHT=476,roundFrames=3600
const {a:A,d:D,w:W,s:S,j:J,k:K,l:L,i:I}=pad
const tick=.5,buttons=J|K
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const unit=x=>clamp(x,0,1)
const ease=v=>{const u=unit(v);return u*u*(3-2*u)}
const ring=x=>clamp(x,LEFT,RIGHT)
// Equal displacements must meet the same threshold on the left and
// right. Resolve sub-pixel ties relative to the middle of the ring.
const snap=x=>256+Math.sign(x-256)*Math.round(Math.abs(x-256)*1024)/1024
const axis=b=>Number(!!(b&D))-Number(!!(b&A))
const decay=t=>t>0?t-tick:0
const active=m=>m && m.age>=m.start && m.age<m.end
const untouchable=f=>f.down || f.safe || f.move && (
  f.move.phase && f.move.age>=6 && f.move.age<21 ||
  f.move.name==='step' && active(f.move))
const blocked=f=>f.down || f.stun || f.block || f.launch || f.cooling
const hero=id=>id==='lu'||id==='lin'
const normal=(f,n)=>moves[f.skin][n]
const none=()=>{}

export function fighter(skin,i,x){
  return {skin,i,profile:cast[skin],hero:hero(skin),color:cast[skin].color,
    x,y:0,face:i?-1:1,hp:100,red:100,charge:0,heat:0,cooling:0,hot:false,heatDelay:0,
    walk:0,stride:0,vy:0,velocity:0,drift:0,press:0,input:0,buffer:null,
    guard:false,low:false,block:0,braced:0,braceTime:0,crack:0,cd:0,hit:0,
    launch:null,airUsed:false,jumped:-100,move:null,stun:0,safe:0,down:0,flurry:0,
    chain:0,combo:0,chainDamage:0,chainTime:0,comboTime:0,serial:0}
}

function read(f,keys,press,t){
  const dx=axis(keys),forward=f.face>0?D:A
  const up=!!(keys&W),low=!!(keys&S)
  if(!press)return
  let key
  if(press&I)key='super'
  else if(press&L)key='step'
  else if(f.hero && low && (keys&buttons)===buttons && (f.skin==='lin'?up:!up&&dx===f.face) &&
    (press&(buttons|S|(f.skin==='lin'?W:forward))))key='signature'
  else if(f.hero && (keys&(A|D|J|K|W|S))===(A|D|J) && (press&(A|D|J)))key='toss'
  else if(press&J || press&W && keys&J)key='j'
  else if(press&K || press&W && keys&K)key='k'
  else if(press&W&&!low)key='jump'
  if(key)f.buffer={key,dx,up,low,at:t}
}

function normalChain(f,m,b){
  if(!m.contact||m.age<m.end||b.up)return ''
  const early=m.name==='jab'||m.name==='drive'&&m.light
  if(b.key==='super' && f.charge>=100 && m.name==='hook'&&!m.guarded)return 'super'
  if(early && b.key==='j'){
    if(f.skin==='instructor'){
      if(b.dx===-f.face)return 'withdraw'
      if(m.age>=m.end+6)return 'delayed'
    }
    return 'hook'
  }
  if(m.name==='hook'&&b.key==='j'&&(!m.guarded||f.skin==='staff'))return 'smash'
  if(b.key==='k'){
    if(m.name==='kick')return 'heel'
    if(early || m.name==='hook' && !m.guarded)return b.low?'sweep':'kick'
  }
  return ''
}

function moveStart(g,p,t,name,dir=p.face){
  const spec=normal(p,name)
  const linked=!!(p.move&&p.move.contact)
  const m=p.move={...spec,linked,age:0,dir,from:p.x,contact:false,guarded:false,fired:0}
  if(name==='super')p.charge=0
  if(name==='step')p.cd=71
  if(p.skin==='helan'){
    if(name==='knee'&&p.heat>=60)m.overdrive=true
    if(m.heat){
      p.heat=Math.min(100,p.heat+m.heat)
      p.heatDelay=54
      if(p.heat>=100)p.hot=true
    }
  }
  if(m.leap)m.advance=clamp((t.x-p.x)*p.face-47,0,m.advance)
  if(m.phase){
    // Plan both results before the fog closes. No automatic turn on exit.
    const dest=t.x+p.face*52
    m.cross=m.phase==='through' && (t.x-p.x)*p.face<132 && dest>=LEFT && dest<=RIGHT
    m.to=m.cross?dest:ring(p.x+p.face*clamp((t.x-p.x)*p.face-55,0,77))
  }
  if(m.ring){
    const x=t.x
    m.times=name==='super'?[24,42,69]:[m.start]
    m.marks=name==='super'?[x,ring(x+dir*67),ring(x-dir*66)]:[x]
    m.contacts=0
  }
  p.low=p.guard=false
  p.walk=0
  p.safe=0
  p.buffer=null
  p.serial++
  if(m.wind)g.sound(m.wind)
  else if(m.level==='break')g.sound('hammerWind')
  else if(m.name!=='step')g.sound('swing')
  g.emit('move',p,m,0,t)
}

function jump(g,p,dx){
  p.airUsed=false
  p.vy=p.profile.jump
  p.drift=dx*p.profile.speed
  p.jumped=g.frame
  p.guard=p.low=false
  p.walk=0
  p.buffer=null
  g.sound('jump')
  g.emit('jump',p)
}

function input(g,p,t){
  const m=p.move,b=p.buffer
  if(b&&g.frame-b.at>8)p.buffer=null
  if(blocked(p))return
  // Keep the last visible facing until the cloud opens. The hidden
  // crossing must not reveal the answer through the other fighter's pose.
  const hidden=t.move&&t.move.phase&&t.move.age>=6&&t.move.age<21
  const face=hidden?p.face:Math.sign(t.x-p.x)||p.face
  if(!m&&!p.y)p.face=face
  if(p.buffer){
    const {key,up,dx,low}=b,attack=key==='j'||key==='k'
    const air=up&&attack&&!low
    const early=m && m.age<m.start && !m.contact
    const close=(t.x-p.x)*p.face>=0 && Math.abs(p.x-t.x)<96 && !t.y&&!t.down
    const first=!m || early && ['jab','kick','drive','knee','rise','sweep','air','plunge'].includes(m.name)
    const justJumped=p.vy>0 && g.frame-p.jumped<=6
    if(m&&m.launch&&m.contact&&m.age>=m.end&&t.launch&&up){
      // Only the two campaign heroes have a locked aerial pursuit.
      if(air&&p.hero){
        p.buffer=null
        chase(g,p,t,m,key,dx===p.face&&!p.flurry)
        return
      }
      if(key==='jump'&&p.skin==='lin'&&dx===p.face){
        // A real jump can cross the old launch, but never pass the rail.
        p.move=null
        jump(g,p,dx)
        p.drift=dx*3.66
        p.airUsed=true
        return
      }
    }
    if((p.skin==='captain'||p.skin==='instructor') && m&&m.launch&&m.contact&&m.age>=m.end&&t.launch&&air){
      p.move=null
      jump(g,p,p.face)
      p.airUsed=true
      moveStart(g,p,t,airStrike(key))
      return
    }
    if(first && (!p.y||justJumped) && close && p.hero){
      if(key==='signature' || air && dx===p.face && !p.flurry){
        p.y=p.vy=p.drift=0
        p.airUsed=false
        return moveStart(g,p,t,key==='signature'?key:'flurry'+key)
      }
      if(key==='toss'&&!p.y)return moveStart(g,p,t,'toss')
    }
    if(p.y){
      if(attack&&!p.airUsed&&!m){
        p.airUsed=true
        return moveStart(g,p,t,airStrike(key))
      }
    }else if(!m || first && air){
      if(key==='jump'||air){
        p.move=null
        jump(g,p,dx)
        if(air){p.airUsed=true;moveStart(g,p,t,airStrike(key))}
        return
      }
      if(key==='step'&&!p.cd)return moveStart(g,p,t,key,dx||p.face)
      if(attack)return moveStart(g,p,t,groundStrike(key,dx,p.face,low,key==='j'?'jab':'kick'))
      if(key==='super'&&p.charge>=100)return moveStart(g,p,t,key)
      if(key==='toss'||key==='signature')return moveStart(g,p,t,key)
      p.buffer=null
    }else{
      const name=normalChain(p,m,b)
      if(name)return moveStart(g,p,t,name)
    }
  }
  if(p.y||p.move)return
  const dx=axis(p.input)
  p.low=!!(p.input&S)
  p.guard=dx===-p.face
  p.walk=p.low?0:dx*(p.guard?p.profile.speed*.54:p.profile.speed)
}

function advance(g,p){
  const m=p.move
  if(!m)return
  const old=m.age
  m.age+=tick
  const {age:t,dir,start,end}=m
  if(m.phase){
    p.x=m.from+(m.to-m.from)*ease((t-6)/15)
    if(t>=21)p.face=m.cross?-dir:dir
  }else if(m.name==='step'){
    p.x=ring(p.x+dir*(ease((t-1)/16)-ease((old-1)/16))*109)
  }else{
    const delta=(from,len)=>ease((t-from)/len)-ease((old-from)/len)
    let distance=0
    if(m.advance)distance+=m.advance*delta(start*.19,start*.81+(end-start)*.55)
    if(m.retreat)distance-=m.retreat*delta(0,start*.6)
    if(m.returning)distance+=m.returning*delta(start*.58,start*.47)
    p.x=ring(p.x+dir*distance)
  }
  if(m.leap){
    const u=unit(t/(end+1))
    p.y=m.leap*4*u*(1-u)
  }
  if(m.level==='burst'&&m.fired<3&&t>=start+m.fired*7){
    m.fired++
    g.shots.push({p,m,x:p.x+dir*34,y:56,v:dir*4.8})
    g.sound('volley')
    g.emit('shot',p,m)
  }
  if(m.level==='signal'&&m.fired<m.times.length&&t>=m.times[m.fired]){
    m.fired++
    g.sound('beam')
    g.emit('beam',p,m,m.marks[m.fired-1])
  }
  // At high heat the suit commits to a second, telegraphed swing.
  // It never turns around after the ram. Evading behind it makes both
  // the follow-through and the subsequent forced vent punishable.
  if(m.overdrive&&t>=end){
    if(!m.contact)g.emit('miss',p,m)
    return moveStart(g,p,g.fighters[1-p.i],'followcut',dir)
  }
  if(m.level==='vent'&&active(m))p.heat=Math.max(0,p.heat-1.9)
  if(m.name==='step'&&old<end&&t>=end)p.walk=0
  if(t>=m.duration){
    p.move=null
    if(!m.contact)g.emit('miss',p,m)
  }
}

function body(g,p){
  if(p.down && p.y>0){
    p.y=Math.max(0,p.y+p.vy*tick)
    p.vy-=.38*tick
    p.x=ring(p.x+p.drift*tick)
    if(!p.y){p.vy=p.drift=0;g.sound('stomp');g.emit('land',p)}
    return
  }
  if(p.launch){
    const s=p.launch
    s.frame+=tick
    p.y=launchLift(s.frame,s.initial,scale)
    p.x=ring(p.x+s.dx*launchTravel*scale*tick/launchFrames)
    if(s.frame>=launchFrames){p.launch=null;p.y=0;g.fall(p,16)}
    return
  }
  if(!p.move||!p.move.leap){
    if(p.vy||p.y>0){
      if(p.vy>3.45 && !p.airUsed && !(p.input&W) && g.frame-p.jumped>=5)p.vy=3.45
      p.y+=p.vy*tick
      p.vy-=.265*tick
      p.x=ring(p.x+p.drift*tick)
      if(p.y<=0){
        p.y=p.vy=p.drift=0
        p.airUsed=false
        if(p.move){if(!p.move.contact)g.emit('miss',p,p.move);p.move=null}
        p.stun=Math.max(p.stun,4)
        g.emit('land',p)
      }
    }else if(!blocked(p)&&!p.move&&p.walk){
      p.x=ring(p.x+p.walk*tick)
      p.stride=(p.stride+Math.abs(p.walk)*tick/77)%1
    }
  }
  advance(g,p)
  if(p.velocity){
    p.x=ring(p.x+p.velocity*tick)
    p.velocity*=.864
    if(Math.abs(p.velocity)<.04)p.velocity=0
  }
}
const scale=2.1

function tickActor(g,p){
  p.hit=decay(p.hit)
  p.cd=decay(p.cd)
  p.flurry=decay(p.flurry)
  p.safe=decay(p.safe)
  p.stun=decay(p.stun)
  p.crack=decay(p.crack)
  p.comboTime=decay(p.comboTime)
  if(!p.comboTime)p.combo=0
  if(p.braceTime && !(p.braceTime-=tick))p.braced=0
  if(p.block && !(p.block-=tick))p.guard=false
  if(p.down && !p.y && !(p.down-=tick)){
    p.safe=27
    p.velocity=0
    g.emit('rise',p)
  }
  if(p.chain && !(p.stun || p.down || p.block || p.launch || g.pairing)){
    if(p.chainTime>0)p.chainTime-=tick
    else p.chain=p.chainDamage=0
  }
  if(!p.hit&&p.red>p.hp)p.red=Math.max(p.hp,p.red-.26)
  if(p.skin!=='helan')return
  if(p.cooling){
    p.cooling-=tick
    p.heat=100*p.cooling/69
  }else if(p.hot&&!p.move&&!p.y&&!p.down&&!p.stun&&!p.block&&!g.pairing){
    p.cooling=69
    p.hot=p.guard=p.low=false
    p.walk=p.safe=0
    g.emit('vent',p)
    g.sound('steamRelease')
  }else if(p.heatDelay>0)p.heatDelay-=tick
  else if(p.heat>0&&!p.hot&&!p.move)p.heat=Math.max(0,p.heat-.16)
}

function contact(p,t){
  const m=p.move
  if(!active(m)||untouchable(t))return null
  if(t.launch && !(p.airUsed&&t.launch.frame>7))return null
  if(m.ring){
    for(let j=0;j<m.fired;j++){
      if(m.contacts&(1<<j)||m.age>=m.times[j]+6||Math.abs(m.marks[j]-t.x)>m.ring)continue
      return {p,t,m,dx:Math.sign(t.x-m.marks[j])||p.face,index:j}
    }
    return null
  }
  if(!m.reach||m.contact||m.level==='counter')return null
  const off=(t.x-p.x)*p.face
  if(off<0||off>m.reach)return null
  if(m.level==='sky'){
    if(t.y<11||t.y>120)return null
  }else if(m.level==='hold'){
    if(t.y>0||t.stun||t.block)return null
  }else if(m.level==='low'){
    if(t.y>15)return null
  }else if(m.anti){
    if(t.y-p.y>120||t.y-p.y< -41)return null
  }else if(m.name==='air'||m.name==='plunge'||m.leap){
    if(p.y-t.y>(t.low?49:78)||t.y-p.y>45)return null
  }else if(t.y-p.y>48 || p.y-t.y>54)return null
  if((m.pair==='flurry'||m.pair==='signature')&&t.y>6)return null
  return {p,t,m,dx:p.face,off}
}

function touches(b,t){
  if(untouchable(t)||t.launch||Math.abs(t.x-b.x)>15)return false
  const low=t.low||t.move&&t.move.low
  return t.y<=b.y && b.y<=t.y+(low?41:81)
}
function defense(c){
  const {t,m,dx}=c
  if(m.ring)return 'strike'
  const level=c.shot?'highShot':m.level
  const grab=level==='sky'||level==='hold'
  if(grab)return m.defendable && t.guard ? 'breakaway':'strike'
  if(level==='break')return 'strike'
  const own=t.move
  if(own){
    if(own.level==='counter'&&active(own)&&!c.shot&&level!=='low'&&dx===-t.face&&c.off<=own.reach)
      return 'reverse'
    if((own.armor||own.airArmor&&c.p.y>0)&&own.age>=3&&own.age<own.end)return 'armor'
  }
  if(t.guard&&dx===-t.face && (level==='high'?!t.low:level==='low'?t.low:true))return 'block'
  return 'strike'
}

function gain(g,p,amt){
  const old=p.charge
  p.charge=Math.min(100,old+amt)
  if(old<100&&p.charge===100){g.sound('ready');g.emit('ready',p)}
}
function recoil(p,t,dx,push,trade=false){
  const space=dx===1?RIGHT-t.x:t.x-LEFT
  const wall=Math.max(0,push-space)
  t.velocity=dx*(push-wall)*.272
  if(wall>0 && !p.y&&!trade)p.velocity=-dx*wall*.24
}

function resolve(g,c,trade=false){
  const {p,t,m,dx,how}=c
  m.contact=true
  if(m.ring)m.contacts|=1<<c.index
  if(how==='reverse'){
    g.emit('reverse',t,t.move,0,p)
    bind(g,t,p,t.move,'throw')
    return
  }
  if(how==='armor'){
    // A planted pole absorbs some of the rush at full extension.
    // It never strips an extra layer of armour or cancels the charge.
    if(m.brace&&c.off>=m.tip)recoil(p,t,dx,23,true)
    if(t.move.armor)t.move.armor--
    else t.move.airArmor--
    g.freeze=Math.max(g.freeze,3)
    g.sound('armorPing')
    g.emit('armor',t,t.move,0,p)
    gain(g,t,3)
    return
  }
  if(how==='block'||how==='breakaway'){
    m.guarded=true
    if(m.pair==='flurry'&&!trade){
      bind(g,p,t,m,m.pair,true)
      return
    }
    const leg=m.heavy && !c.shot
    if(leg){
      t.braced++
      t.braceTime=61
    }
    if(t.braced>=3){
      t.braced=t.braceTime=t.block=0
      t.guard=t.low=false
      t.crack=t.stun=48
      g.freeze=Math.max(g.freeze,8)
      g.sound('clash')
      g.emit('break',p,m,0,t)
    }else{
      t.block=how==='breakaway'?4:m.light?7:10
      g.freeze=Math.max(g.freeze,m.light?2:3)
      const clang=m.edge && ['captain','instructor','mist','staff','helan'].includes(t.skin)
      g.sound(clang?'parry':c.shot?'armorPing':m.cue,true)
      g.emit('guard',p,m,0,t)
    }
    recoil(p,t,dx,c.shot?4:m.light?5:12)
    gain(g,t,6)
    gain(g,p,2)
    return
  }
  const counter=!!t.move && t.move.age<t.move.start
  if(counter)g.emit('counter',p,m,0,t)
  if(t.move&&!t.move.contact&&t.move.age>=t.move.end&&t.move.name!=='step')
    g.emit('punish',p,m,0,t)
  if(!trade&&m.pair){
    bind(g,p,t,m,m.pair==='special'&&p.hero?'finisher':m.pair)
    return
  }
  // A landed shoulder check plants the lead foot against its target.
  // Missing or being blocked still carries the full weight of the charge.
  if(m.brake)m.duration=Math.min(m.duration,m.age+m.brake)
  const inside=m.tip && c.off<m.tip
  const raw=trade&&m.pair?9:inside?Math.ceil(m.damage*.48):m.damage
  const damage=c.shot||m.ring?raw:Math.round(raw*Math.max(.55,1-.14*t.chain))
  const launch=m.launch && !trade && t.chain<3 && t.y===0
  const finish=m.finish || m.ring || t.chain>=3 || t.y>0
  const lag=m.light?3:m.heavy||m.anti?5:launch||m.level==='break'?7:c.shot?1.5:4
  t.guard=t.low=false
  t.braced=t.braceTime=t.block=t.walk=t.crack=0
  t.buffer=t.move=null
  t.drift=0
  t.stun=0
  if(t.cooling){t.cooling=0;t.heat=0}
  g.blow(p,t,m,damage,c.shot?'hit':m.cue,lag)
  if(!t.hp)return
  if(t.launch)t.launch=null
  if(launch){
    t.launch={initial:t.y,frame:0,dx}
    t.velocity=0
    g.emit('launch',p,m,0,t)
    return
  }
  const push=inside?7:m.ring?22:c.shot?4:m.push
  recoil(p,t,dx,push,trade)
  if(finish || t.chainDamage>=38)g.fall(t,19)
  else t.stun=m.light?13:c.shot?6:16
}

function clash(g,a,b){
  g.freeze=6
  g.sound(a.m.edge&&b.m.edge?'clash':'parry')
  for(const {p,m} of [a,b]){
    p.move=null
    p.velocity=-p.face*6
    p.stun=11
    p.vy=0
    g.emit('clash',p,m)
  }
}

export class Bout{
  constructor(one,two,{emit=none,sound=none,distance=248,center=256,seconds=60}={}){
    this.fighters=[fighter(one,0,center-distance/2),fighter(two,1,center+distance/2)]
    this.sound=sound
    this.emit=emit
    this.shots=[]
    this.frame=this.freeze=this.time=0
    this.remaining=seconds*60
    this.result=null
    this.pairing=null
    this.lastHit=0
    this.order=1
  }

  fall(t,frames){
    t.stun=t.block=t.crack=0
    t.drift=t.y?t.velocity*.45:0
    t.vy=t.y?Math.min(1.8,t.vy):0
    t.low=t.guard=t.airUsed=false
    t.launch=t.move=t.buffer=null
    t.down=frames
    t.chain=t.chainDamage=t.chainTime=0
    this.emit('down',t)
  }

  blow(p,t,m,damage,cue,pause,guard=false){
    const n=Math.min(t.hp,damage,guard?damage:Math.max(0,40-t.chainDamage))
    if(!guard){
      p.combo=t.chain+1
      p.comboTime=33
      t.chain++
      t.chainTime=3
      t.chainDamage+=n
    }
    t.hp-=n
    t.hit=guard?0:5
    this.lastHit=this.frame
    if(m.name!=='super')gain(this,p,guard?1:Math.max(2,Math.ceil(n*.96)))
    gain(this,t,guard?3:Math.max(2,Math.ceil(n*.7)))
    this.sound(cue,guard)
    this.freeze=Math.max(this.freeze,pause)
    this.emit(guard?'guard':'hit',p,m,n,t)
  }

  space(){
    const [a,b]=this.fighters
    if(a.x!==b.x)this.order=a.x<b.x?1:-1
    if(a.y>38||b.y>38||a.down||b.down||a.launch||b.launch)return
    for(const f of this.fighters)if(f.move && (f.move.phase&&f.move.age<=21 ||
      f.move.name==='step'&&active(f.move)))return
    const gap=Math.abs(a.x-b.x)
    if(gap>=41)return
    const mid=clamp((a.x+b.x)/2,LEFT+20.5,RIGHT-20.5)
    const side=this.order
    a.x=mid-side*20.5
    b.x=mid+side*20.5
  }

  impacts(){
    const [a,b]=this.fighters
    if(this.shots.length){
      // Both projectiles may already be in flight when their owners
      // take lethal hits. Sample both defences before cancelling a move.
      const hits=[]
      for(let i=this.shots.length-1;i>=0;i--){
        const q=this.shots[i],t=q.p===a?b:a
        q.x=snap(q.x+q.v*tick)
        if(q.x<0||q.x>512){this.shots.splice(i,1);continue}
        if(!touches(q,t))continue
        const c={p:q.p,t,m:q.m,dx:Math.sign(q.v),shot:true}
        this.shots.splice(i,1)
        c.how=defense(c)
        hits.push(c)
      }
      for(const c of hits)resolve(this,c,hits.length>1)
      if(!a.hp||!b.hp)return
    }
    const l=contact(a,b),r=contact(b,a)
    if(l)l.how=defense(l)
    if(r)r.how=defense(r)
    if(!l&&!r)return
    if(!l || !r)return resolve(this,l||r)
    // Freeze both decisions first. A same-frame trade cannot depend on
    // which side the player chose. A clean hit can stuff a late grab.
    if(l.how==='armor'||r.how==='armor'){
      if(l.how==='armor')resolve(this,l)
      if(r.how==='armor')resolve(this,r)
      if(l.how!=='armor')resolve(this,l)
      if(r.how!=='armor')resolve(this,r)
    }else if(l.m.pair&&r.m.pair)clash(this,l,r)
    else if(l.m.level==='hold'||r.m.level==='hold')resolve(this,l.m.level==='hold'?r:l)
    else{resolve(this,l,true);resolve(this,r,true)}
  }

  step(first,second,pulse1=0,pulse2=0){
    if(this.result)return
    const [a,b]=this.fighters
    a.press=(first&~a.input)|pulse1
    b.press=(second&~b.input)|pulse2
    a.input=first;b.input=second
    this.time+=tick
    if(!this.pairing){
      read(a,first|pulse1,a.press,this.frame)
      read(b,second|pulse2,b.press,this.frame)
    }
    if(this.freeze>0){
      this.freeze-=tick
      if(this.pairing)this.pairing.pressed|=this.pairing.p.press
      return
    }
    this.frame+=tick
    tickActor(this,a);tickActor(this,b)
    if(this.pairing){
      const s=this.pairing,pressed=s.pressed|s.p.press
      s.pressed=0
      stepPair(this,pressed)
    }else{
      input(this,a,b)
      if(!this.pairing)input(this,b,a)
      if(!this.pairing){
        body(this,a);body(this,b)
        a.x=snap(a.x);b.x=snap(b.x)
        this.space()
        this.impacts()
      }
    }
    if(this.pairing){a.x=snap(a.x);b.x=snap(b.x)}
    this.remaining=Math.max(0,this.remaining-tick)
    if(!a.hp||!b.hp||!this.remaining){
      const winner=a.hp===b.hp?-1:a.hp>b.hp?0:1
      this.result={winner,reason:a.hp&&b.hp?'time':'ko',hp:[a.hp,b.hp]}
      this.emit('end',winner<0?null:this.fighters[winner])
    }
  }
}
