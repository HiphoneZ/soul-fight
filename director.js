import { stepFeet, gunScale, footCycle } from './stride.js'
import { play, finishMusic, mechanicalSound } from './audio.js'
import { railIntro } from './rail-route.js'
import { brawlHealth } from './brawl.js'
import { challenges } from './challenges.js'
import { lines } from './duel-lines.js'
import { floor } from './sectors.js'
import { landsOn, deckY } from './dune-surface.js'
import { motion } from './companion.js'
import { settleSun } from './sun-wheel.js'
const sender={'秦望':'qin','港口检修员':'port','陆骁':'lu','林汐':'lin'}

const speakers = {
  lu: ['陆骁', '#f7b955'],
  lin: ['林汐', '#73fff0'],
  foe: ['黑潮守卫', '#ff926a'],
  qin: ['秦望', '#9ef0a2'],
  port: ['港口检修员', '#ffc17d'],
  insulator: ['高压绝缘卫', '#66e6ff'],
  king: ['熔炉之王', '#ff5648'],
  herlan: ['赫岚', '#ff5648'],
  command: ['旗舰中控', '#ff9681']
}

// Keep a finishing shot on its ledge. A hero still jumping completes
// the arc under the same gravity and lands on the first deck below.
function landAfterFight(hero,platforms,dt){
  if(hero.ground || !hero.hp)return
  const before=hero.y
  hero.vy+=motion.gravity*dt
  hero.y+=hero.vy*dt
  if(hero.vy<0)return
  for(const deck of platforms){
    if(!landsOn(deck,hero.x,hero.x,hero.y,before))continue
    hero.y=deckY(deck,hero.x)
    hero.vy=hero.jumps=0
    hero.ground=true
  }
}

export class StageDirector {
  bubbles = new Map()

  say(game, speaker, line, actor, duration, floating = false) {
    this.bubbles.set(speaker, { line, actor, at: game.time, until: game.time + duration, floating })
  }

  radio(game, speaker, line, duration) {
    this.transmission = { speaker, line, until: game.time + duration }
  }

  intro(game, retry) {
    this.bubbles.clear()
    this.introAt = game.time
    this.cameraFrom = game.camera
    this.replied = false
    this.spoken = 0
    this.transmission = null
    for (const hero of game.party) {
      hero.flash = hero.dash = 0
      hero.moving = false
      hero.flame = hero.weld = null
      hero.flameUntil = 0
    }
    this.retry = retry
    this.arrived = retry
    game.stageMusic()
  }

  age(game) {
    return game.time - this.introAt
  }

  silent(game) {
    return !this.retry && !this.arrived && this.age(game) < 0.8
  }

  rise(game) {
    return Math.max(0, Math.min(1, (this.age(game) - (this.retry ? 0 : 0.8)) / (this.retry ? 0.5 : 0.56)))
  }

