import { stepFeet, brawlScale, footCycle, guardSteps } from './stride.js'
import { signatureKeys, signatureEdge, signatureOpener, holdOpener, jumpWindow, signatureTrack, stepSignature } from './signature-moves.js'
import { play } from './audio.js'
import { beginDisarm, disarmStep } from './disarm.js'
import { enterShowdown, finishShowdown, showdownScene, officerHit, officerStep, officerParry, resetOfficer } from './brawl-duel.js'
import { beginUltimate, advanceUltimate } from './brawl-ultimate.js'
import { floor } from './sectors.js'
import { applyEnemyHit } from './combat.js'
import { attacks, cleaverThrust, airStrike, groundStrike, isAirStrike, kickStart, punchStart,
  launchFrames, launchLift, launchTravel } from './martial-frames.js'
import { pursuitTrack, queuePursuit, stepPursuit, releasePursuit, pursuitDamage, pursuitEnergy } from './pursuit.js'
import { flurryHit, beginFlurry, advanceFlurry, flurryCooldown } from './flurry.js'
import { throwInput, throwTrack, sampleThrow } from './grapple.js'

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const exitOpen = g => g.brawl.cleared && g.room !== g.bossRoom
const windup = { scrapper:28, baton:30, wardenGuard:24, shade:21 }
const chains = { j:['jab','hook','smash'], k:['kick','heel'] }
const travel = {back:-7.5,drive:15,knee:22,recoil:-5.5}
export const rearContact=(a,age)=>a.rearFirst===true && age<a.start+(a.end-a.start)*.4

export const brawlHealth = {
  max:100, heal:30, basic:14, redBonus:8, protection:1.6, lifePoints:10,
  heavy:{harbor_breakout:16,prison_escape:20}
}
function strikeDamage(e) {
  const heavy = e.armed || e.kind==='baton' || e.kind==='shade' || e.swing.leap
  return (heavy ? brawlHealth.heavy[e.info.stageId] : brawlHealth.basic) + (e.swing.red ? brawlHealth.redBonus : 0)
}

// Animation frames at 60 fps. Combat runs at twice that rate.
export function strikeSpec(name, lin, armed) {
  const fist = ['jab','hook','smash'].indexOf(name)
  const luDrive = name==='drive' && !lin
  const [start, active, recovery] = luDrive && armed ? cleaverThrust : attacks[name][Number(lin)]
  const rate = lin && armed && fist >= 0 ? 75 : 60
  let reach, damage, energy
  if (fist >= 0) {
    reach = lin ? armed ? 55 : 32 : armed ? 70 : 34
    damage = (lin ? armed ? [1,2,2] : [1,1,1] : armed ? [2,2,3] : [1,1,2])[fist]
    energy = armed ? 11 : 8
  } else if (name==='drive' || name==='back') {
    const rear=name==='back'
    reach = rear ? armed ? lin?55:70 : 40 : armed ? lin?52:63 : 32
    // Keep the advance below the per-enemy cap even with a blade.
    if (lin) damage=rear ? 2 : armed ? 1.75 : 1.5
    else damage=rear ? armed ? 2.6 : 2.4 : armed ? 2.2 : 2
    energy = 10
  } else if (name==='plunge') {
    reach = armed ? lin?52:63 : 35
    damage = armed ? 3 : 2
    energy = 10
  } else if (name==='knee' || name==='recoil') {
    reach = name==='knee' ? 30 : 46
    damage = name==='recoil' ? lin?2:2.4 : lin?1.5:2
    energy = 9
  } else if (name === 'rise') {
    reach = armed ? 52 : 36
    damage = armed ? 3 : 2
    energy = 10
  } else {
    reach = name === 'sweep' ? 46 : name === 'air' ? 38 : 42
    damage = name === 'sweep' && !armed || name === 'kick' && lin ? 1 : 2
    energy = 9
  }
  return { name, reach, damage, energy, forwardOpener:name==='drive' && !armed, travel:travel[name], start:start/rate, end:(start+active)/rate,
    duration:(start+active+recovery)/rate, contacts:new Set(), gained:0 }
}

export function createBrawl(game, snapshot) {
  const lin = game.p.pilot === 'lin'
  return { lin, redHp:game.p.hp, injuredAt:-1, toss:null, signatureMove:null, pursuit:null, flurry:null, flurryReadyAt:0, jumpAt:-1, blade: game.room.index >= 6 ? game.info.blade : '', rage:snapshot.rage ?? 0, kills:0,
    lastRed:-3, lastHit:-3, lastBreak:-3, nextSwing:0, nextAttackAt:0, ultimateMove:null, combo:0, stun:0, hitstop:0, dodgeUntil:0,
    scoreChain:0, ultimateCount:[0,0], executions:[0,0], queue:new Set(), corpses:[] }
}

export function enterBrawlRoom(g) {
  const b = g.brawl
  b.wave = 0
  b.showdown = null
  b.streak = null
  b.lastStreak = null
  b.nextWave = g.time + 0.3
  b.sequence = null
  b.attack = null
  b.buffer=null
  b.driveCombo=false
  b.corpses.length = 0
  b.cleared = false
  b.hint = ''
  b.spawned = 0
  b.skirmishAt = g.time
  const n = g.room.index
  if (!n) {
    if (b.lin) {
      b.nextWave = g.time + .1
      g.p.safe = .65
    } else {
      g.say('lu','武器棚塌了？行，拿拳头开路！',g.p,2.2)
      g.director.radio(g,'qin','两短一长。外海船队交给我！',3.4)
    }
  }
  if (n === 5) b.blade = ''
  const guides = [
    'J 连拳  ·  K 重腿  ·  拉后格挡',
    'S + K   扫腿破站防',
    b.lin ? '留意冰雾脚印  ·  拉后 + J 反击' : '拉后 + J  ·  回身反击',
    'S + J 对空   ·   跳起 K 破蹲防',
    '满气按 I  ·  受击时也能解围',
    b.lin ? 'J 双刃连斩  ·  K 踢退' : 'J 大刀横斩  ·  K 踢退',
    'S + J 上挑  ·  高台有补给',
    b.lin ? 'I 浮光掠影可识破隐身刺客' : '拉后 + J  ·  背身横扫',
    '小心包抄  ·  红光按 L',
    b.lin ? '击退库卫  ·  挑战近卫教官' : '截下货运车  ·  挑战押运队长'
  ]
  b.hint = guides[n]
  b.hintUntil = g.time + 6
}

function addRage(g, amount) {
  const b = g.brawl
  const wasFull = b.rage === 100
  b.rage = Math.min(100,b.rage+amount)
  if (!wasFull && b.rage === 100) {
    play('ready')
    b.charged = g.time
  }
}

