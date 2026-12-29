import { facade } from './entry-art.js'
import { deckY, groundY } from './dune-surface.js'
import { glow, line, ramp, rect, surface } from './render.js'

// Banks, ledges and landmarks are cut once at load time. The upper lip of a
// platform always follows the game coordinates, including over a real gap.
const crops={
  karst:[
    [32,67,1468,157],[16,304,644,277],[664,290,870,300],
    [14,619,543,362],[511,783,354,196],[887,809,634,174]
  ],
  glacier:[
    [31,64,1470,157],[15,314,785,284],[747,292,777,305],
    [11,657,332,311],[364,687,438,280],[830,789,695,180]
  ],
  mangrove:[
    [30,36,1474,189],[9,308,753,309],[775,333,753,284],
    [9,658,362,331],[387,714,504,275],[914,792,613,198]
  ],
  quayside:[
    [39,43,1458,139],[34,241,1467,133],[14,428,733,259],
    [781,428,741,259],[773,741,749,251],[22,742,710,250]
  ],
  bulkhead:[
    [33,48,1470,111],[32,224,1470,125],[19,424,724,258],
    [793,425,725,259],[19,739,713,252],[785,739,734,252]
  ],
  foundry:[
    [29,48,1478,136],[31,249,1473,130],[17,449,724,239],
    [793,449,725,239],[12,737,729,272],[783,737,748,272]
  ],
  admiralty:[
    [27,55,1482,114],[26,235,1486,122],[15,425,723,239],
    [788,425,735,237],[15,726,727,263],[786,726,738,264]
  ]
}

const kits={
  harbor_breakout:['quayside'],jungle_outpost:['karst'],neon_harbor:['quayside'],
  prison_escape:['bulkhead'],polar_prison:['glacier','bulkhead'],tidal_tunnel:['bulkhead'],
  storm_bridge:['foundry'],ivy_relay:['mangrove'],
  cloud_spire:['foundry','karst','glacier'],moonlit_shipyard:['foundry'],
  black_tide_bridge:['admiralty'],dawn_lighthouse:['admiralty']
}

// The tall bays have different proportions from the low loading docks.
// Rectangles include rails above the walkable lip; the last value is the
// lip's vertical offset inside the frame.
const towers={
  jungle_outpost:['frontier',11,19,489,458,10],
  polar_prison:['frontier',528,20,475,457,8],
  neon_harbor:['frontier',525,531,488,462,46],
  prison_escape:['frontier',1034,527,496,466,49],
  tidal_tunnel:['citadel',12,29,484,458,10],
  moonlit_shipyard:['citadel',7,535,492,458,12]
}

// Solid service platforms do not double as entrances. The service ports
// (including vents, ladders, real shutters and stairwells) live in entry-art.
const supports={
  pressure:[12,38,490,444,3],
  bridge:[520,38,496,444,3],
  lift:[1033,38,494,444,3],
  relay:[10,544,495,450,8],
  console:[522,550,493,444,3],
  jack:[1033,550,494,444,3]
}
const supportSets={
  tidal_tunnel:['pressure'],storm_bridge:['bridge'],ivy_relay:['relay'],
  cloud_spire:['lift','jack'],black_tide_bridge:['console']
}

async function serviceArt(stage,read){
  const sheet=await read('walkway-supports')
  const prepared={}
  for(const id of supportSets[stage]){
    const [x,y,w,h,lip]=supports[id]
    const tower=surface(w,h,1,c=>{
      c.drawImage(sheet,x,y,w,h,0,0,w,h)
      c.globalCompositeOperation='source-atop'
      rect(c,ramp(c,0,lip,0,h-lip,'#09122524','#0e1c354f','#08142da6'),0,0,w,h)
    })
    prepared[id]={tower,lip}
  }
  prepared.primary=prepared[supportSets[stage][0]]
  return prepared
}

