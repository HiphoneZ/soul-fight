import { prepareSun } from './sun-wheel.js'
import { prepareAdmiral } from './admiral.js'
import { dockMount } from './hoist.js'
import { stepBlade, sendSentry } from './airfoil.js'
import { suspendHive } from './hive.js'
import { prepareBorer } from './borer.js'
import { stepBeam,cutPins } from './rail-combat.js'
import { play } from './audio.js'
import { applyEnemyHit } from './combat.js'
import { flameTouches, weapons } from './weapons.js'
import { puddle, updatePools } from './solo.js'
import { bossInteraction, bossBullet, neededForBoss } from './duo-boss.js'

const lines={
  railGuard:['车上有多少电，我就有多少命！','我的柱子……'],
  scorpion:['沙海结晶淬炼的硬甲！本座最恨震耳欲聋的噪音！','吵死了！别敲了！我的甲全震裂啦！'],
  symbiote:['能量不断，护盾不破。能划道痕都算你走运！','作弊！哪有隔着钢板切线的！我要投诉！'],
  maglev:['全封闭磁合金重盾，铁块都冻死了，你怎么掀翻我！','放我下来！这吸力怎么回事！'],
  smelter:['舰壳级千度铸铁甲，子弹都能融化！区区冷风伤不了我！','咔嚓……别冻了！我的锻造漆全掉了！'],
  archon:['旗舰反制力场！老实挨我一炮，别想动歪脑筋！','不可能！怎么从背面被劈穿了？！'],
  insulator:['全封闭绝缘装甲！这次我连天线都封死了！','呃，忘了留个排气孔……']
}
const chiefs={railCart:'铁道机枪平车',launcher:'沙海导弹炮架',nest:'蜂群发射井',turbine:'高空涡轮狙击机',battery:'双管炮架',
  commander:'黑潮督战队',redTank:'旗舰猩红重炮车',breaker:'装甲破门机'}
const doorTools={soundLock:'air',steelLock:'welder',frostLock:'flamer',pinLock:'acid',testMirror:'acid'}
const hot=0.6

function held(g,id,min=1) {
  return g.party.some(p=>p.hp>0 && p.captured && p.captured.id===id && p.captured.ammo+1e-8>=min)
}
function prepared(g) {
  const s=g.challenge
  if (s.railGuard) return held(g,'welder',2) && held(g,'air')
  if (s.scorpion) return held(g,'air')
  if (s.symbiote) return held(g,'welder')
  if (s.insulator) return held(g,'flamer',4) && held(g,'air',2)
  if (s.archon) return held(g,'acid') && held(g,'air',2)
  if (s.smelter) return held(g,'cryo') && held(g,'welder')
  return held(g,'flamer',3) && held(g,'arc')
}

export function enterDuoEncounter(g) {
  const r=g.room
  const targets=g.enemies.filter(e=>e.origin>=r.x0 && e.origin<r.x1 && e.rank!=='grunt')
  const s=g.challenge={
    target:targets[0],targets,devices:r.gimmicks,pools:[],door:r.gimmicks.find(d=>d.door),
    supplyAt:g.time+8.5,resupplied:false,at:g.time,broken:false,beaten:false,prepared:false
  }
  if (s.door) s.door.door+=r.x0
  for (const d of s.devices) {
    d.heat=d.hits=0
    d.readyAt=0
  }
  if (r.kind==='boss') {
    if(g.info.model==='drill')prepareBorer(g)
    if(g.info.model==='hive')suspendHive(g)
    if(g.info.model==='angel')sendSentry(g)
    if(g.info.model==='welder')dockMount(g)
    if(g.info.model==='admiral')prepareAdmiral(g)
    if(g.info.model==='eclipse')prepareSun(g)
    return
  }
  if (r.kind==='elite') {
    for (const e of targets) s[e.kind]=e
    const mirror=s.devices.find(d=>d.id==='siegeMirror')
    // The lighthouse assembly is new, not corroded like the bridge.
    if (mirror && s.insulator) mirror.clean=true
  }
  if (r.id==='landfall') g.director.radio(g,'qin','外海的假灯我盯着。你们从浅滩走，按 Tab 换人。',4.8)
  if (r.id==='pitchLocker') g.director.radio(g,'qin','护航队接班了。我刚在旧渡口上岸。',4)
  if (r.id==='duneGate') g.director.radio(g,'qin','借了辆越野摩托。我抄老盐道，塔下见！',4.4)
  if (r.id==='roots') g.director.radio(g,'qin','双灯充满按 U 清弹！留神，黑潮在跟踪满蓄的灯光。',4.2)
  if (r.id==='farewell') g.director.radio(g,'qin','雷达盘留在箱子边了。护卫舰追我的灯，你们上！',3.9)
  if (targets.length) {
    g.gate.alive=new Set(targets)
    for (const e of targets) {
      e.waiting=true
      e.cycle=e.fired=0
    }
  }
}

