import { fighterFrame,prepareAtlas,readArt } from './solo-art.js'
import { prepareRunners } from './footwork.js'
import { officerPose } from './officer-art.js'
import { ringPose,ringFrame,chainHero } from './duel-art.js'
import { opponentPose } from './ring-craft.js'
import { prepareSix,drawSix,drawPursuit,drawSignature,drawThrow,fallen,kneeLift,
  liftPose,turnPose,spins,mountedPose,vaultFrames,mountFrames,reverseFrames,swallowPoses } from './martial-art.js'
import { solveSuit } from './admiral.js'
import { fitArmor,armored } from './admiral-art.js'
import { glow,line,rect } from './render.js'

const floor=248,scale=2.1
const unit=x=>Math.min(1,Math.max(0,x))
const ease=t=>{const x=unit(t);return x*x*(3-2*x)}
const mix=(a,b,x)=>a+(b-a)*x
const officer=id=>id==='captain'||id==='instructor'
const common='p4-act p4-form aerial-strikes'
// A rival can be knocked down with neither campaign hero in the ring.
const rivals='versus-rivals toss-rivals'
const sheets={
  lu:common+' lu jab-lu backfist-lu tech-lu combos-lu wheel-lu flurry-lu chain-lu toss-lu torrent-kick torrent-lu torrent-cross torrent-rivals',
  lin:common+' lin lin-counters tech-lin combos-lin wheel-lin flurry-lin chain-lin toss-lin spin-lin spin-rivals swallow-vault swallow-strike swallow-rivals',
  captain:'pier-captain officer-steps officer-falls versus-officers',
  instructor:'ice-instructor instructor-recoil officer-steps officer-falls versus-officers',
  anchor:'p4-anchor anchor-press '+rivals,
  mist:'p4-mist mist-current '+rivals,
  pilot:'p4-pilot skipper-palm '+rivals,
  staff:'p4-staff skipper-signal '+rivals
}
let suit
async function armor(){
  if(suit)return
  const [limbs,mantle,arsenal]=await Promise.all(['admiral-limbs','admiral-mantle','admiral-arsenal'].map(readArt))
  const art={limbs,mantle,arsenal}
  fitArmor(art)
  suit=art.suit
}
export async function prepareFighters(ids){
  const atlas=new Set(),pending=[]
  let runners=false
  for(const id of new Set(ids)){
    if(id==='helan'){pending.push(armor());continue}
    for(const s of sheets[id].split(' '))atlas.add(s)
    if(id==='lu'||id==='lin'){runners=true;pending.push(prepareSix(id))}
  }
  if(runners)pending.push(prepareRunners())
  await Promise.all([...pending,...[...atlas].map(prepareAtlas)])
}

