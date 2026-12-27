import { glow, line, ramp, rect } from './render.js'
import { railSprite, railLabel } from './rail-atlas.js'
import { deckTop, steelFace } from './rail-gear.js'
import { guardBase } from './rail-route.js'
import { floor } from './sectors.js'

const unit=v=>Math.min(1,Math.max(0,v))
const smooth=v=>{const u=unit(v);return u*u*(3-2*u)}

// The blast door stays on the car after its occupant walks away.
export function guardDeck(c,x0,broken) {
  const door=x0+358
  rect(c,'#160f20',door-45,floor-78,90,78)
  rect(c,ramp(c,door-40,0,80,0,'#623435','#301e32','#171526','#593637'),door-40,floor-73,80,73)
  for(let j=0;j<7;j++)rect(c,'#211626',door-38,floor-8-j*9,76,4)
  for(const side of [-1,1]){
    const post=door+side*43
    rect(c,'#7c5246',post-2,floor-73,5,73)
    rect(c,'#c49877',post-1,floor-73,1,69)
    for(let j=0;j<5;j++)rect(c,'#271a22',post-1,floor-68+12*j,2,3)
  }
  rect(c,'#ffc574',door-14,floor-76,28,2)
  const x=x0+373
  const y=floor-27
  steelFace(c,'#231724',x,floor,x+42,y,x+82,y,x+82,floor)
  steelFace(c,'#644544',x,floor,x+42,y,x+27,y-5,x-15,floor-5)
  deckTop(c,x+42,y,40,false,5)
  line(c,'#ffc276',1.6,x,floor,x+42,y,x+82,y)
  for(let i=0;i<4;i++)line(c,'#ffb52e',2,x+16+i*8,floor-4-i*5,x+23+i*8,floor-8-i*5,x+16+i*8,floor-9-i*5)
  rect(c,'#70423d',x+44,y+3,35,19)
  rect(c,'#1d1e2e',x+46,y+5,31,15)
  for(let i=0;i<3;i++)line(c,'#7d5050',1.3,x+47,y+7+i*4,x+76,y+7+i*4)
  const base=x0+472
  rect(c,'#1f1d28',base-11,228,22,20)
  rect(c,'#986748',base-9,229,18,13)
  for(let j=0;j<3;j++)rect(c,broken?'#3b2835':'#6ee8fc',base-6+j*5,231,2,8)
}

function doors(c,x,open) {
  const y=floor-73
  c.save()
  c.beginPath()
  c.rect(x-40,y,80,73)
  c.clip()
  for(const side of [-1,1]) {
    c.save()
    c.translate(x+side*open*41,y)
    c.scale(side,1)
    rect(c,'#110f20',0,0,40,73)
    rect(c,ramp(c,1,1,33,0,'#855051','#59303b','#362734'),1,1,39,72)
    for(let i=0;i<3;i++) {
      rect(c,'#1e1725',10,i*22+5,27,18)
      rect(c,'#613e42',11,i*22+6,25,16)
      line(c,'#d28d60',.8,11,i*22+6,35,i*22+6)
    }
    rect(c,'#191422',2,0,6,73)
    for(let j=0;j<7;j++)line(c,'#ffb94c',3,2,10*j+1,8,10*j+6)
    c.restore()
  }
  c.restore()
}

function shield(c,art,x,y,age,lit) {
  const extend=smooth((age-.13)/.27)
  const rise=13*(1-extend)
  const charge=lit?smooth((age-.4)/.38):0
  const top=y-56-rise
  line(c,'#251c30',4,x+8,y-35,x+21,y-29)
  line(c,'#ea9553',.9,x+8,y-36,x+21,y-30)
  c.save()
  c.beginPath()
  const w=4+22*extend
  c.rect(x-w/2,top,w,56)
  c.clip()
  railSprite(c,art,'sentry',5,x-13,top,26,56)
  if(charge<1)rect(c,'#181627',x-8,top+10,16,(1-charge)*36)
  if(charge>0 && charge<1)rect(c,'#e8fcff',x-10,y-10-charge*36,20,1.6)
  c.restore()
  if(charge) {
    glow(c,'#12adff',x,y-28,15,33,.38*charge)
    rect(c,'#b4ffff',x-13,y-48,1.1,40*charge)
  }
}

// A severed pin uncages one extra section. Each push depresses the
// crossbar, then the orange collars rebound before the next push.
function pumping(t) {
  const press=at=>smooth((t-at)/.3)*(1-smooth((t-at-.35)/.14))
  return press(.08)+press(.79)
}

function pylon(c,x,y,top,s,t) {
  const base=y+30
  const px=x+13
  rect(c,'#12111f',px-6,top,12,base-top-10)
  rect(c,ramp(c,px-4,top,9,0,'#382939','#fce1b8','#677682','#2e2333'),px-4,top+3,8,base-top-18)
  if(s.broken)return
  for(let py=top+6;py<y-7;py+=7) {
    rect(c,'#1d1b29',px-6,py-1,12,5)
    rect(c,'#28accb',px-5,py,10,2.7)
    rect(c,'#aefff6',px-4,py,6,1.3)
  }
  const led=s.pins?'#65fffa':'#ffc14c'
  rect(c,'#281824',px-9,top-1,18,7)
  rect(c,led,px-8,top,16,3.6)
  rect(c,'#fff9ce',px-4,top,8,1)
  glow(c,s.pins?'#27daff':'#ffae22',px,top,14,15,.68)
  if(!s.pins) {
    line(c,'#ffc44b',1.2,px-5,top-5,px,top-9,px+5,top-5)
    if(s.elevated) {
      const py=base-62+5*pumping(t-s.elevated)
      line(c,'#191729',4,px,top+12,px+6,top+15,px+6,py,x-13,py)
      line(c,'#e0a769',1.25,px,top+12,px+6,top+15,px+6,py,x-13,py)
    }
  }
}