async function highBay(stage,read) {
  const [sheet,x,y,w,h,lip]=towers[stage]
  const image=await read('tall-'+sheet)
  const tower=surface(w,h,1,c=>{
    c.drawImage(image,x,y,w,h,0,0,w,h)
    // The air in the source archways has a translucent light matte.
    // Use an alpha cutoff on this one tile during loading. Clear sky and
    // scene light must pass through the opening, without a milky square.
    const pixels=c.getImageData(0,0,w,h)
    const cutoff=sheet==='frontier'?177:113
    for(let i=3;i<pixels.data.length;i+=4)
      pixels.data[i]=(pixels.data[i]-cutoff)*255/(222-cutoff)
    c.putImageData(pixels,0,0)
    c.globalCompositeOperation='source-atop'
    rect(c,ramp(c,0,lip,0,h-lip,'#07163005','#0e1c3545','#0c16238f'),0,0,w,h)
  })
  return {tower,lip}
}

function perch(c,r,s,{tower,lip},edge) {
  const x=s.x-r.x0,w=s.w
  const base=Math.max(groundY(r,s.x+1),groundY(r,s.x+w/2),groundY(r,s.x+w-1))
  const h=base-s.y+5,above=lip*h/(tower.height-lip)
  c.drawImage(tower,x-.5,s.y-above,w+1,h+above)
  tread(c,x,s.y,w,edge)
}

export async function terrainArt(stage,read) {
  const sheets=kits[stage]
  if (!sheets) return {}
  const tower=Object.hasOwn(towers,stage) ? highBay(stage,read) : null
  const props=supportSets[stage]?serviceArt(stage,read):null
  // This ascent crosses the old coastal cliff and the polar machinery.
  const terrain=stage==='cloud_spire'?Promise.all([
    highBay('jungle_outpost',read),highBay('polar_prison',read)
  ]).then(([farewell,permafrost])=>({farewell,permafrost})):null
  const [bay,support,natural,prepared]=await Promise.all([tower,props,terrain,Promise.all(sheets.map(async name=>{
    const image=await read(name)
    const frames=crops[name].map(([sx,sy,w,h],i)=>surface(w,h,1,c=>{
      // Individual masks keep the neighbouring ice pillar and canopy out
      // of the transparent corners of the cropped sprites.
      if (name==='glacier' && i===2) {
        c.beginPath()
        c.moveTo(0,h); c.lineTo(68,h-106); c.lineTo(68,0)
        c.lineTo(w,0); c.lineTo(w,h); c.clip()
      }
      if (name==='karst' && (i===3||i===4)) {
        if (i===3) c.clip(new Path2D('M0 0H543V170L483 360H0Z'))
        else c.clip(new Path2D('M0 194L28 69V0H354V196Z'))
      }
      c.drawImage(image,sx,sy,w,h,0,0,w,h)
      // Shade just the vertical face. Preserve the light on the tread
      // and the transparent openings beneath a bridge.
      c.globalCompositeOperation='source-atop'
      const wild=name==='karst'||name==='glacier'||name==='mangrove'
      const landmark=wild&&(i===3||i===4)
      const ground=i===0||!wild&&i===1
      const shade=ground?'#090f2691':landmark?'#0e22324d':'#0b152498'
      rect(c,ramp(c,0,0,0,h,landmark?'#14273b2b':'#02051c00',ground?'#1310202b':'#0b19245e',shade),0,0,w,h)
    }))
    return [name,frames]
  }))])
  return {bay,support,natural,...Object.fromEntries(prepared)}
}

function profile(stage,r) {
  switch(stage) {
    case 'jungle_outpost': return 'karst'
    case 'ivy_relay': return 'mangrove'
    case 'polar_prison': return r.art==='p2-lab'||r.art==='p2-hoist'?'bulkhead':'glacier'
    case 'cloud_spire':
      if (r.id==='farewell') return 'karst'
      if (r.id==='permafrost') return 'glacier'
      return 'foundry'
    default: return kits[stage][0]
  }
}