function banner(g, label, color = '#ffe093') {
  // Keep the label on one side of the action for its entire lifetime.
  const {brawl:b,p}=g
  const deck=b.pursuit?b.pursuit.flight.deck:b.flurry?b.flurry.deck:p.ground?p.y:floor
  b.call = { label, color, until:g.time+0.72, below:deck<floor }
}

// Count deliberate picks within this one opened crate. Navigating, pausing
// and returning to the list never count as another refusal.
export function chooseGun(g, slot) {
  const scene = g.brawl.sequence
  if (scene.phase !== 'offer') return
  scene.slot = slot
  if (slot === 0) return takeGun(g)
  scene.refusals++
  scene.phase = scene.refusals === 5 ? 'forced' : 'advice'
  if (scene.phase === 'forced') {
    g.emit('forcedIssue', {})
    play('hammerHit')
  } else play('armorPing')
}

export function takeGun(g) {
  const scene = g.brawl.sequence
  scene.phase = 'take'
  scene.at = g.time
  play('bonus')
}


function cinematic(g) {
  const { brawl:b, time:t, p } = g
  const scene = b.sequence
  const age = t-scene.at
  if (scene.kind === 'armory') {
    if (scene.phase==='opening') {
      const u=clamp(age/.26,0,1)
      p.x=scene.from+(scene.finish-scene.from)*u*u*(3-2*u)
      p.face=u<.6 && scene.finish<scene.from?-1:1
    }
    if (scene.phase === 'opening' && age >= 0.4) {
      scene.phase = 'offer'
      play('ready')
    }
    if (scene.phase !== 'take' || age < 1.3) return
    g.finish(true)
    return
  } else {
    if (!disarmStep(g,scene,age)) return
    b.blade = g.info.blade
    b.hintUntil = t+5
    g.say(p.pilot,b.lin?'一手一把，刚好。暗哨，来比比眼力。':'挺沉，趁手。接下来一刀一个。',p,2.5)
    g.emit('bladeTaken', {})
    play('blade')
  }
  b.sequence = null
  b.nextWave = t+0.1
  b.attack = null
  p.safe = 0.65
}

function queueWave(g) {
  const { brawl:b, room:r, p, time:t } = g
  const next = r.waves[b.wave]
  if (!next || t < b.nextWave || p.x < r.x0+next.at || g.enemies.length > next.leftAlive) return
  for (const {port,kind} of next.units) {
    const id = ++b.spawned
    // Make the same two medkits available while the wave is still dangerous.
    const medic = (r.index===4 && id===4) || (r.index===8 && id===6)
    const e = g.spawnFromPort(port,kind,medic?{drop:'H'}:{})
    const heroSide = e.x > p.x ? 1 : -1
    const armed = Boolean(b.blade)
    const shade = kind === 'shade'
    const heavy = kind === 'baton'
    const block = heavy || r.index === 1 && id === 2 || (r.index > 1 && id % 4 === 0 && (!shade || r.index>=4))
    const guaranteedRed = r.index === 1 && id === 3 || r.index === 5 && id === 1
    Object.assign(e,{ armed, id, side:heroSide, stun:0, slide:0, readyAt:t+0.95,
      red:guaranteedRed || (r.index > 0 && !block && (shade || id%3 === 1)),
      blocking:block, crouchBlock:r.index === 3 && id === 1, tries:0, hidden:false,
      walkSpeed:(shade?114:heavy?61:b.lin?91:77) + id%3*5, targetDistance:27+id%3*3 })
    if (e.crouchBlock) e.blocking = true
  }
  b.wave++
  b.nextWave = t+1.45
  if (r.index === 1 && b.wave === 3) {
    g.director.radio(g,b.lin?'lin':'qin',b.lin?'红光一闪，瞬步绕背！':'留神红光重招！按 L 贴身绕背撂倒他！',2.8)
    b.hint = '红光击中前按 L  ·  完美闪避'
    b.hintUntil = t+5
  }
}

function scatter(g,e,amount,stun) {
  const dir = Math.sign(e.x-g.p.x) || g.p.face
  e.slide = amount * dir
  e.stun = stun
  e.swing = null
  e.blocking = false
  e.hidden = false
  e.readyAt = g.time + stun + 0.24
}
function hit(g,e,damage,action) {
  const b = g.brawl
  const t = g.time
  const p = g.p
  if (!applyEnemyHit(g,e,{kind:'brawl', owner:p, action, damage, sourceX:p.x, x:e.x, y:e.y})) return
  b.scoreChain = t-b.lastHit < 1.15 ? b.scoreChain+1 : 1
  b.lastHit = t
  if(e.duelist)officerHit(g,e,action)
  if (!e.hp && !e.duelist) {
    b.kills++
    if (action!=='pursuit' && action!=='throw' && action!=='chainPunch' && action!=='swallowDrop') b.corpses.push({kind:e.kind,armed:e.armed,fallen:action==='collision',x:e.x, y:e.y, face:e.face, at:t, side:Math.sign(e.x-p.x)||1,launch:e.launch})
    if (e.kind === 'baton') b.lastBaton = e.x
  }
  return true
}

function finishMove(g, e) {
  const { brawl:b, p, time:t } = g
  b.execution = {at:t, enemy:e, from:p.x, to:clamp(e.x-e.face*20,g.room.x0+16,g.room.x1-16)}
  b.executions[Number(Boolean(b.blade))]++
  b.buffer=null
  b.attack = null
  b.stun = 0
  b.dodgeUntil = 0
  e.swing = null
  e.hidden = false
  e.stun = 0.65
  p.safe = Math.max(p.safe,0.65)
  p.recharge = 1.2
  b.call = {label:'JUST DODGE!',color:'#fff2ad',until:t+0.84}
  play('dash')
}

function canFollow(g,e) {
  return e.hp>0 && !e.entry && !e.hidden && !e.blocking && !e.launch && !e.jump &&
    !e.duelist && !(g.time<e.downUntil) && Math.abs(g.p.y-e.y-14)<=16 &&
    Math.abs(g.p.x-e.x)<=(g.brawl.blade ? 116 : 96) && e.x>=g.camera+12 && e.x<=g.camera+500
}

function followTarget(g,first) {
  // Never reach through the front rank, even when it is guarding.
  let left, right
  for (const e of g.enemies) {
    if (e===first || e.entry || !e.hp || Math.abs(e.y+14-g.p.y)>16) continue
    if (e.x<g.p.x) {
      if (!left || e.x>left.x) left=e
    } else if (!right || e.x<right.x) right=e
  }
  const a=left && canFollow(g,left)
  const b=right && canFollow(g,right)
  if (a && (!b || g.p.x-left.x<right.x-g.p.x)) return left
  return b ? right : null
}