// Draw only full silhouettes. Heights are world units; pivot is measured
// from the cropped sprite's left edge, close to its supporting hip.
const recruits=[
  [89,.55],[94,.32],[67,.31],[75,.45],[99,.40],[89,.36],[68,.32],[99,.46],
  [76,.57],[91,.39],[58,.37],[74,.45],[99,.48],[83,.45],[58,.37],[70,.48]
]
const veterans=[
  [105,.34],[76,.33],[106,.43],[94,.47],
  [91,.43],[64,.38],[98,.47],[76,.52],
  [96,.42],[66,.34],[94,.45],[90,.45],
  [95,.49],[66,.36],[96,.42],[78,.43]
]
const rows={anchor:0,mist:4,pilot:8,staff:12}
const repertoire={
  anchor:{jab:'steel',hook:'cross',smash:'anchor',drive:'shoulder',back:'grab',knee:'slide',recoil:'anchor',super:'grab'},
  mist:{jab:'edge',hook:'slash',smash:'cut',drive:'pierce',back:'mist',recoil:'pierce',knee:'dive',super:'pierce'},
  pilot:{jab:'old',hook:'palm',smash:'mountain',drive:'shoulder',back:'toss',knee:'mountain',recoil:'toss',super:'shoulder'},
  staff:{jab:'dot',hook:'echo',smash:'columns',drive:'dash',back:'columns',knee:'staff',recoil:'dash',super:'columns'}
}
function extra(c,group,i,hit){
  const [h,x]=(group==='officers'?recruits:veterans)[i]
  fighterFrame(c,'versus-'+group+i,0,0,h,x,hit)
}
function guardPose(c,f,choice,flash){
  c.save()
  c.scale(2.06,2.06)
  officerPose(c,{kind:f.skin},choice,0,0,1,flash)
  c.restore()
}
function officerFrame(c,f,action,hit,gap){
  const lin=f.skin==='instructor',id=lin?8:0
  const m=f.move
  const art=i=>extra(c,'officers',id+i,hit)
  const frame=i=>guardPose(c,f,i,hit)
  if(action==='down')return frame(11)
  if(action==='hurt')return frame(8)
  if(action==='jump')return art(0)
  if(action==='guard')return frame(f.low?3:2)
  if(action==='crouch'||action==='kneel')return frame(3)
  if(action==='walk')return frame([0,1,0,16][Math.floor(f.stride*4)%4])
  if(action==='idle')return frame(0)
  if(action==='step'||action==='withdraw')return frame(16)
  if(action==='raise')return frame(6)
  if(m){
    const t=m.age
    if(t>m.end+5)return frame(t>m.duration-7?0:19)
    if(t<m.start-.5){
      if(action==='kick'||action==='heel'||action==='air')return frame(f.y?1:2)
      if(action==='plunge')return art(0)
      if(m.level==='low')return frame(3)
      return frame(t<m.start*.54?4:action==='knee'||action==='super'?6:17)
    }
  }
  if(action==='kick'||action==='heel')return art(1)
  if(action==='sweep')return art(lin?2:6)
  if(action==='delayed')return art(6)
  if(action==='air')return art(3)
  if(action==='rise'||action==='recoil')return art(4)
  if(action==='jab')return lin?frame(5):art(7)
  if(action==='drive'||action==='smash'||action==='back'){
    if(!lin&&gap<66)return art(7)
    if(!lin&&action==='smash')return frame(7)
    return art(5)
  }
  if(action==='knee')return lin?art(1):frame(7)
  if(action==='plunge')return lin?art(7):frame(7)
  return frame(lin?7:5)
}

