import { finisherTrack,sampleFinisher } from './duel-finisher.js'
import { throwTrack,sampleThrow } from './grapple.js'
import { signatureTrack,stepSignature } from './signature-moves.js'
import { pursuitTrack,stepPursuit,pursuitDamage } from './pursuit.js'
import { flurryForm,flurryHit,kickLift,retreat,flurryCooldown } from './flurry.js'

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const mix=(a,b,t)=>a+(b-a)*t
const scale=2.1

// Each row is a contact or a distinct weight transfer. Signed separation keeps
// both actors on one physical track when they cross or meet a corner.
// [frame, pose, gap, target displacement, attacker lift, target lift, damage, cue]
const specials={
  captain:[
    [0,'hook',70,0,0,0,6,'punch'],[9,'back',81,13,0,0],
    [17,'sweep',90,18,0,0,8,'boot'],[28,'raise',62,30,6,14],
    [36,'raise',68,37,15,8],[44,'knee',75,43,0,0,15,'deckSlam'],[61,'kneel',108,75,0,0]],
  instructor:[
    [0,'jab',51,0,0,0,4,'twin'],[6,'hook',56,8,0,0,4,'backhand'],
    [14,'smash',58,12,0,5,5,'scissor'],[20,'jump',18,16,78,3],
    [26,'plunge',-36,16,48,0],[30,'plunge',-55,13,19,0,6,'twin'],
    [37,'back',-69,7,0,0],[45,'smash',-65,2,0,0,10,'scissor'],[58,'crouch',-99,-24,0,0]],
  anchor:[
    [0,'grab',54,0,0,0,5,'hook'],[11,'grab',37,-10,0,7],
    [19,'hoist',21,-16,0,49,6,'punch'],[28,'jump',17,-9,36,76],
    [36,'jump',12,10,57,85],[44,'grab',28,37,24,20],
    [48,'slam',39,53,0,0,20,'deckSlam'],[68,'slam',69,83,0,0]],
  mist:[
    [0,'drive',65,0,0,0,6,'twin'],[8,'dash',28,9,8,8],[13,'jab',-45,10,2,4,5,'backhand'],
    [19,'back',-66,-6,0,3],[26,'rise',-50,-10,0,13,6,'scissor'],
    [36,'jump',-48,-23,55,22],[44,'plunge',-53,-25,26,7,11,'dao'],
    [54,'crouch',-82,-47,0,0],[62,'crouch',-89,-54,0,0]],
  pilot:[
    [0,'drive',54,0,0,0,6,'punch'],[9,'guard',64,16,0,0],
    [16,'smash',60,19,0,0,7,'punch'],[26,'grab',40,11,0,10],
    [33,'hoist',8,-13,0,60],[39,'hoist',-22,-39,0,59],
    [46,'slam',-54,-76,0,0,17,'deckSlam'],[65,'crouch',-91,-110,0,0]],
  helan:[
    [0,'drive',88,0,0,0,7,'cleave'],[11,'raise',97,17,0,0],
    [19,'rise',85,22,1,10,8,'dao'],[27,'raise',79,27,31,41],
    [37,'raise',86,33,54,27],[44,'plunge',86,37,22,12],
    [49,'slam',93,45,0,0,16,'deckSlam'],[66,'slam',119,69,0,0]]
}
const throws={
  anchor:[[0,'grab',49,0,0,0],[7,'grab',34,-8,0,8],[16,'hoist',32,-10,0,51],[24,'slam',52,19,0,0,21,'boot'],[38,'slam',81,48,0,0]],
  sky:[[0,'hoist',43,0,0,50],[7,'hoist',28,-8,0,66],[17,'slam',44,20,0,0,19,'deckSlam'],[34,'slam',80,56,0,0]],
  pilot:[[0,'grab',49,0,0,0],[6,'grab',31,-9,0,9],[13,'hoist',2,-28,0,63],
    [19,'hoist',-25,-57,0,45],[25,'slam',-51,-82,0,0,17,'boot'],[42,'crouch',-82,-113,0,0]]
}

export function bind(g,p,t,m,type,guard=false){
  const dx=p.face
  const pair=g.pairing={p,t,m,type,dx,guard,frame:0,fromY:p.y,ty:t.y,
    index:0,origin:t.x,count:0,spent:0}
  for(const f of [p,t]){
    f.guard=f.low=false
    f.move=f.buffer=f.launch=null
    f.walk=f.velocity=f.vy=f.down=f.stun=f.block=f.safe=f.braced=f.crack=0
  }
  t.face=-dx
  g.shots.length=0
  if(type==='finisher')pair.track=finisherTrack(p,t)
  if(type==='special')pair.path=specials[p.skin]
  if(type==='throw')pair.path=throws[m.level==='sky'?'sky':p.skin]
  if(type==='toss')pair.track=throwTrack(p.skin==='lin',dx,p.x,t.x,58,454,scale)
  if(type==='signature'){
    const path=signatureTrack(p.skin==='lin',dx,p.x,t.x,63,449,scale,p.y,t.hp,28,false)
    pair.track=path
    pair.frame=path.frame=9
  }
  if(type==='flurry'){
    const form=flurryForm(m.button,p.skin==='lin')
    const gap=form.gap*scale
    const x=clamp(t.x-dx*gap,57,455)
    const travel=Math.max(0,Math.min(175,(dx>0?455-x:x-57)-gap))
    pair.track={dx,form,frame:9,age:0,count:0,release:false,guarded:guard,x,travel,gap}
    pair.frame=9
    t.guard=guard
  }
  g.emit('bind',p,m,0,t)
  if(type!=='pursuit')sample(g,pair,0)
}