// Sample the fresh press before hitstop merges queued inputs. The training
// window counts real playing time, even while the world runs at 1/4 speed.
export function executionClock(g,dt,press) {
  const b=g.brawl, a=b.execution
  if (!a || !a.prompt || a.confirmed) return dt
  const q=a.prompt
  if (!canFollow(g,q.target)) {
    a.prompt=null
    return dt
  }
  if (press.has('j')) {
    press.delete('j')
    b.waitForJRelease=true
    a.confirmed=true
    return dt
  }
  q.remaining-=dt
  if (q.remaining<=1e-8) a.prompt=null
  if (!q.training || b.hitstop>0) return dt
  if (b.streak) b.streak.at+=dt*.25
  return dt*.25
}

function startFollow(g,a) {
  const {p,brawl:b,room:r}=g
  const e=a.prompt.target
  const dx=Math.sign(e.x-p.x)||p.face
  const cross=b.lin && b.blade && e.x+dx*24>=r.x0+16 && e.x+dx*24<=r.x1-16
  const finish=clamp(e.x+dx*(cross?24:b.lin?-31:b.blade?-38:-21),r.x0+16,r.x1-16)
  a.follow={e,dx,from:p.x,finish,cross,at:g.time,impact:b.lin && b.blade ? .28 : .23}
  a.prompt=null
  p.face=dx
  e.swing=null
  b.call=null
  p.safe=Math.max(p.safe,.58)
  play(b.blade?b.lin?'twinAir':'daoAir':'rush')
}

function followStep(g,s) {
  const {p,brawl:b,time:t}=g
  const u=clamp((t-s.at)/s.impact,0,1)
  p.x=s.from+(s.finish-s.from)*u*u*(3-2*u)
  if (u===1 && s.e.hp) {
    hit(g,s.e,s.e.hp,'followExecution')
    if (!s.e.hp) {
      b.doubleLearned=true
      addRage(g,8)
      g.emit('doubleKill',{})
      g.burst(s.e.x,s.e.y-8,12,b.lin?'#8affff':'#ffc36a')
      b.hitstop=.075
      g.shake=3
      play(b.blade?bladeHit(b,true):'punch')
    }
  }
  if (t-s.at>=.55) endExecution(g)
}

function stepExecution(g) {
  const {brawl:b,p,time:t}=g
  const a=b.execution
  if (a.follow) return followStep(g,a.follow)
  const {enemy:e, from,to,at} = a
  const age=t-at
  p.x=from+(to-from)*Math.min(1,age/.24)
  p.face=Math.sign(e.x-p.x)||p.face
  if (!a.scanned && age>=.25) {
    a.scanned=true
    const target=followTarget(g,e)
    if (target) {
      a.offered=true
      const duration=b.doubleLearned ? .4 : .8
      a.prompt={target,remaining:duration,duration,training:!b.doubleLearned}
      play('ping')
    }
  }
  if (age>=.32 && e.hp) {
    hit(g,e,e.hp,'execution')
    addRage(g,28)
    g.emit('execution',{variant:b.blade||p.pilot})
    g.burst(e.x,e.y-8,8,b.lin?'#7bffff':'#ffb332')
    play(b.blade?bladeHit(b,true):'boot')
    g.shake=2.3
    b.hitstop=.09
  }
  if (age>=.38 && a.confirmed && !e.hp && canFollow(g,a.prompt.target)) return startFollow(g,a)
  if (age>=.65) endExecution(g)
}

function endExecution(g) {
  const {p,brawl:b}=g
  for (const unit of g.enemies) if (unit.hp && Math.abs(p.x-unit.x)<72 && !unit.entry) scatter(g,unit,51,.34)
  b.execution=null
  p.safe=Math.max(.14,p.safe)
}

function takeAction(g,keys,press,dx) {
  const {brawl:b,p,time:t} = g
  if (press.has('i') && b.rage === 100) {
    beginUltimate(g,dx)
    return
  }
  if (b.stun > 0 || t < b.dodgeUntil) return
  if (press.has('l') && p.recharge <= 0) {
    const target = g.enemies.find((e) => e.swing && e.swing.red &&
      e.swing.due-t >= -0.01 && e.swing.due-t <= 17/60 && Math.abs(e.x-p.x) <= (e.kind==='wardenGuard'?132:78)
      && Math.abs(p.y-14-e.y)<64)
    if (target) return finishMove(g,target)
    b.attack = null
    b.dodgeUntil = t+24/60
    b.dodgeFace = dx || p.face
    p.recharge = 1.2
    play('dash')
    return
  }
  const button = press.has('k')?'k':press.has('j')?'j':keys.has('k')?'k':keys.has('j')?'j':''
  if (press.has('j') || press.has('k')) b.buffer = {button, dx, low:keys.has('s'), until:t+0.14}
  const buffered=b.buffer && t<=b.buffer.until
  const key = buffered ? b.buffer.button : button
  if (!key || t < b.nextSwing) return
  if (!buffered && keys.has('w') && !press.has('w')) return
  if (!buffered && keys.has('a') && keys.has('d') && key==='j') return
  const dir=buffered?b.buffer.dx:dx
  const low=buffered?b.buffer.low:keys.has('s')
  const freshJ=buffered && key==='j'
  b.buffer = null
  const chain = chains[key]
  const index = key === b.previous && t < b.chainUntil ? (b.combo+1)%chain.length : 0
  const continueDrive = p.ground && b.driveCombo && index>0 && key==='j' && !low && (!dir||dir===p.face) && !b.blade
  const name = continueDrive ? chain[index] : p.ground ? groundStrike(key,dir,p.face,low,chain[index]) : airStrike(key)
  b.previous = name === chain[index] ? key : ''
  b.combo = index
  startStrike(g,name)
  b.attack.freshJ=freshJ
  b.driveCombo=continueDrive && index===1
  b.attack.driveFollow=continueDrive
}

function bladeHit(b,heavy,reverse=false) {
  return b.lin ? heavy?'scissor':reverse?'backhand':'twin' : heavy||reverse?'cleave':'dao'
}

function impactSound(b,a,heavy){
  const {name}=a
  if(a.blade)return bladeHit(b,heavy,name==='hook')
  if(kickStart(name) || name==='air' || name==='sweep')
    return name==='recoil'?'boot':heavy?'heel':'kick'
  return heavy?'punch':name==='hook'?'hook':'fist'
}

export function injurySound(e) {
  if(e.kind==='captain'||e.kind==='baton')return 'boot'
  if(e.armed)return e.kind==='scrapper'?'cleave':'backhand'
  return e.swing && e.swing.leap?'heel':'punch'
}

function startStrike(g,name) {
  const {brawl:b,p,time:t}=g
  const attack = strikeSpec(name,b.lin,Boolean(b.blade))
  b.attack = { ...attack, at:t, face:p.face }
  if (isAirStrike(name) && t-b.jumpAt<=0.105 && p.vy<0) {
    // Simultaneous jump strikes are short hops. Late attacks keep the jump arc.
    p.vy=Math.max(p.vy,(name==='air'?-207:-237)+770*(t-b.jumpAt))
  }
  b.nextSwing = t+attack.duration
  b.chainUntil = b.nextSwing+0.28
  const blade=b.blade && !kickStart(name) && name!=='air' && name!=='sweep'
  b.attack.blade=Boolean(blade)
  play(blade ? b.lin?'twinAir':'daoAir' : name==='recoil' ? 'rush' : 'swing')
}

