import { rect, line, glow, ramp } from './render.js'
import { piece } from './solo-art.js'
import { prop, slidingDoors } from './reactor-art.js'
import { facade } from './entry-art.js'
import { equipment } from './equipment.js'
import { floor } from './sectors.js'

// Beam hit testing (also used by the companion) samples three overlapping
// paths. Paint the combined envelope once, so the actors stay legible.
export function deckCannon(c,e,t,reduced) {
  const paths=e.beams || e.tell
  if (!paths) return
  const [left,y,right]=paths[0]
  const top=y-11, width=right-left, height=floor-top
  const firing=!!e.beams
  const k=firing?1:clamp(e.cycle/1.7,0,1)
  c.save()
  c.globalAlpha=firing?.77:.28+k*.4
  rect(c,ramp(c,0,top,0,height,'#ff414f7d','#ff232827','#ff585893'),left,top,width,height)
  if(!firing) c.setLineDash([7,5])
  for(const h of [top,floor-1]) line(c,'#ff785d',1.2,left,h,right,h)
  c.setLineDash([])
  if (firing) {
    for(const [,sy] of paths) {
      line(c,'#ff373782',7,left,sy,right,sy)
      line(c,'#fff2cb',1.3,left,sy,right,sy)
    }
  } else {
    for(let j=0;j<width-20;j+=29) {
      const x=left+j+(reduced?0:(t*47)%29)
      line(c,'#ff9b7fba',1,x,top+7,x+5,top+2,x+10,top+7)
    }
  }
  glow(c,'#ff412a',e.x-21,222,8+22*k,9+24*k,.83)
  c.restore()
}

const tau=2*Math.PI
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const pulse=(t,hz=7)=>0.74+0.25*Math.sin(t*hz)

function ring(c,x,y,rx,ry,color,w=1) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  c.strokeStyle=color
  c.lineWidth=w
  c.stroke()
}
function plaque(c,x,y,text,color,sz=9) {
  c.save()
  c.textAlign='center'
  c.font='bold '+sz+'px "Microsoft YaHei",sans-serif'
  const w=c.measureText(text).width+11
  rect(c,'#060f20eb',x-w/2,y-9,w,15)
  rect(c,color,x-w/2,y+6,w,0.85)
  c.fillStyle=color
  c.fillText(text,x,y+2)
  c.restore()
}
export function toolIcon(c,id,x,y,w,h) {
  if (id==='flamer') prop(c,'flamer',x,y,w,h*0.83)
  else piece(c,id+'Gun',x,y,w,h)
}

export function drawPartnerGear(c,hero) {
  const {id,ammo,maxAmmo}=hero.captured
  rect(c,'#051020e6',370,63,105,15)
  toolIcon(c,id,386,70,25,11)
  rect(c,'#303e59',402,68,43,4)
  rect(c,equipment[id].tint,402,68,43*ammo/maxAmmo,4)
  c.fillStyle=equipment[id].tint
  c.textAlign='right'
  c.fillText(Math.ceil(ammo),469,74)
  c.textAlign='start'
}

const artSizes={
  welder:[40,40],glider:[48,32],spider:[39,35],lightblade:[55,41],orbit:[38,33],
  repair:[35,31],escort:[42,29],courier:[43,35],launcher:[76,60],nest:[81,77],turbine:[79,46],
  battery:[61,49],commander:[57,56],redTank:[85,72],
  scorpion:[84,78],scorpionOpen:[80,72],symbiote:[91,91],towerOpen:[83,86],
  maglev:[89,83],smelter:[79,75],archon:[80,77],bareCore:[48,48]
}
const labels={launcher:'沙海导弹炮架',nest:'蜂群发射井',turbine:'涡轮狙击机',battery:'双管炮架',commander:'黑潮督战队',
  redTank:'猩红重炮车',scorpion:'共振晶甲蝎',symbiote:'共生护盾塔',maglev:'磁浮盾机',smelter:'铸舰炉卫',archon:'镜盾执政官'}