export function chase(g,p,t,m,button,automatic){
  const s=pursuitTrack(t,p.face,button,automatic,p.skin==='lin',false,p.x,52,460,scale,3)
  bind(g,p,t,m,'pursuit')
  g.pairing.track=s
  g.sound('jump')
}

function release(g,s,down,lag){
  const {p,t}=s
  p.y=t.y=0
  p.stun=lag
  if(s.guard)t.block=3
  else g.fall(t,down)
  g.pairing=null
  g.space()
}

// Limit the shared track once. Independent clamping would collapse two
// torsos into each other at the edge and reverse the direction of a throw.
function pathPose(g,s){
  const {p,t,m,path,dx,frame}=s
  if(frame>=path.at(-1)[0]){release(g,s,20,5);return}
  if(frame>=path[s.index+1][0])s.index++
  const a=path[s.index],b=path[s.index+1]
  const u=(frame-a[0])/(b[0]-a[0])
  const gap=mix(a[2],b[2],u)*dx
  t.x=clamp(s.origin+dx*mix(a[3],b[3],u),48+Math.max(0,gap),464+Math.min(0,gap))
  p.x=t.x-gap
  t.y=mix(a[5],b[5],u)+(s.ty-path[0][5])*Math.max(0,1-frame/8)
  p.y=mix(a[4],b[4],u)+s.fromY*Math.max(0,1-frame/7)
  p.face=gap<0?-1:1
  t.face=-p.face
  s.pose=a[1]
  s.turn=s.type==='throw'||s.pose==='hoist'||p.skin==='pilot'&&frame>27
    ?dx*(Math.min(1,t.y/52)*-1.33):0
  if(frame===a[0]&&a[6]){
    s.count++
    const damage=s.type==='throw'?m.damage:a[6]
    g.blow(p,t,m,damage,a[7],damage>12?8:4)
  }
}
function six(g,s){
  const {p,t,dx,guard,track:r,frame}=s
  r.frame=frame
  r.age+=.5
  const shift=r.travel*retreat(frame,r.form.beats)
  p.x=r.x+dx*shift
  t.x=p.x+dx*r.gap
  p.y=(kickLift(frame)+3)*scale
  if(frame===r.form.beats[r.count]){
    const i=r.count++
    r.age=0
    r.release=r.count===6
    g.blow(p,t,s.m,(guard?[1,1,1,1,1,2]:[3,3,4,4,4,6])[i],
      flurryHit(r.form.button,r.count,r.release),r.release?6:1.5,guard)
  }
  if(!r.release)return
  const u=(frame-53)/17
  p.y=p.y*(1-u*u)+6*Math.sin(u*Math.PI)
  t.x=clamp(t.x+dx*(guard?14:48)*u,48,464)
  if(u>=1){
    p.flurry=flurryCooldown*60
    release(g,s,20,guard?10:5)
  }
}

function sample(g,s,dt){
  const {p,t,m,track:r,frame}=s
  if(s.type==='finisher'){
    r.frame=frame
    if(frame>=r.keys.at(-1).at){release(g,s,23,5);return}
    const h=sampleFinisher(r,p,t)
    if(p.x===t.x){p.face=s.dx;t.face=-p.face}
    if(h)g.blow(p,t,m,h.damage,h.damage>=7?'boot':p.skin==='lin'?'kick':h.damage>=5?'punch':'hook',h.stop)
  }else if(s.type==='flurry')six(g,s)
  else if(s.type==='pursuit'){
    const contact=stepPursuit(r,dt)
    p.x=r.x;p.y=r.lift
    t.x=r.ex;t.y=r.enemyLift
    if(contact)g.blow(p,t,m,pursuitDamage(r,true),r.sequence?flurryHit(r.last,r.count,!!r.release):r.last==='k'?'kick':'punch',r.release?5:2)
    if(r.done){
      if(r.sequence&&r.count)p.flurry=flurryCooldown*60
      release(g,s,16,5)
    }
  }else if(s.type==='signature'){
    const hit=stepSignature(r,dt,t.hp)
    p.x=r.px;p.y=r.lift;t.x=r.ex;t.y=r.enemyLift
    p.face=r.lin&&frame>=20?-s.dx:s.dx
    t.face=-p.face
    if(hit){
      const spent=hit.last?28:Math.round(r.weight*28/40)
      g.blow(p,t,m,spent-s.spent,hit.first?'kick':r.lin?'boot':hit.last?'punch':'fist',hit.pause)
      s.spent=spent
    }
    if(frame>=r.end)release(g,s,18,5)
  }else if(s.type==='toss'){
    const done=sampleThrow(r,frame)
    p.x=r.px;t.x=r.ex
    t.y=Math.max(0,r.height-38)
    if(r.whoosh)g.sound('swing')
    if(frame===r.release){p.face=-r.dx;t.face=r.dx;g.sound('rush')}
    if(frame===r.impact)g.blow(p,t,m,m.damage,'boot',7)
    if(done)release(g,s,17,5)
  }else pathPose(g,s)
}

export function stepPair(g,buttons){
  const s=g.pairing
  if(s.type==='pursuit'){
    const r=s.track
    if(!r.sequence&&!r.release&&!r.queued&&r.count<r.limit &&
      (r.at!==null ? r.at-r.frame<=4 && r.count+1<r.limit : r.age<=10)){
      if(buttons&16)r.queued='j'
      else if(buttons&32)r.queued='k'
    }
  }
  s.frame+=.5
  sample(g,s,.5)
}