function breakObject(g,prop) {
  const {room:r,brawl:b,p} = g
  if (prop.id === 'armory') {
    if (!b.cleared || !b.attack.freshJ) return
    p.face = 1
    p.y = floor
    p.moving = false
    b.sequence = {kind:'armory',at:g.time,phase:'opening',from:p.x,finish:prop.x-31,slot:0,refusals:0}
  } else if (prop.id === 'lamp') r.artifact = { id:'C09',x:prop.x,y:227 }
  else g.items.push({kind:'H',x:prop.x,y:prop.y})
  prop.broken = true
  g.burst(prop.x,prop.y,15,'#ffcb64')
  play('metalDoor')
}

function resolveStrike(g,a) {
  const {brawl:b,p,time:t,room:r} = g
  if (a.forwardOpener && a.contacts.size) return
  const name = a.name
  const back = name==='back'
  const low = name==='sweep'
  const leg = name==='kick' || name==='heel'
  const distance = (x) => (x-p.x)*a.face
  if (back && a.rearFirst===undefined) {
    a.rearFirst=g.enemies.some(e=>!e.entry && e.hp>0 && !(t<e.downUntil) &&
      distance(e.x)<0 && distance(e.x)>=-a.reach && Math.abs(p.y-16-e.y)<=24)
  }
  for (const prop of r.props) {
    if (prop.broken || Math.abs(distance(prop.x))>a.reach+14 || Math.abs(prop.y-p.y+19)>34) continue
    if (prop.id==='armory' && (leg || low || isAirStrike(name) || name==='knee' || name==='recoil')) continue
    breakObject(g,prop)
  }
  for (const e of g.enemies) {
    if (e.entry || e.hp<=0 || t<e.downUntil || a.contacts.has(e)) continue
    if (e.launch && (low || name==='recoil')) continue
    const dx = distance(e.x)
    if (dx > a.reach || dx < (back ? -a.reach : -8)) continue
    // A turning blow sweeps behind first only when there is someone there.
    // Resolve the front on the return stroke, never while the edge points away.
    if (back && (dx<0)!==rearContact(a,t-a.at)) continue
    const dy = p.y-16-e.y
    if (dy>(name==='rise'?66:low?12:28) || dy<(isAirStrike(name)?-42:-24)) continue
    a.contacts.add(e)
    const heavy = name==='smash' || name==='heel' || low || name==='rise' || back ||
      (name==='drive' && !a.forwardOpener) || name==='knee' || name==='recoil' || name==='plunge'
    const sound=impactSound(b,a,heavy)
    if (e.blocking && e.stun<=0) {
      const breaks = e.crouchBlock ? isAirStrike(name) : low
      if (leg) e.kicks = (e.kicks||0) + 1
      if (!breaks && !(leg && e.kicks>=2)) {
        e.guardHit = t
        if(e.duelist)officerParry(g,e)
        g.burst(e.x,e.y,6,'#63c7ff')
        if(a.blade && e.armed)play(b.lin?'parry':'clash')
        else play(sound,0,true)
        b.hitstop = 0.035
        continue
      }
      if (leg) b.lastBreak = t
      if (low) g.emit('sweepBreak',{})
      banner(g,'GUARD BREAK!','#92edea')
      play('shortCircuit')
    }
    const counter = (back || name==='recoil') && Boolean(e.swing || e.charging)
    if (counter) {
      if (back) g.emit('backCounter',{})
      banner(g,'COUNTER!')
    }
    if (e.hidden) banner(g,'COUNTER!','#aaffff')
    const knock = leg || heavy || name==='air'
    const stunned = leg && b.lastBreak === t
    if (punchStart(name) && !e.hidden) a.opener={target:e,hp:e.hp}
    // Leave room for the next punch even at the tip of the opening hit.
    let push=6
    if (a.forwardOpener || a.driveFollow && name==='hook') {
      const reach=b.lin?32:34
      push=clamp(reach-dx,0,b.lin || a.forwardOpener?2:6)
    }
    scatter(g,e,stunned?7:back?49:knock?38:push,stunned?0.8:heavy?0.48:0.27)
    if (name==='recoil') {
      // The upward kick can catch a jumping attacker on a high platform.
      // Keep both arcs relative to the same takeoff surface.
      const deck=p.y
      e.launch={frame:0,deck,initial:deck===floor?Math.max(0,floor-14-e.y):deck-14-e.y,dx:a.face}
      e.jump=null
      e.slide=0
      e.charging=false
      e.face=-a.face
      e.enteredAt=Math.min(e.enteredAt,t-.81)
    }
    // The strongest ordinary hits must still leave room for the hidden moves.
    const damage=Math.min(singleLimit[e.kind],a.damage*(counter?1.25:1))
    hit(g,e,damage,name)
    if (a.forwardOpener) {
      b.driveCombo=true
      b.previous='j'
      b.combo=0
    }
    if (name==='recoil' && e.hp && !a.lifted) a.lifted=e
    const gain = Math.min(a.energy,16-a.gained)
    a.gained += gain
    addRage(g,gain)
    const power=back || name==='recoil'
    b.hitstop = (stunned?8:power?7:heavy?5:3)/60
    g.shake = power ? 3.2 : heavy ? 2.4 : 1.2
    const height=low?5:a.forwardOpener?29:name==='jab'&&!b.lin&&!b.blade?32:isAirStrike(name)?26:name==='rise'||name==='recoil'?30:back?26:22
    g.burst(e.x-6*(Math.sign(dx)||1)*a.face,e.y+14-height,6,b.blade?'#83faff':'#ffb942')
    play(sound)
    if (!heavy) b.nextSwing = Math.min(b.nextSwing,a.at+a.end+0.055)
    if (low && a.contacts.size>=2 || !low && !back && !b.blade) break
  }
}

export function deckBelow(g,x,y) {
  let deck=floor
  for(const s of g.room.platforms) {
    if (s.y>=y && s.y<deck && x>=s.x-4 && x<=s.x+s.w+4) deck=s.y
  }
  return deck
}

// Street enemies return to the main deck after recovering on a shelf.
// Reuse the descending half of their jump, without granting a new attack.
function leaveShelf(g,e) {
  const y=e.y+14
  if(y>=floor)return
  const rest=deckBelow(g,e.x,y)===y?e.stun:0
  e.jump={at:g.time+rest,height:floor-y,descending:true}
}

