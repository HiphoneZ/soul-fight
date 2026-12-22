import { stepFeet, gunScale, footCycle } from './stride.js'
import { play } from './audio.js'
import { brawlHealth } from './brawl.js'
import { challenges } from './challenges.js'
import { lines } from './duel-lines.js'
import { floor } from './sectors.js'
import { motion } from './companion.js'
const sender={'秦望':'qin','港口检修员':'port','陆骁':'lu','林汐':'lin'}

const speakers = {
  lu: ['陆骁', '#f7b955'],
  lin: ['林汐', '#73fff0'],
  foe: ['黑潮守卫', '#ff926a'],
  qin: ['秦望', '#9ef0a2'],
  port: ['港口检修员', '#ffc17d'],
  insulator: ['高压绝缘卫', '#66e6ff'],
  king: ['熔炉之王', '#ff5648'],
  herlan: ['赫岚', '#ff5648']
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
      p.vy += motion.gravity * dt
      p.y += p.vy * dt
      if (p.y >= floor) {
        p.y = floor
        p.vy = p.jumps = 0
        p.ground = true
      }
    }
    const skip = age + 1e-8 >= 0.25 && ['j', 'h', 'confirm', 'k'].some((key) => press.has(key))
    const {lines,replyPilot}=game.bossInfo
    const beat=game.info.duo?1.5:1.24
    const duration=game.info.duo ? 0.8+beat*lines.length : 2.9
    if (skip || age + 1e-8 >= (this.retry ? 0.5 : duration)) {
      this.bubbles.clear()
      game.startDuel()
      return
    }
    if (this.retry || age+1e-8<0.8+beat*this.spoken) return
    if (!this.arrived) {
      this.arrived = true
      game.shake = 4
      game.stageMusic()
      play('arrival')
    }
    const i=this.spoken++
    const enemy=i<(game.info.finalBattle?2:1)
    const actor=enemy ? game.enemies.find(e=>e.kind==='boss') :
      replyPilot ? game.party.find(p=>p.pilot===replyPilot) : game.p
    const speaker=enemy ? game.isReactor?'king':'foe' : actor.pilot
    this.say(game,speaker,lines[i],actor,beat)
  }

  recordGrowth(game,overload) {
    const before={}
    for (const p of game.party) before[p.pilot]={max:p.maxHp,ticks:p.skillTicks}
    this.growthCue={at:game.time,before,overload}
    play('synchronize',0.45)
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
    this.say(game, speaker.pilot, game.info.cleared, speaker.hp?speaker:game.p, 4.8)
    if (game.firstGrowth) {
      this.recordGrowth(game,false)
      for (const p of game.party) {
        p.maxHp++
        p.skillTicks+=120
        if (p.hp) p.hp++
      }
      this.growth='双灯同步　生命上限 '+game.p.maxHp+' ↑　免伤 '+game.p.skillTicks/120+' 秒 ↑'
    }
    play('clearHorn')
  }

  stepClear(game) {
    const p=game.p, start=this.clearFrom
    const age=game.time-this.clearAt
    p.dash=p.safe=p.flash=0
    p.cooldown=0
    p.crouch=false
    p.angle=0
    // Freeze the leap before the catch that opens chapter three.
    p.y=Math.min(floor,start.y+age*age*340)
    p.ground=p.y===floor
    if (game.info.duo) {
      const ally=game.teammate
      ally.angle=ally.cooldown=ally.dash=ally.safe=0
      ally.crouch=false
      ally.y=Math.min(floor,ally.y+Math.min(3,age*3))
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
    const run=Math.min(1,age/0.92)
    const jump=Math.max(0, Math.min(0.59,(age-0.92)*1.22))
    p.face=start.x>edge && run<1?-1:1
    p.moving=run<1
    const previous=p.x
    p.x=start.x+(edge-start.x)*run+jump*155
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
      const actorX = (cue.actor.x - game.camera) * width / 512
      const lift = cue.floating ? Math.min(27, (time - cue.at) * 18) : 0
      const offset = cue.actor.kind === 'boss' && cue.actor.info.bossSprite ? 7 - cue.actor.info.bossSprite.box[1]
        : id === 'insulator' ? 64 : cue.actor === game.p ? (game.brawl ? 52 : 44)
        : cue.actor.rank === 'elite' ? cue.actor.h + 52 : 42
      const anchorY = (cue.actor.y - offset - lift) * height / 288
      const half = node.offsetWidth / 2
      const x = Math.max(half + 8, Math.min(width - half - 8, actorX))
      const high=game.info.duo && cue.actor.rank==='elite' && anchorY-node.offsetHeight<height*0.28
      const lowHero=cue.actor===game.p && !game.entering && anchorY-node.offsetHeight<height*0.18
      const below=high || lowHero || anchorY-node.offsetHeight<32
      const top=high ? Math.min(height*0.72,(cue.actor.y+cue.actor.h+25)*height/288) :
        lowHero ? (cue.actor.y+5)*height/288 : anchorY
      node.style.left = x + 'px'
      node.style.top = top + 'px'
      node.style.setProperty('--tail', Math.max(11, Math.min(2 * half - 11, actorX - x + half)) + 'px')
      node.toggleAttribute('data-below', below)
    }
    const transmission = director.transmission
    radio.hidden = !transmission || transmission.until <= time
    if (!radio.hidden) {
      const [name, color] = speakers[transmission.speaker]
      if (radio.dataset.speaker !== transmission.speaker) radio.dataset.speaker = transmission.speaker
      radio.style.setProperty('--speaker', color)
      write(radioName, name)
      write(radioLine, transmission.line)
    }
    clear.hidden = game.result !== 'win'
    write(lifeRate,'生命奖励 · HP × '+director.lifeRate)
    if (clear.hidden) return
    clear.classList.toggle('on-right', game.stageId==='shipwreck_dunes' ||
      game.stageId!=='storm_bridge' && game.p.x - game.camera < 256)
    const age = time - director.clearAt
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
  return { draw, hide }
}
