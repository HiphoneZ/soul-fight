import { surface, line, glow, ramp, rect } from './render.js'
import { readArt, prepareAtlas, piece } from './solo-art.js'
import { drawHero, drawRobot } from './sprites.js'
import { loadReactorScene, prepareProps, prop, slidingDoors } from './reactor-art.js'
import { portAssembly, drawBlasts } from './scene-reactor.js'
import { drawBossArt } from './boss-art.js'
import { floor } from './sectors.js'
import { loadAccessArt, paintAccess, planAccess, facade } from './entry-art.js'
import { equipment } from './equipment.js'
import { drawDuoDevice, drawDuoUnit, drawDuoDistance, drawDuoFinish, toolIcon } from './duo-art.js'

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const moods={
  harbor_breakout:['#ffd492','#bb6234','#36445b','#ff963b'],
  prison_escape:['#c7fffc','#3a77a0','#122b51','#75faff'],
  jungle_outpost:['#e5ff8c','#557a48','#253f39','#e5ff65'],
  neon_harbor:['#c5ffff','#774885','#292d59','#40eeff'],
  polar_prison:['#d9f6ff','#4177a7','#102941','#7adcff'],
  tidal_tunnel:['#a4fbf1','#34646c','#142b3f','#41e5bf'],
  storm_bridge:['#ffe2ff','#71509b','#242950','#9bd9ff'],
  shipwreck_dunes:['#ffe2a5','#b97237','#412e38','#ffae52'],
  ivy_relay:['#dff298','#517d54','#193636','#a0f671'],
  cloud_spire:['#fff2d8','#4978a9','#203551','#8efbff'],
  moonlit_shipyard:['#a6dafe','#586f9f','#282747','#ffa162'],
  black_tide_bridge:['#ffd0da','#715176','#211936','#ff5679'],
  dawn_lighthouse:['#ffedad','#aa6358','#392140','#ffbf66']
}
export async function loadSoloScene(info) {
  const names = [...new Set(info.rooms.map(r=>r.art))].filter(name=>name!==info.art)
  const sheets = info.mode==='brawl'
    ? ['tech-'+info.pilot,'wheel-'+info.pilot,'combos-'+info.pilot,
      'p4-form','toss-crew','toss-'+info.pilot,'flurry-impact','flurry-'+info.pilot,
      'crew','boarders','sidearms',...(info.blade==='cleaver'
        ? ['lu','dao','staff','backfist-lu','steel-lu','burst-lu','burst-dao','torrent-kick','torrent-lu','torrent-cross','torrent-crew']
        : ['lin','lin-counters','crosscut-lin','burst-lin','burst-twin','twin-step','twin-cut','twin-edge','twin-kick','twin-flow',
          'spin-lin','spin-rivals','swallow-vault','swallow-strike','swallow-crew'])]
    : ['infantry','motors']
  if (info.mode!=='brawl' && (info.pilot==='lin' || info.stageId==='neon_harbor')) sheets.push('coast')
  if (info.stageId==='polar_prison') sheets.push('rescue')
  if (info.duo) sheets.push('patrol','armor','elite','parts')
  const [props,pairs] = await Promise.all([
    loadReactorScene(true,info.duo),
    Promise.all(names.map(async(name)=>[name,await readArt(name)])),
    loadAccessArt(info.stageId),
    ...['works','gear',...sheets].map(prepareAtlas)
  ])
  return { props, backgrounds:Object.fromEntries(pairs) }
}