function startPursuit(g,a) {
  const {p,brawl:b,room:r}=g
  const s=b.pursuit=pursuitTrack(a.lifted,a.face,a.follow,a.auto && g.time>=b.flurryReadyAt,
    b.lin,Boolean(b.blade),p.x,r.x0+18,r.x1-18,1,3)
  const deck=s.flight.deck
  s.fromY=p.y
  if(deck<floor)s.dropAt=x=>deckBelow(g,x,deck)-deck
  s.target.launch=null
  s.target.swing=null
  s.target.hit=0
  b.attack=b.buffer=null
  b.previous=''
  p.guard=p.crouch=p.ground=p.moving=false
  p.dash=p.vy=0
  p.face=a.face
  play('jump')
}

function advancePursuit(g,dt,press) {
  const {brawl:b,p,time:t}=g
  const s=b.pursuit, e=s.target
  queuePursuit(s,press)
  const impact=stepPursuit(s,dt*60)
  p.x=s.x
  const deck=s.flight.deck
  p.y=deck-s.lift+(s.fromY-deck)*Math.max(0,1-s.frame/s.start)
  e.x=s.ex
  e.y=deck-14-s.enemyLift
  e.hit-=dt
  if (s.sequence && s.count)p.safe=Math.max(p.safe,dt*2)
  if (impact) {
    const last=s.count===s.limit
    const amount=pursuitDamage(s,false)
    const airborne=p.y<floor && e.y<floor-14
    hit(g,e,e.hp<=amount+1e-8?e.hp:amount,'pursuit')
    if (!e.hp) {
      releasePursuit(s)
      if(e.duelist && airborne)g.emit('airKO',{})
    }
    if(s.count===1)banner(g,s.label,b.lin?'#97fffe':'#ffd789')
    addRage(g,pursuitEnergy(s))
    b.hitstop=(last?5:s.sequence?1.5:3)/60
    g.shake=last?2.8:1
    g.burst(e.x-s.dx*7,e.y-(s.handFlurry?11:8),last?12:6,b.lin?'#b5ffff':'#ffb754')
    if(s.armed && s.last==='j')play(bladeHit(b,last,s.count%2===0))
    else if(s.sequence)play(flurryHit(s.last,s.count,last))
    else play(s.last==='j'?last?'punch':'hook':last?'boot':'kick')
  }
  if (!s.done)return
  if(s.sequence && s.count)b.flurryReadyAt=t+flurryCooldown
  p.ground=true
  p.vy=0
  b.nextSwing=t+.08
  b.pursuit=null
  if(e.hp){
    e.downUntil=t+.28
    e.stun=.37
    e.readyAt=t+.58
    leaveShelf(g,e)
    if(e.duelist)resetOfficer(e,t)
  }
}

function flurryBeat(g,e,damage,last) {
  const {brawl:b,time:t,p}=g
  const {guarded,count,form}=b.flurry
  const tone=guarded?'#94e6ff':b.lin?'#75fff5':'#ffc250'
  if (guarded) e.guardHit=t
  hit(g,e,damage,'flurry')
  if (count===1) {
    if(form.button==='k')g.emit('flurryLanded',{})
    banner(g,form.label,tone)
  }
  addRage(g,guarded?1:2)
  g.burst(e.x-p.face*9,e.y-12,last?18:6,tone)
  b.hitstop=last?5/60:1/60
  g.shake=last?3.6:1.3
  play(flurryHit(form.button,count,last),0,guarded)
}

const singleLimit={captain:3,instructor:3,scrapper:2.6,baton:2.5,wardenGuard:2,shade:2}
const throwDamage={captain:3.6,instructor:3.4,scrapper:2.8,baton:2.75,wardenGuard:2.1,shade:2.2}

function closestBody(g,dx,reach,deck=g.p.y) {
  let nearest
  for (const e of g.enemies) {
    if (e.entry || e.hp<=0 || e.jump || e.launch || g.time<e.downUntil || Math.abs(e.y+14-deck)>17) continue
    const gap=(e.x-g.p.x)*dx
    if (gap<0 || gap>reach) continue
    if (gap===reach && nearest && !e.blocking) continue
    reach=gap
    nearest=e
  }
  return nearest
}

function signatureTarget(g) {
  const e=closestBody(g,g.p.face,55,floor)
  if (!e || e.hidden || e.arrives>g.time) return null
  return e
}

function canStartSignature(g) {
  const {brawl:b,p}=g
  if (p.ground) return p.y===floor
  return b.lin && b.launchY===floor && p.vy<0 && (g.time-b.jumpAt)*60<=jumpWindow+1e-7
}

// Blade jabs use a 75 Hz animation, so the opening frame can lie between
// two 120 Hz game updates. Only the first update reaching it can be held.
function stepsFromContact(a,t,dt) {
  return Math.round((t-a.at)/dt)-Math.ceil(a.start/dt-1e-7)
}

function beginSignature(g,dt) {
  const {brawl:b,p,room:r,time:t}=g
  const a=b.attack,dx=p.face
  if (a && (!signatureOpener(b.lin,a.name) || stepsFromContact(a,t,dt)>0 || a.contacts.size)) return false
  const e=signatureTarget(g)
  if (!e) return false
  const blocked=e.blocking && !e.crouchBlock && e.stun<=0
  b.signatureMove=signatureTrack(b.lin,dx,p.x,e.x,r.x0+29,r.x1-29,1,floor-p.y,e.hp,4,blocked)
  b.signatureMove.target=e
  b.attack=b.buffer=null
  b.previous=''
  p.guard=p.crouch=p.moving=p.ground=false
  p.vy=p.dash=0
  e.swing=null
  e.charging=false
  e.stun=e.slide=0
  e.face=-dx
  e.struckAt=-1
  if (!blocked) e.blocking=e.crouchBlock=false
  play('rush')
  return true
}

function advanceSignature(g,dt) {
  const {brawl:b,p,time:t}=g
  const s=b.signatureMove,e=s.target
  const beat=stepSignature(s,dt*60,e.hp)
  p.safe=Math.max(p.safe,dt*2)
  p.x=s.px
  p.y=floor-s.lift
  p.face=s.lin && !s.blocked && s.frame>=20?-s.dx:s.dx
  e.face=-p.face
  e.x=s.ex
  e.y=floor-14-s.enemyLift
  e.hit-=dt
  if (beat && beat.blocked) {
    e.guardHit=t
    b.hitstop=2/60
    g.burst(e.x-11*s.dx,floor-25,5,'#8fd9ff')
    play(s.lin?'hook':'punch',0,true)
  } else if (beat) {
    hit(g,e,beat.damage,s.move.action)
    if (beat.first) banner(g,s.move.title,s.lin?'#8bf7ff':'#ffcd69')
    if (s.lin?beat.last:beat.first) g.emit(s.move.event,{})
    b.hitstop=beat.pause/60
    g.shake=beat.last?3.7:beat.first?2.4:.78
    if(s.lin)play(beat.last?'deckSlam':beat.first?'hook':'heel')
    else play(beat.last?'boot':beat.first?'punch':s.count%2?'hook':'fist')
  }
  if (s.frame<s.end) return
  if (e.hp>0 && !s.blocked) {
    e.downUntil=t+.31
    e.stun=.47
    e.readyAt=t+.73
    e.enteredAt=Math.min(e.enteredAt,t-.81)
    if(e.duelist)resetOfficer(e,t)
    e.kicks=0
  }
  p.y=floor
  p.ground=true
  b.signatureMove=null
  b.nextSwing=t
}