function enemyBar(c,e,x,y) {
  const armored=e.armorRule==='environment_only'
  const color=armored?'#8af7ff':e.cracked?'#ffd451':'#ff8377'
  const status=armored?'◆ ':e.cracked?'破甲 ':''
  plaque(c,x,y,status+labels[e.kind],color)
  rect(c,'#080a1d',x-30,y+7,60,4)
  rect(c,color,x-29,y+8,58*clamp(e.hp/e.max),2)
  if (e.kind==='archon') rect(c,'#080a1d',x-1,y+7,2,4)
}
export function drawDuoUnit(c,e,t) {
  const {kind,x,y,face}=e
  if (!Object.hasOwn(artSizes,kind) || e.landed) return false
  const open=e.cracked && ({scorpion:'scorpionOpen',symbiote:'towerOpen',maglev:'bareCore',smelter:'bareCore'})[kind]
  const key=e.courier?'courier':open||kind
  const [w,h]=artSizes[key]
  const air=e.courier || ['glider','spider','orbit','escort','repair','turbine','maglev'].includes(kind)
  const cy=air?y:y+e.h-h/2
  const hurt=e.hit>0.026
  if (kind==='spider') {
    line(c,'#13162d',2,x,0,x,cy-11)
    line(c,'#ffd886',0.55,x-0.6,0,x-0.6,cy-11)
    rect(c,'#192040',x-27,cy-20,54,5)
    rect(c,'#eaa756',x-23,cy-17,46,1)
    glow(c,'#ff6733',x-12,cy+12,10,10,pulse(t))
  } else if(kind==='repair' && e.repairTarget && !e.courier) {
    const a=e.repairTarget
    line(c,'#24fd6c6a',4,x,y+4,a.x,a.y)
    line(c,'#aaff9f',1.5,x,y+4,a.x,a.y)
    glow(c,'#85ff2b',a.x,a.y,16,19,pulse(t))
  }
  if (e.landing) for(const px of e.landing) {
    ring(c,px,245,16,3,'#ff475d',1.4)
    rect(c,'#ffc465',px-1,236,2,9)
  }
  if (kind==='glider' || kind==='escort') {
    const stream=kind==='glider'?'#55cdff':'#ff8539'
    glow(c,stream,x-face*16,cy,18,8,0.83)
    line(c,stream,1.5,x-face*14,cy,x-face*(29+Math.cos(t*35)*5),cy-4)
  }
  c.save()
  c.translate(x,cy)
  c.scale(-face,1)
  if (e.rolling) c.rotate(-face*t*8)
  if (e.cracked && t-e.cracked<0.5) c.rotate(Math.sin(t*54)*0.1)
  if (kind==='maglev' && open && t-e.cracked<1.15) c.rotate((t-e.cracked)*9)
  if (e.armorRule==='environment_only' && kind!=='archon')
    glow(c,'#44e7ff',0,0,w*0.71,h*0.75,0.28)
  if (open) glow(c,'#ff6925',0,0,w*0.8,h*0.85,pulse(t)*0.64)
  piece(c,key,e.flash>0?1:0,0,w,h,hurt,e.stride)
  if (e.tell || e.flash>0 || e.lane) glow(c,'#ff383a',-w*0.33,-2,17,16,pulse(t,26))
  if (e.wet && !open) for (let n=-3;n<=3;n++)
    rect(c,'#83e9ff',n*9,((t*59+n*31+98)%43)-14,1.2,6)
  if (e.braced) line(c,'#ff7056',2.2,-18,-20,-24,-16,-24,19,-16,23)
  c.restore()
  if (labels[kind]) {
    const top=cy-h/2-15
    enemyBar(c,e,x,top>=84?top:cy+h/2+12)
  }
  return true
}