function solve(g,d,weapon) {
  d.open=true
  d.at=g.time
  g.shake=2
  play('metalDoor')
  g.emit('toolSolved',{id:weapon})
  g.message('通路开启',1.1)
}
function impact(g,x,y) {
  g.shake=4
  g.burst(x,y,19,'#ffcf80',44)
  play('shortCircuit')
}

function broken(g,e,tools) {
  const s=g.challenge
  if (e.cracked) return
  e.cracked=g.time
  e.tell=e.beams=null
  s.broken=true
  impact(g,e.x,e.y)
  if (e.kind!=='archon' && e.kind!=='insulator') {
    e.armorRule='stripped'
    g.message('永久破甲　·　伤害 ×2.5',1.4)
  }
  g.say('foe',lines[e.kind][1],e,2.25)
  const chain=['railGuard','maglev','smelter','archon'].includes(e.kind) && !s.insulator
  g.emit('eliteBroken',{enemy:e,tools,chain:chain && s.prepared && !s.resupplied &&
    tools.every(id=>g.party.some(p=>p.hp && p.captured && p.captured.id===id))})
  g.stageMusic()
}
function crush(g,e,weapon,damage=e.hp) {
  applyEnemyHit(g,e,{kind:'environment',owner:g.p,weapon,damage,x:e.x,y:e.y})
}

export function finishDuoElite(g,e) {
  if (g.room.kind!=='elite') return
  const s=g.challenge
  s.beaten=s.targets.every(enemy=>enemy.hp<=0)
  if (!s.beaten) return
  g.emit('eliteDefeated',{enemy:e,broughtFuel:s.prepared,resupplied:s.resupplied})
  if (s.prepared && !s.resupplied) {
    g.score+=1500
    g.say(g.p.pilot,'战术智取  +1500',g.p,1.7,true)
  }
  g.stageMusic()
}

function ring(g,d) {
  const {challenge:s,time:t}=g
  if (t<d.readyAt) return
  d.readyAt=t+0.45
  d.rang=t
  play('metalDoor')
  g.shake=3
  if (d.id==='soundLock') solve(g,d,'air')
  if (!d.clean && d.id==='cacheBell') return
  if (d.id==='cacheBell') {
    d.spent=true
    for (const [n,kind] of ['G','H','R'].entries()) g.items.push({x:d.x+34*n,y:228,kind})
    g.emit('toolSolved',{id:'air'})
  }
  const e=s.scorpion
  if (!e || e.hp<=0) return
  d.hits++
  if (!e.cracked) broken(g,e,d.clean?['flamer','air']:['air'])
  e.stunnedUntil=t+0.85
  if (d.hits>=(d.clean?2:3)) {
    if (d.clean && d.heatedBefore && d.hits===2) g.emit('tarBell',{})
    crush(g,e,'air')
  }
}
function cut(g,d) {
  const {time:t,room:r,challenge:s}=g
  if (t<d.readyAt) return
  impact(g,d.x,d.y)
  if (d.id==='steelLock') solve(g,d,'welder')
  if (d.id==='bridgeCable') {
    d.spent=true
    d.at=t
    const deck={x:r.x0+474,y:181,w:176}
    g.platforms.push(deck)
    r.platforms.push(deck)
    g.items.push({x:deck.x+88,y:162,kind:'H'})
    g.emit('toolSolved',{id:'welder'})
  }
  if (d.id==='core') {
    d.spent=true
    const count=s.devices.filter(f=>f.spent).length
    if (count===3) broken(g,s.symbiote,['welder'])
    else g.message('供能核心　'+count+' / 3',0.7)
  }
  if (d.id==='quench') {
    d.at=t
    d.readyAt=t+5
    d.falling=true
  }
}