// The approach to each combat space gets one large landmark or a cluster
// of lower plants. x is local to the room and h is relative to a 38px hero.
const scenery={
  trail:[[3,347,162],[4,85,42],[4,639,36,-1],[4,876,42]],
  canopy:[[4,74,55],[3,667,164,-1],[4,981,37]],
  machinePost:[[4,27,45],[4,615,53,-1]],
  falls:[[3,88,165],[4,344,32],[4,945,57,-1]],
  trainingReef:[[4,86,40],[3,502,157,-1],[4,954,39]],
  greenGate:[[3,740,149,-1],[4,205,37]],
  guardianPost:[[4,178,34],[4,534,48,-1]],
  cellGates:[[3,54,107],[3,486,107],[4,752,95],[3,1221,143,-1]],
  frostVan:[[3,23,116],[4,565,110,-1]],
  heatValve:[[4,106,101],[3,396,86],[3,624,136,-1],[4,1087,89,-1]],
  survey:[[3,69,154],[4,298,72],[3,684,108],[3,996,158,-1]],
  holdingArea:[[3,170,136],[4,740,96,-1]],
  roots:[[4,79,51],[3,326,147],[4,627,39],[4,973,48,-1]],
  splice:[[3,78,121],[4,362,31],[4,648,52],[3,935,158,-1]],
  hatchery:[[4,48,50],[4,550,42,-1]],
  treetop:[[3,222,152],[4,74,42],[4,827,51,-1]],
  tapeRoom:[[4,75,42],[4,934,46,-1]],
  broadcast:[[4,241,50],[3,707,157,-1],[4,979,44]],
  symbiosis:[[4,348,29,-1]],
  hornets:[[3,277,123],[4,98,39],[4,611,36],[3,974,156,-1]],
  relayGate:[[4,178,48],[4,728,41,-1]],
  farewell:[[4,295,52],[3,647,130],[4,978,31]],
  permafrost:[[3,37,85],[3,590,119,-1],[4,938,79,-1]]
}

function landmarks(c,r,frames) {
  for (const [i,x,h,face=1] of scenery[r.id] || []) {
    const pic=frames[i],w=h*pic.width/pic.height
    c.save()
    c.translate(x,groundY(r,x+r.x0)+h*.12)
    c.scale(face,1)
    c.drawImage(pic,-w/2,-h,w,h)
    c.restore()
  }
}

const colors={karst:'#e2fc86',glacier:'#e7ffff',mangrove:'#fff088'}
const lip={karst:1,glacier:10,mangrove:6}
function bank(c,room,s,material,frame) {
  const x=s.x-room.x0
  const top=d=>deckY(s,s.x+d)
  const edge=colors[material]
  const offset=lip[material]
  const period=material==='mangrove'?650:768
  // Fold the texture at its ends. Each strip is baked in world space
  // once. Nothing is sliced, filtered or read back on a live frame.
  c.save()
  c.beginPath()
  c.moveTo(x,289)
  for(let i=0;i<=s.w;i++) c.lineTo(x+i,top(i)-2)
  c.lineTo(x+s.w,289)
  c.clip()
  rect(c,'#152031',x,205,s.w,84)
  for (let i=0;i<s.w;i++) {
    const px=(s.x+i)%(period*2)
    const u=px<period?px:period*2-px-1
    const sw=(frame.width-2)/period
    const y=top(i)-offset-2
    c.drawImage(frame,u*sw,0,sw+1,frame.height,x+i,y,1.45,86)
  }
  rect(c,ramp(c,0,242,0,47,'#08132600','#06091b1c','#070c228a'),x,242,s.w,47)
  c.restore()
  c.beginPath()
  c.moveTo(x,top(0))
  for (let i=1;i<=s.w;i++) c.lineTo(x+i,top(i))
  c.lineWidth=2.1;c.strokeStyle=edge+'c4';c.stroke()
  c.lineWidth=.72;c.strokeStyle='#fffee4';c.stroke()
  for(let i=4;i<s.w-5;i+=9) {
    const y=top(i),bend=Math.cos(i*.64)
    line(c,edge+'bb',.83,x+i,y+1,x+i+4,top(i+4)+1+bend)
    if (material!=='glacier' && bend>.46)
      line(c,'#acf278',1,x+i,y,x+i+1,y-3*bend)
  }
}

function abyss(c,r,stage,light) {
  const wet=stage==='tidal_tunnel' || stage==='ivy_relay'||stage==='storm_bridge'||stage==='neon_harbor'
  for(const hole of r.pits) {
    const x=hole.x-r.x0
    rect(c,ramp(c,0,222,0,68,'#06132200','#07162a57','#04091cdb'),x,222,hole.w,68)
    if (wet) {
      const bright=stage==='ivy_relay'?'#45eeb1':light
      for(let i=1;i<hole.w-6;i+=7) {
        const d=268+6*Math.sin(i*13)
        line(c,bright+'70',.7,x+i,d,x+i+5,d-.4)
      }
    }
  }
}