function rivalFrame(c,f,action,hit){
  const id=f.skin,base=rows[id],m=f.move
  const pose=(i,stride=null)=>ringPose(c,id,i,0,0,1,hit,0,stride)
  const art=i=>extra(c,'rivals',base+i,hit)
  if(action==='idle')return pose(0)
  if(action==='walk')return pose(0,f.stride)
  if(action==='hurt')return pose(10)
  if(action==='down')return pose(11)
  if(action==='guard')return pose(f.low?4:5)
  if(action==='crouch')return pose(4)
  if(action==='jump'||action==='plunge'&&!m)return art(3)
  if(action==='step'||action==='dash')return pose(1)
  if(action==='grab')return ringPose(c,id==='anchor'?'anchor-press':'skipper-palm',4,0,0,1)
  if(action==='hoist')return art(2)
  if(action==='slam')return ringPose(c,id==='anchor'?'anchor-press':'skipper-palm',7,0,0,1)
  if(!['jab','hook','smash','drive','back','recoil','knee','super'].includes(action)){
    if(m && m.age<m.start-.5)return pose(f.y?7:action==='rise'||action==='sweep'?4:1)
    if(m && m.age>m.end+4)return pose(f.y?7:0)
    if(action==='air')return pose(7)
    if(action==='plunge')return art(3)
    if(action==='sweep')return art(1)
    if(action==='rise')return art(2)
    return art(0)
  }
  if(action==='drive'&&id==='anchor'){
    if(m && m.age>m.end+5)return pose(0)
    return ringPose(c,'anchor-press',m&&m.age<m.start?0:1,0,0,1,hit)
  }
  if(m && m.level==='signal'){
    const until=m.times.find(v=>v>=m.age)
    const index=m.times.some(a=>m.age>=a&&m.age<a+8)?7:until?6:0
    return ringPose(c,'skipper-signal',index,0,0,1,hit)
  }
  if(m && m.age>m.end+8)return pose(m.age<m.duration-5?1:0)
  const name=repertoire[id][action]
  const key=opponentPose(id,m?{...m,name}:{age:10,start:9,end:14,name})
  if(key)ringPose(c,key[0],key[1],0,0,1,hit)
  else pose(0)
}
function heroFrame(c,f,action,hit){
  const off=f.skin==='lin'?4:0
  if(action==='down')return ringPose(c,'act',off+2,0,0,1,hit)
  if(action==='hurt')return ringPose(c,'act',off+1,0,0,1,hit)
  if(action==='jump')return ringPose(c,'form',off+1,0,0,1)
  if(action==='idle'||action==='walk'||action==='guard'||action==='crouch'){
    const still=action!=='walk'&&action!=='crouch'&&!f.low
    const offset=still?(f.skin==='lin'?4:1.9):0
    if(action==='crouch'||f.low)return ringPose(c,'form',off,0,0,1,hit)
    return ringPose(c,f.skin,action==='guard'?7:0,0,offset,1,hit,0,action==='walk'?f.stride:null)
  }
  const m=f.move
  if(m.pair&&m.name!=='super')return ringPose(c,f.skin,m.age<m.start*.6?7:m.name==='signature'?4:1,0,0,1)
  const [skin,index]=ringFrame(f,{age:20})
  const y=m.name==='knee'?-2.15*kneeLift(m.age,m.start,m.end):0
  ringPose(c,skin,index,0,y,1,hit)
}

