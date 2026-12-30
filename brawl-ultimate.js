import { play } from './audio.js'
import { floor } from './sectors.js'
import { enemyEntering } from './rooms.js'

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const unit=t=>clamp(t,0,1)
const ease=t=>t*t*(3-2*t)
const wheelStart=[.12,.51,.85,1.15,1.43]
const wheelFraction=[15,12,10,8,5]
const strikeNames={charge:'霸王开山',wheel:'狂刀卷风',vault:'踏雪连环',blink:'浮光掠影'}
const duration={charge:1.30,wheel:1.70,vault:1.5,blink:1.40}

// All four moves stay on the actor's current fighting surface. On a jump,
// find the first landing below the hero. Never chase a target through a deck.
function footing(g) {
  const {room:r,p}=g
  let best
  for(const s of r.platforms) {
    if (s.y<p.y-.01 || p.x<s.x-4 || p.x>s.x+s.w+4) continue
    if(!best || s.y<best.y) best=s
  }
  if (!best || best.y===floor) return {deck:floor,min:r.x0+16,max:r.x1-16}
  return {deck:best.y,min:best.x+4,max:best.x+best.w-4}
}

function available(g,s,e) {
  return e.hp>0 && !enemyEntering(e,g.time) && e.x>=s.min-4 && e.x<=s.max+4 &&
    Math.abs(s.deck-e.y-14)<45
}

function itinerary(g,s) {
  const candidates=g.enemies.filter(e=>available(g,s,e) && Math.abs(e.x-s.start)<=(s.blade?168:140) &&
    e.x>=g.camera+18 && e.x<=g.camera+494)
  const path=[]
  let x=s.start, direction=s.dx, left=s.blade?260:220
  while (candidates.length && path.length<(s.blade?5:4)) {
    const cost=e=>Math.abs(e.x-x)+(direction*(e.x-x)<0?25:0)
    candidates.sort((a,b)=>cost(a)-cost(b))
    const e=candidates.shift()
    const dx=Math.sign(e.x-x)||direction
    const aim=clamp(e.x+dx*(s.blade?20:-24),s.min,s.max)
    const travel=Math.abs(aim-x)
    if(travel>left) continue
    path.push({e,dx,from:x,to:aim,aimX:e.x})
    direction=s.blade?dx:-dx
    x=aim
    left-=travel
  }
  return path
}

export function beginUltimate(g,dx) {
  const {p,brawl:b,time:t}=g
  const kind=b.lin ? b.blade?'blink':'vault' : b.blade?'wheel':'charge'
  const s=b.ultimateMove={kind,at:t,age:0,dx:dx||p.face,start:p.x,originY:p.y,
    ...footing(g),duration:duration[kind],blade:Boolean(b.blade),turn:false,
    velocity:0,beat:-1,damaged:new Map(),hits:new Set(),revealed:new Set(),
    followedBreak:t-b.lastBreak<=.85}
  if (kind==='wheel') s.startFace=s.dx
  if (g.room.index===5 && !b.blade) s.max=g.room.x0+140
  if (b.lin) {
    s.cuts=[]
    s.min=Math.max(s.min,g.camera+16)
    s.max=Math.min(s.max,g.camera+496)
    s.route=itinerary(g,s)
    if(kind==='blink') s.duration=.55+.17*Math.max(1,s.route.length)
    else s.duration=.62+.22*Math.max(1,s.route.length)
  }
  b.rage=0
  b.ultimateCount[Number(s.blade)]++
  b.attack=b.buffer=null
  b.stun=b.dodgeUntil=0
  p.safe=Math.max(p.safe,s.duration+.16)
  p.face=s.dx
  p.vy=p.dash=0
  p.moving=p.guard=p.crouch=false
  for(const e of g.enemies) {
    if(!e.hp || enemyEntering(e,t) || Math.hypot(e.x-p.x,e.y+14-p.y)>96)continue
    if(e.duelist)e.secondBlade=false
    if(e.swing) {
      e.swing=null
      e.readyAt=t+.44
    }
    e.stun=Math.max(e.stun,.3)
  }
  b.call={label:strikeNames[kind],color:b.lin?'#8effff':'#ffdc90',until:t+.65}
  b.hitstop=.08
  g.shake=2
  play('resonance')
}