export function drawDuoShot(c,b,t) {
  if (!b.enemy || b.wait>0) return false
  const {x,y}=b
  if (b.pressure) {
    const live=b.age>=b.travel
    glow(c,'#ff3c32',x,y,10,7,live?0.56:0.33)
    if(live) rect(c,'#ff6047a4',x,y-1,13*b.side,2.5)
    rect(c,'#980526',x-4.5,y-3.5,9,7)
    rect(c,'#ff6252',x-4,y-3,8,6)
    rect(c,'#fff6b7',x-2.5,y-1.5,5,3)
    return true
  }
  if (b.wing || b.missile || b.scrap) {
    c.save()
    c.translate(x,y)
    c.rotate(b.missile?Math.atan2(-b.vy,-b.vx):t*13)
    if (b.scrap) {
      line(c,'#281424',10,-7,5,7,-3)
      line(c,'#9e6648',8,-7,5,7,-3)
      line(c,'#ffba62',2,-8,1,5,-7)
      rect(c,'#392731',-1,0,3,3)
    } else {
      glow(c,b.wing?'#46dbff':'#ff9c35',0,0,19,13,0.79)
      if (b.wing) piece(c,'wing',0,0,30,13)
      else {
        piece(c,'missile',0,0,22,9)
        line(c,'#ffcf42',2,11,0,16+Math.sin(t*64)*4,0)
      }
    }
    c.restore()
    return true
  }
  if (b.artillery || b.sonic || b.slash || b.waveY!==undefined) {
    c.save()
    c.translate(x,y)
    c.rotate(Math.atan2(b.vy,b.vx))
    if (b.sonic) {
      glow(c,'#97fc6f',0,0,13,9,0.7)
      ring(c,0,0,4,6,'#dbff9c',2)
    } else if (b.artillery) {
      glow(c,'#ff3355',0,0,13,10,0.87)
      line(c,'#fe4357',6,-17,0,3,0)
      line(c,'#ffffbc',3,-7,0,3,0)
    } else {
      for(const [color,w] of [['#ff224e77',9],['#ff5557',5],['#ffffd5',1.6]]) {
        c.beginPath();c.arc(-10,0,13,-1.05,1.05)
        c.lineWidth=w;c.strokeStyle=color;c.stroke()
      }
    }
    c.restore()
    return true
  }
  return false
}