function powerSuit(c,f,action,flash,time,reduced,gap){
  const m=f.move,standing=action==='idle'||action==='walk'
  const ready=f.hot||f.heat>=60
  const wind=m?ease(m.age/m.start):1
  const active=m?ease((m.age/m.start-.48)*1.92)*(1-ease((m.age-m.end)/11)):1
  const reset=m?1-ease((m.age-m.end)/(m.duration-m.end)):1
  const a={hip:0,lean:0,dash:0,walk:action==='walk'?1:0,draw:0,reach:0,roll:0,guide:0,drag:0,
    kick:0,frontLift:0,guard:0,plant:0,live:false,stride:f.stride*Math.PI*2}
  if(standing){a.hip=reduced ? .18 : .18+.13*Math.sin(time*4)}
  if(action==='guard'||action==='crouch'){
    a.hip=f.low?2.8:.72
    a.lean=f.low?-17:-9
    a.cut={x:-41,y:-37,angle:1.14}
  }else if(action==='down'||action==='hurt'){
    a.lean=action==='down'?8:19
    a.hip=action==='down'?2.4:.7
    a.roll=-.8
  }else if(action==='jump'||action==='step'){
    a.dash=.78;a.lean=-18;a.frontLift=action==='jump'?17:1
    a.hip=1;a.drag=.83
    a.cut={x:-14,y:-57,angle:2.63}
  }else if(action==='kick'||action==='heel'){
    a.lean=18*active;a.hip=.58*active
    a.cut={x:-33,y:-82,angle:1.42}
  }else if(action==='vent'||action==='recoil'){
    a.hip=1.73;a.lean=-17;a.roll=-.56
  }else if(action==='jab'||action==='back'||action==='knee'){
    a.guide=active
    a.target=[-400,187]
    a.lean=(action==='knee'?-23:-9)*active
    a.hip=.5
    a.cut={x:-34,y:-42,angle:1.31}
    if(action==='knee'){a.drag=active;a.dash=active;a.frontLift=15*active}
    if(m&&m.fired)a.kick=unit(1-(m.age-m.start-(m.fired-1)*7)/7)
  }else if(!standing&&action!=='air'){
    const sweep=action==='sweep',rise=action==='rise'
    const overhead=action==='plunge'||action==='slam'||action==='raise'
    const u=m?ease((m.age-m.start+6)/7):action==='raise'?0:1
    a.lean=mix(16,-24,u)*reset
    a.frontLift=wind*12*(1-u)
    a.hip=(sweep?2.5:overhead?1.46:.92)*reset
    a.draw=reset
    a.dash=m&&m.advance ? .78*active : 0
    a.drag=active
    a.live=!!(!m||m.age>=m.start-3&&m.age<m.end)
    const x=mix(overhead?-6:-21,-57,u)
    const y=mix(overhead?-100:rise?-27:-73,sweep?-18:rise?-88:-43,u)
    const theta=mix(overhead?2.29:rise?-.3:1.63,overhead?-.62:sweep?-.12:rise ? .8 : -.14,u)
    a.cut={x:mix(-33,x,reset),y:mix(-44,y,reset),angle:mix(-.18,theta,reset)}
  }
  const e={x:0,y:210,face:-1,suit:a,info:{overload:false}}
  if(standing){
    const guard=ease((149-gap)/52)
    a.cut={x:mix(-34,-30,guard),y:mix(-45,-51,guard),angle:mix(-.18,1.37,guard)}
  }
  solveSuit(e,79)
  // Keep the weight over the sole. The campaign rush uses a much
  // wider stride, which would bury a trailing boot in this lower stance.
  for(const foot of a.joints.legs){
    const limit=foot.y<0?15:5
    foot.knee[0]=Math.min(foot.x+limit,Math.max(foot.x-limit,foot.knee[0]))
  }
  if(action==='jab'){
    a.joints.butt[0]-=19*active
    a.joints.bore[0]-=19*active
    a.joints.nearElbow[0]-=9*active
  }
  if(action==='kick'||action==='heel'||action==='air'){
    const leg=a.joints.legs[0]
    leg.x=mix(leg.x,-70,active)
    leg.y=mix(leg.y,action==='air'?-26:-46,active)
    leg.knee=[mix(leg.knee[0],-38,active),mix(leg.knee[1],-56,active)]
  }
  c.save()
  c.scale(-.93,.93)
  const hot=f.heat/100
  if(ready)glow(c,'#ff3924',0,-63,73,59,.12+hot*.26)
  armored(c,suit,a,time,false,flash,false,reduced)
  const [cx,cy]=a.joints.upper
  const vent=action==='vent'||action==='recoil'
  const tint=vent?'#8dfcff':ready?'#ff2c14':'#ffaf38'
  glow(c,tint,cx,cy,16+16*hot,16+16*hot,vent ? .95 : .17+hot*.77)
  if(ready||vent){
    const [x,y]=a.joints.near
    for(const sign of [-1,1]){
      c.save()
      c.translate(x+sign*(vent?10:7),y-6)
      c.rotate(sign*(vent ? .84 : .37))
      line(c,'#210e35',7,0,4,0,-10)
      line(c,tint,2,0,2,0,-8)
      if(!reduced&&vent)for(let i=0;i<5;i++){
        const u=(time*2+i*.2)%1
        glow(c,'#c9efff',sign*8*u,-9-21*u,5+9*u,7+12*u,.74*(1-u))
      }
      c.restore()
    }
  }
  c.restore()
}

function role(f){
  if(f.down||!f.hp)return f.y?'hurt':'down'
  if(f.launch||f.stun&&(f.hit||f.chain)||f.crack)return 'hurt'
  if(f.cooling)return 'vent'
  if(f.move)return f.move.name
  if(f.y)return 'jump'
  if(f.guard||f.block)return 'guard'
  if(f.low)return 'crouch'
  if(f.walk)return 'walk'
  return 'idle'
}

