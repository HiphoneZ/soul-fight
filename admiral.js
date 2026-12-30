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
export const saberLength=129
const floorGap=3

export function prepareAdmiral(g){
  const e=g.challenge.target
  const wreck=g.firstFormWreck
  e.lift=95
  e.flash=e.coreHit=0
  e.x=wreck?wreck.x:g.end+399
  e.face=wreck?wreck.face:-1
  e.suit={hip:0,lean:0,dash:0,draw:0,reach:0,plant:0,guide:0,guard:0,
    stride:0,walk:0,kick:0,drag:0,flare:0,ground:0,roll:0,live:false,frontLift:0,trail:[],returns:new Map(),lanes:new Map(),rail:wreck?wreck.suit.rail:g.end+256}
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

export function solveSuit(e,length=saberLength){
  const a=e.suit,hot=!!e.info.overload
  const knee=a.hip,back=a.lean
  const belt=[back*.39,-54+(hot?3:0)+knee*9]
  const tilt=back*.019
  const chest=(x,y)=>[belt[0]+x*Math.cos(tilt)-y*Math.sin(tilt),belt[1]+x*Math.sin(tilt)+y*Math.cos(tilt)]
  const shoulder=chest(-19,-19),near=chest(19,-21)
  const upper=chest(hot?-5:-6,-16)
  const travel=Math.sin(a.stride)*a.walk
  const legs=[-1,1].map(side=>{
    const rear=side>0
    const plant=side*(Math.min(10,a.dash*11)+knee*5+(hot?28:23))
    const weight=clamp(-back/27,-1,1)
    const f=plant+side*Math.abs(weight)*8+travel*side*10
    const lift=rear?0:a.frontLift
    const y=-Math.max(0,Math.cos(a.stride)*side)*6*a.walk-lift
    const hip=[belt[0]+side*8,belt[1]+3]
    const bend=side*(rear?18:23)-knee*7-a.dash*4+travel*side*10
    const joint=[bend-weight*8-lift*.64,y*.6-31+(rear?2:0)+knee*2-lift*.54]
    return {hip,knee:joint,x:f,y}
  })
  const draw=a.draw,reach=a.reach,plant=a.plant,fire=a.guide
  const wrist=[mix(-38-7*draw-16*reach,-47,plant),mix(-44-37*draw+10*reach+knee*3,-47,plant)]
  let swing=-.20+1.39*draw+.13*reach+a.roll
  if(a.cut){
    const {x,y,angle}=a.cut
    wrist[0]=x
    wrist[1]=y
    swing=angle
  }
  // Keep the hand inside the reach of the two 20-unit arm segments.
  const dx=wrist[0]-shoulder[0],dy=wrist[1]-shoulder[1]
  const k=Math.min(1,40/Math.max(1,vec(dx,dy)))
  wrist[0]=shoulder[0]+dx*k
  wrist[1]=shoulder[1]+dy*k
  const low=-Math.asin(clamp((floor-floorGap-e.y-38-wrist[1])/length,0,1))
  const sword=mix(Math.max(swing,low),low,plant)
  const edge=extend(wrist,length,sword)
  // Counterbalance the weapon with the armoured cannon arm.
  const arm=a.cut?near[0]+15-back*.65:33+a.dash*5
  const hand=a.cut?near[1]+27-Math.abs(back)*.68:-40+3*knee
  const butt=[mix(arm,-12,fire),mix(hand,-61,fire)]
  const aim=a.target?Math.atan2(e.y+38+butt[1]-a.target[1],Math.max(18,(a.target[0]-e.x)*e.face+butt[0])):0
  const barrel=mix(-1.93+.35*draw+(a.cut?back*.042:0),aim,fire)
  const recoil=Math.sin(a.kick*Math.PI)*3.8
  butt[0]+=recoil*Math.cos(barrel)
  butt[1]+=recoil*Math.sin(barrel)
  const bore=extend(butt,22.3,barrel)
  const vent=[near[0]+19,near[1]-3]
  a.joints={belt,tilt,upper,legs,shoulder,near,
    farElbow:elbow(shoulder,wrist,-1),nearElbow:elbow(near,butt,-1),
    wrist,sword,edge,butt,barrel,bore,vent,length}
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
  const lanes=(e.suit||e.sun).lanes
  if(shot.grenade || shot.shielded){
    if(e.suit)e.suit.returns.clear()
    lanes.clear()
    return false
  }
  if(e.suit && !shot.pellet){
    // A volley hitting the armour can draw a riposte even when the
    // shooter moves between shots. It never changes an announced target.
    const old=e.suit.returns.get(shot.owner)
    const hits=old && t-old.at<=.59 ? old.hits+1 : 1
    e.suit.returns.set(shot.owner,{x:shot.fromX,y:shot.fromY-16,at:t,hits})
  }
  const p=lanes.get(shot.owner)
  if(!p || t-p.last>.67 || Math.abs(shot.fromX-p.x)>22 || Math.abs(shot.fromY-p.y)>14){
    lanes.set(shot.owner,{x:shot.fromX,y:shot.fromY,at:t,last:t,hits:1})
    return false
  }
  p.last=t
  p.hits++
  if(e.sun){
    p.hitX=shot.x
    p.hitY=shot.y
  }
  const hot=e.suit ? e.info.overload : e.sun.charged
  p.shut=hot ? p.hits>=6 && t-p.at>=.85 : p.hits>=9 && t-p.at>=1.14
  return p.shut
}

export function bladeContact(e,x,y,half){
  const a=e.suit
  if(!a.live)return false
  const j=a.joints
  const dx=(e.x-x)*e.face,dy=y-e.y-38
  if(nearEdge(j.wrist,j.edge,dx,dy,half+4) ||
     a.dash>.1 && Math.abs(dx)<26 && dy>-37-half && dy<half)return true
  // Test only the distance moved during this tick. Older ribbons are light.
  const prev=a.trail.at(-2)
  if(!prev)return false
  const [tx,ty]=point(e,j.edge)
  const from=prev.edge
  return (tx!==from[0] || ty!==from[1]) && nearEdge(from,[tx,ty],x,y,half+4)
}

function act(e,phase,time) {
  Object.assign(e.combat,{phase,at:time,x:e.x,y:e.y})
}

const bridgeMoves=['sweep','chop','lunge','salvo']
const overdrive=['chop','lunge','cross','sweep']

// Keep the whole cutting edge inside the bridge when the pilot hugs
// a bulkhead. The admiral gives ground during the windup to make room.
function stance(e,x,face,reach){
  return face>0?Math.min(x,e.arena.x1-reach):Math.max(x,e.arena.x0+reach)
}

function plan(e,now){
  const hot=e.info.overload
  const move=(hot?overdrive:bridgeMoves)[e.round%4]
  const pass=move==='lunge'
  const right=pass ? e.x>left(e,256) : e.target.x<e.x
  const face=right?-1:1
  const side=right?405:107
  const tx=clamp(e.target.x,left(e,96),left(e,416))
  const above=hot && pass && e.target.ground && e.target.y<floor-36
  const slash=move==='sweep'||move==='chop'
  const space=move==='chop'?193:204
  const toX=pass ? left(e,side) : slash ?
    stance(e,clamp(e.x-face*89,left(e,115),left(e,397)),face,space) : clamp(e.x-face*23,left(e,76),left(e,436))
  const step=move==='chop'?133:101
  // Step towards the observed position once, then commit to the stroke.
  const travel=clamp((e.target.x-toX)*face-step,0,move==='chop'?229:178)
  e.combat={move,direction:face,fired:0,lift:above?floor-e.target.y:0,
    toX,pass:left(e,512-side),strikeX:tx,marks:[tx,tx+94,tx-94],
    aim:[e.target.x,e.target.y-16],stop:stance(e,toX+face*travel,face,space)}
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

function fireGun(g,e){
  const {barrel}=e.suit.joints
  projectile(g,admiralPorts(e)[0],277*e.face*Math.cos(barrel),-277*Math.sin(barrel))
  e.suit.kick=1
  flare(e,'volley')
}

function strike(g,e,both) {
  const port=admiralPorts(e)[1]
  const [x,y]=port
  for(const dir of (both?[-1,1]:[e.face]))
    projectile(g,port,dir*(both?238:203),(floor-7-y)/.12,{waveY:floor-7,slash:true})
  g.burst(x,y,14,'#ff914d',59)
  g.shake=3
  flare(e,'hammerHit')
}

function sweep(e,t,c){
  const reach=pulse(t,.01,.21,.48,.72)
  const a=e.suit
  a.dash=pulse(t,.02,.20,.49,.73)
  a.hip=.61+a.dash*.56
  a.lean=-22*a.dash
  a.draw=1-ease(t,0,.23)
  a.reach=reach
  a.live=t>.09 && t<.68
  a.roll=-.18*pulse(t,.09,.25,.42,.59)
  a.frontLift=pulse(t,0,.1,.15,.28)*11
  e.x=mix(c.x,c.pass,ease(t,.05,.7))
}

// Only the charging pass carries a body hitbox. On the return pass the
// previous platform is marked first, even if the player has left it.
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
    if(!c.fired && t>.025){c.fired++;play('saber')}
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
    if(c.fired<=5 && t>=1.07+.124*(c.fired-1)){
      c.fired++
      fireGun(g,e)
    }
    return
  }
  e.face=-face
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
  if(t<1.52){
    sweep(e,(t-.91)/.61*.74,{...c,x:c.pass,pass:c.x})
    if(c.fired===2){c.fired++;play('saber')}
  }else {
    e.x=c.x
    a.hip=.68
    e.face=face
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
  e.x=mix(c.x,stance(e,cx-42*c.direction,c.direction,176),ease(u,0,.81))
  e.y=210-102*4*u*(1-u)
  a.draw=1-ease(t,.74,.97)
  a.reach=pulse(t,.78,.98,1.18,1.59)
  a.roll=-.41*pulse(t,.79,.95,.96,1.05)+.59*pulse(t,.96,1.05,1.08,1.19)
  a.plant=pulse(t,1.06,1.19,1.26,1.59)
  a.hip=pulse(t,.82,1.2,1.32,1.68)
  a.lean=13*(1-u)-24*u
  a.frontLift=14*4*u*(1-u)
  a.ground=1-u
  if(!c.call && t>=.69){c.call=true;play('chop')}
  if(!c.echo && t>=.891){c.echo=true;play('saber')}
  if(t>=.93 && t<1.31){
    e.beams=cross.filter((_,i)=>i?t>=1.055:t<1.16)
    if(!c.fired)c.fired=1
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

function edgeMark(e,c,down) {
  const face=c.direction
  const tip=clamp(c.stop+face*(down?181:193),e.arena.x0+7,e.arena.x1-7)
  if(down){
    e.tell=[[tip,103,tip,floor-4]]
    e.lane=[c.stop,tip,13]
  }else{
    e.lane=[c.toX,tip,47]
    e.tell=[[tip,floor-23,face>0?e.arena.x1:e.arena.x0,floor-23]]
  }
}

// Fold the sword back on the opposite shoulder. The bent front knee,
// the step, the first slice and the rising return each have their own beat.
function windBlade(a,down,u){
  a.draw=u
  a.hip=(down?.93:1.14)*u
  a.lean=(down?16:21)*u
  a.frontLift=(down?7:14)*ease(u,.42,1)
  a.cut={x:mix(-38,down?3:-16,u),y:mix(-44,down?-97:-70,u),
    angle:mix(-.2,down?2.28:1.49,u)}
}

function broadCut(g,e,c,t){
  const a=e.suit
  const plant=ease(t,.025,.30)
  const cut=ease(t,.065,.335)
  const back=ease(t,.51,.82)
  const rest=ease(t,.91,1.29)
  const low=cut-back
  // Set the boot before the sword passes waist height. The upper body
  // finishes the follow-through while the front foot stays planted.
  e.x=mix(c.x,c.stop,plant)
  a.frontLift=14*(1-plant)
  a.dash=pulse(t,0,.155,.235,.36)
  a.lean=mix(21-49*cut+39*back,0,rest)
  a.hip=mix(1.14+.41*low-1.31*back,0,rest)
  a.draw=1-rest
  a.live=t>=.19 && t<.426 || t>=.536 && t<.768
  a.cut={x:mix(-16-56*cut+49*back,-38,rest),
    y:mix(-70+32*cut-58*back,-44,rest),
    angle:mix(1.49-1.62*cut+1.81*back,-.2,rest)}
  if(c.fired===0 && t>=.046){
    c.fired++
    play('saber')
  }
  if(c.fired===1 && t>=.312){
    c.fired++
    solveSuit(e)
    const [x,y]=admiralPorts(e)[1]
    projectile(g,[x,y],e.face*313,0,{slash:true})
    g.burst(x,y,12,'#ffd881',57)
    g.burst(e.x+e.face*47,floor-3,8,'#ff9666',45)
    g.shake=2.4
  }
  if(c.fired===2 && t>=.46){
    c.fired++
    play('saber')
  }
  if(e.info.overload && c.fired===3 && t>=.646){
    c.fired++
    solveSuit(e)
    const [x,y]=admiralPorts(e)[1]
    projectile(g,[x,y],e.face*326,-37,{slash:true})
  }
}

function cleave(g,e,c,t){
  const a=e.suit,hot=e.info.overload
  const run=ease(t,.03,.594)
  const fall=ease(t,.366,.612)
  const pull=ease(t,.76,hot?1.095:1.31)
  const follow=hot?ease(t,.842,1.12):0
  const rest=hot?ease(t,1.19,1.55):pull
  const air=4*run*(1-run)
  e.x=mix(c.x,c.stop,run)
  e.y=210-61*air
  a.ground=air
  a.frontLift=7*(1-run)+air*15
  a.hip=mix(.93-1.05*air+.77*fall-1.76*follow,0,rest)
  a.lean=mix(16+6*air-46*fall+42*follow,0,rest)
  a.draw=1-rest
  a.cut={x:mix(3-63*fall+52*follow,-38,rest),
    y:mix(-97+55*fall-55*follow,-44,rest),
    angle:mix(2.28+.26*air-2.74*fall+1.86*follow,-.2,rest)}
  a.live=t>.487 && t<.672 || hot && t>.875 && t<1.091
  if(t<.47)edgeMark(e,c,true)
  if(!c.fired && t>=.255){
    c.fired++
    play('chop')
  }
  if(c.fired===1 && t>=.604){
    c.fired++
    solveSuit(e)
    strike(g,e,true)
    g.burst(e.x+e.face*44,floor-4,13,'#ffc357',78)
    g.shake=5.5
  }
  if(hot && t>.79 && c.fired===2){
    c.fired++
    play('saber')
  }
  if(hot && t>.974 && c.fired===3){
    c.fired++
    solveSuit(e)
    const [x,y]=admiralPorts(e)[1]
    projectile(g,[x,y],e.face*304,-64,{slash:true})
  }
}

function counter(g,e,c,t){
  const a=e.suit,hot=e.info.overload
  const hold=hot?.46:.55
  e.cool=hold-t
  e.face=c.direction
  if(c.move==='riposte'){
    if(t<hold){
      windBlade(a,false,ease(t,0,hold))
      edgeMark(e,c,false)
    }else broadCut(g,e,c,t-hold)
    if(t>=hold+1.29)plan(e,g.time)
    return
  }
  a.target=c.mark
  a.guide=ease(t,0,.26)
  solveSuit(e)
  if(t<hold)e.tell=[[...admiralPorts(e)[0],...c.mark]]
  else if(c.fired<(hot?6:4) && t>=hold+.105*c.fired){
    fireGun(g,e)
    c.fired++
  }
  if(t>=hold+(hot?.72:.54))plan(e,g.time)
}

function answer(g,e,mark){
  const face=mark[0]<e.x?-1:1
  const gap=Math.abs(mark[0]-e.x)
  const close=gap<198 && mark[1]>floor-70 && stance(e,e.x,face,204)===e.x
  const step=clamp(gap-129,0,62)
  e.combat={move:close?'riposte':'burst',mark,direction:face,fired:0,
    toX:e.x,stop:stance(e,e.x+face*step,face,204)}
  e.suit.returns.clear()
  act(e,'counter',g.time)
}

// Store the actual swept blade in world space. A turn, teleport or pause
// in the stroke must never connect two unrelated contact segments.
function remember(e,t){
  const a=e.suit,trail=a.trail,j=a.joints
  while(trail.length && t-trail[0].t>.14)trail.shift()
  if(!a.live)return
  const edge=point(e,j.edge),last=trail.at(-1)
  if(last && (t-last.t>.025 || e.face!==last.face ||
    vec(last.edge[0]-edge[0],last.edge[1]-edge[1])>42))trail.length=0
  trail.push({t,face:e.face,edge,wrist:point(e,j.wrist)})
}

function zero(a){
  a.draw=a.plant=a.dash=a.guide=a.reach=a.roll=a.hip=a.lean=a.ground=0
  a.live=false
  a.cut=null
  a.frontLift=0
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
    const duration=hot?.64:.78
    const wind=ease(t,0,duration)
    e.cool=duration-t
    e.x=mix(c.x,c.toX,ease(t,0,duration*.85))
    e.face=aim
    a.hip=.42*wind
    a.lean=6*wind
    a.draw=ease(wind,0,.79)
    if(c.move==='salvo'){
      a.rail+=clamp(c.strikeX-a.rail,-495*dt,495*dt)
      if(t>.36)bombard(g,e,c,t,true)
    }else if(c.move==='cross')crossCut(g,e,c,t,true)
    else if(c.move==='lunge')e.lane=[c.toX,c.pass,43]
    else{
      const down=c.move==='chop'
      windBlade(a,down,wind)
      edgeMark(e,c,down)
    }
    if(t>=duration){
      e.round++
      act(e,'attack',now)
    }
  }else if(c.phase==='attack'){
    const end=c.move==='sweep'?1.29:c.move==='chop'?(hot?1.55:1.31):c.move==='salvo'?1.36:1.69
    if(c.move==='salvo')bombard(g,e,c,t,false)
    else if(c.move==='cross')crossCut(g,e,c,t,false)
    else if(c.move==='sweep')broadCut(g,e,c,t)
    else if(c.move==='chop')cleave(g,e,c,t)
    else rush(g,e,c,t,hero)
    if(t>=end)act(e,'settle',now)
  }else if(c.phase==='counter')counter(g,e,c,t)
  else if(c.phase==='settle'){
    const land=ease(t,0,.31)
    e.y=mix(c.y,210,land)
    e.x=mix(c.x,clamp(c.x-e.face*21,left(e,103),left(e,409)),land)
    a.hip=.47*land
    a.guard=land
    if(land===1)act(e,'recovery',now)
  }else if(c.phase==='recovery'){
    const recovery=e.info.recovery
    const open=pulse(t,0,.16,recovery-.19,recovery)
    a.hip=.38+open*.55
    a.lean=-8*open
    a.guard=open
    let r
    for(const last of a.returns.values()){
      if(now-last.at<.56 && last.hits>=(hot?3:4) && (!r || last.at>r.at))r=last
    }
    if(t>=(hot?.48:.59) && r){
      answer(g,e,[r.x,r.y])
    }else if(t>=.68 && e.firingSpot && now-e.firingSpot.since>=1.45){
      answer(g,e,[e.firingSpot.x,e.firingSpot.y-16])
    }else if(t>=recovery)plan(e,now)
  }
  if(c.phase!=='recovery' && c.phase!=='settle')a.guard=0
  const walk=Math.abs(e.x-prev)
  a.walk=clamp(walk/(dt*95),0,1)*(1-a.dash)*(1-a.ground)
  a.stride+=walk/38*Math.PI
  a.drag+=clamp(a.dash-a.drag,-dt*3,dt*6)
  solveSuit(e)
  remember(e,now)
}