function locks(c,x,y,s,age) {
  for(let i=0;i<2;i++) {
    const cy=y-16-i*16
    const locked=1-i<s.pins
    const cut=s.pins===1-i
    const slide=cut?smooth(age/.23):1
    rect(c,'#141524',x+5,cy-6,17,12)
    rect(c,locked?'#ffc433':'#523748',x+6,cy-5,15,10)
    rect(c,'#18111e',x+8,cy-4,11,8)
    if(locked) {
      rect(c,'#ff4818',x+8,cy-3,11,6)
      rect(c,'#fff6b0',x+10,cy-1.5,7,2.5)
    } else if(cut && age<.23) {
      const px=x+11+slide*16
      rect(c,'#f98421',px,cy+slide*6,7,3)
      glow(c,'#ffb320',px,cy+slide*6,11,8,1-slide)
    }
  }
}

export function drawSentry(c,e,t,g) {
  const {image:{extras:art},challenge:s,room:r}=g
  const {x,y}=e
  const base=y+30
  const age=e.waiting?0:t-s.at
  const door=r.x0+guardBase+358
  if(!age) {
    doors(c,door,0)
    return
  }
  const pressed=s.elevated && !s.broken
  const u=s.broken?unit((t-e.toppled)/.66):0
  const reach=pressed?pumping(t-s.elevated):0
  const cutAt=s.pins===2?0:t-e.pinAt
  const stroke=smooth(cutAt/.16)
  const lift=s.pins===2?0:s.pins===1?12*stroke:12+15*stroke
  const towerY=s.broken?y-17:base-66-lift+10*reach
  const mode=pressed?3:s.broken && t-e.toppled<1.6?4:e.charging?2:Math.floor(t*3)%2
  const w=[46,50,61,42,51][mode],h=[59,59,55,62,51][mode]
  if(!s.broken) {
    c.beginPath()
    c.moveTo(x+13,y-8)
    c.bezierCurveTo(x+56,y+14,x+60,244,r.x0+guardBase+472,235)
    c.strokeStyle='#19142c'
    c.lineWidth=4
    c.stroke()
    c.strokeStyle='#51e6ff'
    c.lineWidth=1
    c.stroke()
  }
  pylon(c,x,y,towerY,s,t)
  c.save()
  const bend=reach*5
  c.translate(x,base)
  if(s.broken && u<1) {
    c.translate(0,-27)
    c.rotate(-u*2*Math.PI)
    c.translate(0,27)
  }
  // Boots remain planted. The torso yields against the spring-loaded handle.
  if(pressed) {
    c.beginPath()
    c.rect(-w,-h-1,w*2,h-17+bend)
    c.clip()
  }
  railSprite(c,art,'sentry',mode,-w*.51,-h+bend,w,h,e.face===1)
  c.restore()
  if(pressed) {
    c.save()
    c.beginPath()
    c.rect(x-w,base-18+bend,w*2,18-bend)
    c.clip()
    railSprite(c,art,'sentry',3,x-w*.51,base-h,w,h)
    c.restore()
  }
  if(!s.broken) {
    if(pressed) {
      const lower=smooth((t-s.elevated)/.23)
      c.save()
      c.translate(x-28-18*lower,base+25*lower)
      c.rotate(-.26*lower)
      shield(c,art,0,0,1,true)
      c.restore()
    } else shield(c,art,x-28,base,age,true)
    locks(c,x,base,s,cutAt)
    if(e.charging && !pressed)glow(c,'#ff6026',x-31,base-9,26,21,.58+.25*Math.cos(t*29))
  } else {
    // A torn stump stays after the upper section has spun away.
    steelFace(c,'#332536',x+10,y-7,x+8,y-26,x+14,y-21,x+19,y-27,x+22,y-9)
    line(c,'#f18b4d',1.4,x+8,y-26,x+14,y-21,x+19,y-27)
    if(u<1) {
      c.save()
      c.translate(x-53+u*67,base-2-65*Math.sin(Math.PI*u))
      c.rotate(-.26+u*5.7)
      shield(c,art,0,28,1,false)
      c.restore()
      c.save()
      c.translate(r.x0+guardBase+428-32*u,147-33*Math.sin(Math.PI*u)+99*u*u)
      c.rotate(-u*7.4)
      rect(c,'#211525',-6,-26,12,48)
      for(let i=0;i<6;i++)rect(c,i%2?'#978070':'#4fcbd4',-4,-24+i*8,8,4)
      c.restore()
      if(u<.42){
        glow(c,'#6bcfff',r.x0+guardBase+428,146,33,39,.7-u)
        line(c,'#bfffff',1.8,x-27,y-12,x+18,y+13,x+5,y-7,r.x0+guardBase+428,146)
      }
    }
    if(t-e.toppled<3.8)for(let i=0;i<7;i++) {
      const q=(t*1.87+i/7)%1
      glow(c,'#8794a6',x+13-16*q,y-22-30*q,8,9,.67*(1-q))
    }
  }
  if(age<.37)doors(c,door,smooth(age/.37))
  if(e.hit>.03)glow(c,'#fff7ae',x,y,19,29,.69)
  const tag=Math.min(y-43,towerY-14)
  if(!pressed && age>.28) {
    rect(c,'#070f1f',x-27,tag,54,5)
    rect(c,s.broken?'#ff923d':'#27e8ff',x-26,tag+1,52*e.hp/e.max,3)
    if(!s.broken && !s.pins)railLabel(c,'气动推枪　→',x-65,tag+2)
    else railLabel(c,s.broken?'破甲 ×2.5':'切割焊枪 · 锁销 '+s.pins,x,tag-9)
  }
}