function beginThrow(g) {
  const {brawl:b,p,room:r,time:t}=g
  const a=b.attack
  if (a && (!punchStart(a.name) || t-a.at>0.1+1e-7)) return false
  const dx=p.face
  const e=closestBody(g,dx,42)
  // A guarding or hidden opponent in front shields the next target.
  if (!e || e.blocking || e.hidden) return false
  // The last key can land just after the jab hits. Convert that hit once,
  // but never switch targets or turn a blocked strike into a throw.
  let damage=throwDamage[e.kind],gain=12
  if (a && a.contacts.size) {
    if (a.contacts.size!==1 || !a.opener || a.opener.target!==e) return false
    damage-=a.opener.hp-e.hp
    gain-=a.gained
  }
  const track=throwTrack(b.lin,dx,p.x,e.x,r.x0+24,r.x1-24)
  b.toss={...track,at:t,target:e,damage,gain,bumped:new Set(),landed:false}
  b.attack=b.buffer=null
  b.previous=''
  p.guard=p.moving=p.crouch=false
  p.dash=p.vy=0
  e.swing=null
  e.charging=false
  e.stun=e.slide=0
  e.face=-dx
  banner(g,track.name,b.lin?'#78fff7':'#ffcc66')
  play('swing')
  return true
}

// A rotating body has a different footprint in the air and at the floor.
// Trace head, hips and feet on every half-frame, only after release.
function bodyContact(s,e) {
  const spanX=Math.cos(s.angle)*s.dx*14, spanY=Math.sin(s.angle)*14
  for (let part=-1;part<=1;part++) {
    const x=s.ex+part*spanX, y=floor-s.height+part*spanY
    const gap=y-clamp(y,e.y-(e.crouchBlock && e.blocking?6:17),e.y+8)
    if ((x-e.x)**2+gap**2<=14**2) return true
  }
  return false
}

function collideThrow(g,s) {
  for (const other of g.enemies) {
    if (other===s.target || other.entry || other.launch || !other.hp || other.hidden || g.time<other.downUntil ||
        s.bumped.has(other) || (other.x-s.px)*s.dx>=0 || !bodyContact(s,other)) continue
    s.bumped.add(other)
    scatter(g,other,0,0.62)
    other.jump=null
    other.enteredAt=Math.min(other.enteredAt,g.time-0.81)
    other.slide=-s.dx*19
    other.face=s.dx
    other.downUntil=g.time+0.49
    other.y=floor-14
    hit(g,other,0.5,'collision')
    g.burst(other.x,other.y,10,'#ffdf87')
    play('punch')
  }
}

function advanceThrow(g,dt) {
  const {p,brawl:b,time:t}=g, s=b.toss, e=s.target
  const done=sampleThrow(s,Math.round((t-s.at)*120)/2)
  if (s.whoosh) play('swing')
  p.safe=Math.max(p.safe,dt*2)
  p.x=s.px
  p.face=s.frame<s.release?s.dx:-s.dx
  e.hit-=dt
  e.x=s.ex
  e.y=floor-Math.max(14,s.height)
  if (!s.landed && s.frame>=s.release) {
    if (s.frame===s.release) play('rush')
    collideThrow(g,s)
    if (s.frame>=s.impact) {
      s.landed=true
      e.face=s.dx
      hit(g,e,s.damage,'throw')
      addRage(g,s.gain)
      g.emit('throwLanded',{})
      if (s.bumped.size) g.emit('throwCollision',{count:s.bumped.size})
      b.hitstop=(b.lin?4:6)/60
      g.shake=b.lin?3.3:5
      g.burst(e.x,floor-4,b.lin?16:23,b.lin?'#68fff0':'#ffc856')
      play(b.lin?'stomp':'boot')
    }
  }
  if (!done) return
  if (e.hp>0) {
    e.stun=0.47
    e.downUntil=t+0.31
    e.readyAt=t+0.73
    e.enteredAt=Math.min(e.enteredAt,t-0.81)
    if(e.duelist)resetOfficer(e,t)
  }
  b.toss=null
  b.nextSwing=t+0.08
  p.safe=Math.max(p.safe,0.08)
}