export function duoElement(g,element,cone,dt) {
  const {challenge:s,room:r,time:t}=g
  if (r.kind==='boss') return bossInteraction(g,element,cone)
  if (r.kind==='elite' && (!g.gate || !g.gate.engaged || s.beaten)) return
  if (s.railGuard)return cutPins(g,element,cone)
  for (const d of s.devices) {
    if (d.open || d.spent || d.x>g.camera+524) continue
    const cable=d.id==='quench'||d.id==='bridgeCable'
    if (!flameTouches(cone,d.x,d.y,cable?14:20,cable?44:25)) continue
    switch (element) {
      case 'fire': {
        if (!['iceRelay','frostLock','cacheBell','fogBell','boiler'].includes(d.id)) break
        d.heated=t
        if (d.clean) break
        d.heat+=dt
        if (d.heat+1e-8<(d.id==='boiler'?0.8:hot)) break
        d.clean=true
        d.heatedBefore=d.hits===0
        d.litAt=t
        g.burst(d.x,d.y,12,'#fbd276')
        play('steamRelease')
        if (d.id==='boiler') {
          s.insulator.moisture=0
          s.broken=true
          g.stageMusic()
        }
        if (d.id==='frostLock') solve(g,d,'flamer')
        break
      }
      case 'electric':
        if (d.id==='iceRelay' && d.clean) {
          d.spent=true
          d.at=t
          s.maglev.liftedAt=t
          broken(g,s.maglev,['flamer','arc'])
        }
        break
      case 'air':
        if (['fogBell','cacheBell','soundLock'].includes(d.id)) ring(g,d)
        if (d.id==='testMirror' && d.clean) solve(g,d,'air')
        if (d.id==='siegeMirror' && d.clean && !d.aligned && t>=d.readyAt) {
          d.aligned=true
          play('armorPing')
          g.burst(d.x,d.y,8,'#bff9ff')
        }
        break
      case 'laser':
        if (['steelLock','core','quench','bridgeCable'].includes(d.id)) cut(g,d)
        break
    }
  }
  if (element==='ice' && s.smelter && s.smelter.wet && !s.broken &&
      flameTouches(cone,s.smelter.x,s.smelter.y,34,33))
    broken(g,s.smelter,['welder','cryo'])
}

export function duoShot(g,b,dt) {
  if (b.wing)return stepBlade(g,b,dt)
  if (b.enemy) return false
  if (g.room.kind==='boss') return bossBullet(g,b)
  if (!b.acid) return false
  for (const d of g.challenge.devices) {
    if (d.open || d.clean || !['pinLock','testMirror','siegeMirror'].includes(d.id)) continue
    if (Math.abs(d.x-b.x)>22 || Math.abs(d.y-b.y)>35) continue
    d.clean=true
    d.at=g.time
    puddle(g,b,false)
    g.emit('toolUsed',{id:'acid'})
    if (d.id==='pinLock') solve(g,d,'acid')
    return true
  }
  return false
}