// The deck of a freestanding machine is always level. Extend its middle
// piers for taller platforms without stretching gear wheels and portholes.
function building(c,img,x,y,w,h,lip,repeat) {
  const scale=w/img.width
  const target=h+lip
  const middle=img.height*scale
  if (!repeat || middle>=target-3) {
    c.drawImage(img,x,y-lip,w,target)
    return
  }
  const head=Math.round(img.height*.65),foot=Math.round(img.height*.12)
  const band=img.height-head-foot,sh=head*scale,sf=foot*scale
  c.drawImage(img,0,0,img.width,head,x,y-lip,w,sh+.55)
  c.drawImage(img,0,head,img.width,band,x,y-lip+sh,w,target-sh-sf+.5)
  c.drawImage(img,0,head+band,img.width,foot,x,y+h-sf,w,sf)
}

function tread(c,x,y,w,edge) {
  line(c,'#131727',2.45,x+.5,y,x+w-.5,y)
  line(c,edge,1.1,x+.5,y-.6,x+w-.5,y-.6)
  for(const left of [x+3,x+w-10]) line(c,'#fffbe8',1.25,left,y-.7,left+7,y-.7)
}

function cables(c,x,y,w,wild,color) {
  for(const side of [1,-1]) {
    const pos=side>0?x+9:x+w-9
    line(c,wild?'#17230f':'#060e20',3.1,pos,0,pos,y)
    line(c,wild?'#59823d':'#536778',1.6,pos,0,pos,y)
    for (let k=3;k<y-9;k+=6.5) {
      line(c,wild?'#b0cb65':'#b3ac98',.77,pos-.45,k,pos+.4,k+2.9)
      if (wild && Math.sin(pos+k*.26)>.37) {
        line(c,'#326537',1.9,pos,k,pos+3*side,k+1,pos+4*side,k+6)
        line(c,'#8da834',.8,pos,k,pos+3*side,k+1)
      }
    }
    rect(c,'#0a0f1e',pos-3,y-12,6,9)
    rect(c,color,pos-2,y-11,4,5)
    line(c,'#141926',3.3,pos-5,y,pos,y-6,pos+5,y)
    line(c,'#b0ad9e',1.12,pos-5,y-.4,pos,y-6.4,pos+5,y-.4)
  }
}

function wildLedge(c,r,s,frames,material,index,suspended) {
  const x=s.x-r.x0,y=s.y,w=s.w
  const edge=colors[material]
  if (suspended) {
    cables(c,x,y,w,material!=='glacier',edge)
    const bridge=frames[5],depth=material==='mangrove'?70:material==='glacier'?59:bridge.height
    c.drawImage(bridge,0,0,bridge.width,depth,x-1,y-(material==='glacier'?5:2),w+2,material==='karst'?25:15)
  } else {
    const base=Math.max(groundY(r,s.x),groundY(r,s.x+w),groundY(r,s.x+w*.5))
    const h=base-y+9
    const choice=(r.index*3+index+Math.floor(x/201))%5
    if (material==='glacier') {
      const style=choice===1?2:choice===3?5:1
      building(c,frames[style],x-1,y,w+2,h,style===5?6:style===2?10:8,style===5)
    } else if (material==='mangrove') {
      const style=['tapeRoom','symbiosis','broadcast'].includes(r.id) ? (index%2?2:5) :
        choice===2 || choice===4 ? 5 : choice===1 ? 2 : 1
      const bleed=style===1?w*.105:1
      building(c,frames[style],x-bleed,y,w+2*bleed,h,style===1?5:1.6,style===5)
    } else {
      const arch=r.id!=='farewell' && (choice===2 || choice===3 || r.id==='machinePost' && index===1)
      const bleed=arch?w*.08:1
      building(c,frames[arch?2:1],x-bleed,y,w+bleed*2,h,arch?9:6,arch)
    }
  }
  tread(c,x,y,w,edge)
}