function body(c,f,time,reduced,gap,pose,turn=0){
  const action=pose||role(f)
  const hurt=action==='hurt',knock=action==='down'
  const flash=f.hit>2,recoil=hurt?unit(f.hit/5):0
  c.save()
  c.translate(f.x,floor-f.y)
  c.scale(f.face,1)
  if(!reduced&&action==='idle'&&f.skin!=='helan')
    c.translate(0,-.61*(1+Math.sin(time*4.3+f.i)))
  if(turn||f.launch||hurt){
    c.translate(0,-41)
    c.rotate(turn || (f.launch?f.launch.frame:0)*.021-.12-recoil*.12)
    c.translate(0,41)
  }
  if(f.skin==='helan'){
    if(knock){
      c.translate(-7,-8)
      c.rotate(-1.37)
      c.translate(45,19)
    }
    powerSuit(c,f,action,flash,time,reduced,gap)
  }else if(officer(f.skin))officerFrame(c,f,action,flash,gap)
  else if(f.hero)heroFrame(c,f,action,flash)
  else if(knock)fallen(c,f.skin,3,0,-17,-1,0,scale,false)
  else rivalFrame(c,f,action,flash)
  c.restore()
}

// Tint the second costume as one silhouette. Applying a filter to every
// armour joint changes the skin and multiplies the number of canvas passes.
let uniform
function paint(c,f,other,draw){
  if(!f.i||f.skin!==other.skin)return draw(c)
  const size=352,height=260,res=2.5
  if(!uniform){
    const canvas=document.createElement('canvas')
    canvas.width=size*res
    canvas.height=height*res
    uniform=canvas.getContext('2d')
    uniform.imageSmoothingQuality='high'
  }
  const u=uniform,x=f.x-size/2,y=floor-f.y-192
  u.save()
  u.setTransform(res,0,0,res,-x*res,-y*res)
  u.clearRect(x,y,size,height)
  draw(u)
  const lower=floor-f.y
  const grade=u.createLinearGradient(0,lower-110,0,lower)
  grade.addColorStop(0,'#b8ebff16')
  grade.addColorStop(.30,'#adddff0c')
  grade.addColorStop(.60,'#258bfa43')
  grade.addColorStop(.90,'#2ba5ff67')
  grade.addColorStop(1,'#45efff52')
  u.globalCompositeOperation='source-atop'
  u.fillStyle=grade
  u.fillRect(x,y,size,height)
  u.restore()
  c.save()
  c.shadowColor='#39e5ff'
  c.shadowBlur=3.5
  c.drawImage(u.canvas,x,y,size,height)
  c.restore()
}

function victim(c,f,time,reduced,angle=0,landed=false){
  if(!f.hero&&f.skin!=='helan'&&landed){
    fallen(c,f.skin,3,f.x,floor-f.y-17,-f.face,0,scale,f.hit>2)
    return
  }
  body(c,f,time,reduced,0,landed?'down':'hurt',angle)
}

function throwActors(c,s,time,reduced){
  const {p,t,track:r}=s
  if(!t.hero&&t.skin!=='helan'&&(!r.lin||['mist','staff','instructor'].includes(t.skin))){
    drawThrow(c,r,t.skin,floor,p.color,t.hit>2,reduced)
    return
  }
  const twirl=r.lin && r.frame<=r.release && r.pose===1
  const lift=unit((r.frame-4)/13)
  const angle=twirl?Math.cos(r.turns*Math.PI*2)*1.2:r.angle-1.45*lift
  const front=r.frame>=r.release||twirl&&r.view<6
  if(!front)paint(c,t,p,ink=>victim(ink,t,time,reduced,angle,r.victim===3))
  paint(c,p,t,c=>{
    c.save()
    c.translate(p.x,floor)
    c.scale(r.dx*scale,scale)
    if(twirl)fighterFrame(c,'spin-lin'+r.view,0,0,42,spins[r.view][0])
    else{
      const [h,anchor]=(r.lin?turnPose:liftPose)[r.pose]
      fighterFrame(c,(r.lin?'toss-lin':'toss-lu')+r.pose,0,0,h,anchor)
    }
    c.restore()
  })
  if(front)paint(c,t,p,ink=>victim(ink,t,time,reduced,angle,r.victim===3))
}