  stepIntro(game, press, dt) {
    const age=this.age(game)
    const pan=Math.min(1,age/0.8)
    game.camera=this.cameraFrom+(game.end-this.cameraFrom)*pan*pan*(3-2*pan)
    for (const p of game.party) if (!p.ground) {
      if(game.firstFormWreck || game.rail){
        landAfterFight(p,game.room.platforms,dt)
        continue
      }
      p.vy += motion.gravity * dt
      p.y += p.vy * dt
      if (p.y >= floor) {
        p.y = floor
        p.vy = p.jumps = 0
        p.ground = true
      }
    }
    if(game.firstFormWreck && game.sunBoards)settleSun(game,age/.81)
    const {lines,replyPilot}=game.bossInfo
    const boarding=game.info.model==='admiral'
    const beat=game.info.finalBattle?2.04:boarding?1.98:game.rail?railIntro.beat:game.info.duo?1.5:1.24
    const descend=game.bossInfo.model==='hive' || game.bossInfo.model==='angel'
    const dock=game.bossInfo.model==='welder'
    const first=game.rail?railIntro.first:boarding?1.36:dock?1.72:descend?1.26:.8
    const duration=game.rail ? railIntro.end : game.info.duo ? first+beat*lines.length : 2.9
    // The rail eviction leads straight into deployment. The other bosses
    // leave a dialogue-only tail after landing or transforming.
    const actedUntil=game.rail?duration:dock?3.67:boarding?1.86:
      game.info.finalBattle?(game.bossForm===2?4.9:1.89):1.36
    const dialogue=!this.retry && age>=actedUntil && ['j','h','confirm','k'].some(key=>press.has(key))
    if (dialogue || age + 1e-8 >= (this.retry ? 0.5 : duration)) {
      this.bubbles.clear()
      if(game.info.finalBattle){
        this.transmission=null
        if(this.growthCue && this.growthCue.at>game.time)this.growthCue.at=game.time
      }
      game.startDuel()
      return
    }
    if(game.info.finalBattle && game.bossForm===2 && age>=3.24 && age-dt<3.24)play('latch')
    if (this.retry || age+1e-8<.8) return
    if (!this.arrived) {
      this.arrived = true
      game.shake = 4
      game.stageMusic()
      play('arrival')
    }
    if(boarding && age>=1.27 && age-dt<1.27){
      const boss=game.challenge.target
      game.shake=4
      game.burst(boss.x,game.firstFormWreck?boss.y-31:floor-5,24,'#ff804e',69)
      play(game.firstFormWreck?'spark':'hammerHit')
    }
    if(dock && age>=1.54 && age-dt<1.54){
      game.shake=4
      game.burst(game.end+226,floor-4,23,'#ffb741',64)
      play('hammerHit')
    }
    if(game.rail){
      const lift=age-railIntro.release
      if(lift>=0 && lift-dt<0)mechanicalSound('snap',.47)
      if(lift>=.32 && lift-dt<.32)mechanicalSound('lift',.45)
      if(lift>=1.19 && lift-dt<1.19)mechanicalSound('winch',.31)
      if(lift>=1.96 && lift-dt<1.96){
        mechanicalSound('foot',.07)
        game.shake=2
      }
    }
    if(this.spoken>=lines.length || age+1e-8<first+beat*this.spoken)return
    const i=this.spoken++
    if(game.info.finalBattle) {
      const charged=game.bossForm===2
      if(i===0 || charged && i===1)this.radio(game,i?'qin':'herlan',lines[i],beat)
      else {
        const actor=charged?game.party.find(p=>p.pilot===(i===2?'lin':'lu')):game.p
        this.say(game,actor.pilot,lines[i],actor,beat)
      }
      return
    }
    const enemy=game.rail?i!==2:i===0
    const actor=enemy ? game.enemies.find(e=>e.kind==='boss') :
      replyPilot ? game.party.find(p=>p.pilot===replyPilot) : game.p
    const speaker=enemy ? game.isReactor?'king':game.info.model==='admiral'?'herlan':'foe' : actor.pilot
    const text=game.rail && !i && !game.teammate.hp?'检测到一名未授权乘客。':
      game.rail && !enemy && actor.pilot==='lin'?'拒绝。开到海崖站。':lines[i]
    const anchor=game.rail && enemy ? {x:game.end+285,y:157,lift:9} : actor
    this.say(game,speaker,text,anchor,beat)
  }

  recordGrowth(game,overload) {
    const before={}
    for (const p of game.party) before[p.pilot]={max:p.maxHp,ticks:p.skillTicks,down:!p.hp}
    this.growthCue={at:game.time+(overload?3.24:0),before,overload}
    if(!overload)play('synchronize',0.45)
  }

  clear(game) {
    this.clearAt = game.time
    this.clearFrom = { x: game.p.x, y: game.p.y }
    this.battle = game.score
    this.lifeRate=game.brawl ? brawlHealth.lifePoints : 200
    this.life=game.p.hp*this.lifeRate
    this.count = 0
    this.bubbles.clear()
    this.transmission = null
    this.signal=challenges.find(c=>!c.ending && c.requires===game.stageId)
    this.beat=-1
    if (game.isReactor) this.radio(game, 'herlan', '为一个人断掉北区？真像秦望教出来的。', 4.8)
    if (game.info.clearRadio) this.radio(game, 'qin', game.info.clearRadio, 4.8)
    const speaker=game.info.clearPilot ? game.party.find(p=>p.pilot===game.info.clearPilot) : game.p
    if(!game.rail && game.info.model!=='welder' && game.info.cleared)this.say(game, speaker.pilot, game.info.cleared, speaker.hp?speaker:game.p, 4.8)
    if (game.firstGrowth) {
      this.recordGrowth(game,false)
      for (const p of game.party) {
        p.maxHp++
        p.skillTicks+=120
        if (p.hp) p.hp++
      }
      this.growth='双灯同步　生命上限 '+game.p.maxHp+' ↑　免伤 '+game.p.skillTicks/120+' 秒 ↑'
    }
    finishMusic()
  }

