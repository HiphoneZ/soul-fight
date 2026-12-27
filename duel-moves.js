import { attacks } from './martial-frames.js'
import { finisherDamage } from './duel-finisher.js'

// Frame data in 60 Hz units. The engine advances a half frame each tick.
function move(name, frames, reach, damage, options = {}) {
  const [start, length, rest] = frames
  return { name, start, end:start+length, duration:start+length+rest, reach, damage, level:'mid', ...options }
}

function moves(lin) {
  const skill = (name, reach, damage, energy, options) =>
    move(name, attacks[name][Number(lin)], reach, damage-Number(lin), {energy, ...options})
  return {
    jab:skill('jab', 57, 6, 7, {light:true}),
    hook:skill('hook', 61, 8, 8, {light:true}),
    smash:skill('smash', 67, 13, 10, {push:48}),
    kick:skill('kick', 73, 11, 10, {heavy:true}),
    heel:skill('heel', 77, 13, 10, {heavy:true, push:43}),
    sweep:skill('sweep', 72, 11, 9, {level:'low', down:true}),
    air:skill('air', 75, 12, 9, {level:'high'}),
    rise:skill('rise', 48, 13, 10, {anti:true, push:26}),
    back:skill('back', lin?79:71, 14, 10, {push:44}),
    drive:skill('drive', lin?62:55, 10, 9, {advance:25,light:true,forwardOpener:true,...(lin?{push:4}:{})}),
    knee:skill('knee', 55, 12, 10, {advance:37,push:35}),
    recoil:skill('recoil', 85, 14, 9, {advance:-12}),
    plunge:skill('plunge', 63, 11, 9, {level:'high',push:17}),
    step:move('step', [2,14,8], 0, 0),
    // Only the opener can miss. A confirmed hit uses the paired sequence.
    super:move('super', [8,14,16], lin?84:96, finisherDamage(lin), {level:'special'})
  }
}
export const playerMoves = {lu:moves(false), lin:moves(true)}

export const opponentMoves = {
  step:move('step',[2,14,8],0,0),
  steel:move('steel',[8,4,12],62,8,{light:true, next:'cross'}),
  cross:move('cross',[9,5,16],66,10,{push:51}),
  slide:move('slide',[15,12,18],71,14,{level:'low', travel:140, down:true, tell:'white'}),
  anchor:move('anchor',[24,6,22],78,20,{level:'break', down:true}),
  reverse:move('reverse',[14,6,26],74,14,{level:'break', push:25}),
  grab:move('grab',[18,5,28],49,22,{level:'throw', down:true}),
  edge:move('edge',[6,4,11],66,5,{light:true,next:'slash'}),
  slash:move('slash',[6,4,11],68,6,{light:true,next:'cut'}),
  cut:move('cut',[9,5,16],76,9,{level:'low',down:true}),
  dive:move('dive',[16,6,18],71,16,{level:'break', aerial:true, push:26}),
  pierce:move('pierce',[13,8,16],81,13,{travel:130, tell:'cyan',push:35}),
  mist:move('mist',[39,5,18],71,18,{blink:27, push:24}),
  old:move('old',[7,4,12],62,7,{light:true,next:'palm'}),
  palm:move('palm',[8,4,14],66,9,{push:20}),
  shoulder:move('shoulder',[18,12,20],56,16,{travel:149,armor:1,tell:'green',push:40}),
  mountain:move('mountain',[20,5,18],74,15,{level:'break',push:32}),
  toss:move('toss',[18,5,26],48,18,{level:'throw',down:true}),
  dot:move('dot',[6,4,10],82,5,{light:true,next:'echo'}),
  echo:move('echo',[6,4,10],84,5,{light:true,next:'dash'}),
  dash:move('dash',[14,6,20],95,14,{level:'break',push:36}),
  staff:move('staff',[10,6,15],91,11,{level:'low',down:true}),
  prism:move('prism',[33,5,16],83,13,{blink:20,push:26}),
  // Rings ignite at frames 26, 45, 74. Each is active for six frames.
  columns:move('columns',[26,54,28],0,15,{level:'special',tell:'green',push:18})
}

// Read the silhouette at the start of a move, never a key or a buffered
// command. Follow-up blows of the same string are not new openers.
export function readPattern(foe,opening){
  if(foe.patternTime>0 && !--foe.patternTime)foe.patternCount=0
  if(!opening)return
  const kind=opening==='signature'?'signature':
    opening==='jab'||opening==='drive'?'fist':
    opening==='kick'||opening==='knee'?'leg':''
  if(kind==='') {
    if(!['hook','smash','heel'].includes(opening))foe.patternCount=0
    return
  }
  foe.patternCount=foe.pattern===kind?foe.patternCount+1:1
  foe.pattern=kind
  foe.patternTime=kind==='signature'?384:181
}