function copperBell(c,g,d) {
  const age=g.time-d.rang
  const ringTime=age<0.78
  line(c,'#222639',2.5,d.x,0,d.x,d.y-12)
  line(c,'#f7bc66',0.8,d.x,55,d.x,d.y-13)
  c.save()
  c.translate(d.x,d.y-22)
  if (ringTime) c.rotate((1-age/0.78)*0.52*Math.sin(age*28))
  const small=d.id==='cacheBell'
  piece(c,'fogBell',0,22,small?32:46,small?36:51)
  if (d.id!=='soundLock' && !d.clean) {
    for(let i=-3;i<=3;i++) {
      line(c,'#201327',5,i*4,31,i*4,35+Math.cos(i*4)*4)
      rect(c,'#825041',i*4-2,31,3,1)
    }
  }
  c.restore()
  if (ringTime) for(let n=0;n<3;n++) {
    const r=age*171-n*19
    if(r<=0) continue
    c.save();c.globalAlpha*=1-age/0.78
    ring(c,d.x,d.y,r,r*0.86,d.clean?'#ffe594':'#aefffe',1.8)
    c.restore()
  }
}
function cue(c,x,y,id,t) {
  const tone=equipment[id].tint
  rect(c,'#071322ee',x-16,y-8,32,16)
  rect(c,tone,x-16,y+7,32,1)
  glow(c,tone,x,y,18,9,pulse(t)*0.4)
  toolIcon(c,id,x,y,26,11)
}
function wire(c,x,y) {
  line(c,'#080d1d',4,x,0,x,y)
  line(c,'#c19d73',1.25,x-0.4,0,x-0.4,y)
  for(let k=6;k<y;k+=7) rect(c,'#737a8d',x-1,k,2,2)
}
export function drawDuoDevice(c,g,d,reduced) {
  const {x,y,id}=d,t=g.time,s=g.challenge
  const age=t-d.at
  if(x<g.camera-150 || x>g.camera+653) return
  if (id==='fogBell'||id==='cacheBell'||id==='soundLock') {
    copperBell(c,g,d)
    if (!d.open && !d.spent && !s.beaten) cue(c,x,y-39,id==='cacheBell'&&!d.clean?'flamer':'air',t)
    if (id==='fogBell' && !s.beaten && !d.clean) cue(c,x-32,y-39,'flamer',t)
    return
  }
  if (d.open) return
  if (id==='iceRelay' || id==='frostLock') {
    piece(c,d.clean?'shutter':'iceRelay',x,y,48,49)
    if (!d.spent) cue(c,x,y-40,d.clean?'arc':'flamer',t)
    if (id==='iceRelay') {
      const pole=s.maglev.x
      rect(c,'#142839',pole-41,69,82,7)
      rect(c,d.spent?'#fd8feb':'#868a9c',pole-34,74,68,2)
      if (d.spent) {
        glow(c,'#ba62fc',pole,75,58,42,0.83)
        if (age>0.31) piece(c,'maglev',pole,92,58,49)
        for (let i=-3;i<=3;i++) rect(c,'#9beeff99',pole+i*9,85+((t*57+i*23+138)%61),1,8)
      }
    }
  } else if(id==='steelLock' || id==='core') {
    const core=id==='core'
    if(d.spent) {
      rect(c,'#142039',x-15,y-23,30,45)
      line(c,'#faab52',1.7,x-14,y+8,x+14,y+3)
    } else {
      piece(c,'steelLock',x,y,core?39:51,48)
      if (core) piece(c,'core',x+5,y,21,34)
      line(c,'#ffe38d',1,x-19,y+5,x+18,y+5)
      glow(c,'#ffa92d',x+2,y+4,24,17,pulse(t)*0.58)
      if(!core || d===s.devices[0]) cue(c,x,y-37,'welder',t)
    }
  } else if (id==='pinLock' || id==='testMirror' || id==='siegeMirror') {
    c.save()
    c.translate(x,y)
    if (!d.aligned) c.rotate(0.44)
    piece(c,'siegeMirror',0,0,40,53)
    c.restore()
    if(!d.clean) piece(c,'chain',x,y+8,35,32)
    if (!d.aligned && (id!=='siegeMirror'||s.archon.hp>0))
      cue(c,x,y-39,d.clean?'air':'acid',t)
    if (d.aligned) line(c,'#9ffaff',1.7,x-8,y-15,x+4,y+6,x+20,y-12)
    if (id==='siegeMirror' && t-d.reflected<0.48) {
      const e=s.archon
      for(const [color,w] of [['#46b7ff82',11],['#edffff',3]])
        line(c,color,w,e.x-9,222,x,222,x+24,102,e.x,e.y-8)
    }
  } else if (id==='quench' || id==='bridgeCable' || id==='counterCable') {
    if (id==='bridgeCable' && d.spent) {
      const top=181-105*(1-clamp(age*3))
      rect(c,'#1c2f43',x+77,top,176,11)
      rect(c,'#ffcc67',x+77,top,176,3)
      return
    }
    const ice=id==='quench'
    const drop=ice && t<d.readyAt
    const low=drop?clamp(age/0.39)*clamp((d.readyAt-t)/0.76):d.spent?1:0
    const y1=y+low*75
    wire(c,x,y1)
    if (ice) piece(c,'quench',x,y1,47,61)
    else piece(c,'ballast',x,y1,44,47)
    if (low>0 && age<0.92) {
      for(let n=-5;n<=5;n++) rect(c,ice?'#9cfaffbb':'#ffab62',x+n*5,221+Math.sin(n*5)*13,1.4,8)
      glow(c,ice?'#c5ffff':'#ff9d60',x,224,58,31,0.78)
    }
    if (!d.spent && !drop) {
      rect(c,'#ffd541',x-4,y-38,8,7)
      if (id!=='counterCable' || s.devices[0].clean) cue(c,x+26,y-37,'welder',t)
    }
    if(ice && d.spent && !s.broken) cue(c,s.smelter.x,s.smelter.y-64,'cryo',t)
  } else if (id==='boiler') {
    prop(c,'stove',x,235,55,24)
    prop(c,'kettle',x,215,49,41)
    if (d.clean) {
      glow(c,'#ff6619',x,233,28,16,pulse(t))
      if (!reduced) for (let i=0;i<12;i++) {
        const k=(t*43+i*8)%77
        glow(c,'#dfeef7',x+Math.sin(i*35+k/9)*11,196-k,9,13,(77-k)*0.004)
      }
    } else cue(c,x,173,'flamer',t)
    if (!d.spent) plaque(c,x,152,d.clean?'受潮 '+Math.floor(s.insulator.moisture)+'%':'冷却锅',d.clean?'#b0ffff':'#ffac65')
  } else if (id==='quenchValve' && !d.clean) {
    piece(c,'heatValve',x,y,39,42)
    if (s.target.hotFloor||s.target.welding) glow(c,'#ff6422',x,y,36,27,0.95)
    cue(c,x,191,'cryo',t)
  } else if (id==='oilDrum' && !d.spent) {
    const pos=d.armed?x+(d.from-x)*(1-clamp(age*7)):x
    piece(c,'oilDrum',pos,y,27,42)
    if (d.armed) {
      glow(c,'#ff4318',pos,y,28,33,pulse(t,18))
      plaque(c,pos,y-35,'J','#ffc862')
    } else if (s.target.mound) cue(c,x,y-36,'air',t)
  }
  if (d.heat && !d.clean) {
    rect(c,'#1b2b37',x-18,y+19,36,3)
    rect(c,'#ffab67',x-18,y+19,36*clamp(d.heat/(id==='boiler'?0.8:0.6)),3)
  }
}