// The story sheets paint only the three original opponents. A mirror,
// a different uniform or a suit must keep the selected victim's identity.
function signature(c,s,time,reduced){
  const {p,t,track:r}=s
  const {frame:f,pose:i,count,dx,lin}=r
  const native=lin?['mist','staff','instructor']:['anchor','pilot','captain']
  if(native.includes(t.skin)){
    drawSignature(c,r,t.skin,floor,()=>body(c,t,time,reduced,52,'idle'),null,reduced)
    return
  }
  const prone=lin?f>=75:f>=22
  paint(c,t,p,ink=>victim(ink,t,time,reduced,lin&&f>=49?1.32:0,prone))
  paint(c,p,t,c=>{
    c.save()
    c.translate(p.x,floor-p.y)
    c.scale(dx*scale,scale)
    if(lin){
      const [h,pivot]=swallowPoses[i]
      fighterFrame(c,i<8?'swallow-vault'+i:'swallow-strike'+(i-8),0,i===14?3:0,h,pivot)
    }else if(f>=25&&f<81){
      const [near,pose]=mountedPose(f,count,f-r.beats[count-1])
      const [h,pivot]=(near?reverseFrames:mountFrames)[pose]
      fighterFrame(c,(near?'torrent-cross':'torrent-lu')+pose,0,-6,h,pivot)
    }else{
      const pose=f<13?2:f<17?3:f<22?4:f<25?5:f<85?6:f<92?7:0
      const [h,pivot]=vaultFrames[pose]
      fighterFrame(c,'torrent-kick'+pose,0,0,h,pivot)
    }
    c.restore()
  })
}

function pair(c,s,time,reduced){
  const {p,t,track:r,type}=s
  if(type==='signature')return signature(c,s,time,reduced)
  if(type==='toss')return throwActors(c,s,time,reduced)
  if(type==='flurry'){
    paint(c,t,p,ink=>body(ink,t,time,reduced,59,s.guard?'guard':t.hit?'hurt':'walk'))
    paint(c,p,t,ink=>drawSix(ink,r,p.skin,p.color,p.x,floor-p.y,scale,reduced))
  }else if(type==='pursuit'){
    paint(c,t,p,ink=>victim(ink,t,time,reduced,-.42,r.release&&t.y<7))
    paint(c,p,t,ink=>drawPursuit(ink,r,p.skin,p.color,p.x,floor-p.y,scale,reduced))
  }else if(type==='finisher'){
    const key=r.keys[r.index]
    paint(c,t,p,ink=>victim(ink,t,time,reduced,key.reaction===2?-.75:0,key.reaction===3))
    paint(c,p,t,ink=>chainHero(ink,p.skin,key.pose,p.x,floor-p.y,p.face))
  }else{
    const landing=s.frame>=s.path.at(-2)[0]
    paint(c,t,p,ink=>victim(ink,t,time,reduced,s.turn,landing&&s.pose==='slam'))
    paint(c,p,t,ink=>body(ink,p,time,reduced,Math.abs(p.x-t.x),s.pose))
  }
}

export function drawActors(c,g,time,reduced){
  if(g.pairing)return pair(c,g.pairing,time,reduced)
  const [a,b]=g.fighters
  const back=b.move&&!a.move?0:1
  for(let j=0;j<2;j++){
    const f=g.fighters[j^back],m=f.move
    c.save()
    if(f.skin==='mist'&&m&&m.phase&&m.age<26){
      if(m.age>4){
        c.save()
        c.globalAlpha=reduced ? .34 : .42*(1-unit((m.age-6)/19))
        ringPose(c,'mist-current',1,m.from+m.dir*16,floor,m.dir)
        c.restore()
      }
      if(m.age>5&&m.age<21)c.globalAlpha=reduced ? .29 : .12
    }
    if(f.safe>0)c.globalAlpha*=reduced ? .84 : .76+.13*Math.cos(time*28)
    paint(c,f,f.i?a:b,ink=>body(ink,f,time,reduced,Math.abs(a.x-b.x)))
    c.restore()
  }
}