// A bit per contact beat prevents repeat damage on adjacent ticks. The cap is
// cumulative for THIS cast and THIS target, even if Lu changes direction.
function contact(g,s,e,beat,percent,hit,slide=0,stun=.47) {
  const spent=s.damaged.get(e)||{mask:0,percent:0}
  if (spent.mask & (1<<beat) || !e.hp) return
  const amount=Math.min((s.blade?50:30)-spent.percent,percent)
  if (amount<=0)return
  const damage=(e.duelist?Math.min(8,e.max):e.max)*amount/100
  const wasHidden=e.hidden
  if (!hit(g,e,e.hp<=damage+1e-8?e.hp:damage,'ultimate'))return
  if(s.kind==='wheel')play(beat===4?'cleave':'dao')
  else if(s.kind==='vault')play(beat===5?'boot':beat%2?'kick':'heel')
  else if(s.kind==='charge' && beat<3)play(beat%2?'hook':'punch')
  spent.percent+=amount
  spent.mask|=1<<beat
  s.damaged.set(e,spent)
  s.hits.add(e)
  if (wasHidden && s.kind==='blink')s.revealed.add(e)
  e.swing=e.jump=e.launch=null
  e.hidden=e.blocking=e.crouchBlock=false
  e.slide=slide
  e.stun=stun
  e.readyAt=g.time+stun+.16
  g.burst(e.x,e.y-7,5,g.brawl.lin?'#92faff':'#ffc470')
}

function wheel(g,s,keys,dt,hit) {
  const {p}=g
  const age=s.age
  const input=Number(keys.has('d'))-Number(keys.has('a'))
  if (input && input!==s.dx && !s.turn && age<1.32) {
    s.turn=true
    s.dx=input
  }
  const speed=age<.12 || age>=1.47 ? 0 : (input?175:99)*s.dx
  s.velocity+=clamp(speed-s.velocity,-dt*1730,dt*1730)
  if(Math.abs(s.velocity)>2)p.face=Math.sign(s.velocity)
  p.x=clamp(p.x+s.velocity*dt,s.min,s.max)
  const i=wheelStart.findLastIndex(at=>age+1e-8>=at)
  if (i<0) return
  if (s.beat!==i) {
    s.beat=i
    play('daoAir')
  }
  const u=s.phase=unit((age-wheelStart[i])/((wheelStart[i+1]||1.69)-wheelStart[i]))
  const end=i===4
  if(end && (u<.28 || u>.74))return
  for(const e of g.enemies) {
    const dx=e.x-p.x
    if(!available(g,s,e) || Math.abs(dx)>(end?60:55)) continue
    const front=dx*p.face>0
    if(!end && Math.abs(dx)>24 && (front ? u<.12||u>.54 : u<.53||u>.94))continue
    contact(g,s,e,i,wheelFraction[i],hit,(Math.sign(dx)||s.dx)*(end?24:6))
  }
  if(end && !s.landed && u>=.37) {
    s.landed=true
    g.shake=3
    g.burst(p.x+25*p.face,s.deck-3,12,'#ffb640')
  }
}

function charge(g,s,hit) {
  const {p}=g
  const t=s.age
  const u=unit((t-.15)/.48)
  p.x=clamp(s.start+s.dx*140*u*(2-u),s.min,s.max)
  if(t<.15)return
  if(s.beat<0){s.beat=0;play('lunge')}
  for(const e of g.enemies){
    if(!available(g,s,e))continue
    const ahead=(e.x-p.x)*s.dx
    if (t<=.65 && ahead>=-17 && ahead<33) contact(g,s,e,0,10,hit,0,.25)
    if(t<.84 && e.hp && s.hits.has(e)) {
      e.x=clamp(p.x+s.dx*(23+(e.id-1)%3*4),s.min,s.max)
      e.stun=.15
    }
  }
  for(const [i,at] of [.67,.83,1.13].entries()){
    if(t<at||s.beat>i)continue
    s.beat=i+1
    const slam=i===2
    if(slam)play('slam')
    g.shake=slam?4:1.8
    if(slam)g.burst(p.x,s.deck-1,20,'#f1ad56',70)
    for(const e of g.enemies) {
      if(!available(g,s,e)) continue
      const gap=(e.x-p.x)*s.dx
      if (slam ? Math.abs(gap)>75 : gap< -5||gap>46)continue
      contact(g,s,e,i+1,slam?8:6,hit,slam?Math.sign(gap)*s.dx*7:0,.64)
      if(slam&&e.hp && !e.duelist)e.downUntil=g.time+.43
    }
  }
  if(t>.90&&t<1.13) {
    const v=(t-.90)/.23
    p.y=s.deck-76*v*(1-v)
  }
}