// The AI samples a delayed view of the duel. Attacks are committed before
// collision detection, so a dash or jump can make an entire string miss.
export function chooseAction(foe, seen, urgent, random) {
  const skin=foe.skin, fast=skin==='mist'||skin==='staff'
  const range=skin==='staff'?80:57
  const gap=Math.abs(seen.x-foe.x)
  const facing=Math.sign(seen.x-foe.x) || foe.face
  const chance=random()
  const plan=(type,frames)=>({type,frames,facing})
  if (seen.down || seen.safe>9) {
    if (gap>range+12) return plan('walk',10)
    return plan('block',12)
  }
  // One prediction buys one normal move, with its ordinary startup and
  // recovery. A low strike, a throw or a change of rhythm can call the bluff.
  const repeat=foe.patternCount>=(foe.pattern==='signature'?2:3)
  if(repeat && foe.reply && foe.pattern==='signature' && gap<146) {
    if(skin==='pilot')return {attack:'shoulder'}
    if(skin==='mist')return {attack:'mist'}
    if(skin==='staff')return {attack:'prism'}
    if(gap>58)return {attack:'slide'}
  }
  if(repeat && gap<146 && !foe.reply && !seen.air) {
    if(foe.pattern==='signature')return plan('advance',22)
    if(foe.charge===100 && !foe.cd && gap<88)return {attack:'step'}
    if(skin==='pilot' && foe.safe && gap<74)return {attack:'old'}
    if(foe.braced>=2 && gap<89){
      if(skin==='pilot')return {attack:'shoulder'}
      if(skin==='mist')return {attack:'mist'}
      if(skin==='staff')return {attack:'prism'}
    }
    if(skin==='mist' && gap>74)return {attack:'mist'}
    if(skin==='staff' && gap>71 && gap<98)return {attack:'dot'}
    if(skin==='anchor' && gap>100)return {attack:'slide'}
    return plan('advance',18)
  }
  // Once a string has been blocked, its owner is still recovering.
  // Throw a quick reply rather than holding the same guard forever.
  if (foe.reply && gap<range+12) {
    if(repeat && skin==='staff' && gap<=88)return {attack:'staff'}
    if (foe.charge===100 && !foe.cd && gap>range) return {attack:'step'}
    return {attack:({anchor:'steel',pilot:'old',mist:'edge',staff:'dot'})[skin]}
  }
  if (seen.attacking && gap<range+14 && !foe.cd && foe.charge===100) return {attack:'step'}
  if (seen.low && gap<=range+24 && !urgent && chance<0.8) return plan('duck',16)
  if (seen.attacking && gap<=range+46 && !urgent && foe.skin!=='staff') {
    if (foe.skin==='mist' && !foe.cd && chance<0.25) return {attack:'mist'}
    if (gap>range || chance<0.66) return plan('advance',17)
  }
  if (gap>range+20) {
    if (gap>208 || !urgent && chance<0.53) return plan('walk',12)
    if (skin==='anchor') return {attack:'slide'}
    if (skin==='pilot') return {attack:'shoulder'}
    if (skin==='staff') return {attack:'prism'}
    return {attack:chance>0.84?'mist':'pierce'}
  }
  if (foe.safe && gap<range+8) return {attack:({anchor:'steel',pilot:'old',mist:'edge',staff:'dot'})[skin]}
  if (!urgent && (seen.attacking || gap<range+8) && chance<(fast?0.4:0.55)) {
    if (fast && chance<0.1) return plan('retreat',14)
    return plan(random()<(seen.low?0.74:0.23)?'duck':'block',fast?19:26)
  }
  if (gap>range && !urgent && random()<0.65) return plan('walk',9)
  const roll=random()
  if (skin==='anchor' || skin==='pilot') {
    const anchor=skin==='anchor'
    if (gap<48 && !seen.air && roll<(urgent?0.52:0.24)) return {attack:anchor?'grab':'toss'}
    if (urgent || roll<0.48) return {attack:anchor?'anchor':'mountain'}
    if (gap>range || roll>0.87) return {attack:anchor?'slide':'shoulder'}
    return {attack:anchor?'steel':'old'}
  }
  if (skin==='mist') {
    if (urgent || roll<0.24) return {attack:'dive'}
    if (roll<0.48) return {attack:'mist'}
    return {attack:gap>range || roll>0.9?'pierce':'edge'}
  }
  if (foe.half && !foe.columnCd && roll<0.34) return {attack:'columns'}
  if (urgent) return {attack:seen.low?'dot':'staff'}
  if (roll<0.52) return {attack:'dot'}
  return {attack:roll<0.79?'staff':'prism'}
}
