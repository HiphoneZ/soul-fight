import { surface, line, rect, ramp, glow } from './render.js'
import { emerge } from './rail-access.js'
import { floor } from './sectors.js'
import { entryProgress, spawnExit } from './rooms.js'

// Hardware has one physical host: a deck opening, a ladder landing, a
// suspended winch or a full building. Spawn coordinates stay in room data.
const sheets = {
  'access-machines': {
    winch:[59,95,654,521], crane:[823,95,655,530],
    hatch:[12,777,745,169], cover:[781,777,744,169]
  },
  'deck-access': {
    iron:[30,214,713,286], frost:[789,213,716,287],
    jungle:[33,674,710,289], brass:[784,665,719,297]
  },
  'route-buildings': {
    bunker:[18,12,770,471], gondola:[838,64,636,413], airlock:[19,544,769,430]
  },
  'passage-wings': {
    block:[15,90,857,309], hangar:[897,55,867,344],
    foundry:[15,496,858,329], cargo:[900,519,858,306]
  }
}
const parts = {}
const halls = {
  harbor_breakout:'cargo', prison_escape:'block', polar_prison:'block',
  reactor_core:'foundry', tidal_tunnel:'foundry', moonlit_shipyard:'foundry',
  black_tide_bridge:'foundry'
}
const branch = { jungle_outpost:'bunker', neon_harbor:'gondola', tidal_tunnel:'airlock' }

async function loadSheet(name) {
  const pieces=Object.entries(sheets[name])
  if (parts[pieces[0][0]]) return
  const img=new Image()
  img.src='art/'+name+'.webp'
  await img.decode()
  for (const [id,[x,y,w,h]] of pieces) {
    const hardware=name==='deck-access' || name==='access-machines'
    const width=Math.min(w,hardware?240:id==='hangar'||id==='foundry'?786:544)
    const height=Math.round(width*h/w)
    parts[id]=surface(width,height,1,c=>{
      c.imageSmoothingQuality='high'
      c.drawImage(img,x,y,w,h,0,0,width,height)
    })
  }
}

export async function loadAccessArt(stage) {
  const jobs=[loadSheet('deck-access'),loadSheet('access-machines')]
  if (halls[stage] || stage==='cloud_spire') jobs.push(loadSheet('passage-wings'))
  if (branch[stage]) jobs.push(loadSheet('route-buildings'))
  await Promise.all(jobs)
}

export function facade(c,key,x,base,w,h) {
  c.drawImage(parts[key],x-w/2,base-h,w,h)
}

function material(stage,room) {
  if (stage==='jungle_outpost' || stage==='ivy_relay') return 'jungle'
  if (stage==='prison_escape' || stage==='polar_prison' || stage==='cloud_spire' ||
      stage==='neon_harbor' || room.art==='p2-reefglass') return 'frost'
  if (stage==='dawn_lighthouse' || stage==='black_tide_bridge' ||
      stage==='tidal_tunnel' || stage==='shipwreck_dunes') return 'brass'
  return 'iron'
}

// Allow a full-size service bay only where there is headroom and actual
// ground under the whole facade. Keep the vista open on the waterfront.
function fitsHall(stage,r,p) {
  if (!halls[stage] || p.type!=='bgShutter') return false
  if (stage==='harbor_breakout' && r.art!=='p2-yard') return false
  if (stage==='prison_escape' && r.art==='p2-panopticon') return false
  const spans=r.platforms.some(s=>s.ground && p.x-90>=s.x && p.x+90<=s.x+s.w)
  if (!spans || r.platforms.some(s=>!s.ground && s.y>floor-79 &&
      s.x<p.x+90 && s.x+s.w>p.x-90)) return false
  return !r.spawnPorts.some(q=>q!==p && Math.abs(q.x-p.x)<118 && q.y>floor-72)
}