function metalFloor(c,r,s,tile,color,stage) {
  const x=s.x-r.x0,y=s.y,w=s.w
  // Narrow stanchions behind the walking plane leave the open sea visible.
  const exterior=stage==='storm_bridge'||stage==='cloud_spire'||stage==='neon_harbor'||
    stage==='harbor_breakout'||r.art==='p3-hull'||r.art==='p3-aurora'
  if (exterior) {
    const start=x+3,end=x+w-3
    const count=Math.ceil(w/70)
    for(let i=0;i<=count;i++) {
      const post=start+i*(w-6)/count
      rect(c,'#0b1521',post-1.3,y-21,2.6,20)
      rect(c,'#798095',post-1.3,y-21,.75,18)
      rect(c,'#1b2836',post-3,y-6,6,5)
      rect(c,color+'bc',post-2,y-6,4,.7)
    }
    line(c,'#071522dc',2.2,start,y-21,end,y-21)
    line(c,color+'9e',.7,start,y-21.7,end,y-21.7)
    line(c,'#122335d0',1.3,start,y-10,end,y-10)
  }
  rect(c,'#0b1424',x,y-1,w,43)
  const count=Math.max(1,Math.round(w/501))
  const step=w/count
  for(let i=0;i<count;i++) {
    const sw=step<336?Math.round(tile.width*step/472):tile.width
    const offset=sw===tile.width?0:Math.floor((tile.width-sw)*((r.index+i)%4)/4)
    c.drawImage(tile,offset,0,sw,tile.height,x+step*i,y-3,step+.16,45)
  }
  for(const pos of [x,x+w-3]) {
    rect(c,'#0b1723',pos,y+3,3,41)
    rect(c,color+'99',pos+.33,y+4,.86,16)
  }
  rect(c,ramp(c,0,y+2,0,38,'#070d1900','#03071636','#05091b70'),x,y+2,w,38)
  line(c,color+'dc',.95,x,y-.7,x+w,y-.7)
}

// The quay has open sky. Its working crane is on the same scrolling layer
// as the deck, so the boom, trolley mounts and chains never drift apart.
const railY=40
function dockCrane(c,r,frames,ledges) {
  const open=r.art==='p2-quay'
  const first=ledges[0],last=ledges.at(-1)
  const start=open?first.x-r.x0-36:0
  const mast=last.x+last.w-r.x0+55
  const end=open?mast+78:r.width
  const y=railY
  if (open) {
    // A single lattice mast aft of the cargo deck, with a cantilevered jib.
    const top=y-16
    for(const u of [start+6,start+226,mast+71]) {
      line(c,'#0f1429',2.6,u,top,mast,-40)
      line(c,'#bb7055',.65,u,top-1,mast,-41)
    }
    const foot=groundY(r,r.x0+mast)
    for(let h=-15;h<foot-16;h+=26) {
      for(const side of [-1,1]) {
        line(c,'#191931',4,mast-11*side,h,mast+11*side,h+26)
        line(c,'#935133',1.65,mast-11*side,h,mast+11*side,h+26)
      }
      rect(c,'#211932',mast-14,h-1,28,3.5)
      rect(c,'#c37441',mast-14,h-1,28,1)
    }
    for(const x of [mast-14,mast+9]) {
      rect(c,'#100f23',x-1,0,7,foot)
      rect(c,ramp(c,x,0,5,0,'#e28a46','#96472d','#3a2431'),x,0,5,foot)
      for(let h=11;h<foot-9;h+=26) {
        rect(c,'#261b29',x-1,h-3,7,6)
        rect(c,'#995938',x-.5,h-2.5,6,4.5)
        for(const pin of [x+.5,x+3.5]) {
          rect(c,'#251826',pin,h-1,1.4,2)
          rect(c,'#f0bf80',pin,h-1.25,1.2,.8)
        }
      }
    }
    for(const side of [-1,1]) {
      const x=mast+side*12
      line(c,'#120f1f',5,x,top+43,x+side*38,y)
      line(c,'#884334',2.6,x,top+43,x+side*38,y)
      line(c,'#e17944',.65,x,top+41,x+side*37,y-.5)
    }
    rect(c,'#151326',mast-19,foot-14,38,14)
    c.drawImage(frames[2],368,2,162,64,mast-20,foot-14,40,12)
    const count=Math.ceil((end-start)/17),step=(end-start)/count
    for(let i=0;i<count;i++) {
      const x=start+i*step, h=i%2?top:y-3, k=i%2?y-3:top
      line(c,'#13112a',3.6,x,h,x+step,k)
      line(c,'#9e5939',1.55,x,h-.6,x+step,k-.6)
    }
    rect(c,'#1b182c',start-1,top-2,end-start+2,4)
    rect(c,'#de8243',start,top-1,end-start,1.35)
    // Counterweight above the service side, clear of the last ladder.
    rect(c,'#171627',end-38,top+1,38,17)
    for(let i=0;i<4;i++) {
      rect(c,'#744434',end-36,top+2+i*4,34,3.3)
      rect(c,'#c9874a',end-36,top+2+i*4,34,.75)
    }
  }
  // In the cargo yard the existing overhead girder carries the trolley rail.
  const span=end-start,beam=frames[5],n=Math.ceil(span/103)
  rect(c,'#0d101f',start,y-4,span,8)
  for(let i=0;i<n;i++)c.drawImage(beam,0,0,beam.width,46,start+i*span/n,y-4,span/n+.1,6.7)
  rect(c,'#14182966',start,y-4,span,7)
  rect(c,'#8e6b5d',start,y+2,span,1)
}

