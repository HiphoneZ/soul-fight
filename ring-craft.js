import { line, rect, glow } from './render.js'
import { fighterFrame } from './solo-art.js'

const guard=[[94,.48],[88,.4],[100,.48],[98,.43],[91,.39],[96,.53],[112,.5],[82,.51]]
export const ringFrames={
  'anchor-press':guard,'anchor-open':guard,
  'mist-current':[[57,.47],[85,.45],[86,.56],[61,.42],[68,.52],[81,.47],[58,.51],[94,.57]],
  'skipper-palm':[[92,.48],[87,.47],[94,.43],[88,.48],[87,.45],[95,.52],[78,.51],[78,.48]],
  'skipper-signal':[[93,.49],[86,.38],[99,.49],[84,.36],[68,.47],[63,.37],[113,.5],[67,.54]],
  breakfall:[[71,.55],[53,.52],[83,.5],[40,.5],[71,.54],[57,.52],[80,.5],[39,.5]]
}

const cap=t=>Math.min(1,Math.max(0,t))
const ease=t=>{const k=cap(t);return k*k*(3-2*k)}
const turn=t=>Math.PI*t*2
const sea='#65ffdb',ice='#75ddff',ember='#ff823e'
const depth=248
const fist=e=>e.half?'anchor-open':'anchor-press'

// A silhouette change marks the attack frame. The recovery stays visible
// long enough for a player to see the hand / boot return to guard.
export function opponentPose(skin,m){
  const {name,age,start,end}=m
  const rest=age-end,lead=start-age
  if(rest>10)return null
  if(skin==='anchor' || skin==='shen'){
    const punch=skin==='anchor'?'anchor-press':'anchor-open'
    if(name==='anchor')return [punch,lead>15?2:lead>0?0:rest<2?1:2]
    if(name==='reverse')return [punch,lead>0?2:rest<4?3:5]
    if(name==='grab')return [punch,lead>8?5:rest<3?4:7]
    if(name==='steel')return lead>0?[punch,2]:[skin,2]
    if(name==='cross')return [punch,lead>0?5:rest<4?1:2]
    if(name==='slide')return lead>0?[skin,4]:rest<1?[skin,6]:[punch,0]
  }
  if(skin==='mist'){
    const knife='mist-current'
    if(name==='edge')return lead>0?[skin,0]:[knife,1]
    if(name==='slash')return lead>0?[knife,2]:[skin,3]
    if(name==='cut')return [knife,lead>0?0:rest<4?3:6]
    if(name==='pierce')return lead>0?[knife,0]:rest<3?[skin,9]:[knife,2]
    if(name==='dive')return [knife,lead>4?4:rest<0?5:6]
    if(name==='mist')return lead>0?[knife,7]:rest<4?[skin,3]:[knife,2]
  }
  if(skin==='pilot'){
    const palm='skipper-palm'
    if(name==='shoulder')return [palm,lead>0 || rest>4?0:1]
    if(name==='old')return lead>0?[palm,0]:[skin,2]
    if(name==='palm')return [palm,lead>0?0:rest<4?2:0]
    if(name==='mountain')return [palm,lead>0?0:rest<4?3:7]
    if(name==='toss')return [palm,lead>9?0:rest<3?4:6]
  }
  if(skin==='staff'){
    const cane='skipper-signal'
    if(name==='dot')return lead>0?[cane,0]:[skin,2]
    if(name==='echo')return [cane,lead>0?0:1]
    if(name==='dash')return [cane,lead>10?0:lead>0?2:rest<5?3:4]
    if(name==='staff' || name==='prism')return [cane,lead>0?4:rest<5?5:4]
    if(name==='columns') {
      const strike=age<36?26:age<60?45:74
      return [cane,age<strike-13?2:age<strike?6:7]
    }
  }
  return null
}

