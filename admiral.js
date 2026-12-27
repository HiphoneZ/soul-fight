import { floor } from './sectors.js'
import { play } from './audio.js'

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const mix=(a,b,t)=>a+(b-a)*t
function ease(value,a,b) {
  const t=clamp((value-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
const pulse=(v,a,b,c,d)=>ease(v,a,b)*(1-ease(v,c,d))
const extend=([x,y],d,angle)=>[x-d*Math.cos(angle),y-d*Math.sin(angle)]
const left=(e,x)=>e.arena.x0+x
const point=(e,[x,y])=>[e.x-x*e.face,e.y+38+y]
const vec=(x,y)=>Math.hypot(x,y)

export function prepareAdmiral(g){
  const e=g.challenge.target
  const wreck=g.firstFormWreck
  e.lift=95
  e.flash=e.coreHit=0
  e.x=wreck?wreck.x:g.end+399
  e.face=wreck?wreck.face:-1
  e.suit={hip:0,lean:0,dash:0,draw:0,reach:0,plant:0,guide:0,guard:0,
    stride:0,walk:0,kick:0,drag:0,flare:0,ground:0,roll:0,live:false,lanes:new Map(),rail:wreck?wreck.suit.rail:g.end+256}
  solveSuit(e)
}

// The authored joints face left. Calculate the two bone lengths once in
// this frame and reuse the exact same hand, blade and bore for gameplay.
function elbow([x,y],[u,v],side) {
  const dx=u-x,dy=v-y
  const length=Math.max(1,vec(dx,dy))
  const dyad=Math.sqrt(Math.max(0,20*20-(length*.5)**2))*side/length
  return [(x+u)*.5-dy*dyad,(y+v)*.5+dx*dyad]
}

export function solveSuit(e){
  const a=e.suit,hot=!!e.info.overload
  const knee=a.hip,back=a.lean
  const belt=[back*.18,-54+(hot?3:0)+knee*9]
  const tilt=back*.017
  const chest=(x,y)=>[belt[0]+x*Math.cos(tilt)-y*Math.sin(tilt),belt[1]+x*Math.sin(tilt)+y*Math.cos(tilt)]
  const shoulder=chest(-19,-19),near=chest(19,-21)
  const upper=chest(hot?-5:-6,-16)
  const travel=Math.sin(a.stride)*a.walk
  const legs=[-1,1].map(side=>{
    const rear=side>0
    const f=side*(Math.min(11,a.dash*12)+a.hip*5+(hot?29:23))+travel*side*11
    const y=-Math.max(0,Math.cos(a.stride)*side)*6*a.walk
    const hip=[belt[0]+side*8,belt[1]+3]
    const bend=side*(rear?18:23)-knee*8-a.dash*5+travel*side*11
    const joint=[bend,y-31+(rear?2:0)+knee*2]
    return {hip,knee:joint,x:f,y}
  })
  const draw=a.draw,reach=a.reach,plant=a.plant,fire=a.guide
  const wrist=[mix(-34-6*draw-13*reach,-26,plant),mix(-43-33*draw+15*reach+knee*3,-62,plant)]
  const sword=mix(-.46+1.69*draw+.28*reach+a.roll,-1.47,plant)
  const edge=extend(wrist,59,sword)
  const butt=[mix(33+a.dash*5,-12,fire),mix(-40+3*knee,-61,fire)]
  const aim=a.target?Math.atan2(e.y+38+butt[1]-a.target[1],Math.max(18,(a.target[0]-e.x)*e.face+butt[0])):0
  const barrel=mix(-1.93+.35*draw,aim,fire)
  const recoil=Math.sin(a.kick*Math.PI)*3.8
  butt[0]+=recoil*Math.cos(barrel)
  butt[1]+=recoil*Math.sin(barrel)
  const bore=extend(butt,22.3,barrel)
  const vent=[near[0]+19,near[1]-3]
  a.joints={belt,tilt,upper,legs,shoulder,near,
    farElbow:elbow(shoulder,wrist,-1),nearElbow:elbow(near,butt,-1),
    wrist,sword,edge,butt,barrel,bore,vent}
}
export function exhaust(e){return point(e,e.suit.joints.vent)}
export function admiralCore(e){return point(e,e.suit.joints.upper)}
export function admiralPorts(e){
  const j=e.suit.joints
  return [point(e,j.bore),point(e,j.edge)]
}
function nearEdge(a,b,x,y,r) {
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1)
  return Math.hypot(a[0]-x+t*dx,a[1]-y+t*dy)<=r
}
export function hitsSuit(e,x,y,w,h) {
  const j=e.suit.joints
  x=(e.x-x)*e.face
  y-=e.y+38
  return vec(x-j.vent[0],y-j.vent[1])<=9+w ||
    Math.abs(x-j.upper[0])<21+w && Math.abs(y-j.upper[1]+4)<24+h ||
    nearEdge(j.upper,j.belt,x,y,16+w) ||
    j.legs.some(b=>nearEdge(b.hip,b.knee,x,y,10+w)||nearEdge(b.knee,[b.x,b.y-4],x,y,9+w))
}

// Learn only actual impacts. Both pilots can draw the counter. Shots in
// flight, a missed shot or the player's current input reveal nothing.
export function parryLine(e,shot,t){
  const lanes=e.suit.lanes
  if(shot.grenade || shot.shielded){
    lanes.clear()
    return false
  }
  const p=lanes.get(shot.owner)
  if(!p || Math.abs(shot.fromX-p.x)>22 || Math.abs(shot.fromY-p.y)>14){
    lanes.set(shot.owner,{x:shot.fromX,y:shot.fromY,at:t,last:t,hits:1})
    return false
  }
  p.last=t
  p.hits++
  return p.hits>=6 && t-p.at>=.85
}

export function bladeContact(e,x,y,half){
  const a=e.suit
  if(!a.live)return false
  const j=a.joints
  const dx=(e.x-x)*e.face,dy=y-e.y-38
  return nearEdge(j.wrist,j.edge,dx,dy,half+5) ||
    Math.abs(dx)<26 && dy>-37-half && dy<half
}

function act(e,phase,time) {
  Object.assign(e.combat,{phase,at:time,x:e.x,y:e.y})
}

function plan(e,now){
  const right=e.x>left(e,256)
  const face=right?-1:1
  const side=right?405:107
  const special=e.round%3===2
  const tx=clamp(e.target.x,left(e,115),left(e,397))
  const cross=e.info.overload && special
  const above=e.info.overload && !special && e.target.ground && e.target.y<floor-36
  e.combat={special,move:special?(cross?'cross':'salvo'):e.round%3?'sweep':'lunge',
    direction:face,fired:0,lift:above?floor-e.target.y:0,
    toX:left(e,side),pass:left(e,512-side),strikeX:tx,marks:[tx,tx+94,tx-94],
    aim:[e.target.x,e.target.y-16]}
  act(e,'windup',now)
}

function projectile(g,[x,y],vx,vy,extra) {
  g.shots.push({x,y,vx,vy,enemy:true,bossShot:true,life:2.06,...extra})
}
function flare(e,cue) {
  e.flash=.11
  e.suit.flare=1
  play(cue)
}

function fireAt(g,e,target,slash=false){
  const [x,y]=admiralPorts(e)[slash?1:0]
  const dx=target[0]-x,dy=target[1]-y
  const r=Math.max(1,vec(dx,dy))
  const speed=slash?Math.max(322,r/.82):277
  const angle=e.suit.joints.barrel
  const vx=slash?dx/r:e.face*Math.cos(angle)
  const vy=slash?dy/r:-Math.sin(angle)
  projectile(g,[x,y],vx*speed,vy*speed,{slash})
  if(!slash)e.suit.kick=1
  flare(e,slash?'blade':'volley')
}

function strike(g,e,both) {
  const port=admiralPorts(e)[1]
  const [x,y]=port
  for(const dir of (both?[-1,1]:[e.face]))
    projectile(g,port,dir*(both?238:203),(floor-7-y)/.12,{waveY:floor-7,slash:true})
  g.burst(x,y,14,'#ff914d',59)
  g.shake=3
  flare(e,'blade')
}

function sweep(e,t,c){
  const reach=pulse(t,.01,.21,.48,.72)
  const a=e.suit
  a.dash=pulse(t,.02,.20,.49,.73)
  a.hip=.61+a.dash*.32
  a.lean=-9*a.dash
  a.draw=1-ease(t,0,.23)
  a.reach=reach
  a.live=t>.09 && t<.68
  if(c.move==='sweep')a.roll=-.41*pulse(t,.09,.25,.42,.59)
  e.x=mix(c.x,c.pass,ease(t,.05,.7))
}

// Three beats in each form. In overdrive the second pass is preceded by
// the same ground lane as the first. The moving blade is live only in it.
function rush(g,e,c,t,hero) {
  const a=e.suit,hot=e.info.overload,face=c.direction
  const duration=hot?.59:.74
  const before=t<duration
  if(c.lift && t>.35 && t<.91){
    const y=floor-c.lift-22
    e.tell=[[c.pass,y,c.x,y]]
  }
  if(c.lift && t>=.7){
    const lift=pulse(t,.7,.96,1.4,1.69)
    e.y=210-c.lift*lift
    a.ground=lift
  }
  if(before) {
    sweep(e,t/duration*.74,c)
    if(!c.fired && t>.037){c.fired++;play('rush')}
    return
  }
  e.x=c.pass
  if(!hot) {
    if(!c.shot) {
      c.shot=hero.hidden?c.aim:[hero.x,hero.y-16]
      c.look=c.shot[0]<e.x?-1:1
    }
    const aim=ease(t,.74,.98)
    a.guide=aim
    a.target=c.shot
    e.face=c.look
    a.hip=.56*(1-aim)
    solveSuit(e)
    if(t<1.02)e.tell=[[...admiralPorts(e)[0],...c.shot]]
    if(c.fired<=3 && t>=1.02+.176*(c.fired-1)){
      c.fired++
      fireAt(g,e,c.shot)
    }
    return
  }
  if(t<.91){
    a.hip=.81
    a.plant=pulse(t,.54,.69,.76,.89)
    if(!c.lift)e.lane=[c.pass,c.x,35]
    if(t>=.69 && c.fired===1){
      c.fired++
      solveSuit(e)
      strike(g,e,true)
    }
    a.draw=ease(t,.76,.91)
    return
  }
  e.face=-face
  if(t<1.52){
    sweep(e,(t-.91)/.61*.74,{...c,x:c.pass,pass:c.x})
    if(c.fired===2){c.fired++;play('rush')}
  }else {
    e.x=c.x
    a.hip=.68
    if(c.move==='sweep'){
      e.face=face
      a.draw=pulse(t,1.52,1.69,1.74,1.86)
      a.plant=pulse(t,1.77,1.89,2.01,2.23)
      solveSuit(e)
      if(t<1.89)e.tell=[[e.x+face*30,floor-7,face>0?e.arena.x1:e.arena.x0,floor-7]]
      if(t>=1.89 && c.fired===3){c.fired++;strike(g,e,false)}
    }
  }
}

export function salvoNozzle(e,i) {
  return [e.suit.rail+[0,94,-94][i],67]
}
function bombard(g,e,c,t,warning){
  const a=e.suit
  for(let i=0;i<3;i++){
    const at=.31+i*.32
    if(!warning && t>at+.14)continue
    const source=salvoNozzle(e,i)
    const ray=[...source,c.marks[i],floor-3]
    if(warning || t<at){
      e.tell ||= []
      e.tell.push(ray)
    }else {
      e.beams ||= []
      e.beams.push(ray)
      if(c.fired===i){
        c.fired++
        g.shake=2.6
        play('heavy')
        g.burst(c.marks[i],floor-6,11,'#ff7272',41)
      }
    }
  }
  a.guide=warning?ease(t,0,.41):1-ease(t,.99,1.31)
  a.target=[e.x+e.face*70,24]
  a.draw=.23*a.guide
}

function crossCut(g,e,c,t,warning) {
  const cx=c.strikeX
  const cross=[-1,1].map(i=>{
    const dir=i*c.direction
    return [cx-dir*72,107,cx-dir*22,166,cx+dir*17,207,cx+dir*72,244]
  })
  if(warning || t<.93)e.tell=cross
  if(warning)return
  const a=e.suit
  const u=clamp(t/1.2,0,1)
  e.x=mix(c.x,cx-42*c.direction,ease(u,0,.81))
  e.y=210-102*4*u*(1-u)
  a.draw=1-ease(t,.74,.97)
  a.reach=pulse(t,.78,.98,1.18,1.59)
  a.roll=-.41*pulse(t,.79,.95,.96,1.05)+.59*pulse(t,.96,1.05,1.08,1.19)
  a.plant=pulse(t,1.06,1.19,1.26,1.59)
  a.hip=pulse(t,.82,1.2,1.32,1.68)
  a.lean=-7*u
  a.ground=1-u
  if(t>=.93 && t<1.31){
    e.beams=cross.filter((_,i)=>i?t>=1.055:t<1.16)
    if(!c.fired){c.fired=1;play('blade')}
  }
  if(t>=1.2 && c.fired===1){
    c.fired++
    solveSuit(e)
    const [x,y]=admiralPorts(e)[1]
    g.shake=4
    play('hammerHit')
    g.burst(x,y,17,'#ff884d',69)
    for(const v of [-197,197])projectile(g,[x,y],v,(floor-9-y)/.12,{waveY:floor-9,slash:true})
  }
}

function counter(g,e,c,t){
  const a=e.suit,hot=e.info.overload
  const [x]=c.mark
  e.cool=.6-t
  e.face=x<e.x?-1:1
  a.target=c.mark
  if(hot){
    a.draw=pulse(t,0,.3,.43,.6)
    a.reach=ease(t,.39,.6)
  }else a.guide=ease(t,0,.26)
  solveSuit(e)
  if(t<.6)e.tell=[[...admiralPorts(e)[hot?1:0],...c.mark]]
  else if(!c.released){
    c.released=true
    fireAt(g,e,c.mark,hot)
  }
  if(t>=.82)plan(e,g.time)
}

function zero(a){
  a.draw=a.plant=a.dash=a.guide=a.reach=a.roll=a.hip=a.lean=a.ground=0
  a.live=false
}

export function admiralStep(g,e,hero,dt) {
  const now=g.time,hot=e.info.overload,a=e.suit
  if(!hero.hidden)e.target={x:hero.x,y:hero.y,ground:hero.ground}
  if(!e.combat){
    if(!e.target)e.target={x:left(e,84),y:floor}
    plan(e,now)
  }
  const c=e.combat
  if(g.pressureHits && c.phase!=='pressure')act(e,'pressure',now)
  if(!g.pressureHits && c.phase==='pressure')act(e,'settle',now)
  for(const [pilot,aim] of a.lanes)if(now-aim.last>.67)a.lanes.delete(pilot)
  const t=now-c.at,prev=e.x
  const aim=c.direction
  e.flash=Math.max(0,e.flash-dt)
  e.coreHit=Math.max(0,e.coreHit-dt)
  e.lane=e.tell=e.beams=null
  e.cool=1
  zero(a)
  a.kick=Math.max(0,a.kick-dt*9)
  a.flare=Math.max(0,a.flare-dt*10)
  if(c.phase==='windup'){
    const duration=hot?.88:.98
    const wind=ease(t,0,duration)
    e.cool=duration-t
    e.x=mix(c.x,c.toX,ease(t,0,.62))
    e.face=aim
    a.hip=.42*wind
    a.lean=6*wind
    a.draw=ease(wind,0,.79)
    if(c.move==='salvo'){
      a.rail+=clamp(c.strikeX-a.rail,-495*dt,495*dt)
      if(t>.36)bombard(g,e,c,t,true)
    }else if(c.move==='cross')crossCut(g,e,c,t,true)
    else e.lane=[c.toX,c.pass,34]
    if(t>=duration){
      e.round++
      act(e,'attack',now)
    }
  }else if(c.phase==='attack'){
    const end=c.special?1.69:hot?(c.move==='sweep'?2.23:1.69):1.57
    if(c.move==='salvo')bombard(g,e,c,t,false)
    else if(c.move==='cross')crossCut(g,e,c,t,false)
    else rush(g,e,c,t,hero)
    if(t>=end)act(e,'settle',now)
  }else if(c.phase==='counter')counter(g,e,c,t)
  else if(c.phase==='settle'){
    const land=ease(t,0,.31)
    e.y=mix(c.y,210,land)
    e.x=mix(c.x,clamp(c.x-e.face*21,left(e,103),left(e,409)),land)
    a.hip=.47*land
    a.guard=land
    if(land===1 && !g.shots.some(b=>b.bossShot))act(e,'recovery',now)
  }else if(c.phase==='recovery'){
    const open=pulse(t,0,.19,e.info.recovery-.26,e.info.recovery)
    a.hip=.38+open*.55
    a.lean=-8*open
    a.guard=open
    if(t>1.55 && e.firingSpot && now-e.firingSpot.since>=2.25){
      c.mark=[hero.x,hero.y-(hero.crouch?8:16)]
      act(e,'counter',now)
    }else if(t>=e.info.recovery)plan(e,now)
  }
  if(c.phase!=='recovery' && c.phase!=='settle')a.guard=0
  const walk=Math.abs(e.x-prev)
  a.walk=clamp(walk/(dt*95),0,1)*(1-a.dash)*(1-a.ground)
  a.stride+=walk/38*Math.PI
  a.drag+=clamp(a.dash-a.drag,-dt*3,dt*6)
  solveSuit(e)
}