// Background coordinates scroll independently of world-space bullets and decks.
export function drawDuoDistance(c,g,cam,reduced) {
  const {time:t,stageId:id,room:r}=g
  const dunes=id==='shipwreck_dunes',forest=id==='ivy_relay',sky=id==='cloud_spire'
  const dock=id==='moonlit_shipyard',bridge=id==='black_tide_bridge'
  const tint=dunes?'#ffd091':forest?'#aaf297':sky?'#f2d7ff':dock?'#ff9a4a':bridge?'#ff3267':'#ffdf9d'
  if (sky || forest) rect(c,ramp(c,0,60,0,178,'#0d1b2c00','#18223912','#0d1b2c38'),0,60,512,189)
  if (g.info.finalBattle && g.bossForm===2) {
    const age=g.time-g.director.introAt
    const q=clamp(age*2)
    const x=121
    glow(c,'#77ffc0',x,154,36,35,0.9)
    line(c,'#55ffd2',2.4,x,157,x,138)
    for(const w of [31,12,4,1]) {
      c.save()
      c.globalAlpha=(g.entering?1:0.33)*Math.min(0.93,2.5/w)
      line(c,'#fff9c6',w,x,146,x+39*q,146-166*q)
      c.restore()
    }
    if (g.entering) {
      plaque(c,264,54,'白礁主塔合闸　·　满载 10 HP / 8 秒','#a2ffe6',12)
      for(const p of g.party) {
        const hx=p.x-cam
        line(c,'#fffced',1.2,x,145,hx,p.y-16)
        glow(c,'#fff8b2',hx,p.y-16,39,43,pulse(t,14))
      }
    }
  }
  if (reduced) return
  for(let n=0;n<32;n++) {
    const speed=sky?105:dunes?44:forest?8:dock?-9:13
    const x=(n*57.4+(t*speed-cam*0.35)%547+547)%547-9
    const y=(n*68+(forest?17:dock?-34:sky?59:-5)*t%235+235)%235+15
    if (sky || dunes) line(c,tint+'8c',0.7,x,y,x+(sky?14:4),y-(sky?1:0))
    else if (forest && n%3===0) glow(c,tint,x,y,3,2,pulse(t+n)*0.71)
    else rect(c,tint+'b8',x,y,1.5,1.3)
  }
  if (bridge && r.kind!=='boss') {
    const x=512-((t*92+cam*0.08)%680)
    glow(c,'#ec133b',x,77,44,88,0.14)
  }
}