function ring(c,x,y,rx,ry,color,width){
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

// Mist travels along the actual route, including when the back wall forces
// a same-side return. The decoy never carries a glint on the ground.
export function crossingMist(c,f,low) {
  const m=f.move
  const u=cap(m.age/m.blink),tint=f.skin==='mist'?ice:sea
  const x=m.from+(m.to-m.from)*u
  const side=Math.sign(m.to-m.from)
  const exit=1-cap((m.age-m.blink)/9)
  if(!exit)return
  c.save()
  c.globalAlpha=exit
  if(f.half && f.skin==='mist' && u<.72 && !low) {
    c.save()
    c.globalAlpha=.5*(1-ease((u-.32)/.4))
    c.translate(m.from+side*31*ease(u*2),depth)
    c.scale(side,1)
    fighterFrame(c,'mist-current1',0,0,84,.45)
    c.restore()
  }
  const d=x-m.from
  for(let i=0;i<(low?1:6);i++){
    const k=cap(u*1.8-.05*i)
    const tail=x-d*(.42+.08*i)
    const h=depth-2-i*1.3
    c.beginPath()
    c.moveTo(tail,h)
    c.quadraticCurveTo((tail+x)*.5,h-k*(low?0:8+7*Math.sin(turn(u)+i)),x,depth-3)
    c.strokeStyle=i?tint+'62':tint
    c.lineWidth=i?1.6:1
    c.stroke()
  }
  glow(c,tint,x,depth-4,19,9,.75)
  if(u>.6)ring(c,m.to,depth-2,14*(1.9-u),3,tint,1.1)
  c.restore()
}

// Keep a missed sweep at the same height as a successful one. Short arcs
// behind the tip describe motion without painting another hit box.
export function contactArt(c,f,low){
  const m=f.move
  if(!m)return
  const {age,start,end,name}=m
  if(m.blink)crossingMist(c,f,low)
  const after=age-end,before=start-age
  if(after>7 || before>14)return
  c.save()
  c.translate(f.x,depth-f.y)
  c.scale(f.face,1)
  if(m.travel && before<=0 && !low){
    const color=name==='slide'?'#d6f6ff':name==='pierce'?ice:sea
    const k=ease((age-start)/4)*(1-ease(after/7))
    c.globalAlpha=k
    for(let i=0;i<12;i++){
      const u=(age/15+i/12)%1,x=-13-u*80
      const h=4*u*(1-u)*(4+i%4*3)
      line(c,i%2?color:color+'9e',1.1,x,-h,x+4,-h+1)
    }
    ring(c,-25,0,44,3,color+'77',.8)
    c.globalAlpha=1
  }
  if(name==='anchor' || name==='reverse'){
    const rev=name==='reverse'
    const u=ease((age-start+10)/10)
    const x=before>0?(rev?23:-31):rev?49:64
    const y=before>0?(rev?-55:-78):rev?-81:-54
    glow(c,ember,x,y,18,17,(1-ease((after+2)/6))*(.35+.52*u))
    if(!low && before<=0 && after<3){
      const t=cap((age-start)/(end-start+3))
      c.globalAlpha=.88*(1-t)
      for(let i=0;i<4;i++)line(c,i?'#ffb34a':'#fff6b4',1.6,x-45+t*28,y+9*i-14,x+5,y+5*i-7)
    }
  }
  if(f.skin==='mist' && before<=0 && after<3 && !m.aerial){
    const t=cap((age-start)/(end-start+3)),s=name==='cut'
    const x=s?56:name==='edge'?52:name==='pierce'?74:59
    const y=s?-9:name==='edge'?-58:-63
    glow(c,ice,x,y,13,9,.8*(1-t))
    if(!low) {
      c.globalAlpha=.86*(1-t)
      for(let j=0;j<3;j++){
        const sign=name==='slash'?-1:1
        c.beginPath()
        c.moveTo(-7+10*t,y+(s?-10:sign*22)+j*2)
        c.quadraticCurveTo(x/2,y+(s?-1:sign*2)+j*3,x+3,y+j*.7)
        c.strokeStyle=j===0?'#f6ffff':ice+'b0'
        c.lineWidth=2.2-j*.45
        c.stroke()
      }
    }
  }
  if(name==='shoulder'){
    const k=1-ease(after/5)
    if(m.armor && k>0)ring(c,15,-61,19,23,sea+'c4',1.5*k)
    glow(c,m.armor?sea:'#ffc47d',16,-64,24,22,k*(m.armor?.72:.31))
    if(!low && before<=0){
      c.globalAlpha=k
      for(let i=0;i<3;i++)line(c,sea,.8,-65,-61+9*i,-23,-65+7*i)
    }
  }
  if(f.skin==='staff' && name!=='columns' && name!=='step') {
    const active=before<=0
    const dot=name==='dot',echo=name==='echo',thrust=name==='dash'
    const x=thrust?(active?74:-7):active?(dot?68:echo?70:56):22
    const y=thrust?(active?-60:-91):dot||echo?(active?(dot?-56:-47):-78):-10
    const tint=thrust && !active?'#ff962a':sea
    const beat=(active?.96:.48)*(1-ease(after/5))
    glow(c,tint,x,y,thrust?22:14,14,beat)
    if(active && !low && !dot && !echo){
      c.globalAlpha=beat
      line(c,sea+'8f',2.4,5,y+(thrust?-6:-14),x,y)
      line(c,'#faffd8',.9,29,y-2,x+5,y)
    }
  }
  c.restore()
}

export function brokenVisor(c,d,low){
  if(!d.visor)return
  const t=(d.time-d.visor.at)*60
  const {x,y,dir}=d.visor
  if(t<14)glow(c,'#f69a47',x,y,35,30,.91*(1-t/14))
  if(low || t>110)return
  for(let i=0;i<7;i++){
    const dx=(i%2?dir:-dir)*(.54+i*.22)
    const vy=-2.9*(1+i%3*.39)
    const land=(-vy+Math.sqrt(vy*vy+.49*(depth-y)))/.245
    const airborne=t<land
    const k=airborne?t:land
    const fall=t-land
    const base=y+k*vy+k*k*.1225
    c.save()
    c.translate(x+dx*k,base-(airborne?0:fall<13?Math.sin(fall*Math.PI/13)*6:0))
    c.globalAlpha=1-ease((t-58)/52)
    c.rotate(dx*k*.09)
    const size=i%3?2.6:4
    rect(c,'#381626',-size,-1.6,2*size,3)
    line(c,i%2?'#ff803a':'#fff198',1,-size,-1,size,.4)
    c.restore()
  }
}

export function paintClinch(c,d,pose,shadow){
  const {p,e,clinch:g}=d
  const frame=g.age
  const skin=g.qin?'skipper-palm':fist(e)
  const thrower=frame<6?4:frame<(g.qin?14:10)?5:g.qin?6:frame<18?6:7
  const victim=frame<5?0:frame<16?1:frame<22?2:3
  const who=g.qin && frame>=12?g.end:g.dir
  const heroFacing=frame<16?g.dir:-g.end
  shadow(c,p.x,p.y)
  shadow(c,e.x)
  const attack=()=>pose(c,skin,thrower,e.x,depth,who)
  if(frame>=6)attack()
  const center=frame<6?0:frame<10?11:frame<16?-2:frame<21?6:0
  pose(c,'breakfall',victim,p.x,depth-p.y+center,heroFacing)
  if(frame<6)attack()
}
