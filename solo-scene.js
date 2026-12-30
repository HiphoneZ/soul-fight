import { panorama, drawPanorama } from './panorama.js'
import { drawSun, drawHarbor, prepareSunArt } from './sun-art.js'
import { ceilingGuns, drawAdmiral, fitArmor } from './admiral-art.js'
import { buildHoist, drawHoist, gantry } from './hoist-art.js'
import { skyRig, drawSkyGuard } from './sky-art.js'
import { canopyBeam, prepareHive, drawHive, relayAntenna } from './hive-art.js'
import { drawHulk, drawBorer, prepareCrawler } from './borer-art.js'
import { prepareShell, drawCrab } from './pincer-art.js'
import { railId } from './rail-route.js'
import { railSheets } from './rail-atlas.js'
import { buildRailArt, railDistance, railRoom, railUnit } from './rail-art.js'
import { dunePlate, drawCover, sandWake } from './dune-art.js'
import { paintTerrain, terrainArt } from './terrain-art.js'
import { canopy } from './rope-entry.js'
import { surface, line, glow, ramp, rect, hudText } from './render.js'
import { prepareSix } from './martial-art.js'
import { readArt, prepareAtlas, piece, fighterFrame } from './solo-art.js'
import { drawHero, drawRobot } from './sprites.js'
import { prepareSiege } from './siege-atlas.js'
import { drawCrew } from './siege-art.js'
import { loadReactorScene, prepareProps, prop, slidingDoors } from './reactor-art.js'
import { portAssembly, drawBlasts } from './scene-reactor.js'
import { drawBossArt } from './boss-art.js'
import { prepareAircraft, aircraft, drawPostPairs, groundUnit } from './flight-art.js'
import { buildGuard, buildWarden, drawSentry, drawLintel } from './sentry-art.js'
import { floor } from './sectors.js'
import { loadAccessArt, paintAccess, planAccess, facade } from './entry-art.js'
import { equipment } from './equipment.js'
import { drawDuoDevice, drawDuoUnit, drawDuoDistance, drawDuoFinish, airlock, toolIcon } from './duo-art.js'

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
      'officer-steps','p4-form','toss-crew','toss-'+info.pilot,'officer-falls','chest-recoil','flurry-impact','flurry-'+info.pilot,'aerial-strikes',
      'crew','boarders','sidearms',...(info.blade==='cleaver'
        ? ['pier-captain','lu','dao','staff','jab-lu','backfist-lu','steel-lu','burst-lu','burst-dao','torrent-kick','torrent-lu','torrent-cross','torrent-crew']
        : ['ice-instructor','instructor-recoil','lin','lin-counters','crosscut-lin','burst-lin','burst-twin','twin-step','twin-cut','twin-edge','twin-kick','twin-flow',
          'spin-lin','spin-rivals','swallow-vault','swallow-strike','swallow-crew'])]
    : ['infantry','motors']
  if (info.mode!=='brawl' && (info.pilot==='lin' || info.stageId==='neon_harbor')) sheets.push('coast')
  if (info.stageId==='polar_prison') sheets.push('rescue','twin-flow','twin-step','twin-cut','burst-twin')
  if (info.duo) sheets.push('patrol','armor','elite','parts')
  const extra=info.stageId==='shipwreck_dunes'
    ? {drop:'boarding-party',ribs:'ship-ribs',ship:'stranded',salvage:'salvage',bluffs:'windcut',
       hillside:'dune-shoulder',rider:'dune-courier',engine:'dune-engine',bits:'dune-crown',bogies:'dune-bogies'}
    : info.stageId==='ivy_relay' ? {drop:'boarding-party',branch:'overhang',hangars:'hive-hangars'} : {}
  if(info.stageId===railId)Object.assign(extra,railSheets)
  if(info.model==='guard' || info.reinforcementBossArt==='jungle_outpost')
    Object.assign(extra,{bulwark:'bunker-bulwark',pistons:'bunker-pistons'})
  if(info.model==='warden')Object.assign(extra,{
    winch:'prison-winch',howitzer:'siege-cannon',loader:'siege-mech',rig:'siege-kit',gunCrew:'siege-crew',bore:'siege-bore',gateSheet:'siege-gate',barracks:'siege-block',nose:'siege-front'
  })
  if(info.model==='hunter' || info.model==='kite')extra.taps='flight-anchors'
  if(info.model==='hunter')Object.assign(extra,{hull:'harbor-manta',bank:'harbor-bank'})
  if(info.model==='kite')extra.nodes='bridge-kestrel'
  if(info.model==='welder')Object.assign(extra,{slew:'yard-slew',forging:'yard-tools'})
  if(info.model==='angel')Object.assign(extra,{feathers:'spire-plumes',turbine:'spire-impeller'})
  if(info.model==='admiral')Object.assign(extra,{mantle:'admiral-mantle',limbs:'admiral-limbs',arsenal:'admiral-arsenal',orders:'last-orders',general:'chase-helan',admiral:'story-admiral',pilots:'story-pilots',crown:'solar-crown'})
  if(info.model==='eclipse')Object.assign(extra,{signalFleet:'dawn-fleet',mantle:'solar-hull',pistons:'solar-forge',shutters:'solar-jaws',crown:'solar-crown',drive:'solar-drive',rescue:'chase-rescue',pilots:'story-pilots',signal:'wrist-signal'})
  if(info.model==='crab')Object.assign(extra,{shell:'pincer-shell',jaws:'pincer-joints',bearing:'pincer-bearings'})
  if (info.mode==='brawl') {
    extra.roving='burst-roving'
    extra.follow='follow-through'
    extra.disarm='disarm-'+info.pilot
    extra.disarmInsets='disarm-inserts'
  }
  // The first sliver of the next room is drawn into the seam while the
  // player is still fighting. Keep its panorama decoded, like late boss art.
  const retain=info.mode==='brawl' || info.stageId===railId || ['crab','drill','hive','angel','welder','admiral','eclipse'].includes(info.model)
  const sceneImage = retain
    ? async name=>createImageBitmap(await readArt(name))
    : readArt
  const [props,pairs,extras,terrain] = await Promise.all([
    loadReactorScene(true,info.duo),
    Promise.all(names.map(async(name)=>[name,await sceneImage(name)])),
    Promise.all(Object.entries(extra).map(async([key,file])=>[key,await sceneImage(file)])),
    terrainArt(info.stageId,readArt),loadAccessArt(info.stageId),
    info.mode==='brawl' && prepareSix(info.pilot),
    ...['works','gear',...sheets].map(prepareAtlas)
  ])
  return { props, terrain, extras:Object.fromEntries(extras), backgrounds:Object.fromEntries(pairs) }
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
function structure(c,r,g,layout,extras,terrain) {
  if (g.stageId==='shipwreck_dunes') dunePlate(c,r,extras)
  else {
    if (g.stageId==='ivy_relay'){
      if(r.kind==='boss')canopyBeam(c,extras)
      else canopy(c,r,extras)
    }
    paintTerrain(c,r,g.stageId,terrain,moods[g.stageId],layout.sites)
  }
  c.save()
  c.translate(-r.x0,0)
  paintAccess(c,layout)
  c.restore()
}