export function drawDuoOverlay(c,g,cam,reduced) {
  const {p,time:t,challenge:s}=g
  if (p.weld) {
    const dx=p.face*Math.cos(p.angle)
    glow(c,'#ffc135',p.x+20*dx,p.y-18+20*Math.sin(p.angle),18,18,0.94)
  }
  if (s.fireWall && t<s.fireWall.until) {
    const f=s.fireWall
    glow(c,'#ff5b19',f.x,f.y-18,40,54,0.76)
    for(let i=-3;i<=3;i++) {
      const k=Math.floor(t*19+i+123)%7
      prop(c,'blast'+k,f.x+8*i,f.y-7*Math.cos(i*9),27,47)
    }
  }
  if (g.gravityWell) {
    const x=g.gravityWell.x
    glow(c,'#d33394',x,220,52,57,0.64)
    for(let i=0;i<4;i++) {
      const r=2+((i*19+(reduced?0:-t*54)%72+72)%72)
      ring(c,x,221,r,r*0.24,'#ff6aa7a4')
    }
  }
  const e=s.target
  if (g.room.kind!=='boss' || g.result || g.entering || g.finale) return
  if (e.combat && e.combat.phase==='recovery' && e.combat.interrupted)
    plaque(c,e.x,e.y-68,'反击  '+Math.max(0,4.5-t+e.combat.at).toFixed(1)+'s','#ffed86')
  if(e.combat && e.combat.phase==='attack' && e.combat.special) {
    if (e.info.model==='hive') {
      const radius=(t-e.combat.at)*95
      ring(c,e.x,e.y+18,radius,radius*0.64,'#d9ff9855',1.1)
    }
    if (e.info.model==='eclipse' && g.bossForm===2 && e.combat.pattern===2)
      for(let i=0;i<3;i++) glow(c,e.flash?'#ffff61':'#ff144d',e.x-17+i*24,e.y-13,15,19,pulse(t+i,22))
    if(e.info.model==='welder') {
      const u=clamp((t-e.combat.at)*2.45)
      c.save()
      c.translate(e.combat.marks[0],75+u*153)
      c.rotate((1-u)*0.37)
      c.globalAlpha=clamp(1.5-u*1.8)
      rect(c,'#171626',-49,-14,98,29)
      rect(c,'#8b7d72',-49,-14,98,5)
      for(let i=-41;i<=41;i+=13) line(c,'#ffc169',4,i,8,i+8,-4)
      c.restore()
    }
  }
}

// Capacity and current life are separate, including when an ally is down.
// The counter follows the previous values while the real stats update once.
function growthMeter(c,hero,prev,i,age,reduced) {
  const lu=hero.pilot==='lu', ink=lu?'#ffbe52':'#69fff3'
  const at=clamp((age-0.55)/0.6)
  const u=reduced?1:1-(1-at)**3
  const sweep=reduced?1:clamp((age-0.7)/0.55)
  const last=Math.round(prev.max+(hero.maxHp-prev.max)*u)
  const seconds=Math.round((prev.ticks+(hero.skillTicks-prev.ticks)*sweep)/120)
  c.save()
  c.translate(i?340:9,5)
  rect(c,'#041127f0',0,0,133,26)
  rect(c,ink,0,0,1.7,26)
  rect(c,'#a5deea52',2,25.4,131,0.6)
  c.font='bold 8.5px "Microsoft YaHei",sans-serif'
  c.textAlign='left'
  c.fillStyle=ink
  c.fillText(lu?'陆骁':'林汐',6,10)
  c.fillStyle='#fdf6e8'
  c.fillText('上限 '+last,29,10)
  c.fillStyle=ink
  c.textAlign='right'
  c.fillText((lu?'光盾  ':'隐身  ')+seconds+' 秒',127,10)
  if (sweep>0 && sweep<1) glow(c,'#ffffdd',79+sweep*45,7,12,8,0.65)
  const width=(121-2*(hero.maxHp-1))/hero.maxHp
  for (let j=0;j<hero.maxHp;j++) {
    const added=j>=prev.max
    if (added && !u) continue
    const pulse=added?Math.sin(at*Math.PI)*0.6:0
    const x=6+(width+2)*j
    const h=(6+pulse*6)*(added?u:1)
    rect(c,added?'#ffef98':ink,x,18-h/2,width,h)
    rect(c,'#f7ffffc9',x,18-h/2,width,0.9)
    if (pulse>0) glow(c,'#fff6bd',x+width/2,18,width+4,10,pulse)
  }
  if (!reduced && at>0 && at<1) {
    c.strokeStyle='rgba(255,224,147,'+Math.sin(at*Math.PI)+')'
    c.lineWidth=1
    c.strokeRect(0.5,0.5,132,25)
  }
  c.restore()
}