export function planAccess(stage,room) {
  const sites=[], ports={}
  const theme=material(stage,room)
  for (const p of room.spawnPorts) {
    if (ports[p.id]) continue
    const site={x:p.x,y:floor,theme}
    if (p.type==='topRail' || p.type==='dropSlide') {
      site.kind='hoist'
      site.y=Math.min(89,p.y)
    } else if (p.type==='upperSlide') {
      site.kind='ladder'
      site.y=p.y+14
    } else if (fitsHall(stage,room,p)) {
      site.kind='bay'
      site.building=halls[stage]
      site.w=site.building==='block'?48:site.building==='cargo'?57:52
      site.h=site.building==='cargo'?47:44
      site.inset=room.art==='p2-armory'
    } else {
      site.kind=p.type==='sideDoor' || p.id==='back' || p.id==='rear' ? 'hatch' : 'stairs'
      // Two adjacent wave markers can share the same wide stairwell.
      const other=room.spawnPorts.find(q=>q!==p && q.type==='bgShutter' &&
        p.type==='bgShutter' && Math.abs(q.x-p.x)<48)
      if (other) {
        site.kind='stairs'
        ports[other.id]=site
        site.x=(p.x+other.x)/2
      }
      const deck=room.platforms.find(s=>s.ground && s.x<=site.x && site.x<=s.x+s.w)
      site.w=Math.min(other?79:site.kind==='hatch'?49:59,2*(site.x-deck.x),2*(deck.x+deck.w-site.x))
    }
    ports[p.id]=site
    sites.push(site)
  }
  return {sites,ports}
}

const paint={iron:'#e09546',frost:'#82bfd9',brass:'#ebaf54',jungle:'#90ae58'}
function ladder(c,{x,y,theme}) {
  const color=paint[theme]
  // The ladder is on the far side of the walking surface. Leave the
  // playable lip in front of the rungs and terminate both feet at the deck.
  for(let h=y+18;h<floor-5;h+=6) {
    rect(c,'#07111d',x-8,h,16,3.1)
    rect(c,'#5b6d76',x-7,h+.4,14,1)
  }
  for (const s of [-1,1]) {
    const u=x+8*s
    rect(c,'#060e1c',u-2,y+11,4,floor-y-13)
    rect(c,'#435567',u-1,y+11,1.8,floor-y-16)
    rect(c,'#0c1623',u-4,floor-7,8,4)
    rect(c,color+'88',u-3,floor-6,6,1)
    const v=x+16*s
    line(c,'#060d1d',4,u,y-3,u,y-14,v,y-18,v,y-3)
    line(c,color,1.75,u,y-3,u,y-14,v,y-18,v,y-3)
    rect(c,'#fff3cdab',v-1,y-17,1,5)
    rect(c,'#132333',v-2.5,y-6,5,3)
  }
}

function winch(c,{x,y,theme}) {
  for (const u of [x-15,x+15]) {
    line(c,'#071122',3.6,u,0,u,y-14)
    line(c,'#7c7e82',.8,u-.5,0,u-.5,y-13)
    rect(c,'#0a111f',u-4,y-21,8,7)
    rect(c,paint[theme],u-2,y-20,4,1.2)
  }
  facade(c,theme==='frost'?'crane':'winch',x,y+19,48,39)
}

function floorHatch(c,site,entry,t) {
  const {x,y,w,theme}=site
  const panel=parts[theme==='frost'?'cover':'hatch']
  const age=entry?t-entry.startedAt:0
  const open=Math.max(0,Math.min(1,(age-.09)*4,(.75-age)*6))
  const h=11,half=panel.width/2
  if (open===0) {
    c.drawImage(panel,x-w/2,y-h-1,w,h)
    return
  }
  rect(c,'#090f18',x-w/2,y-h+1,w,h-2)
  c.save()
  c.beginPath()
  c.rect(x-w/2,y-h-1,w,h)
  c.clip()
  for (const side of [-1,1]) {
    const left=side<0?x-w/2:x
    const shift=side*w*open*.35
    c.drawImage(panel,side<0?0:half,0,half,panel.height,left+shift,y-h-1,w/2,h)
  }
  c.restore()
}

export function paintAccess(c,layout) {
  for (const site of layout.sites) {
    const {kind,x,y,theme,w}=site
    if (kind==='ladder') ladder(c,site)
    if (kind==='hoist') winch(c,site)
    if (kind==='stairs') facade(c,theme,x,y-1,w,w*.405)
    if (kind==='bay') {
      // The armory has a continuous ventilated base. Seat just the
      // jambs in that wall, keeping the original 48 px shutter travel.
      c.save()
      if(site.inset){
        c.beginPath()
        c.rect(x-36,y-62,72,62)
        c.clip()
      }
      facade(c,site.building,x,y-1,176,70)
      c.restore()
    }
  }
}