export function prepareSoloScene(game,image,{props,backgrounds,extras,terrain}) {
  prepareProps(props)
  backgrounds[game.info.art]=image
  if(game.rail)return buildRailArt(game,backgrounds,extras)
  if(game.info.model==='admiral')extras.window=backgrounds['p3-darksun']
  if(game.info.model==='eclipse'){
    extras.sky=backgrounds['p3-horizon']
    extras.tower=backgrounds['p3-fresnel']
    prepareSunArt(extras,terrain)
  }
  prepareAircraft(extras)
  if(extras.hangars)prepareHive(extras)
  if(extras.feathers)skyRig(extras)
  if(extras.slew)buildHoist(extras)
  if(extras.limbs)fitArmor(extras)
  if(extras.bulwark)extras.guard=buildGuard(extras)
  if(extras.winch){
    extras.warden=buildWarden(extras)
    prepareSiege(extras)
  }
  if(game.info.model==='crab')prepareShell(extras)
  if(game.info.model==='drill')prepareCrawler(extras)
  const plates=[]
  for(const room of game.rooms) {
    const previous=plates.at(-1)
    if(previous && previous.art===room.art) previous.end=room.x1
    else plates.push({art:room.art,start:room.x0,end:room.x1,image:backgrounds[room.art]})
  }
  const access=game.rooms.map(r=>planAccess(game.stageId,r))
  const walls=game.rooms.map(room=>surface(room.width,288,2,c=>structure(c,room,game,access[room.index],extras,terrain)))
  const vignette=surface(512,288,1,c=>{
    // Reserve the deepest values for real doorways and pits.
    const exposure={shipwreck_dunes:.08,jungle_outpost:.22,polar_prison:.28,
      ivy_relay:.21,cloud_spire:.2,storm_bridge:.33,tidal_tunnel:.34}
    c.globalAlpha=exposure[game.stageId] || .53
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
  const stops=panorama(plates)
  return {plates,walls,access,vignette,cables,truck,extras,stops}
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

function lampOn(t) {
  const k=t%3.4
  return k<.26 || k>.44 && k<.7 || k>.99 && k<1.88
}

// Follow the open-water corridor in the cliff panorama. The boat recedes
// towards the horizon, behind the next cliff, before the elevator comes in.
function cliffBoat(c,t,shift) {
  const u=clamp((t-1.1)/4.9,0,1)
  const x=319+213*u-shift,y=184-48*u,scale=.48-.31*u
  signalBoat(c,x,y,scale,t)
  if (t>1.4 && t<4.1) {
    for(let i=0;i<3;i++) {
      const k=(t+i*.29)%.82/.82
      const tx=473+(x-473)*k,ty=76+(y-76)*k
      line(c,'#ffae80',.9,tx,ty,tx+5,ty-3)
    }
  }
}

// The relief tug is on the surface. Below it, only the green flashes
// refracting through the tunnel's observation glass are visible.
function underwaterSignal(c,t) {
  if (t>=5.28 || !lampOn(t)) return
  const x=167+41*t
  c.save()
  c.beginPath()
  c.moveTo(x-8,27);c.lineTo(x+9,27)
  c.lineTo(x-5,172);c.lineTo(x-88,172);c.closePath()
  c.fillStyle=ramp(c,0,40,0,132,'#bffffd38','#55ffcb30','#4aefde00')
  c.fill()
  c.restore()
  glow(c,'#43ffba',x-14,74,47,23,.83)
  glow(c,'#c0fff4',x-14,74,9,4,.94)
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
  for(let i=0;i<8;i++) {
    const u=(i*.11+t*.57)%1
    line(c,'#cefbffb0',1.1,-43+u*66,25, -34+u*66,25+Math.sin(i)*1.2)
  }
  if(lampOn(t)) {
    glow(c,'#41ffba',34,-26,25,25,1)
    rect(c,'#dbfff0',32,-28,4,4)
  }
  c.restore()
}

export function drawSoloDistance(c,g,cam,reduced) {
  if(g.rail)return railDistance(c,g,cam,reduced)
  const {time:t,image,stageId:id}=g
  rect(c,'#112039',-8,-8,528,304)
  drawPanorama(c,image,cam,(plate,shift)=>{
    if (plate.art==='p3-cliff') cliffBoat(c,t,shift)
    if (plate.art==='p3-horizon') {
      c.save()
      c.translate(-shift,0)
      drawHarbor(c,image.extras,t,reduced)
      c.restore()
    }
  })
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
    drawDuoDistance(c,g,cam,reduced)
    return
  }
  if (id==='harbor_breakout' && g.room.index===0) signalBoat(c,171+t*43-cam*0.6,164,0.92,t)
  if (g.room.id==='seaWindow' && g.challenge.signalAt) underwaterSignal(c,t-g.challenge.signalAt)
  if(id!=='jungle_outpost' && id!=='polar_prison' && id!=='storm_bridge' && id!=='harbor_breakout') {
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
    for(const rail of [x-21,x+22]){
      line(c,'#151930',4,rail,63,rail,94)
      line(c,'#b4def5',1.3,rail,63,rail,94)
    }
    piece(c,id,x,y,81,89)
    if (t<s.pourUntil) {
      glow(c,'#afffff',x+21,179,45,82,0.65)
      for(let i=-8;i<=8;i++){
        const fall=(t*3.2+i*.31+4)%1
        const px=x+21+i*(.67+4.9*fall)
        const py=132+fall*75
        line(c,'#a3faffbc',1.5,px,py,px+i*.66,py+10)
        glow(c,'#76ffff',px,py,7,14,.7*fall)
      }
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
  } else if(id==='towerTap' || id==='groundRod'){
    groundUnit(c,g,d,lit)
    if(lit && !d.spent)tag(c,id==='groundRod'?'↻':'ϟ',x,y-40,glowColor)
  } else if (id==='sluice') {
    // A fixed flanged riser in front of the bridge hinge. The wheel is
    // separate from the outlet, so the jet still has a source once melted.
    const age=d.spent?t-d.at:0
    rect(c,'#191629',x-10,y-3,20,floor-y+3)
    rect(c,ramp(c,x-8,y,16,0,'#754030','#f7ca74','#8e5047','#32253d'),x-8,y-2,16,floor-y+2)
    rect(c,'#171528',x-16,floor-6,32,6)
    rect(c,'#bc7348',x-15,floor-5,30,3)
    for(const dx of [-12,12])rect(c,'#ffe996',x+dx-1.3,floor-6,2.6,2.5)
    line(c,'#25172b',14,x+3,y+3,x+16,y-3)
    line(c,'#b16b46',9,x+3,y+2,x+16,y-4)
    line(c,'#ffe18a',1.5,x+3,y-1,x+16,y-7)
    if(!d.spent || age<.24) {
      c.save()
      c.translate(x,y+3)
      c.rotate(age*6)
      const w=38*(1-age*3)
      piece(c,'heatValve',0,0,w,w)
      c.restore()
      if(!d.spent) {
        glow(c,glowColor,x-18,y+2,12,13,.77)
        tag(c,'◆',x-23,y+1,glowColor)
      }
    }else rect(c,'#10192b',x-6,y+4,12,7)
    if(d.spent && age<.74) {
      const e=s.target
      const u=Math.min(1,age*8),w=Math.min(1,(.74-age)*3.5)
      for(let i=-3;i<=3;i++){
        const dx=16+(e.x-x-24)*u
        const dy=-3+(e.y+47-y)*u+Math.sin(40*age+i)*5+i*3
        c.beginPath()
        c.moveTo(x+14,y-4)
        c.quadraticCurveTo(x+.54*dx,y-25+i*3,x+dx,y+dy)
        c.strokeStyle=i%2?'#4acfffab':'#d8fffc'
        c.lineWidth=(i%2?5:2.5)*w
        c.stroke()
      }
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
    const phase=(distance/(fullHeight*1.23))%1
    const step=Math.floor(4*phase+.5)%4
    const height=fullHeight*(0.68+0.32*Math.min(1,run*4))
    glow(c,'#07131f',x,floor,15,3,0.93)
    piece(c,(i<3?'runner':'diver')+step,x,floor-height/2,height,height,false,phase)
  }
}

function departure(c,g,cam,reduced) {
  const {stageId:id,time:t}=g
  const age=t-g.director.clearAt
  // Giant machines have their own wreck and departure in the room layer.
  if(g.info.model==='welder')drawHoist(c,g,g.challenge.target,t,reduced)
  else if(g.image.extras.vanes)drawSkyGuard(c,g,g.challenge.target,t,reduced)
  else if(g.image.extras.pods)drawHive(c,g,g.challenge.target,t,reduced)
  else if(g.image.extras.flight)aircraft(c,g.challenge.target,t,g)
  else if(!g.bossInfo.giant) {
    const e=g.challenge.target
    c.save()
    c.globalAlpha=0.62*(1-clamp((age-0.45)*1.1,0,1))
    if(e.kind!=='guardian' && e.kind!=='warden')c.translate(0,(floor-38-e.y)*clamp(age*3,0,1))
    if (!drawSceneUnit(c,e,t,g)) {
      c.translate(e.x,e.y)
      c.scale(-e.face,1)
      drawBossArt(c,e,t)
    }
    c.restore()
  }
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
    const box=x+side*44
    rect(c,'#13222d',box-13,208,26,27)
    rect(c,'#6b8990',box-11,210,22,23)
    rect(c,'#11232b',box-9,212,18,12)
    rect(c,pulse?'#99ffeb':'#488997',box-7,214,14,4)
    rect(c,pulse?'#ffc14e':'#9b6532',box-7,220,7,2)
    if(age>.4)tag(c,'南岸熔炉 · 供电',box,258,'#a4fff9')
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
    const step=clamp((age-.09)/.58,0,1)
    const x=cam+535-step*90
    const guard=step>=1
    if(guard)glow(c,'#ffcc4a',x,225,64,54,.68+.26*Math.sin(age*7))
    drawHero(c,{x,y:floor,pilot:'lu',ground:true,face:-1,flash:0,angle:0,protected:guard,
      moving:!guard,stride:(step*90/(.103*512))%1},t,true)
  }
}

export function drawSoloRoom(c,g,cam,reduced) {
  const {time:t,room,gate,p}=g
  const view=g.rail && g.rail.view
  const left=view?view.x:cam
  const right=left+(view?512/view.zoom:512)
  for(const r of g.rooms) {
    if(r.x1<left || r.x0>right+(g.rail?48:0))continue
    if(g.rail){
      railRoom(c,g,r,cam,reduced)
      continue
    }
    if(r.kind==='boss' && g.info.model==='drill')drawHulk(c,g,r)
    const wall=g.image.walls[r.index]
    if(r.id==='survey')c.drawImage(g.image.extras.siege.block,r.x0+395,0,356,248)
    if(r===room && g.watch?.walkways){
      // Bring the ice shelves back into view as the gantry clears the lane.
      const cut=wall.height*248/288
      if(g.watch.walkways<1){
        c.save()
        c.globalAlpha*=1-g.watch.walkways
        c.drawImage(wall,0,0,wall.width,cut,r.x0,0,r.width,248)
        c.restore()
      }
      c.drawImage(wall,0,cut,wall.width,wall.height-cut,r.x0,248,r.width,40)
      continue
    }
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
    // The duel camera can see a short run of deck outside the movement
    // limits. Use a section of the same floor, without another entrance.
    if(g.brawl && room.index===9 && r===room && g.brawl.showdown){
      const w=100, sw=wall.width*w/r.width
      c.drawImage(wall,0,0,sw,wall.height,r.x1,0,w,288)
    }
    if(r.id==='release')drawLintel(c,r)
    if(r.id==='skyline')drawPostPairs(c,g,r)
    if(r.kind==='boss' && (g.stageId==='cloud_spire'||g.stageId==='moonlit_shipyard'))airlock(c,g,r)
    if(r.covers.length && r.id!=='survey') drawCover(c,r,g.image.extras,t)
    for(const port of r.spawnPorts) {
      if(port.x<cam-43 || port.x>cam+555) continue
      const entry=g.enemies.find(e=>e.entry && e.entry.port===port)
      const d=g.brawl && g.brawl.showdown
      const gate=d && d.shutter && room===r && port.id==='a' && t-d.shutter.startedAt<1.55
      if(gate){
        const age=t-d.shutter.startedAt
        portAssembly(c,g.image.access[r.index].ports[port.id],port,d.shutter,d.shutter.startedAt+Math.min(age,1.9-age))
      }else portAssembly(c,g.image.access[r.index].ports[port.id],port,entry && entry.entry,t)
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
      if (!r.props[0].broken) {
        const x=r.x0+267, d=g.brawl.showdown
        const active=d && d.phase!=='won' && d.phase!=='ko'
        const cleared=d && !active
        const tone=active?'#ff857f':cleared?'#84ffad':'#5cfaff'
        c.save()
        c.translate(x,107)
        for(let i=2;i<50;i+=4)rect(c,'#0e2738',0,i,91,1)
        rect(c,tone,5,5,3,3)
        rect(c,tone,11,5,16,3)
        for(let i=0;i<6;i++)rect(c,tone,65+i*3,9-i,2,i+1)
        rect(c,'#081629',12,14,29,29)
        fighterFrame(c,'ice-instructor'+(active?2:0),26,42,27)
        c.fillStyle=tone
        c.font='bold 8px "Microsoft YaHei",sans-serif'
        c.textAlign='left'
        c.fillText(active?'封锁中':cleared?'已解锁':'警戒',47,29)
        rect(c,tone,47,34,30,1)
        rect(c,tone,47,37,15,1)
        c.restore()
      } else {
        const pulse=reduced?.37:.37+Math.sin(t*10)*.18
        for (const offset of [91,411]) {
          const x=r.x0+offset
          glow(c,'#ff2821',x,78,64,79,pulse)
          rect(c,'#2e1930',x-8,73,16,8)
          rect(c,'#ff7b47',x-6,74,12,5)
        }
        for(let j=0;j<8;j++)line(c,'#215067',.6,r.x0+272+j*11,108,r.x0+272+j*11,155)
        for(let j=0;j<5;j++)line(c,'#215067',.6,r.x0+268,111+j*10,r.x0+357,111+j*10)
        line(c,'#87fff4',1.5,r.x0+275,146,r.x0+296,136,r.x0+316,139,r.x0+335,117,r.x0+351,127)
        for(const [xx,y] of [[296,136],[316,139],[335,117]]){
          glow(c,'#ff2929',r.x0+xx,y,10,10,pulse+.31)
          rect(c,'#ff3939',r.x0+xx-2,y-2,4,4)
          rect(c,'#fff3be',r.x0+xx-1,y-1,2,2)
        }
        tag(c,'沙海 · 假信标',r.x0+310,158,'#ff755f')
      }
    }
  }
  if(!g.rail && !g.watch && gate && gate.engaged && !g.result){
    rect(c,'#101735',gate.right-7,0,15,248)
    rect(c,'#8b8f99',gate.right-6,0,2,248)
    for(let y=36;y<floor;y+=23) {
      rect(c,'#ff7356',gate.right-3,y,7,4)
      glow(c,'#ff371b',gate.right,y,13,12,0.44)
    }
  }
  if (g.gunRoute) {
    if(room.kind==='boss' && g.info.model==='admiral')ceilingGuns(c,g)
    if(room.kind==='boss' && g.info.model==='welder')gantry(c,g,g.challenge.target,t)
    if(g.sunBoards && !g.result)drawSun(c,g,reduced)
    if(room.id==='sluice')drawCrab(c,g,reduced)
    if(room.kind==='boss' && g.info.model==='hive')relayAntenna(c,room,t,g.result==='win'?t-g.director.clearAt:0)
    if(g.info.model==='drill' && room.kind==='boss')drawBorer(c,g,reduced)
    if (!g.result && !g.finale) for (const d of g.challenge.devices) {
      if(d.id==='counterCable')continue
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
      if (e===p ? e.ground : Math.abs(e.y+e.h-(e.followsGround?e.base+14:floor))<8) {
        const w=e===p?19:e.w+6
        glow(c,'#020617',e.x,e===p?p.y:e.followsGround?e.base+14:floor,w,4,0.97)
      }
    }
    if(g.stageId==='shipwreck_dunes' && !reduced) sandWake(c,g,t)
    if(g.result==='win' && !g.rail) {
      if(g.info.model==='welder')drawDuoDevice(c,g,g.challenge.devices[0],reduced)
      departure(c,g,cam,reduced)
      if (g.info.duo) drawDuoFinish(c,g)
    }
  }
}

const unitSizes={
  arc:[43,42],cryo:[43,42],acid:[43,42],air:[43,42],searchlight:[44,44],mine:[29,29],
  sentry:[62,56],frostVan:[61,53],driller:[64,50],tesla:[75,81],
  magnet:[79,75],naked:[56,53],diver:[76,73],prism:[66,70]
}
const labels={guardian:'重装守卫',magnet:'磁钢重装龟',diver:'深潜防压龟',prism:'棱镜雷暴卫',warden:'冰狱典狱长'}
export function drawSceneUnit(c,e,t,g,reduced=false) {
  if(e.role && g.watch && drawCrew(c,g,e))return true
  if(e.suit){drawAdmiral(c,g,e,t,reduced);return true}
  if(e.hoist){drawHoist(c,g,e,t,reduced);return true}
  if(e.vane){drawSkyGuard(c,g,e,t,reduced);return true}
  if(e.hive){drawHive(c,g,e,t,reduced);return true}
  if(e.kind==='boss' && g.image.extras.flight){aircraft(c,e,t,g);return true}
  if(e.kind==='railCart' || e.kind==='railGuard')return railUnit(c,e,t,g)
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
  if (kind==='guardian' || kind==='warden') drawSentry(c,e,t,g)
  else {
    c.save()
    c.translate(x,y)
    c.scale(-e.face,1)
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
    c.restore()
  }
  if ((elite || e.rank==='miniboss') && e.hp>0) {
    const top=y-e.h-(elite?24:7)
    const tiny=e.max===2
    const color=e.armorRule==='stripped'||e.open?'#ffcb42':elite?'#76e7ff':'#ffc461'
    rect(c,'#081528',x-25,top,50,5)
    rect(c,color,x-24,top+1,48*e.hp/e.max,3)
    if (tiny) rect(c,'#121825',x-1,top,2,5)
    if (elite) {
      const tagText=kind==='guardian'?(e.open?'撤盾':e.rush && !e.rush.stopped?'盾冲':'举盾'):tiny?'耐受 '+e.hp:e.armorRule==='stripped'?'破甲':'免伤'
      const label=kind==='warden' && e.armorRule==='stripped'?'破甲 ×2.5':tagText
      const center=kind==='warden'||kind==='guardian'?clamp(x,g.displayCamera+66,g.displayCamera+446):x
      tag(c,labels[kind]+' · '+label,center,top-10,color)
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
      if(f.train)c.translate(f.enemy.x-118*u*u,f.enemy.y-38*u+198*u*u)
      else c.translate(f.enemy.x,f.enemy.y+u*96)
      c.rotate((f.train?-3.2:7)*u)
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

export function drawToolBadge(c,hero,x,midY,time,pilotColor) {
  const {ammo,maxAmmo,id}=hero.captured
  const spec=equipment[id]
  const low=ammo<maxAmmo/4 && Math.sin(time*14)>0
  rect(c,'#bddeff40',x+5,midY-7,130,.4)
  toolIcon(c,id,x+16,midY,24,11)
  if(hero.useCaptured)rect(c,spec.tint,x+5,midY+5.6,22,1)
  hudText(c,spec.name,x+30,midY,7.6,hero.useCaptured?spec.tint:pilotColor,'left',36)
  rect(c,'#42516a',x+69,midY-1.8,47,3.6)
  rect(c,low?'#ff744d':spec.tint,x+69,midY-1.8,47*ammo/maxAmmo,3.6)
  const count=Math.max(1,Math.ceil(ammo-1e-8))
  hudText(c,String(count),x+135.5,midY,9.3,spec.tint,'right')
}

export function drawSoloForeground(c,g,cam,reduced) {
  if(!reduced && g.shake>3 && !g.result) {
    glow(c,'#ff6343',256,291,217,38,0.32)
  }
}