export function drawGrowth(c,g,reduced) {
  const cue=g.director.growthCue
  const age=g.time-cue.at
  if (age>=2.8) return
  const flying=clamp(age/0.45)
  const flash=clamp((age-0.45)/0.4)
  c.save()
  c.globalAlpha=clamp((2.8-age)*3)
  for (const [i,hero] of [g.p,g.teammate].entries()) {
    growthMeter(c,hero,cue.before[hero.pilot],i,age,reduced)
    if (reduced || !hero.hp) continue
    const x=hero.x-g.camera+hero.face*7, y=hero.y-20
    const tint=hero.pilot==='lu'?'#ffd579':'#8cfff7'
    if (flying<1) {
      const startX=cue.overload?121:g.p.x-g.camera<256?146:371
      for (let k=0;k<5;k++) {
        const u=clamp((flying-k*0.05)/0.8)
        const a=startX+(x-startX)*u+Math.cos(1.3*k)*12*(1-u)
        const b=(cue.overload?147:176)*(1-u)+y*u-(57+k*7)*Math.sin(Math.PI*u)
        glow(c,tint,a,b,8,9,0.83)
        rect(c,'#fffbe1',a-1,b-1,2,2)
      }
    } else if (flash<1) {
      glow(c,'#fffbd4',x,y,23,26,(1-flash)**2*0.85)
      ring(c,x,y,9+flash*26,9+flash*26,tint,1.8*(1-flash))
    }
  }
  if (!cue.overload && (age>0.38 || reduced)) {
    const lift=reduced?0:5*(1-flash)
    plaque(c,240,21+lift,'生命上限 +1    免伤 +1 秒','#fff0a1',9.6)
  }
  c.restore()
}

export function drawDuoFinish(c,g,cam,reduced) {
  const age=g.time-g.director.clearAt
  const id=g.stageId
  const pos=cam+(g.p.x-cam<256?146:371)
  const edge=g.info.edge
  if (g.firstGrowth) for (const hero of g.party) if(hero.hp && age<2.8) {
    const x=hero.x+hero.face*7,y=hero.y-20
    glow(c,edge,x,y,29,36,0.8)
    for (let n=0;n<3;n++) {
      const u=(age+n*0.35)%1.05
      ring(c,x,y+11-u*31,9+u*12,3+u*3,'#a6ffe8bb')
    }
  }
  if (id==='ivy_relay') {
    line(c,'#ff132b70',8,pos,173,pos+92,0)
    line(c,'#ffd3ce',1.6,pos,173,pos+92,0)
    glow(c,'#ff2947',pos,172,28,31,0.95)
  } else if (id==='cloud_spire' || id==='moonlit_shipyard') {
    const open=clamp(age*0.83)
    const dock=id==='moonlit_shipyard'
    const w=dock?62:88, h=dock?58:61
    const top=floor-2-h
    facade(c,dock?'foundry':'hangar',pos,floor-1,232,94)
    c.save()
    c.beginPath()
    c.rect(pos-w/2,top,w,h)
    c.clip()
    slidingDoors(c,pos,top,w,h,open)
    c.restore()
    glow(c,'#ffd091',pos,top-5,16,9,pulse(g.time)*.52)
    glow(c,dock?'#ff4934':'#4ae5ff',pos,244,w*0.6,21,open*0.7)
    if(dock) {
      for(const [ink,size] of [['#30091b',4.5],['#ff3843',2],['#ffba7d',0.55]])
        line(c,ink,size,pos,top+h-7,pos+16,244,pos+109,244,pos+118,246)
    }
  } else if (id==='black_tide_bridge') {
    piece(c,'console',pos,214,68,65)
    piece(c,'core',pos,167+Math.sin(age*4)*2,16,29)
    glow(c,'#8bfceb',pos,163,22,26,0.85)
  } else if (g.info.finalBattle) {
    for(let i=0;i<12;i++) {
      const x=cam+36+i*42
      const y=173+Math.sin(i*3.8)*21
      const k=(age-i*0.16+4)%3.4
      if (reduced || k<0.27 || k>0.43&&k<0.7 || k>0.97&&k<1.95) {
        glow(c,'#ffed9a',x,y,9,8,0.94)
        rect(c,'#fffae9',x-1.5,y-1.3,3,2.2)
      }
    }
  }
}