function linStep(g,s,hit) {
  const {p}=g
  const t=s.age, step=s.blade ? .17 : .22
  let end=.14+Math.max(1,s.route.length)*step
  if(!s.blade && t>=.09 && !s.swept) {
    s.swept=true
    play('swish')
    for(const e of g.enemies)if(available(g,s,e) && Math.abs(p.x-e.x)<42)
      contact(g,s,e,0,5,hit,0,.43)
  }
  if(t<.14) return
  const i=Math.min(s.route.length-1,Math.floor((t-.14)/step))
  // After the sweep a target can already be down, or have jumped away.
  // Cut straight to the landing instead of springing off an empty spot.
  if(t<end && i>=0 && i!==s.beat && s.tailX===undefined) {
    const next=s.route[i]
    if (!available(g,s,next.e) || Math.abs(next.aimX-next.e.x)>38) {
      s.endAt=.14+i*step
      const delta=end-s.endAt
      s.duration-=delta
      p.safe-=delta
      for (const {e} of s.cuts) {
        e.stun-=delta
        e.readyAt-=delta
      }
    }
  }
  if (s.endAt!==undefined)end=s.endAt
  if(t<end && i>=0) {
    const leg=s.route[i]
    if(s.beat!==i) {
      s.beat=i
      p.face=leg.dx
      play(s.blade?'twinAir':'lunge')
    }
    const u=s.phase=unit((t-.14-i*step)/step)
    p.x=leg.from+(leg.to-leg.from)*ease(unit(u*1.2))
    p.y=s.deck-(s.blade?[1,4,12,17,5][i]:10*(i?1:unit(u*2))+20*4*u*(1-u))
    const e=leg.e
    if(!leg.done && available(g,s,e) && (s.blade ? Math.abs(p.x-e.x)<=24 : u>=.73&&Math.abs(p.x-e.x)<42)){
      leg.done=true
      if(s.blade) {
        play(i%2?'backhand':'twin')
        s.cuts.push({e,at:t,x:e.x,y:e.y,dx:p.face})
        if(e.hidden)s.revealed.add(e)
        e.swing=null
        e.hidden=e.blocking=false
        e.slide=0
        e.stun=s.duration-t+.1
        e.readyAt=g.time+e.stun
        g.burst(e.x,e.y-9,4,'#98eaff')
      } else {
        contact(g,s,e,i+1,17,hit,leg.dx*12,.6)
      }
    }
  } else if(t<end) {
    // No opponent in range: pass through the gap and come down safely.
    const u=unit((t-.14)/step)
    p.x=clamp(s.start+s.dx*(s.blade?82:58)*ease(u),s.min,s.max)
    p.y=s.deck-24*4*u*(1-u)
  } else {
    const tail=t-end
    if (s.tailX===undefined) {
      s.tailX=p.x
      s.tailY=s.lastY
      s.landing=clamp(p.x+(s.blade?10:32)*p.face,s.min,s.max)
    }
    if(s.blade) {
      const u=unit(tail/.16)
      p.y=s.tailY+(s.deck-s.tailY)*ease(u)
      p.x=s.tailX+(s.landing-s.tailX)*ease(u)
      if(tail>=.17 && !s.landed) {
        s.landed=true
        if(s.cuts.length)play('scissor')
        g.shake=3
        for(const {e,dx} of s.cuts)contact(g,s,e,0,50,hit,dx*16,.65)
      }
    } else {
      const u=unit(tail/.29)
      p.y=s.tailY+(s.deck-s.tailY)*u-44*4*u*(1-u)
      p.x=s.tailX+(s.landing-s.tailX)*ease(u)
      if(u===1 && !s.landed) {
        s.landed=true
        play('landing')
        g.shake=3
        g.brawl.iceImpact={x:clamp(p.x+8*p.face,s.min,s.max),y:s.deck,at:g.time}
        for(const e of g.enemies)if(available(g,s,e)&&Math.abs(p.x-e.x)<61)
          contact(g,s,e,5,13,hit,Math.sign(e.x-p.x)*18,.49)
      }
    }
  }
  s.lastY=p.y
}

export function advanceUltimate(g,keys,dt,hit) {
  const {brawl:b,p}=g,s=b.ultimateMove
  s.age=g.time-s.at
  p.y=s.originY+(s.deck-s.originY)*ease(unit(s.age/.14))
  if(s.kind==='wheel')wheel(g,s,keys,dt,hit)
  else if(s.kind==='charge')charge(g,s,hit)
  else linStep(g,s,hit)
  p.ground=p.y===s.deck
  if (s.age+1e-8<s.duration)return
  p.y=s.deck
  p.ground=true
  p.safe=Math.max(.16,p.safe)
  b.nextSwing=g.time
  b.ultimateMove=null
  g.emit('brawlUltimate',{struck:s.hits.size,revealed:s.revealed.size,followedBreak:s.followedBreak})
}