// Alternate face-on and edge-on links. An integer number of pairs seats
// the last link directly in the shackle even on the higher landing.
function loadChain(c,x,y) {
  const from=railY+17,to=y-5
  const n=Math.round((to-from)/6),pitch=(to-from)/n
  for(let j=0;j<n;j++) {
    const at=from+j*pitch
    c.beginPath()
    c.roundRect(x-1.48,at,2.96,4.6,1.45)
    c.strokeStyle='#0a1021'
    c.lineWidth=1.9
    c.stroke()
    c.strokeStyle='#584551'
    c.lineWidth=.82
    c.stroke()
    line(c,'#b68b68',.65,x-1.45,at+2.8,x-1.45,at+1.2,x-.6,at+.15)
    rect(c,'#0d0e1e',x-1.1,at+3,2.2,pitch-1)
    rect(c,'#86747b',x-.72,at+3.2,.83,pitch-1.6)
  }
  facade(c,'winch',x,from+1,23,18.5)
  // Clevis and cross pin on the end of the load plate.
  line(c,'#0d1323',3.8,x-3,y+1,x-1.7,y-5,x+1.7,y-5,x+3,y+1)
  line(c,'#cd8445',1.85,x-3,y+1,x-1.7,y-5,x+1.7,y-5,x+3,y+1)
  rect(c,'#1d202a',x-2.6,y-6.1,5.2,2.2)
  rect(c,'#e5b16c',x-2.1,y-6,4.2,.8)
}

function hangingDeck(c,r,s,frames,edge) {
  const x=s.x-r.x0,{y,w}=s,lip=frames[2]
  const pins=[x+6,x+w-6]
  for(const u of pins)loadChain(c,u,y)
  // Only the steel lintel and its caution stripes, with sea visible below.
  c.drawImage(lip,0,0,lip.width,69,x-1,y-1,w+2,12.5)
  line(c,'#0c1021',1.4,x,y+11,x+w,y+11)
  for(const u of pins) {
    rect(c,'#111524',u-2.5,y,5,10.5)
    rect(c,'#96613e',u-1.8,y,3.6,9.6)
    rect(c,'#fbc775',u-1.8,y,1,9)
    for(const v of [2.4,7.1])rect(c,'#252a35',u-.8,y+v,1.6,1.6)
  }
  tread(c,x,y,w,edge)
}

