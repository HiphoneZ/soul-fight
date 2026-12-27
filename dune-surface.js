import { floor } from './sectors.js'

// All heights are feet in the original 512 × 288 world. Each bank has a
// flat landing at both ends. Breaks remain real pits, never painted holes.
const dunes={
  landfall:[[108,248],[215,238],[306,245],[447,215],[590,246],[731,232],[825,241],[925,225]],
  trench:[[94,248],[198,216],[306,231],[390,240],[588,240],[630,243],[762,218],[864,243],[945,236]],
  sandRamp:[[72,248],[161,236],[220,248],[380,248]],
  scorched:[[89,248],[225,219],[339,246],[464,225],[553,239],[668,247],[791,224],[903,240]],
  pitchLocker:[[83,248],[198,235],[350,244],[461,214],[568,226],[652,247],[721,248],[802,236],[913,246]],
  bellHatch:[[75,248],[154,233],[268,246],[391,248],[635,248],[722,228],[804,244],[926,226]],
  chimePit:[[85,248],[141,242],[193,248]],
  spine:[[81,248],[192,224],[268,249],[330,234],[487,247],[568,230],[674,248]],
  duneGate:[[576,248],[678,230],[733,243],[788,236]]
}
// Room-local x and contents are authored together. The empty crates still
// stop bullets. Destruction order and who fired the last shot never reroll.
const crates={
  landfall:[[285,'S'],[827]],trench:[[303],[862,'H']],scorched:[[146,'G'],[889]],
  pitchLocker:[[420,'R'],[838,'H']],bellHatch:[[334,'G']],spine:[[117,'H'],[707]],duneGate:[[204,'G']]
}
export const crateFlight=.36
export function crateSupply(room,box,time) {
  const bank=room.platforms.find(s=>box.x>=s.x && box.x<=s.x+s.w && deckY(s,box.x)===box.y)
  const x=Math.min(box.x+28,bank.x+bank.w-19)
  const item={kind:box.drop,x,y:deckY(bank,x)-19,fromCrate:{x:box.x,y:box.y-15,at:time}}
  if(box.drop==='G')item.grenades=4
  return item
}

// Walkable contours in room-local coordinates. Leave flat runouts at
// doorways, rope anchors, bridge hinges, arenas and the two sides of a pit.
// The skyline and the collision table are sampled from the same heights.
const trails={
  jungle_outpost:{
    trail:[[60,248],[136,231],[236,242],[315,237],[424,217],[536,238],[639,228],[760,242],[852,227]],
    canopy:[[72,248],[163,235],[248,240],[342,225],[378,225],[540,242],[617,222],[744,245],[840,245],[920,230],[948,230]],
    falls:[[60,248],[146,237],[224,245],[324,226],[394,239],[666,239],[746,228],[859,243],[948,226]],
    trainingReef:[[63,248],[148,231],[243,244],[383,235],[489,216],[596,243],[652,243],[838,238],[918,230],[991,248]]
  },
  polar_prison:{
    cellGates:[[68,248],[164,232],[278,245],[368,229],[460,216],[568,244],[661,232],[777,245],[859,234]],
    heatValve:[[58,248],[163,233],[248,248],[364,248],[420,236],[467,248],[682,248],[925,248],[1002,230]],
    survey:[[65,248],[173,235],[262,243],[396,215],[529,240],[618,246],[724,232],[830,244],[938,221]]
  },
  ivy_relay:{
    roots:[[66,248],[167,241],[243,235],[351,216],[435,238],[573,243],[641,233],[743,222],[816,241],[894,235],[962,235]],
    splice:[[51,248],[138,230],[231,243],[353,230],[422,241],[540,219],[659,238],[765,231],[860,243],[949,225]],
    treetop:[[71,248],[172,239],[238,235],[339,220],[614,237],[729,215],[835,245],[919,234]],
    broadcast:[[67,248],[131,235],[241,245],[340,224],[448,242],[563,230],[685,218],[789,241],[929,237]],
    hornets:[[72,248],[154,230],[242,242],[348,221],[558,241],[663,233],[754,218],[852,243],[954,234]]
  },
  cloud_spire:{
    farewell:[[75,248],[206,248],[311,229],[407,239],[558,244],[632,238],[742,219],[850,241],[982,233]],
    permafrost:[[74,248],[162,232],[244,248],[487,248],[580,228],[672,243],[767,229],[867,220],[963,244]]
  }
}

export function deckY(deck,x) {
  if (!deck.heights) return deck.y
  return deck.heights[Math.max(0,Math.min(deck.w,Math.round(x-deck.x)))]
}

export function groundY(room,x) {
  const deck=room.platforms.find(s=>s.ground && x>=s.x && x<=s.x+s.w)
  return deck ? deckY(deck,x) : floor
}

// The same crossing test drives player landings and the AI look-ahead.
// Compare the old foot to the old surface so uphill motion is never buried.
export function landsOn(s,x,lastX,y,lastY) {
  if (x<s.x-5 || x>s.x+s.w+5) return false
  if (!s.heights) return lastY<=s.y && y>=s.y
  const was=deckY(s,lastX)
  return lastY<=was && (y>=deckY(s,x) || lastY===was)
}

export function shapeTrails(stageId,rooms) {
  const plan=trails[stageId]
  if (!plan) return rooms
  for (const room of rooms) {
    const points=plan[room.id]
    if (points) contour(room,points,room.x0)
  }
  return rooms
}

function contour(room,points,origin) {
  const knots=[[0,floor],...points,[room.width,floor]]
  for(const deck of room.platforms) {
    if (!deck.ground) continue
    const heights=new Float32Array(deck.w+1)
    let i=0
    for(let j=0;j<=deck.w;j++) {
      const x=deck.x+j-origin
      while (x>knots[i+1][0]) i++
      const [a,from]=knots[i], [b,to]=knots[i+1]
      heights[j]=from+(to-from)*(.5-.5*Math.cos(Math.PI*(x-a)/(b-a)))
    }
    deck.heights=heights
  }
  for(const unit of room.enemies || []) {
    if (unit.y!==floor-14) continue
    unit.followsGround=true
    unit.y=groundY(room,unit.x)-14
  }
  for(const supply of room.items || []) if (supply.y===floor-19)
    supply.y=groundY(room,supply.x)-19
}

// The dune plan is also used for the fixed crate coordinates in the
// room definitions, before they are translated to world space.
export function shapeSand(room) {
  if (dunes[room.id]) contour(room,dunes[room.id],0)
  room.covers=(crates[room.id] || []).map(([x,drop])=>({x,y:groundY(room,x),drop,hp:5,hitAt:-1}))
  return room
}

export function followGround(e,room) {
  const y=groundY(room,e.x)-14
  e.y+=y-e.base
  e.base=y
}

// Crates are projectile cover, not solid walls. Either side can shoot them
// apart. Being inside one never blocks a shot travelling out from its centre.
export function interceptCover(room,b,from,time) {
  if (b.sandWave) return
  for(const crate of room.covers) {
    if (!crate.hp || b.y>crate.y+1 || b.y<crate.y-26 || Math.abs(b.x-crate.x)>20) continue
    const inside=crate.part && b.owner && Math.abs(b.fromX-crate.x)<18
    if (!inside && Math.abs(from-crate.x)<20 && (from-crate.x)*b.vx>=0) continue
    crate.hitAt=time
    crate.hp=Math.max(0,crate.hp-(b.grenade || b.bomb ? 5 : 1))
    return crate
  }
}