function playerStep(g,dt,keys,press) {
  if (g.brawl.waitForJRelease) {
    if (!keys.has('j') || press.has('j')) g.brawl.waitForJRelease=false
    else {
      keys=new Set(keys)
      keys.delete('j')
    }
  }
  const {brawl:b,p,time:t,room:r} = g
  const dx = Number(keys.has('d')) - Number(keys.has('a'))
  const dodging = t < b.dodgeUntil
  const locked = b.stun>0
  if (b.attack && t>=b.attack.at+b.attack.duration) b.attack = null
  if (!dodging && !locked && !press.has('l') && !press.has('i') && beginFlurry(g,keys,press,dx)) {
    play('rush')
    return
  }
  const ready=!locked && !dodging && !press.has('l') && !press.has('i')
  const start=b.attack
  // Accept a jump strike during the impact pause, but finish showing the
  // upward heel before leaving the floor. A miss, block or KO never cancels.
  if (ready && start && start.lifted && start.lifted.hp && start.lifted.launch) {
    if (!keys.has('s') && (press.has('w') || keys.has('w') && (press.has('j') || press.has('k')))) {
      if (keys.has('j') || press.has('j')) start.follow='j'
      else if (keys.has('k') || press.has('k')) start.follow='k'
      start.auto=dx===start.face || press.has(start.face>0?'d':'a')
    } else if(start.follow && keys.has('w') && keys.has(start.follow) && press.has(start.face>0?'d':'a')) {
      start.auto=true
    }
    if (start.follow && t-start.at>=start.end) return startPursuit(g,start)
  }
  // Jump can be the last key in a chord, but cannot cancel an active hit.
  if (ready && start && p.ground && press.has('w') && !keys.has('s') && t-start.at<start.start &&
      (keys.has('j') && punchStart(start.name) || keys.has('k') && kickStart(start.name))) {
    b.attack=b.buffer=null
    b.nextSwing=t
  }
  if (!b.attack && !dodging && !locked) {
    let nearest, gap=80
    for (const e of g.enemies) {
      const d = Math.abs(e.x-p.x)
      if (!e.entry && !e.hidden && d<gap && Math.abs(e.y-p.y+15)<48) {nearest=e;gap=d}
    }
    if (nearest) p.face = Math.sign(nearest.x-p.x) || p.face
    else if (dx) p.face = dx
  }
  // A complete W + S chord wins before jump or drop-through. A jump from
  // a shelf cannot turn into a grab on the floor below it.
  const chord=ready && canStartSignature(g) && signatureKeys(b.lin,keys,p.face)===4
  if (chord) {
    b.buffer=null
    if (signatureEdge(b.lin,press,p.face) && beginSignature(g,dt)) return
  }
  if (!b.attack && !dodging && !locked && press.has('w') && p.ground) {
    p.vy = 0
    if (keys.has('s') && p.y<floor) p.y+=3
    else {
      b.jumpAt=t
      b.launchY=p.y
      p.vy=-326
      play('jump')
    }
    p.ground=false
  }
  if (ready && p.ground && p.y===floor && throwInput(keys,press) && beginThrow(g)) return
  if (!chord) takeAction(g,keys,press,dx)
  if (b.execution || b.ultimateMove) return
  const a = b.attack
  const waiting=a && ready && canStartSignature(g) &&
    stepsFromContact(a,t,dt)===0 && !a.contacts.size &&
    signatureTarget(g) && holdOpener(b.lin,a,keys,p.face,dt*60)
  if (waiting) {
    a.at+=dt
    b.nextSwing+=dt
    b.chainUntil+=dt
  }
  const forwardOpener = a && a.forwardOpener
  const elapsed = a && (forwardOpener ? Math.round((t-a.at)/dt)*dt : t-a.at)
  const sliding = t<b.dodgeUntil-8/60 && t>=b.dodgeUntil-22/60
  const blocking = !a && !locked && !dodging && dx===-p.face && p.ground
  p.guard = blocking
  p.crouch = p.ground && keys.has('s') && !a
  let vx = dx*(b.lin?161:145)
  if (a) vx *= a.driveFollow?0:0.25
  if (a && a.travel) {
    const stride=clamp((a.start-elapsed)/dt,0,1)
    vx=a.face*a.travel*stride/a.start
  }
  if (a && a.name==='sweep' && b.lin && elapsed<0.14) vx=a.face*165
  // Holding the last wind-up pose must not replay its forward stride.
  if (waiting) vx=0
  if (blocking) vx *= 0.54
  if (locked || p.crouch) vx=0
  if (b.knockback) {
    const travel=b.knockback*Math.min(1,dt*19)
    b.knockback=locked && Math.abs(b.knockback)>.1?b.knockback-travel:0
    vx+=travel/dt
  }
  if (t<b.dodgeUntil) vx=sliding?b.dodgeFace*(b.lin?371:319):0
  p.dash = sliding?0.01:0
  const beforeStep=p.x
  p.moving = Math.abs(vx)>0
  const right = exitOpen(g) ? r.x1+24 : r.x1-24
  p.x = clamp(p.x+vx*dt,r.x0+13,right)
  if (!sliding && p.ground && !locked) {
    for (const e of g.enemies) {
      // A follow-up can start before the first strike's short stun ends.
      if (e.entry || e.hidden || (e.stun>0 && !forwardOpener) || Math.abs(e.y-p.y+15)>21 || Math.abs(e.x-p.x)>=16) continue
      p.x=clamp(e.x+16*(Math.sign(p.x-e.x)||-p.face),r.x0+13,right)
    }
  }
  const prev = p.y
  if (a && a.name==='plunge' && elapsed>=a.start) p.vy=Math.max(p.vy,elapsed>=a.end?310:78)
  p.vy+=770*dt
  p.y+=p.vy*dt
  p.ground = false
  for (const s of g.platforms) {
    if (p.x < s.x-4 || p.x>s.x+s.w+4 || p.vy<0 || prev>s.y || p.y<s.y) continue
    p.y=s.y
    p.vy=0
    p.ground=true
  }
  stepFeet(p,p.moving && p.ground && !a && !sliding ? (p.x-beforeStep)*p.face : 0,blocking?22:brawlScale*footCycle)
  if (a && elapsed>=a.start && elapsed<a.end) resolveStrike(g,a)
  if (r.index===5 && p.x>=r.x0+140 && !b.blade) {
    b.sequence = beginDisarm(g)
    p.x=r.x0+140
    p.y=floor
    p.vy=0
    p.moving=false
    p.face=1
    b.attack=null
    play('hammerWind')
  }
}