// An open maintenance walk keeps the guns, display cases and Fresnel
// lens visible. Even a long overhang needs both feet on the actual deck.
function lightWalk(c,r,s,frames,edge,sites,interior=false) {
  const x=s.x-r.x0,{w,y}=s
  const hull=interior || r.art==='p3-hull'
  const rail=frames[hull?3:5]
  const mid=s.x+w/2
  const deck=r.platforms.find(d=>d.ground && d.x<=mid && mid<=d.x+d.w)
  const ink='#0a1122', lit=hull?'#8595a9':'#bb8b51',shade=hull?'#354861':'#543b34'
  const depth=hull?11:10
  if (deck) {
    // Keep the 13-pixel baseplates off the sliding covers in R8–10.
    const footing=pos=>{
      for(const site of sites) {
        if (site.kind!=='hatch') continue
        const gap=site.w/2+8
        if (Math.abs(pos-site.x)<gap) pos=site.x+(pos<site.x?-gap:gap)
      }
      return pos-r.x0
    }
    const a=footing(Math.max(s.x+14,deck.x+9))
    const b=footing(Math.min(s.x+w-14,deck.x+deck.w-9))
    const foot=deck.y,head=y+depth-2
    // Thin cross bracing, kept behind every weapon, panel and combatant.
    for(const [left,right] of [[a,b],[b,a]]) {
      line(c,ink,3.2,left,head,right,foot-5)
      line(c,shade,1.55,left,head,right,foot-5)
      line(c,lit+'85',.55,left-.5,head,right-.5,foot-5)
    }
    rect(c,ink,(a+b)/2-2.6,(head+foot-5)/2-2.3,5.2,4.6)
    rect(c,lit,(a+b)/2-1,(head+foot-5)/2-1.2,2,2)
    for(const [post,tip] of [[a,x+3],[b,x+w-3]]) {
      const brace=Math.min((foot-head)*.53,Math.abs(post-tip)*.8)
      line(c,ink,5.5,tip,head,post,head+brace)
      line(c,shade,3,tip,head,post,head+brace)
      line(c,lit,1,tip,head-.8,post,head+brace-.8)
      rect(c,ink,post-3.3,head,6.6,foot-head)
      rect(c,ramp(c,post-2,0,4,0,lit,shade,ink),post-2,head,4,foot-head)
      for (const v of [head+brace,foot-7]) {
        rect(c,ink,post-4.7,v-2,9.4,5)
        rect(c,shade,post-4,v-1,8,2.8)
        rect(c,lit,post-3.6,v-1,6.6,.85)
      }
      rect(c,ink,post-6.5,foot-5,13,5)
      rect(c,shade,post-5,foot-4,10,2)
    }
  } else {
    // The central lift in escortHall spans the open shaft.
    cables(c,x,y,w,false,'#e2af5c')
  }
  c.drawImage(rail,0,0,rail.width,hull?56:65,x-.5,y-1,w+1,depth+1)
  line(c,ink,1.4,x,y+depth,x+w,y+depth)
  tread(c,x,y,w,edge)
}

const bays={
  neon_harbor:[3,4,2,5,3,4],
  prison_escape:[2,3,2,3], polar_prison:[3,2,3,3],
  tidal_tunnel:[5,3,4,3,5], storm_bridge:[2,2,3,2,3],
  cloud_spire:[3,2,3,3,2],moonlit_shipyard:[4,2,4,3,2],
  black_tide_bridge:[3,2,3,3,2]
}
const openings={quayside:5,bulkhead:3,foundry:2,admiralty:3}
function steelLedge(c,r,s,frames,material,i,suspended,stage,strip,edge,light) {
  const x=s.x-r.x0,y=s.y,w=s.w
  const choices=bays[stage]
  const arch=openings[material]
  if (suspended) {
    cables(c,x,y,w,false,light)
    const rail=frames[strip]
    const sw=Math.min(rail.width,Math.round(w*rail.height/16))
    c.drawImage(rail,(r.index*53+i*199)%(rail.width-sw+1),0,sw,rail.height,x,y-2,w,16)
    for(const pos of [x+5,x+w-12]) {
      rect(c,'#0c1c2c',pos,y+1,7,10)
      rect(c,'#e8ae59',pos+1,y+2,5,2)
      rect(c,'#8797aa',pos+1,y+9,5,1)
    }
  } else {
    let style=choices[(r.index+i)%choices.length]
    if (r.art==='p3-furnace' && !(i%2)) style=5
    const img=frames[style],h=250-y
    const shoulder=material==='foundry'&&style!==3?5:2.7
    building(c,img,x-1,y,w+2,h,shoulder,style===arch || style===3 && material==='bulkhead')
  }
  tread(c,x,y,w,edge)
  glow(c,light,x+w*.5,y+2,Math.min(38,w*.35),3,.25)
}