  stepClear(game,dt) {
    const p=game.p, start=this.clearFrom
    const age=game.time-this.clearAt
    p.dash=p.safe=p.flash=0
    p.cooldown=0
    p.crouch=false
    p.angle=0
    if(game.stageId==='storm_bridge'){
      // The broken bridge ends in a scripted leap.
      p.y=Math.min(floor,start.y+age*age*340)
      p.ground=p.y===floor
    }else landAfterFight(p,game.room.platforms,dt)
    if (game.info.duo) {
      const ally=game.teammate
      ally.angle=ally.cooldown=ally.dash=ally.safe=0
      ally.crouch=false
      landAfterFight(ally,game.room.platforms,dt)
      if(game.info.model==='welder'){
        if(age>=.64 && age-dt<.64) {
          game.shake=5
          game.burst(game.end+304,212,26,'#ffd58d',72)
          play('hammerHit')
        }
        if(age>=1.19 && age-dt<1.19)this.say(game,p.pilot,game.info.cleared,p,4.8)
      }
      if (this.signal && age>=4.8) {
        const cues=lines[this.signal.id].signal
        const beat=Math.floor((age-4.8)/3.7)
        if (beat!==this.beat && beat<cues.length) {
          const [speaker,text]=cues[beat]
          this.radio(game,sender[speaker],text,3.7)
          this.beat=beat
        }
      }
      if (game.stageId==='cloud_spire' && !this.applause && age>2.5) {
        this.applause=true
        this.radio(game,'herlan','精彩。既然上来了，就请进吧。',3.1)
      }
      return
    }
    if (game.stageId!=='storm_bridge') return
    const edge=game.camera+282
    // Clear the breaking span before it drops at .69, even if the last
    // shot came from the far side of the gap. Keep the final held leap.
    const retreat=start.x>edge
    const previous=p.x
    const jump=Math.max(0,Math.min(.59,(age-.92)*1.22))
    if(retreat && age<.6){
      const u=age/.6
      const lift=Math.min(47,(start.x-edge)*.56)
      p.x=start.x+(edge-24-start.x)*u*u*(3-2*u)
      p.y=start.y+(floor-start.y)*u*u-4*lift*u*(1-u)
      p.face=-1
      p.ground=p.moving=false
      stepFeet(p,0,gunScale*footCycle)
      return
    }
    const from=retreat?edge-24:start.x
    const run=Math.min(1,retreat?(age-.6)/.32:age/.92)
    p.face=1
    p.moving=run<1 && from!==edge
    p.x=from+(edge-from)*run+jump*155
    stepFeet(p,p.moving?(p.x-previous)*p.face:0,gunScale*footCycle)
    if (jump>0) {
      p.ground=false
      p.y=floor-4*56*jump*(1-jump)
    }
  }
}