function enemyStep(g,e,dt,tokens) {
  const {brawl:b,room:r,p,time:t} = g
  const shade = e.kind==='shade'
  // Distances are measured from the stance to the extended tip, in world pixels.
  const reach = e.kind==='baton' ? 58 : e.armed ? (e.kind==='scrapper'?65:47) : 44
  const dx = p.x-e.x
  const gap = Math.abs(dx)
  const age = t-e.enteredAt
  e.hit-=dt
  e.stun-=dt
  if (Math.abs(e.slide)>0.1) {
    const amount=e.slide*Math.min(1,dt*12)
    e.x = clamp(e.x+amount,r.x0+18,r.x1-18)
    e.slide-=amount
  }
  if (e.launch) {
    const lift=e.launch
    lift.frame=Math.min(launchFrames,lift.frame+dt*60)
    e.x=clamp(e.x+lift.dx*launchTravel*dt*60/launchFrames,r.x0+18,r.x1-18)
    e.y=lift.deck-14-(lift.fall ? lift.initial*(1-(lift.frame/launchFrames)**2) : launchLift(lift.frame,lift.initial,1))
    if (lift.frame===launchFrames) {
      e.launch=null
      e.downUntil=t+.28
      e.stun=.37
      e.readyAt=t+.58
      if(e.duelist)resetOfficer(e,t)
      leaveShelf(g,e)
      g.burst(e.x,e.y+13,4,'#c1b4a3')
      play('stomp')
    }
    return
  }
  if(e.duelist) return officerStep(g,e,dt,addRage)
  // Upper entrances have a short leap towards the main deck. A hero staying
  // on a shelf draws another jump attack instead of stranding units below.
  if (e.base<222 && age<0.8) {
    const u=clamp(age/0.8,0,1)
    e.y=e.base+(234-e.base)*u*u-17*Math.sin(u*Math.PI)
    if (r.index===3 && e.id===1 && !b.lin) e.x=e.origin-60*u
    return
  }
  if (e.jump) {
    const start=e.jump.descending?.5:0
    const u=clamp(start+(t-e.jump.at)/0.93,start,1)
    e.y=floor-14-e.jump.height*Math.sin(Math.PI*u)
    if (u===1) e.jump=null
    else if(start)return
  } else e.y=234
  if (e.stun>0) return
  if (e.swing) {
    const s=e.swing
    const remaining=s.due-t
    if (s.red && e.kind==='scrapper') e.y-=34*Math.sin(Math.PI*(1-remaining/s.duration))
    if (s.red && e.kind==='wardenGuard' && remaining<0.19)
      e.x=clamp(e.x+e.face*dt*478,r.x0+16,r.x1-16)
    if (remaining>0) return
    const high = s.leap && b.attack && b.attack.name==='rise' &&
      t-b.attack.at>=4/60 && t-b.attack.at<12/60
    if (!high && gap < reach && Math.abs(p.y-14-e.y)<31 && dx*e.face>=-9 &&
      p.safe<=0 && p.dash<=0) {
      if (!s.red && p.guard && (!p.crouch || !s.leap)) {
        addRage(g,6)
        if(b.blade && e.armed)play(b.lin?'parry':'clash')
        else play(injurySound(e),0,true)
        g.burst(p.x+p.face*10,p.y-20,6,'#96eaff')
        b.blockAt=t
        e.slide=-e.face*16
      } else {
        g.hurt(p,{source:e,damage:strikeDamage(e)})
        addRage(g,20)
        b.stun=0.24
        b.attack=null
        if (b.pursuit) {
          // A third fighter may interrupt a manual string. Let both fall
          // from their current heights, without granting another launcher.
          const s=b.pursuit
          if(s.target.hp)s.target.launch={frame:0,deck:floor,initial:floor-14-s.target.y,dx:s.dx,fall:true}
          b.pursuit=null
          p.vy=65
        }
        p.x=clamp(p.x+e.face*11,r.x0+14,r.x1-17)
      }
    }
    e.struckAt=t
    e.swing=null
    e.readyAt=t+(b.lin?0.84:1.08)
    e.tries++
    e.red=e.tries%3===2
    if (e.kind==='baton' && e.tries%2===1) { e.blocking=true;e.kicks=0;e.guardUntil=t+0.88 }
    return
  }
  if (t-e.struckAt<0.2) return
  e.face=Math.sign(dx)||e.face
  if (shade && age>0.31 && t>=e.readyAt && e.hit<=0 && !e.blocking && !e.hidden) e.hidden=true
  e.charging=gap<105 && gap>33 && t>=e.readyAt
  if (e.blocking && gap<71) {
    if (!e.guardUntil) e.guardUntil=t+1.28
    if (t>=e.guardUntil) {
      e.blocking=false
      e.red=true
    } else return
  }
  if (gap>e.targetDistance) {
    const speed = e.walkSpeed*(b.rage===100?1.43:1)
    e.x=clamp(e.x+e.face*dt*speed,r.x0+17,r.x1-17)
  }
  if (gap>125 || t<e.readyAt || tokens.used>=tokens.limit || t<b.nextAttackAt) return
  if (p.y<floor-36 && p.ground && !e.jump && gap<99) e.jump={at:t,height:floor-p.y+5}
  if (p.y<floor-36 && !e.jump) return
  const red = (e.red || e.hidden) && t>=b.lastRed+0.9
  if ((e.hidden || e.red) && !red) return
  if (gap>(red && e.kind==='wardenGuard'?119:reach-2)) return
  if (e.jump && t-e.jump.at>0.34) return
  e.hidden=false
  const duration=red ? windup[e.kind]/60 : e.jump?0.43:0.36
  e.swing={at:t,red,duration,due:t+duration,leap:Boolean(e.jump)}
  tokens.used++
  if (red) {
    b.lastRed=t
    play(shade?'blade':'redWarn')
  }
  b.nextAttackAt=t+(b.rage===100?0.03:0.36)
}

export function stepBrawl(g,dt,keys,press) {
  const {brawl:b,room:r,p,time:t} = g
  if (b.sequence) {cinematic(g);return}
  // The red segment lingers briefly, then drains to the new value.
  if (t-b.injuredAt>0.22) b.redHp=Math.max(p.hp,b.redHp-60*dt)
  b.stun-=dt
  p.safe-=dt
  p.recharge-=dt
  b.corpses=b.corpses.filter(e=>t-e.at<(e.launch ? (launchFrames-e.launch.frame+9)/60 : .33))
  const d=b.showdown
  if (d && d.phase!=='won') {
    const mid=(p.x+d.enemy.x)/2
    d.center+=clamp((mid-d.center)*dt*9,-315*dt,315*dt)
    if (d.phase==='enter' || d.phase==='ko')return showdownScene(g)
  }
  if (b.execution) stepExecution(g)
  else {
    if (!b.pursuit && !b.flurry && !b.toss && !b.signatureMove && !b.ultimateMove) playerStep(g,dt,keys,press)
    if (b.sequence || b.execution) return
    const moving=b.pursuit || b.flurry || b.toss || b.signatureMove
    if (b.ultimateMove) advanceUltimate(g,keys,dt,hit)
    else if (b.pursuit) advancePursuit(g,dt,press)
    else if (b.signatureMove) advanceSignature(g,dt)
    else if (b.toss) advanceThrow(g,dt)
    else if (b.flurry) {
      advanceFlurry(g,dt,(e,damage,last)=>flurryBeat(g,e,damage,last))
      if(!b.flurry && moving.target.hp) {
        leaveShelf(g,moving.target)
        if(moving.target.duelist && !moving.guarded)resetOfficer(moving.target,t)
      }
    }
    else queueWave(g)
    const tokens={used:g.enemies.filter((e)=>e.swing && e.hp>0).length,limit:b.rage===100?5:2}
    for (const e of g.enemies) {
      if (e.hp>0 && !e.entry && (!moving || moving.target!==e)) {
        const lastX=e.x
        enemyStep(g,e,dt,tokens)
        const walking=!e.jump && !e.launch && e.stun<=0 && !e.swing && !(t<e.downUntil) && e.y===floor-14
        if(!e.duelist)stepFeet(e,walking?(e.x-lastX)*e.face:0,guardSteps[e.kind])
      }
      if (g.result) return
    }
  }
  g.enemies=g.enemies.filter(e=>e.hp>0)
  if (!b.pursuit && !b.flurry && !b.toss && !b.signatureMove && !b.ultimateMove && !b.cleared && b.wave===r.waves.length && !g.enemies.length && !b.execution) {
    if(r.index===9){
      if (!p.ground || b.attack && t<b.attack.at+b.attack.end)return
      if(!d)enterShowdown(g)
      else finishShowdown(g)
      return
    }
    b.cleared = true
    if (r.index===4 && !b.lin) r.artifact = {id:'C07', x:b.lastBaton, y:227}
    b.hint='向右推进  ▶'
    b.hintUntil=t+3.4
    play('ping')
  }
  // Once clear, follow the walk through the exit. The next room only
  // activates after the hero crosses its threshold, beyond this deck.
  const limit=exitOpen(g) ? r.x1 : r.x1-512
  const target=clamp(p.x-218,r.x0,limit)
  g.camera += clamp(target-g.camera,-dt*315,dt*315)
  if (b.pursuit || b.flurry || b.toss || b.signatureMove) return
  if (r.artifact && !b.ultimateMove) g.collectArtifact(r.artifact)
  if (!g.artifactHold || g.artifactHold.flying) g.advance()
}