// The armory panorama ends above the fighting floor. Join the active
// roll-up bays to the lower wall with cooler, recessed ventilation panels.
// The foreground dock, its actual shutters and the alarm stay unobstructed.
function armoryWall(c,r,panels){
  const y=188, depth=60
  c.save()
  c.beginPath()
  c.rect(0,y,r.width,depth)
  c.clip()
  rect(c,ramp(c,0,y,0,depth,'#142d46','#192f43','#0b1a2a'),0,y,r.width,depth)
  const count=Math.ceil(r.width/382)
  const w=r.width/count
  for(let i=0;i<count;i++){
    const x=i*w
    c.drawImage(panels,x,y+1,w+.3,29)
    for(let n=0;n<4;n++){
      const u=x+n*w/4
      rect(c,'#070e19',u,y+29,w/4-1,20)
      for(let j=0;j<3;j++){
        const v=y+31+j*6
        rect(c,ramp(c,0,v,0,5,'#526578','#15283c','#071727'),u,v,w/4,5)
      }
      rect(c,'#0b1725',u,y+26,6,28)
      rect(c,'#425463',u+1,y+28,1,23)
    }
  }
  rect(c,ramp(c,0,y,0,depth,'#04102348','#0a1c33be','#08172cb0'),0,y,r.width,depth)
  rect(c,'#0b1828',0,y+51,r.width,6)
  line(c,'#2f5c71',1,0,y+52,r.width,y+52)
  c.restore()
}

// A single pedestal or trestle must not grow out of a hatch. Suspend
// just that landing, using the same cables as the platforms over gaps.
function aboveAccess(s,sites){
  return sites.some(p=>(p.kind==='hatch'||p.kind==='stairs') &&
    s.x+s.w-4>p.x-p.w/2 && s.x+4<p.x+p.w/2)
}

function supportFor(r,art){
  if(r.id==='farewell'||r.id==='permafrost')return art.natural[r.id]
  if(r.art==='p3-uplink')return art.support.jack
  if(r.id==='acidWorks'||r.id==='ballast')return art.bay
  return art.support.primary
}

export function paintTerrain(c,r,stage,art,[edge,,,light],sites) {
  const material=profile(stage,r)
  const wild=Object.hasOwn(colors,material)
  const frames=art[material]
  const strip=stage==='neon_harbor'||stage==='tidal_tunnel'||stage==='moonlit_shipyard'||
    stage==='dawn_lighthouse' && r.art!=='p3-hull'?1:0
  c.save()
  c.imageSmoothingQuality='high'
  if(r.art==='p2-armory')armoryWall(c,r,frames[0])
  if (wild) landmarks(c,r,frames)
  abyss(c,r,stage,light)
  const harbor=stage==='harbor_breakout'
  const ledges=r.platforms.filter(s=>!s.ground && !s.hinge && !s.sunDeck)
  if (harbor && ledges.length) dockCrane(c,r,frames,ledges)
  for (const [index,s] of ledges.entries()) {
    if (harbor) {
      hangingDeck(c,r,s,frames,edge)
      continue
    }
    if (stage==='dawn_lighthouse') {
      lightWalk(c,r,s,frames,edge,sites)
      continue
    }
    const suspended=r.pits.some(p=>s.x+s.w-7>p.x && s.x+7<p.x+p.w)
    const tall=s.y<=157
    const hung=suspended || s.y<160 && (r.art==='p3-cloudsea'||r.art==='p3-hoist') ||
      tall && art.support && aboveAccess(s,sites)
    if (tall && !hung) {
      const post=art.support?supportFor(r,art):art.bay
      perch(c,r,s,post,wild?colors[material]:edge)
    } else if(stage==='black_tide_bridge' && !hung){
      lightWalk(c,r,s,frames,edge,sites,true)
    } else if (wild) wildLedge(c,r,s,frames,material,index,hung)
    else steelLedge(c,r,s,frames,material,index,hung,stage,strip,edge,light)
  }
  for (const s of r.platforms) {
    if(!s.ground)continue
    if(wild) bank(c,r,s,material,frames[0])
    else metalFloor(c,r,s,frames[strip],edge,stage)
  }
  c.restore()
}