export function createStageOverlay(canvas, layer, radio, clear) {
  const nodes = new Map()
  const [radioName, radioLine] = radio.querySelectorAll('b,span')
  const tally = [...clear.querySelectorAll('dd')]
  const lifeRate=clear.querySelector('.life-rate')
  const actions = clear.querySelector('nav')
  const growth = clear.querySelector('.stage-growth')
  const signal = clear.querySelector('.stage-signal')
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value
  }
  function hide() {
    layer.hidden = radio.hidden = clear.hidden = true
  }
  function draw(game) {
    const { director, time } = game
    layer.hidden = false
    const { width, height } = canvas.getBoundingClientRect()
    for (const [id, speaker] of Object.entries(speakers)) {
      const cue = director.bubbles.get(id)
      let node = nodes.get(id)
      if (!cue || cue.until <= time) {
        if (node) node.hidden = true
        continue
      }
      if (!node) {
        node = document.createElement('div')
        node.className = 'world-bubble'
        node.setAttribute('role', 'status')
        node.style.setProperty('--speaker', speaker[1])
        layer.append(node)
        nodes.set(id, node)
      }
      write(node, cue.line)
      node.hidden = false
      const view = game.brawl ? game.brawl.view : game.rail && game.rail.view
      const zoom = view ? view.zoom : 1
      const actorX = (cue.actor.x - (view ? view.x : game.displayCamera)) * zoom * width / 512
      const actorY = cue.actor.y - (view ? view.y : 0)
      const lift = cue.floating ? Math.min(27, (time - cue.at) * 18) : 0
      const offset = cue.actor.lift || (cue.actor.kind === 'boss' && cue.actor.info.bossSprite ? 7 - cue.actor.info.bossSprite.box[1]
        : id === 'insulator' ? 64 : cue.actor === game.p ? (game.brawl ? 52 : 44)
        : cue.actor.rank === 'elite' ? cue.actor.h + 52 : 42)
      let tipY=actorY-offset-lift
      if(!game.result && cue.actor===game.p && game.info.mode==='elite' && game.room.kind==='elite'){
        const target=game.challenge.target
        if(Math.abs(target.x-cue.actor.x)<143)tipY=Math.min(tipY,target.y-target.h-49)
      }
      const anchorY=tipY*zoom*height/288
      const half = node.offsetWidth / 2
      const x = Math.max(half + 8, Math.min(width - half - 8, actorX))
      const high=game.info.duo && cue.actor.rank==='elite' && anchorY-node.offsetHeight<height*0.28
      const assembling=game.rail && game.rail.assembled && time-game.rail.assembled<1.89
      const lowHero=assembling ? anchorY-node.offsetHeight<height*.30 :
        cue.actor===game.p && !game.entering && anchorY-node.offsetHeight<height*0.18
      const below=high || lowHero || anchorY-node.offsetHeight<32
      const top=high ? Math.min(height*0.72,(cue.actor.y+cue.actor.h+25)*height/288) :
        lowHero ? (actorY+5)*zoom*height/288 : anchorY
      node.style.left = x + 'px'
      node.style.top = top + 'px'
      node.style.setProperty('--tail', Math.max(11, Math.min(2 * half - 11, actorX - x + half)) + 'px')
      node.toggleAttribute('data-below', below)
    }
    const transmission = director.transmission
    if(transmission && transmission.until>time){
      radio.toggleAttribute('data-tall-hud',Boolean(game.brawl || game.hasSkill && game.p.captured))
      transmit(transmission.speaker,transmission.line)
    }
    else radio.hidden=true
    const breach=game.info.model==='welder'?1.24:0
    clear.hidden = game.result !== 'win' || game.showingFinale || time-director.clearAt<breach
    write(lifeRate,'生命奖励 · HP × '+director.lifeRate)
    if (clear.hidden) return
    clear.classList.toggle('on-right', game.stageId==='shipwreck_dunes' ||
      game.stageId!=='storm_bridge' && game.p.x - game.displayCamera < 256)
    const age = time - director.clearAt - breach
    const shown = director.skipCount ? 1 : Math.max(0, Math.min(1, (age - 0.35) / 0.9))
    const beat = Math.floor(shown * 10)
    if (beat > director.count) {
      director.count = beat
      play('clearTick')
    }
    for (const [i, points] of [director.battle, 2000, director.life, game.score].entries()) {
      const offset = i === 3 ? 0 : i * 0.18
      const fraction = Math.max(0, (shown - offset) / (1 - offset))
      write(tally[i], (i === 1 || i === 2 ? '+' : '') + String(Math.floor(points * fraction)).padStart(4, '0'))
    }
    growth.hidden = !director.growth
    if (director.growth) write(growth,director.growth)
    signal.hidden=!director.signal
    if (director.signal) write(signal,'战役回溯　'+director.signal.clue)
    actions.hidden = age < 1.35
    if (shown >= 1) director.skipCount = true
  }
  // The theatre and the campaign never run at the same time. Both use the
  // same receiving set, including its speaker, portrait and corner position.
  function transmit(id,text) {
    radio.hidden=!text
    if(!text)return
    const [name,color]=speakers[id]
    if(radio.dataset.speaker!==id) {
      radio.dataset.speaker=id
      radio.style.setProperty('--speaker',color)
      write(radioName,name)
    }
    write(radioLine,text)
  }
  return { draw, hide, transmit }
}