// Use the same aperture for the moving shutter and the fighter behind it.
// The instructor has a separate cinematic cue without a spawn port. Its
// clock runs backwards as the door closes (see drawSoloRoom).
export function bayLift(entry,time) {
  if (!entry) return 0
  const age=time-entry.startedAt
  if (!entry.port) return entryProgress(age)
  // Start moving 30 ms before the first boots show. Each stroke takes
  // 45% of the walk-in, with a pause at full height across the threshold.
  const u=Math.min(1,entryProgress(age+.03)/.45,(1-entryProgress(age))/.45)
  return u*u*(3-2*u)
}

// Only moving parts and entry warnings are painted each frame.
export function signalEntry(c,site,port,entry,t) {
  const {kind,x,y}=site
  if (kind==='hatch') floorHatch(c,site,entry,t)
  const lightX=kind==='stairs'?port.x:x
  const lightY=kind==='hoist'?y-6:kind==='ladder'?y-16:kind==='bay'?y-54:y-9
  if (!entry) {
    if (kind==='bay') rect(c,'#76382b',x-3,lightY,6,1.5)
    return
  }
  const elapsed=t-entry.startedAt
  const on=entry.phase==='warning' && Math.sin(elapsed*36)>0
  const color=on?'#fff6b6':'#ff5039'
  const progress=entryProgress(elapsed)
  if (kind==='hoist') {
    const exit=spawnExit(port)
    const endX=port.x+progress*(exit.x-port.x)
    const endY=port.y+progress*(exit.y-port.y)-7
    if (endY>y+18) {
      line(c,'#080d1a',2.6,x,y+17,endX,endY)
      line(c,'#aba28c',.8,x,y+17,endX,endY)
    }
  }
  glow(c,'#ff3625',lightX,lightY,20,13,on ? .92 : .51)
  rect(c,'#401f1f',lightX-5,lightY-2,10,5)
  rect(c,color,lightX-3.5,lightY-.6,7,1.9)
  if (kind!=='hoist') glow(c,'#ff6228',lightX,y-3,19,4,.48)
}

// The first part of a walk-in comes from the access below the deck. Clip
// below the walking surface before transforming the actor, never its hitbox.
export function enterDeck(c,g,e) {
  const {port,startedAt}=e.entry
  if(g.rail)return emerge(c,g,e,entryProgress(g.time-startedAt))
  if (port.type==='topRail' || port.type==='dropSlide') return
  const site=g.image.access[g.room.index].ports[port.id]
  // Airborne reinforcements launched from a moving boss have no floor port.
  if (!site) return
  const u=entryProgress(g.time-startedAt)
  if (site.kind==='bay') {
    // Once the fighter has stepped forward the door passes behind them.
    if (u<.5) {
      const h=site.h*bayLift(e.entry,g.time)
      c.beginPath()
      c.rect(site.x-site.w/2,site.y-2-h,site.w,h)
      c.clip()
    }
    return
  }
  const rise=Math.max(0,1-u*1.4)
  if (!rise) return
  c.beginPath()
  c.rect(e.x-73,0,146,site.y-1)
  c.clip()
  c.translate((port.x-e.x)*rise,43*rise*rise)
}

export function routeBuilding(c,stage,x,y,color) {
  const key=branch[stage]
  if (key==='gondola') {
    for (const a of [x-14,x+14]) {
      line(c,'#070e1b',4,a,0,a,y-59)
      line(c,'#827898',1.05,a-.5,0,a-.5,y-59)
      rect(c,'#4e3c59',a-3,y-78,6,8)
      rect(c,'#ed8c50',a-3,y-77,6,1)
    }
    facade(c,key,x,y-2,96,65)
  } else if (key==='bunker') {
    facade(c,key,x-3,y-2,124,79)
  } else {
    // A pressure lock is tied into the pipework of the tunnel wall.
    for(const u of [x-41,x+40]){
      line(c,'#07162a',9,u,0,u,y-47)
      line(c,'#366469',6,u,0,u,y-47)
      line(c,'#a0a270',1,u-2,0,u-2,y-47)
      for(let k=35;k<y-50;k+=42)rect(c,'#18333d',u-6,k,12,6)
    }
    facade(c,key,x,y-2,128,73)
  }
  const lamp=y-(key==='gondola'?44:key==='airlock'?46:43)
  glow(c,color,x,lamp,18,11,.89)
  rect(c,'#091724',x-6,lamp-2,12,5)
  rect(c,color,x-5,lamp-1,10,2.5)
}