function cable(c,x,y,w,drop,color,width=2) {
  c.beginPath()
  c.moveTo(x,y)
  c.quadraticCurveTo(x+w/2,y+drop*2,x+w,y)
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function bolt(c,x,y) {
  rect(c,'#080e19',x,y,2.6,2.6)
  rect(c,'#a2a5a9',x+0.5,y+0.5,1.3,1.3)
}
function support(c,x,y,hue) {
  rect(c,'#081120',x-5,y,11,288-y)
  rect(c,hue,x-3.5,y,3.5,288-y)
  rect(c,'#647381',x-4,y,0.7,288-y)
  for(let i=y+7;i<288;i+=33) {
    rect(c,'#161c2a',x-6,i,13,4)
    rect(c,'#55677c',x-5,i,11,1)
    bolt(c,x-1,i+1)
  }
}
function structure(c,r,g,layout) {
  const [edge,hue,shade,light]=moods[g.stageId]
  const wild=g.stageId==='jungle_outpost' || g.stageId==='ivy_relay'
  const cold=g.info.art==='cells'||g.stageId==='prison_escape'||r.art==='p3-uplink'
  const wet=g.info.art==='abyss'||g.info.art==='storm'||r.art==='p3-shoal'||r.art==='p3-wetlands'
  for(const s of r.platforms) {
    const x=s.x-r.x0, y=s.y, w=s.w
    if (s.ground) continue
    const pit=r.pits.some(gap=>s.x+s.w-14>gap.x && s.x+14<gap.x+gap.w)
    if(pit) {
      for(const xx of [x+9,x+w-9]) {
        line(c,'#060b18dd',2.6,xx,0,xx,y-7)
        for(let h=2;h<y-9;h+=7) rect(c,'#aeafb39c',xx-1,h,0.85,4)
        // Swaged sleeve and clevis on the far edge of the suspended deck.
        rect(c,'#080f1d',xx-2.5,y-14,5,7)
        rect(c,hue,xx-1.5,y-13,3,4)
        rect(c,edge,xx-1.5,y-12,1,3)
        line(c,'#090e1b',4,xx-4,y-2,xx,y-8,xx+4,y-2)
        line(c,'#697987',1.4,xx-4,y-2,xx,y-8,xx+4,y-2)
        rect(c,'#142133',xx-6,y-5,12,2)
        rect(c,edge,xx-5.5,y-5,11,.6)
      }
    } else {
      support(c,x+14,y+8,hue)
      support(c,x+w-14,y+8,hue)
      for (const side of [0,1]) {
        const a=x+14+side*(w-28), b=x+w-14-side*(w-28)
        line(c,'#081222',4,a,y+9,b,floor)
        line(c,shade,1.5,a,y+8,b,floor-1)
      }
      if(wet || cold) {
        line(c,'#080d19',6,x+14,y+16,x+14,y+31,x+w-16,y+31,x+w-16,y+19)
        line(c,hue,3,x+14,y+16,x+14,y+30,x+w-16,y+30,x+w-16,y+19)
      }
    }
  }
  for(const s of r.platforms) {
    const x=s.x-r.x0,y=s.y,w=s.w
    if (s.ground) {
      for(let v=x+14;v<x+w;v+=56) {
        rect(c,'#0a1528c9',v,y-25,3,27)
        rect(c,hue,v,y-25,0.8,26)
      }
      line(c,'#091323d4',2.5,x,y-25,x+w,y-25)
      line(c,hue+'b0',0.75,x,y-26,x+w,y-26)
      line(c,'#111723ba',1.5,x,y-13,x+w,y-13)
      rect(c,'#091120',x,y,w,42)
      for(let v=x;v<x+w-42;v+=46) {
        rect(c,shade,v+1,y+15,42,19)
        rect(c,'#090e1c',v+4,y+18,36,11)
        for(let k=0;k<7;k++) rect(c,'#2e4050',v+6+k*5,y+18,1,11)
        if (Math.floor((v-x)/46)%3===1) {
          rect(c,hue,v+3,y+17,38,15)
          rect(c,'#0a1122',v+5,y+19,34,11)
          for(let j=0;j<4;j++) rect(c,light+'bf',v+8+j*7,y+20,4,6)
          glow(c,light,v+21,y+22,28,12,0.48)
        }
        line(c,'#080f1d',2.3,v,y+29,v+23,y+34,v+46,y+29)
      }
    }
    const depth=s.ground?19:13
    rect(c,'#070e1a',x,y-3,w,depth+2)
    rect(c,ramp(c,0,y,0,depth,hue,shade,'#121323'),x+1,y,w-2,depth-3)
    rect(c,'#151c26',x,y+4,w,2)
    for(let v=x+2;v<x+w-8;v+=26) {
      const panel=Math.min(25,x+w-v-2)
      rect(c,'#080f20a8',v,y+6,panel,depth-9)
      rect(c,hue,v+2,y+7,panel-4,1)
      if(panel>=15 && (s.ground || v<x+28 || v>x+w-36)) {
        line(c,wild?'#729d42':'#ecac53',1.7,v+3,y+depth-4,v+7,y+6.5)
        line(c,wild?'#adbf5b':'#ecac53',1.7,v+9,y+depth-4,v+13,y+6.5)
      }
      bolt(c,v+panel-3,y+1)
      rect(c,'#141c29',v,y-1,1,5)
    }
    rect(c,ramp(c,0,y-3,0,5,edge,hue,shade),x,y-3,w,5)
    rect(c,edge,x+0.5,y-2.6,w-1,0.9)
    for (let k=x+4;k<x+w-4;k+=13) {
      rect(c,'#091525a9',k,y-2,0.7,3)
      rect(c,'#f8ffff70',k+2,y-1,4,0.5)
    }
    if (wild) {
      for (let k=x+5;k<x+w-7;k+=7) {
        const l=Math.cos(k*12)*3
        line(c,'#345734',2.1,k,y+4,k+l,y+10+l)
        line(c,'#9ac750',1.3,k,y-1,k+2,y-4-l)
        if (l>2) cable(c,k,y+6,7,l*4,'#72a442',0.9)
      }
    }
    if (cold) {
      for(let k=x+3;k<x+w-9;k+=13) {
        line(c,'#88d8eda0',2,k,y+depth-3,k+1,y+depth+4+Math.sin(k)*5)
        rect(c,'#cef6ff99',k,y-4,7,1)
      }
    }
    for (let k=x+26;k<x+w-12;k+=114) {
      rect(c,'#050916',k,y+6,13,4)
      rect(c,light,k+1,y+7,11,1.5)
      glow(c,light,k+6,y+7,13,6,0.48)
      if (wet) glow(c,light,k+4,y-3,27,2,0.45)
    }
  }
  c.save()
  c.translate(-r.x0,0)
  paintAccess(c,layout)
  c.restore()
  for(const v of [0,r.width-1]) {
    rect(c,'#09111f',v-6,0,13,floor-27)
    rect(c,hue,v-4,0,2,floor-27)
    for(let y=19;y<216;y+=56) {
      rect(c,shade,v-6,y,12,7)
      bolt(c,v-2,y+2)
    }
    rect(c,light,v-4,69,2,27)
    glow(c,light,v,82,16,41,0.35)
  }
}

export function prepareSoloScene(game,image,{props,backgrounds}) {
  prepareProps(props)
  backgrounds[game.info.art]=image
  const plates=[]
  for(const room of game.rooms) {
    const previous=plates.at(-1)
    if(previous && previous.art===room.art) previous.end=room.x1
    else plates.push({art:room.art,start:room.x0,end:room.x1,image:backgrounds[room.art]})
  }
  const access=game.rooms.map(r=>planAccess(game.stageId,r))
  const walls=game.rooms.map(room=>surface(room.width,288,2,c=>structure(c,room,game,access[room.index])))
  const vignette=surface(512,288,1,c=>{
    rect(c,ramp(c,0,0,0,288,'#060f286b','#07152a0c','#07152a22','#06172883'),0,0,512,288)
    rect(c,ramp(c,0,0,512,0,'#09112976','#04112600','#09112970'),0,0,512,288)
  })
  const cables=surface(380,76,2,c=>{
    for(let i=0;i<4;i++) cable(c,0,-5,380,29+i*8,'#080e20bc',i===1?3:1)
    for(let i=0;i<6;i++) {
      rect(c,'#15233a',31+i*65,0,3,17+i%2*14)
      rect(c,'#0d1524',24+i*65,14+i%2*14,19,6)
      rect(c,moods[game.stageId][3],27+i*65,18+i%2*14,13,1)
    }
  })
  const truck=game.stageId==='harbor_breakout' ? surface(140,76,3,cargoTruck) : null
  return {plates,walls,access,vignette,cables,truck}
}

// The convoy backs up to the pier and departs once the rifle is issued.
// Keep the truck body in the stage's texture set so the bevels cost one draw.
function cargoTruck(c) {
  const paint=ramp(c,0,13,0,49,'#f6b665','#a95931','#6f3227','#382432')
  const steel=ramp(c,0,48,0,14,'#b2b6bd','#394054','#1b2334','#745849')
  rect(c,'#080f1c',4,51,129,14)
  rect(c,steel,3,51,128,10)
  for(let x=7;x<84;x+=5) rect(c,x%2?'#262b37':'#6b635a',x,52,3,7)
  rect(c,'#1c2031',81,11,40,44)
  rect(c,paint,83,12,36,42)
  rect(c,'#271927',80,9,40,4)
  rect(c,'#ffbe63',82,9,36,1.4)
  rect(c,'#101928',87,15,31,20)
  rect(c,ramp(c,0,17,0,16,'#7dc1cb','#264057','#142038'),89,17,28,16)
  line(c,'#b2dbde75',4,95,31,107,18)
  line(c,'#d7f7f975',1,101,32,112,18)
  rect(c,'#131e2b',108,16,2,18)
  rect(c,'#271f27',87,36,7,2)
  rect(c,'#131c2a',114,33,22,26)
  rect(c,paint,115,35,19,17)
  for(let y=39;y<50;y+=3) rect(c,'#281f28',119,y,10,1.6)
  rect(c,'#fde999',131,39,4,6)
  rect(c,steel,129,54,10,7)
  rect(c,'#192031',45,62,41,9)
  for(let x=49;x<84;x+=9) line(c,'#dda357',3,x,69,x+4,64)
  for (const x of [18,39,111]) {
    for(const [r,color] of [[11,'#070d19'],[9,'#212532'],[7,'#090d18'],[5.5,'#73717a'],[4,'#2b3340'],[2,'#b9a68b']]) {
      c.fillStyle=color
      c.beginPath()
      c.arc(x,65,r,0,Math.PI*2)
      c.fill()
    }
    line(c,'#786b62',1,x-6,60,x-4,58,x+2,57)
  }
  rect(c,'#0c1723',1,47,83,6)
  rect(c,'#be8561',2,48,80,1.5)
  rect(c,'#ff6842',1,54,4,4)
  for(let x=8;x<81;x+=16)bolt(c,x,50)
  rect(c,'#141826',91,3,10,7)
  rect(c,'#ff9d42',93,4,6,4)
}

function convoy(c,g,crate,reduced) {
  const b=g.brawl
  const t=g.time
  const loading=b.sequence && b.sequence.phase==='take'
  const arriving=clamp(1-(t-b.skirmishAt)/1.18,0,1)
  const leaving=loading ? clamp((t-b.sequence.at-0.22)/1.04,0,1) : 0
  if (leaving===1) return
  const x=crate.x+(reduced?0:158*(arriving*arriving+leaving*leaving))
  c.drawImage(g.image.truck,x-43,floor-76,140,76)
  const light=reduced?0.5:0.58+0.34*Math.sin(t*10)
  glow(c,'#ff7b33',x+53,floor-70,18,14,light)
  glow(c,'#ffc069',x+91,floor-34,24,11,0.55)
  if (!crate.broken) {
    piece(c,'armory',x,floor-43,68,46)
    glow(c,'#ffd07a',x,floor-44,41,25,0.32)
    if (b.cleared) tag(c,'J · 开箱',x,floor-73,'#ffdf76')
  }
}

function signalBoat(c,x,y,size,t) {
  c.save()
  c.translate(x,y+Math.sin(t*3)*1.3)
  c.scale(size,size)
  for (let i=0;i<15;i++) {
    const phase=(t*2.1+i/15)%1
    rect(c,'#c0ffffaa',-38-phase*67,16+Math.sin(phase*56)*1.9,6+8*phase,0.85)
  }
  piece(c,'tug',0,-4,88,76)
  const k=t%3.4
  if(k<0.26 || k>0.44 && k<0.7 || k>0.99 && k<1.88) {
    glow(c,'#41ffba',34,-26,25,25,1)
    rect(c,'#dbfff0',32,-28,4,4)
  }
  c.restore()
}

export function drawSoloDistance(c,g,cam,reduced) {
  const {time:t,image,stageId:id}=g
  rect(c,'#112039',-8,-8,528,304)
  for (const plate of image.plates) {
    if (plate.end<=cam || plate.start>=cam+512) continue
    const w=Math.max(512,plate.image.width*288/plate.image.height)
    const travel=plate.end-plate.start-512
    const shift=travel<=0?(w-512)/2:(w-512)*clamp((cam-plate.start)/travel,0,1)
    c.save()
    c.beginPath();c.rect(plate.start-cam,0,plate.end-plate.start,288);c.clip()
    c.drawImage(plate.image,-shift,0,w,288)
    c.restore()
  }
  c.drawImage(image.vignette,0,0)
  if (id==='polar_prison' && g.result==='win') {
    const age=t-g.director.clearAt
    const boat=(g.p.x-cam<256?52:301)+Math.min(1,age/5)*115
    const base=182+Math.sin(age*4.2)*1.4
    if (!reduced) for (let i=0;i<23;i++) {
      const x=boat-21-((age*49+i*27)%52)
      rect(c,'#aeebffcf',x,base+Math.sin(i*5)*3,6+i%7,0.8)
    }
    piece(c,'raft',boat,base-13,72,33)
    glow(c,'#ff962c',boat+4,base-3,42,12,0.32)
  }
  if (g.info.duo) {
    drawDuoDistance(c,g,cam,reduced,signalBoat)
    return
  }
  if (id==='harbor_breakout' && g.room.index===0) signalBoat(c,171+t*43-cam*0.6,164,0.92,t)
  if (id==='tidal_tunnel' && g.challenge.signalAt) {
    const age=t-g.challenge.signalAt
    c.save();c.globalAlpha=0.54
    signalBoat(c,-54+age*69,83,0.69,age)
    c.restore()
  }
  if(id!=='jungle_outpost') {
    const offset=(cam*0.46)%380
    for(let i=0;i<3;i++) c.drawImage(image.cables,380*i-offset,-24,380,76)
  }
  if (reduced) return
  const storm=id==='storm_bridge'
  const water=id==='tidal_tunnel'
  const lin=g.info.pilot==='lin'
  const color=storm?'#e3d9ff78':water?'#7dfffaaa':lin?'#c7ffff9d':'#ffe79e9a'
  for(let i=0;i<(storm?92:30);i++) {
    const x=(i*47.82+(t*(storm?85:13)-cam*0.24)%556+556)%556-19
    const y=(i*63.3+288+(storm?369:water?-28:lin?24:-9)*t%288)%288
    if(storm) line(c,color,0.64,x,y,x+2.4,y+9)
    else if(water) {
      c.beginPath();c.arc(x,y,1+i%3*0.38,0,6.28);c.strokeStyle=color;c.lineWidth=0.6;c.stroke()
    } else rect(c,color,x,y,i%5?1.12:2.45,1.45)
  }
  if (storm && t%6.7<0.18) rect(c,'#cacaff24',0,0,512,288)
}

function device(c,g,d) {
  const s=g.challenge, t=g.time
  const {x,y,id}=d
  const glowColor=equipment[g.info.tools[0]].tint
  const lit=s.conducting || id==='sluice' || g.room.kind!=='boss'
  if (lit && !d.spent && !d.open) glow(c,glowColor,x,y,33,33,0.48+Math.sin(t*6)*0.17)
  if (d.door) {
    const lift = d.open?clamp((t-d.at)*2.2,0,1):0
    const gate=d.door
    if (!d.open || id==='mirror') {
      line(c,'#0b1021',4,x,y,gate,y,gate,83)
      line(c,d.open?'#6fffcb':glowColor,1.5,x,y,gate,y,gate,83)
    }
    // The moving panel retracts into a lintel. The jamb and the floor
    // socket stay in the back plane when the passage has been opened.
    const [edge,hue,shade]=moods[g.stageId]
    for (const side of [-1,1]) {
      const post=gate+side*14
      rect(c,'#070f20',post-3,0,6,floor-2)
      rect(c,shade,post-2,0,4,floor-2)
      rect(c,hue,post-2,0,1,floor-2)
      line(c,'#0a1021',6,post,57,gate+side*41,28,gate+side*41,0)
      line(c,hue,1.4,post,57,gate+side*41,28,gate+side*41,0)
      for (let i=38;i<floor-3;i+=40) {
        rect(c,'#0b1221',post-4,i,8,6)
        bolt(c,post-1.3,i+1.5)
      }
      rect(c,'#101726',post-6,235,12,11)
      rect(c,hue,post-5,236,10,1)
      bolt(c,post-1,240)
    }
    rect(c,'#0a1226',gate-19,0,38,68)
    for (let yy=5;yy<53;yy+=7) rect(c,shade,gate-13,yy,26,5)
    rect(c,hue,gate-18,0,2,67)
    rect(c,'#0a1021',gate-20,54,40,19)
    rect(c,edge,gate-19,55,38,1)
    rect(c,'#06111d',gate-15,244,30,4)
    rect(c,edge,gate-14,245,28,1)
    if(lift<1) {
      if(id==='mirror') {
        line(c,'#ff29497a',10,gate,62,gate,248)
        line(c,'#ffafa1',2,gate,62,gate,248)
      } else {
        c.save()
        c.beginPath();c.rect(gate-14,61,29,187);c.clip()
        for(let row=0;row<7;row++) {
          const sy=62+row*31-lift*190
          rect(c,'#11172b',gate-11,sy,23,31)
          rect(c,ramp(c,gate-10,sy,21,0,'#8797a5','#28344b','#536284'),gate-10,sy+1,21,29)
          line(c,'#e5aa4f',2,gate-7,sy+14,gate+7,sy+6)
          bolt(c,gate-5,sy+21)
        }
        c.restore()
      }
    }
    glow(c,d.open?'#79ffd9':'#ff4253',gate,65,19,13,0.86)
    rect(c,'#0d1525',gate-14,56,28,14)
    rect(c,ramp(c,0,57,0,67,'#81939a','#172540'),gate-13,57,26,10)
    bolt(c,gate-12,59)
    bolt(c,gate+9,59)
    rect(c,d.open?'#70ffdd':'#ff5942',gate-6,60,12,4)
    if(id==='mirror' && d.open) line(c,'#64ffee',2,x,y,gate,61)
    if (!g.info.duo && (!d.open || id==='mirror')) {
      c.save()
      c.translate(x,y)
      if (id==='mirror') c.rotate(-0.52*(1-lift))
      if (id==='heatValve') glow(c,d.hits?'#54eeff':'#ff4d22',0,0,31,35,0.8)
      piece(c,id,0,0,44,44)
      c.restore()
      const mark={heatValve:'❄',shutter:'ϟ',chain:'●',mirror:'↻'}[id]
      if (!d.open) tag(c,mark,x,y-32,glowColor)
    }
    if (id==='heatValve' && d.hits===1) glow(c,'#9efaff',x,y,26,22,0.97)
    return
  }
  const hook=g.room.x0+315
  if(id==='crane') {
    piece(c,'shutter',x,y,42,42)
    line(c,'#3a5160',2.8,x,198,x,37,hook,37)
    if (t<s.liftUntil) line(c,'#72fcff',1.7,x,198,x,37,hook,37)
  } else if(id==='magnetHook') {
    piece(c,id,x,y,77,78)
    if(t<s.liftUntil) {
      for(let i=0;i<8;i++) {
        const v=238-((t*218+i*17)%138)
        rect(c,'#9fffedcd',x-47+i*13,v,1.5,9)
      }
      glow(c,'#47dfff',x,157,68,96,0.39)
    }
    if (s.broken) {
      c.save()
      const u=clamp((t-s.strippedAt)*2.2,0,1)
      const lift=196-u*89+Math.sin(u*Math.PI*2)*6
      c.translate(x+(s.stripX-x)*(1-u),lift)
      c.rotate((1-u)*0.28)
      c.beginPath();c.roundRect(-40,-21,80,37,[23,23,6,6]);c.clip()
      piece(c,'magnet',0,12,80,75)
      c.restore()
    }
  } else if (id==='pipe') {
    piece(c,id,x,y,81,89)
    if (t<s.pourUntil) {
      glow(c,'#afffff',x+21,179,45,82,0.65)
      for(let i=0;i<12;i++) rect(c,'#a3faffbd',x+10+i*2,135+(t*221+i*8)%97,1.4,11)
    }
  } else if (id==='weightChain') {
    if (s.readyAt>t) return
    line(c,'#080d1e',5,x,0,x,162)
    for(let v=6;v<149;v+=7) rect(c,'#ffc563',x-1.5,v,2,4)
    piece(c,'chain',x,y,33,33)
  } else if (id==='ballast') {
    const drop=s.readyAt>t ? Math.min(1,(t-s.fallAt)/0.36,(s.readyAt-t)*0.66):0
    piece(c,id,x,y+54*drop,71,71)
  } else if(id==='reflector') {
    c.save()
    c.translate(x,y);c.rotate(d.aligned?0:-0.42)
    piece(c,'mirror',0,0,56,56)
    c.restore()
    if (d.aligned) glow(c,'#95faff',x,y,35,15,0.83)
    if (s.reflection) {
      line(c,'#ffd8f2',8,...s.reflection[0])
      line(c,'#ff54ff',3,...s.reflection[0])
    }
  } else if (id==='towerTap'||id==='groundRod'||id==='sluice') {
    c.save()
    c.globalAlpha=d.spent?0.35:lit?1:0.72
    if(id==='groundRod') {
      c.translate(x,y)
      if(d.spent) c.rotate(-0.92)
      piece(c,'rod',0,-2,53,53)
    } else piece(c,id==='sluice'?'heatValve':'shutter',x,y,44,44)
    c.restore()
    if(lit && !d.spent) tag(c,id==='groundRod'?'↻':id==='sluice'?'◆':'ϟ',x,y-36,glowColor)
    if(t-d.at<0.45 && d.spent) {
      const e=s.target
      line(c,'#4dfffd84',14,x,y,e.x,e.y)
      line(c,'#d8fffc',3,x,y,e.x,e.y)
    }
  } else if (id==='plate') {
    if(!d.open) {
      line(c,'#b37b42',3,x,0,x,y)
      piece(c,'chain',x,y,35,35)
    }
    rect(c,'#172236',x-54,d.open?242:y+14,108,7)
    rect(c,'#ffba4c',x-52,d.open?241:y+13,104,1.6)
  } else if(id==='lift') {
    piece(c,'shutter',x,y,32,33)
    const py=d.open?141:232
    for(const edge of [x+75,x+188]) line(c,'#0b1122',1.6,edge,0,edge,py)
    rect(c,'#17192b',x+70,py,125,9)
    rect(c,'#62ecff',x+70,py,125,1.5)
  } else if(id==='box') {
    piece(c,'armory',x+(d.open?114:0),y,56,48)
  } else if(id==='iceBridge') {
    const x0=g.room.x0+681
    for(let i=0;i<22;i++) {
      const h=d.open?9+Math.sin(i*1.9)*3:6+Math.sin(t*4.7+i*0.74)*2
      rect(c,d.open?'#87cfff':'#f36b30',x0+i*11.4,d.open?248:271,11.5,h)
      rect(c,d.open?'#ddffff':'#ffe09d',x0+i*11.4,d.open?248:271,11.5,2)
    }
    if(!d.open) tag(c,'❄',x+30,230,'#97f9ff')
  }
}
function tag(c,label,x,y,tint) {
  c.save()
  c.textAlign='center'
  c.font='bold 11px "Microsoft YaHei",sans-serif'
  const w=c.measureText(label).width+10
  rect(c,'#071321f1',x-w/2,y-9,w,16)
  rect(c,tint,x-w/2,y+6,w,1)
  c.fillStyle=tint
  c.fillText(label,x,y+3)
  c.restore()
}

export function drawLessonStation(c,lesson) {
  const x=lesson.x, y=floor-31
  const active=lesson.phase!=='approach'
  const light=active?'#92ffdc':'#5bc9e9'
  rect(c,'#070e1a',x-13,y,26,31)
  rect(c,ramp(c,x-12,y,24,0,'#96a0af','#3c5066','#172839','#74879a'),x-12,y+1,24,28)
  rect(c,'#0d1c2a',x-9,y+4,18,21)
  for (const dx of [-11,8]) {
    bolt(c,x+dx,y+1)
    bolt(c,x+dx,y+26)
  }
  rect(c,light,x-7,y+5,14,2)
  glow(c,light,x,y+6,16,5,active?0.7:0.3)
  if (lesson.kind==='grenade') {
    rect(c,'#668274',x-7,y+10,14,12)
    rect(c,'#b2c5a2',x-7,y+10,14,1)
    rect(c,'#142831',x-7,y+14,14,2)
    rect(c,'#ffbc61',x-2,y+13,4,5)
  } else {
    c.save()
    c.translate(x,y+16)
    c.rotate(Math.PI/4)
    rect(c,'#31739a',-5,-5,10,10)
    rect(c,light,-4,-4,7,7)
    rect(c,'#efffff',-4,-4,3,3)
    c.restore()
  }
  if (active) tag(c,lesson.prop,x-8,floor-51,light)
}

function evacuation(c,g,age) {
  const x0=g.room.x0
  // Three connected cell blocks share a roof and foundation.
  rect(c,'#091522',x0+45,187,436,60)
  for(let i=0;i<3;i++) {
    const x=x0+120+i*143
    const travel=clamp((age-0.16*i)*2.6,0,1)
    facade(c,'block',x,floor-1,150,61)
    glow(c,'#64ffc9',x,floor-44,19,13,.58)
    c.save()
    c.beginPath()
    c.rect(x-20,floor-41,40,40)
    c.clip()
    slidingDoors(c,x,floor-41,40,40,travel)
    c.restore()
    rect(c,'#afffd6',x-9,floor-45,18,1.6)
    glow(c,'#a3ffeb',x,floor-4,34,10,0.40*travel)
  }
  rect(c,'#102032',x0+46,185,434,3)
  rect(c,'#77adc3',x0+46,185,434,1)
  // Six survivors clear the three doors in pairs. Exit on the right.
  for(let i=0;i<6;i++) {
    const door=i%3
    const run=age-0.29-door*0.16-Math.floor(i/3)*0.69
    const x=x0+120+door*143+run*(95+door*15)
    if (run<0 || x>g.room.x1+24) continue
    const fullHeight=i<3?39:36
    const distance=run*(95+door*15)
    const step=Math.floor(4*distance/(fullHeight*1.23))%4
    const height=fullHeight*(0.68+0.32*Math.min(1,run*4))
    const y=floor+height*(step%2?.06:.01)
    glow(c,'#07131f',x,floor,15,3,0.93)
    piece(c,(i<3?'runner':'diver')+step,x,y-height/2,height,height)
  }
}

function departure(c,g,cam,reduced) {
  const {stageId:id,time:t}=g
  const age=t-g.director.clearAt
  const e=g.challenge.target
  c.save()
  c.globalAlpha=0.62*(1-clamp((age-0.45)*1.1,0,1))
  c.translate(0,(floor-38-e.y)*clamp(age*3,0,1))
  if (!drawSceneUnit(c,e,t)) {
    c.translate(e.x,e.y)
    c.scale(-e.face,1)
    drawBossArt(c,e,t)
  }
  c.restore()
  if (id==='jungle_outpost') {
    const x=cam+(g.p.x-cam<256?150:354)
    rect(c,'#0a2633ed',x-60,97,120,61)
    for(let i=1;i<12;i++) line(c,'#256065',0.6,x-60+i*10,98,x-60+i*10,158)
    for(let i=0;i<=6;i++) line(c,'#256065',0.6,x-60,98+i*10,x+60,98+i*10)
    line(c,'#68fff0',1.8,x-48,144,x-22,125,x+8,133,x+40,108)
    glow(c,'#ffc74d',x+40,108,18,18,0.87)
    rect(c,'#fff7ac',x+38,106,4,4)
    tag(c,'航线 → 霓虹港',x,158,'#65ebff')
  } else if (id==='neon_harbor') {
    const side=g.p.x<cam+256 ? 1 : -1
    const x=g.p.x+side*56
    const k=age%3.4
    const pulse=k<0.26 || k>0.44 && k<0.7 || k>0.99 && k<1.88
    line(c,'#0b1925',13,x,277,x,231,x+side*43,231,x+side*43,252)
    line(c,'#64839b',9,x,277,x,231,x+side*43,231,x+side*43,252)
    line(c,'#acc7cc',1.3,x-3,271,x-3,228,x+side*43,228)
    line(c,'#17354b',4,x,217,x,239)
    for (let dx=0;dx<4;dx++) {
      rect(c,'#102737',x+dx*11*side-1,225,3,12)
      rect(c,pulse?'#8bfff8':'#338489',x+dx*11*side,226,1.5,6)
    }
    piece(c,'beacon',x,216,36,18)
    if (pulse) {
      glow(c,'#36ffee',x,216,35,31,0.78)
      glow(c,'#73ffda',g.p.x+g.p.face*9,229,13,12,0.84)
      for (let i=0;i<3;i++) {
        const radius=13+((age*31+i*9)%27)
        c.beginPath(); c.arc(x,215,radius,-2.18,-0.98)
        c.strokeStyle='#77fff9cc'; c.lineWidth=1; c.stroke()
      }
    }
  } else if (id==='polar_prison') evacuation(c,g,age)
  else if (id==='tidal_tunnel') {
    const x=cam+(g.p.x-cam<256?194:423)
    glow(c,'#7affef',x,244,66,28,0.74)
    piece(c,'hatch',x,228,91,51)
    const k=age%3.2
    const pulse=k<0.24 || k>0.44 && k<0.68 || k>0.91 && k<1.92
    line(c,'#0e1c2b',5,x+14,216,x+14,176,x,176)
    line(c,'#83a8a6',1.4,x+13,215,x+13,176,x,176)
    piece(c,'beacon',x,178,45,23)
    if (pulse) {
      glow(c,'#ffcc38',x+10,178,24,24,1)
      rect(c,'#fff8be',x+10,173,2.8,11)
    }
    if (!reduced) for(let i=0;i<15;i++) {
      const u=(age*0.77+i/15)%1
      rect(c,'#c1ffffa2',x+Math.sin(i*12)*19,232-u*67,1.3,1+u*3)
    }
  } else if(id==='storm_bridge') {
    const x=cam+445
    glow(c,'#ffcc4a',x,225,64,54,0.68+0.26*Math.sin(age*7))
    drawHero(c,{x,y:floor,pilot:'lu',ground:true,face:-1,flash:0,angle:0,protected:true},t,true)
  }
}

export function drawSoloRoom(c,g,cam,reduced) {
  const {time:t,room,gate,p}=g
  for(const r of g.rooms) {
    if(r.x1<cam || r.x0>cam+512) continue
    const wall=g.image.walls[r.index]
    if (g.stageId==='storm_bridge' && g.result==='win' && r.kind==='boss') {
      // Release the strip of deck under the leap, keeping the ocean visible in the gap.
      const drop=clamp((t-g.director.clearAt-0.69)*2.3,0,1)
      const left=295, right=406
      const scale=wall.width/r.width
      const slab=(a,b,dy)=>c.drawImage(wall,a*scale,0,(b-a)*scale,wall.height,r.x0+a,dy,b-a,288)
      slab(0,left,0)
      slab(right,r.width,0)
      if (drop<1) slab(left,right,300*drop*drop)
      for(const [x,side] of [[r.x0+left,1],[r.x0+right,-1]]) {
        for(let j=0;j<5;j++) {
          const y=247+6*j
          const len=side*(5+15*Math.abs(Math.cos(j*9.33)))
          line(c,'#060d23',3,x-side*4,y,x+len,y+len*0.61)
          line(c,'#99abd2',0.7,x-side*5,y-1,x+len,y+len*0.61-1)
        }
        glow(c,'#fc7628',x,258,26,28,(1-drop)*0.83)
      }
    } else c.drawImage(wall,r.x0,0,r.width,288)
    for(const port of r.spawnPorts) {
      if(port.x<cam-43 || port.x>cam+555) continue
      const entry=g.enemies.find(e=>e.entry && e.entry.port===port)
      portAssembly(c,g.image.access[r.index].ports[port.id],port,entry && entry.entry,t)
    }
    for(const prop of r.props) {
      if (prop.id==='armory' && g.stageId==='harbor_breakout') {
        if (room===r) convoy(c,g,prop,reduced)
        continue
      }
      if (prop.broken) continue
      const w={med:40,armory:68,lamp:53,weather:40,prow:87,recorder:54,console:57,secret:51}[prop.id]
      const h={med:39,armory:56,lamp:55,weather:40,prow:66,recorder:59,console:52,secret:48}[prop.id]
      piece(c,prop.id,prop.x,prop.y+(prop.id==='lamp'?5:0),w,h)
      glow(c,prop.id==='armory'?g.info.edge:'#e8fd94',prop.x,prop.y,w*0.78,34,0.2+0.16*Math.sin(t*8))
      if (!g.info.duo && (prop.id!=='armory' || g.brawl.cleared)) tag(c,'J',prop.x,prop.y-h*0.62-8,'#fffab8')
    }
    if(g.stageId==='prison_escape' && r.index===9) {
      rect(c,'#081426',r.x0+266,106,93,52)
      rect(c,'#153348',r.x0+267,107,91,50)
      if (r.props[0].broken) {
        const pulse=0.37+Math.sin(t*14)*0.18
        for (const offset of [91,411]) {
          const x=r.x0+offset
          glow(c,'#ff2821',x,78,64,79,pulse)
          rect(c,'#2e1930',x-8,73,16,8)
          rect(c,'#ff7b47',x-6,74,12,5)
        }
        line(c,'#87fff4',1.5,r.x0+275,146,r.x0+296,136,r.x0+316,139,r.x0+335,117,r.x0+351,127)
        tag(c,'沙海 · 假信标',r.x0+310,158,'#ff755f')
      }
    }
  }
  if(gate && gate.engaged && !g.result){
    rect(c,'#101735',gate.right-7,0,15,248)
    rect(c,'#8b8f99',gate.right-6,0,2,248)
    for(let y=36;y<floor;y+=23) {
      rect(c,'#ff7356',gate.right-3,y,7,4)
      glow(c,'#ff371b',gate.right,y,13,12,0.44)
    }
  }
  if (g.gunRoute) {
    if (!g.result && !g.finale) for (const d of g.challenge.devices) {
      if (!g.info.duo || d.door) device(c,g,d)
      if (g.info.duo) drawDuoDevice(c,g,d,reduced)
    }
    for (const pool of g.challenge.pools) {
      const color=pool.enemy?'#ff6b3c':'#aef142'
      glow(c,color,pool.x,pool.y-3,33,8,0.9)
      rect(c,color,pool.x-31,pool.y-2,62,2)
      for(let i=0;i<10;i++) rect(c,color,pool.x-27+i*6,pool.y-4-((t+i)*16%9),1.6,1.6)
    }
    for (const d of g.weaponDrops) {
      const spec=equipment[d.id]
      const y=d.y+Math.sin(t*5)*2
      glow(c,spec.tint,d.x,y,29,24,0.67)
      toolIcon(c,d.id,d.x,y,39,16)
      if (p.captured && p.captured.id!==d.id) tag(c,'E · '+Math.ceil(d.ammo),d.x,y-17,spec.tint)
    }
    if (!g.info.duo) drawBlasts(c,g,t,reduced)
    if (g.teammate && g.teammate.hp && g.teammate.ground)
      glow(c,'#020617',g.teammate.x,g.teammate.y,17,4,0.93)
    for(const e of [p,...g.enemies]) {
      if (e.x<cam-30 || e.x>cam+542 || e.entry) continue
      if (e===p ? e.ground : Math.abs(e.y+e.h-floor)<8) {
        const w=e===p?19:e.w+6
        glow(c,'#020617',e.x,e===p?p.y:floor,w,4,0.97)
      }
    }
    if(g.result==='win') {
      departure(c,g,cam,reduced)
      if (g.info.duo) drawDuoFinish(c,g,cam,reduced)
    }
  }
}

const unitSizes={
  arc:[43,42],cryo:[43,42],acid:[43,42],air:[43,42],searchlight:[44,44],mine:[29,29],
  sentry:[62,56],frostVan:[61,53],driller:[64,50],tesla:[75,81],
  magnet:[79,75],naked:[56,53],diver:[76,73],prism:[66,70]
}
const labels={guardian:'重装守卫',magnet:'磁钢重装龟',diver:'深潜防压龟',prism:'棱镜雷暴卫',warden:'冰狱典狱长'}
export function drawSceneUnit(c,e,t) {
  if (e.info.duo && drawDuoUnit(c,e,t)) return true
  if (e.kind==='insulator') return false
  const elite=e.rank==='elite'
  if (e.courier) {
    piece(c,'carrier',e.x,e.y,42,37,e.hit>0.03)
    return true
  }
  if (!elite && !Object.hasOwn(unitSizes,e.kind)) return false
  const {x,y,kind}=e
  if (kind==='searchlight') {
    const a=y+8,base=floor-a,center=x+base*Math.tan(e.angle)
    const grad=ramp(c,x,a,0,base,'#fff7b560','#ffe58a24')
    c.beginPath()
    c.moveTo(x,a);c.lineTo(center-38,floor);c.lineTo(center+38,floor);c.closePath()
    c.fillStyle=grad;c.fill()
    line(c,'#101b34',3,x,0,x,y-17)
    glow(c,'#ffdd68',center,floor,45,4,0.65)
  }
  c.save()
  c.translate(x,y)
  c.scale(-e.face,1)
  if (kind==='guardian' || kind==='warden') {
    c.scale(0.8,0.8)
    drawBossArt(c,e,t)
    if (kind==='warden') glow(c,e.armorRule==='stripped'?'#ccfeff':'#ff4b13',0,-12,25,33,0.84)
  } else {
    const key=kind==='magnet' && e.armorRule==='stripped'?'naked':kind
    const [w,h]=unitSizes[key]
    if(e.rolling) c.rotate(t*-6)
    if (kind==='searchlight') c.rotate(e.angle*e.face)
    const foot = key==='naked' ? floor-y-h/2 : e.h-h/2
    const offset=key==='magnet'?1:key==='sentry'?4:0
    piece(c,key,0,foot+offset,w,h,e.hit>0.025,e.stride)
    if (e.aiming || e.flash>0 || e.venting) glow(c,e.venting?'#ff5533':'#ffdb56',-w*0.4,-2,16,15,0.86)
    if (e.fuse) {
      glow(c,'#ff130d',0,0,28,30,0.73+Math.cos(t*47)*0.25)
      c.beginPath();c.arc(0,0,79,0,Math.PI*2);c.strokeStyle='#ff7070bc';c.lineWidth=1;c.stroke()
    } else if (e.cool<0.5 && Object.hasOwn(equipment,kind)) glow(c,'#ff714d',-18,-4,14,15,0.92)
  }
  c.restore()
  if ((elite || e.rank==='miniboss') && e.hp>0) {
    const top=y-e.h-(elite?24:7)
    const tiny=e.max===2
    const color=e.armorRule==='stripped'||e.open?'#ffcb42':elite?'#76e7ff':'#ffc461'
    rect(c,'#081528',x-25,top,50,5)
    rect(c,color,x-24,top+1,48*e.hp/e.max,3)
    if (tiny) rect(c,'#121825',x-1,top,2,5)
    if (elite) {
      const tagText=kind==='guardian'?(e.open?'撤盾':'举盾'):tiny?'耐受 '+e.hp:e.armorRule==='stripped'?'破甲':'免伤'
      tag(c,labels[kind]+' · '+tagText,x,top-10,color)
    }
  }
  return true
}

export function drawTools(c,g,reduced) {
  const t=g.time
  for (const e of g.enemies) {
    if (e.frozenUntil>t) {
      const {x,y}=e
      glow(c,'#47faff',x,y,30,30,0.75)
      for(let i=0;i<6;i++) {
        const px=x-14+i*5
        line(c,'#bfffffca',2,px,y+14,px+4,y-9-Math.cos(i*3)*9)
      }
    }
  }
  for(const f of g.effects) {
    const u=clamp((t-f.at)/f.life,0,1)
    c.save()
    c.globalAlpha*=1-u
    if(f.kind==='arc') {
      for(let j=1;j<f.links.length;j++) {
        const [x,y]=f.links[j-1], [a,b]=f.links[j]
        const points=[x,y]
        for(let k=1;k<11;k++) points.push(x+(a-x)*k/11,y+(b-y)*k/11+Math.sin(k*36+t*98)*5)
        points.push(a,b)
        line(c,'#3a7aff9a',7,...points)
        line(c,'#75ebff',3,...points)
        line(c,'#fffcff',1.3,...points)
        glow(c,'#80beff',a,b,27,27,0.96)
      }
    } else if (f.kind==='fall') {
      c.translate(f.enemy.x,f.enemy.y+u*96)
      c.rotate(7*u)
      c.translate(-f.enemy.x,-f.enemy.y)
      if (!drawSceneUnit(c,f.enemy,t)) drawRobot(c,f.enemy,t,true)
    } else if (f.kind==='welder') {
      const {x,y,dx,dy,spec}=f.cone
      for (const [color,w] of [['#ff6c1a66',9],['#ffb437',4],['#fffad7',1.4]])
        line(c,color,w,x,y,x+dx*spec.range,y+dy*spec.range)
    } else {
      const {x,y,dx,dy,spec}=f.cone
      c.translate(x,y);c.rotate(Math.atan2(dy,dx))
      const range=spec.range*(0.3+u*0.7)
      const shade=f.kind==='air'?'#ffdda5':'#83faff'
      glow(c,shade,range*0.58,0,range*0.67,spec.spread*1.6,0.63)
      for(let i=0;i<17;i++) {
        const v=(i/17+u)%1
        const h=Math.sin(i*37)*spec.spread*v
        line(c,i%3?shade:'#fffaff',1.4,range*v,h,range*v+8,h*1.08)
      }
      if(f.kind==='air') {
        c.scale(1,1.3)
        for(let n=0;n<3;n++) {
          c.beginPath();c.arc(range-53-n*14,0,49,-0.72,0.72)
          c.strokeStyle='#fff2df';c.lineWidth=2.1;c.stroke()
        }
      }
    }
    c.restore()
  }
}

export function drawToolBadge(c,g,y) {
  const {p,time:t}=g
  const {ammo,maxAmmo,id}=p.captured
  const spec=equipment[id]
  rect(c,'#041123e8',8,y,115,25)
  const active=p.useCaptured
  toolIcon(c,id,26,y+11,31,14)
  c.fillStyle=active?spec.tint:'#f3eddf'
  c.font='bold 9px "Microsoft YaHei",sans-serif'
  c.fillText((active?'◆ ':'Q ')+spec.name,44,y+11)
  c.textAlign='right'
  c.fillText(String(Math.ceil(ammo)),118,y+11)
  c.textAlign='start'
  rect(c,'#323f55',13,y+17,104,4)
  rect(c,ammo<maxAmmo/4 && Math.sin(t*14)>0?'#ff744d':spec.tint,13,y+17,104*ammo/maxAmmo,4)
}

export function drawSoloForeground(c,g,cam,reduced) {
  const light=moods[g.stageId][3]
  if (!g.brawl || g.time>g.brawl.hintUntil) {
    const dx=(1.08*cam)%200
    for(let x=-dx;x<512;x+=200) {
      cable(c,x,274,200,17,'#070d1bd9',4)
      rect(c,'#0c1320',x,268,16,28)
      rect(c,'#424c59',x+2,269,12,1)
      rect(c,light,x+5,272,6,2)
    }
  }
  if(!reduced && g.shake>3 && !g.result) {
    glow(c,'#ff6343',256,291,217,38,0.32)
  }
}