function machinery(g,dt) {
  const {challenge:s,time:t}=g
  for (const d of s.devices) {
    if (d.id==='quench' && d.falling && t-d.at>=0.39) {
      d.falling=false
      impact(g,d.x,223)
      if (Math.abs(s.smelter.x-d.x)<75) {
        d.spent=s.smelter.wet=true
        g.message('冷液浇透',1.25)
      } else g.message('吊箱复位中',1.1)
    }
    if (d.id==='boiler' && d.clean && !d.spent) {
      const e=s.insulator
      e.moisture+=(t-d.heated<1.5?10:5)*dt
      if (e.moisture>=100) {
        d.spent=true
        broken(g,e,['flamer'])
        crush(g,e,'flamer')
      }
    }
    if (d.id==='siegeMirror' && d.aligned && s.archon.hp && s.archon.firing) {
      const e=s.archon
      d.aligned=false
      d.readyAt=t+1
      d.reflected=t
      d.hits++
      e.beams=e.tell=null
      // Stun freezes the cycle clock. Consume the entire reflected volley,
      // including its unspent frames when the archon recovers.
      e.firing=false
      e.reflectedRound=e.round
      e.stunnedUntil=t+0.73
      impact(g,d.x,d.y)
      if (e.hp===1) broken(g,e,['acid','air'].slice(s.insulator?1:0))
      else g.say('foe','谁在背后开炮？！',e,1.18)
      crush(g,e,'air',1)
    }
  }
}

export function stepDuoEncounter(g,dt) {
  const {challenge:s,room:r,time:t,gate}=g
  g.effects=g.effects.filter(f=>t-f.at<f.life)
  if (s.target && s.target.waiting && gate.engaged) {
    s.at=t
    for (const e of s.targets) {
      e.waiting=false
      if (e.kind==='insulator') e.wakeAt=t
    }
    if (r.kind==='elite') {
      s.prepared=prepared(g)
      g.say('foe',lines[s.target.kind][0],s.target,2.85)
      g.stageMusic()
    } else g.message(chiefs[s.target.kind],1.25)
  }
  if(g.rail && stepBeam(g,dt))broken(g,s.railGuard,['welder','air'])
  if (r.kind==='elite' && !s.beaten) machinery(g,dt)
  updatePools(g)
}

export function nextTool(g) {
  const {challenge:s,room:r}=g
  if (s.door && !s.door.open) return s.door.clean?'air':doorTools[s.door.id]
  if (r.kind==='boss') return neededForBoss(g)
  if (r.kind!=='elite' || s.beaten) return
  const [d]=s.devices
  if (s.insulator && !d.clean) return 'flamer'
  if (s.archon && s.archon.hp>0) {
    const m=s.devices.at(-1)
    if (!m.aligned) return m.clean?'air':'acid'
  } else if (!s.broken) {
    if (s.railGuard && !s.railGuard.pushed)return s.pins?'welder':'air'
    if (s.scorpion) return 'air'
    if (s.symbiote) return 'welder'
    if (s.maglev) return d.clean?'arc':'flamer'
    if (s.smelter) return s.smelter.wet?'cryo':'welder'
  }
}

export function duoSupply(g) {
  const {challenge:s,time:t}=g
  if (g.result || g.entering || t<s.supplyAt) return
  const id=nextTool(g)
  if (!id) return
  const n=id==='flamer'?4:1
  if (held(g,id,n)) return
  const end=s.door&&!s.door.open?s.door.door:g.room.x1
  const available=x=>x>=g.camera+5 && x<end
  if (g.enemies.some(e=>e.kind===id && e.hp && (e.entry || available(e.x))) ||
      g.weaponDrops.some(d=>d.id===id && d.ammo>=n && available(d.x))) return
  const enemy=g.spawnFromPort('supply',id)
  enemy.replacement=true
  s.resupplied=true
  s.supplyAt=t+8.5
  g.message(weapons[id].name+'　·　侧门增援',1.15)
}
