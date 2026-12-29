import { hitMachine, chillMachine } from './siege-machines.js'
import { enterWatch, watchClock, stepWatch, surveySight, watchRobot, watchHit, resolveWatch } from './prison-watch.js'
import { drawWatchRewind, drawWatchRoom, drawWatchOverlay, drawWatchHero } from './prison-art.js'
import { crossCoupling, handOffJump, recoverOnTrain, trainFooting } from './rail-gaps.js'
import { airborneRelay, drawRailFall } from './rail-stock.js'
import { beginLastLight, stepLastLight, drawLastLight } from './last-light.js'
import { drawBoard, stationFilm } from './rail-film.js'
import { trackHangar } from './hive.js'
import { wreckBorer, settleWreck, batteryTime, mortar, sternGun } from './borer.js'
import { sunBoardsStop, settleSun } from './sun-wheel.js'
import { strikesSpan } from './hinge.js'
import { boarding, arriveAtCliff, approachStation } from './rail-board.js'
import { cargoBlock, intensifyDragon, reverseBrake } from './rail-boss.js'
import { hitTruck } from './rail-combat.js'
import { bulkhead, walkTrain, lockImpact } from './rail-hold.js'
import { railId, components, roof, perch } from './rail-route.js'
import { drawPartAssembly } from './rail-yard.js'
import { newRailRun, enterRail, downThrough, steelCeiling, railIntent, rollTrain, railStep, roofStops, releasePart } from './rail.js'
import { stepFeet, gunScale, footCycle, patrolSteps } from './stride.js'
import { drawHero, drawRobot } from './sprites.js'
import { drawHealth, glow } from './render.js'
import { drawEntrance } from './duel-art.js'
import { enterDeck } from './entry-art.js'
import { play, setMusic, setStageAudio, setTorch, announceStreak, battleSection } from './audio.js'
import { tallyStreak, drawStreak } from './streak.js'
import { score as musicScore } from './score.js'
import { stages, pilots, number, secondFormSection, stageGrowth } from './campaign.js'
import { sandTell, duneRescue } from './dune-art.js'
import { stageRope, advanceRope, drawRopes } from './rope-entry.js'
import { deckY, followGround, groundY, landsOn, interceptCover, crateSupply, crateFlight } from './dune-surface.js'
import { floor } from './sectors.js'
import { beginEnemyEntry, bossX, enemyEntering, openRoomLock, roomAt, spawnExit, stageRooms, stepEnemyEntry } from './rooms.js'
import { chooseCompanionMove, motion } from './companion.js'
import { createEnemy, enemyPort, updateMinion } from './enemies.js'
import { applyEnemyHit, grenadeDamage, remainingBars } from './combat.js'
import { drawArtifact } from './artifacts.js'
import { furnace } from './forge-art.js'
import { blockGeyser, ricochet, returningIron } from './forge.js'
import { drawReactorOrdnance } from './reactor-combat.js'
import { drawRelay, pressureVolley, relayPorts, rescueVolley, rescueCues, stepPressure } from './barrage.js'
import { crossTrail } from './admiral-art.js'
import { beamHits, bossContact, bossCore, bossExposed, bossPorts, hitsBoss, updateReactorBoss } from './bosses.js'
import { weapons, closeStrike, collectWeapons, dropWeapon, fireCaptured, restoreWeapon } from './weapons.js'
import { insulatorReflect, reactorElement, reactorEncounter, stopAtReactorBarrier, updateReactorEncounter } from './gimmicks.js'
import { StageDirector } from './director.js'
import { injurySound, brawlHealth, createBrawl, enterBrawlRoom, stepBrawl, executionClock } from './brawl.js'
import { enterSoloEncounter, stepSoloEncounter, blockByDoor, toolInteraction, hitScenery, soloBoss, shotEffect } from './solo.js'
import { enterDuoEncounter, stepDuoEncounter, duoElement, duoShot, duoSupply, finishDuoElite } from './duo.js'
import { updateDuoBoss } from './duo-boss.js'
import { deckCannon, drawDuoDevice, drawPartnerGear, drawDuoOverlay, drawGrowth } from './duo-art.js'
import { lessonTrigger, fireField, moveField, meetField, fieldGone, drawTraining } from './lesson.js'
import { drawSoloDistance, drawSoloRoom, drawSoloForeground, drawSceneUnit, drawTools, drawToolBadge } from './solo-scene.js'
import { brawlView, drawBrawl, drawBrawlHealth, drawBrawlHud } from './brawl-art.js'
import { drawReactorDistance, drawReactorForeground, drawReactorRoom, drawReactorEffects,
  drawReactorMarker, drawPickup, drawWeaponBadge, pickupPalette as palette } from './scene-reactor.js'

export const tickRate = 120
const cooldownTicks = 10 * tickRate
const pressureTicks = 10 * tickRate
const hitGoal = 10
const shotInterval = 0.145
const grenadeReserve = 5
const grenadeCapacity = 15
const grenadePack = 10
const grenadeSpeed = 265
export const points = (n) => String(n).padStart(6, '0')
const W = 512,
  H = 288
const courierInterval = { G: 9, H: 12, R: 16 }
const courierGrenades = 5
const bossBarColors = ['#ff5651', '#ffb548', '#54aaff', '#c394ff']
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function createHero(pilot, x, growth) {
  return {
    pilot,
    charge: 0,
    cooldown: 0,
    get ready() {
      return this.charge === hitGoal && this.cooldown === 0
    },
    get protected() {
      return this.cooldown > cooldownTicks - this.skillTicks
    },
    get hidden() {
      return this.pilot === 'lin' && this.protected
    },
    x,
    y: floor,
    vy: 0,
    face: 1,
    hp: 5 + growth,
    maxHp: 5 + growth,
    skillTicks: (3 + growth) * tickRate,
    ground: true,
    jumps: 0,
    dash: 0,
    recharge: 0,
    safe: 1.2,
    angle: 0,
    flash: 0,
    cool: 0,
    power: '',
    timer: 0
  }
}

export class Game {
  constructor(stage, checkpoint, bank, image, onSave, onEnd, pilot, section = 0, growth = 0,
    { snapshot = {}, hooks = {}, demoRoom = 0, retry = false, doubleLearned = false, artifacts = {}, firstClear = true } = {}) {
    this.stage = stage
    this.info = stages[stage - 1]
    this.stageId = this.info.stageId
    this.isReactor = this.stageId === 'reactor_core'
    this.solo = !this.info.duo
    this.gunRoute = !this.isReactor && this.info.mode !== 'brawl'
    this.firstGrowth = firstClear && this.info.grantsGrowth
    this.image = image
    this.bossForm = checkpoint === 3 && section === secondFormSection && this.info.secondForm ? 2 : 1
    this.bossInfo = this.bossForm === 2 ? { ...this.info, ...this.info.secondForm } : this.info
    this.bank = this.score = bank
    this.onSave = onSave
    this.onEnd = onEnd
    this.rooms = stageRooms(this.info)
    this.ropes=[]
    this.bossRoom = this.rooms.at(-1)
    this.end = this.bossRoom.x0
    this.room = demoRoom ? this.rooms[demoRoom - 1] :
      this.bossForm === 2 ? this.bossRoom :
      this.rooms.find((room) => room.checkpoint === checkpoint && room.section === section)
    this.checkpoint = this.room.checkpoint
    const remaining = this.rooms.slice(this.room.index)
    this.platforms = remaining.flatMap((room) => room.platforms)
    this.items = remaining.flatMap((room) => room.items)
    this.enemies = remaining.flatMap((room) => room.enemies.map(({ kind, x, y, drop, ...rules }) => {
      const unit = createEnemy(x, y, kind, this.info, rules)
      if (rules.followsGround) unit.followsGround=true
      if (rules.rappel) stageRope(unit,rules.rappel)
      unit.drop = drop
      return unit
    }))
    if (this.bossRoom.kind === 'boss') this.enemies.push(this.createBoss())
    this.gate = openRoomLock(this.room)
    this.camera = this.room.x0
    const activeGrowth = stageGrowth(this.info, this.bossForm, growth)
    this.p = createHero(pilot, Math.min(this.camera + 52, this.room.x1 - 12), activeGrowth)
    this.party = [this.p]
    if (this.info.duo) this.party.push(createHero(pilot === 'lu' ? 'lin' : 'lu', Math.min(this.camera + 25, this.room.x1 - 12), activeGrowth))
    if (this.bossForm === 2 && this.info.secondForm.growthBoost) this.chargeFinalForm()
    this.aiAt = 0
    this.aiAssault = false
    this.comboStartedAt = -Infinity
    this.readyTicks = 0
    this.pressureHits = null
    this.finale = null
    this.lesson = this.info.unlock && !checkpoint && demoRoom <= 1 ? { ...this.info.unlock, x: 201, phase: 'approach' } : null
    if (this.lesson) {
      if(this.lesson.kind==='grenade') this.lesson.target=createEnemy(371,153,'drone',this.info)
      else this.lessonField=fireField(this.lesson.kind)
    }
    this.hasGrenades = Boolean(this.info.grenades) && this.lesson?.kind !== 'grenade'
    this.hasSkill = !this.info.skillLocked && (!this.lesson || this.lesson.kind === 'grenade')
    this.grenades = this.hasGrenades ? grenadeReserve : 0
    this.skillCutIn = null
    this.shots = []
    this.sparks = []
    this.time = 0
    this.entering = this.room.kind === 'boss'
    this.shake = 0
    this.savedScore = bank
    this.autosave = 3
    this.hooks = hooks
    this.artifacts = artifacts
    this.snapshot = structuredClone(snapshot)
    if(this.stageId===railId)this.rail=newRailRun(snapshot,this.rooms)
    this.director = new StageDirector()
    this.weaponDrops = []
    this.blasts = []
    this.effects = []
    if (this.info.mode === 'brawl') {
      this.p.hp=this.p.maxHp=brawlHealth.max
      this.brawl = createBrawl(this,this.snapshot)
      this.brawl.doubleLearned = doubleLearned
      enterBrawlRoom(this)
    } else {
      for (const hero of this.party)
        restoreWeapon(hero,this.solo ? this.snapshot : this.snapshot[hero.pilot] || {})
      if (this.isReactor) this.reactor = reactorEncounter(this)
      else if (this.info.duo) enterDuoEncounter(this)
      else enterSoloEncounter(this)
    }
    if(this.rail)enterRail(this)
    if(this.room.id==='survey')enterWatch(this,retry,hooks.watchLearned)
    if(this.info.skillCharged)this.primeSkill()
    this.checkpointSnapshot()
    if (this.entering) this.director.intro(this, retry)
    this.message('STAGE ' + number(stage) + '   ' + this.info.name, 1.8)
    this.emit('runStarted', { checkpoint, demoRoom, retry })
    this.emit('readSnapshot', this.snapshot)
    this.emit('roomChanged', { room: this.room, previous: null })
    // Chapter playback has no Game instance. Only the handoff into the
    // playable corridor (after the entrance animation) can grant this event.
    if (this.stageId==='prison_escape' && this.room.index===0 && !retry) this.emit('breakout', {})
    if (this.entering) this.emit('bossEntrance', { phase: 'intro', form: this.bossForm })
  }

  emit(event, detail) {
    this.hooks[event]?.(this, detail)
  }

  say(speaker, line, actor, duration, floating = false) {
    this.director.say(this, speaker, line, actor, duration, floating)
  }

  elementHit(element, cone, dt) {
    if(this.watch?.phase==='fight' && element==='ice')chillMachine(this,cone)
    if (this.isReactor) reactorElement(this, element, cone, dt)
    else if (this.info.duo) duoElement(this,element,cone,dt)
    else toolInteraction(this,element,cone)
  }

  checkpointSnapshot() {
    if (this.brawl) {
      const {blade,rage} = this.brawl
      this.snapshot = {blade,rage}
      return
    }
    const gear = ({captured,useCaptured}) => ({
      captured:captured && {id:captured.id,ammo:captured.ammo}, useCaptured
    })
    this.snapshot = this.solo ? gear(this.p) :
      Object.fromEntries(this.party.map(hero=>[hero.pilot,gear(hero)]))
    if(this.rail)this.snapshot.parts=components.filter(id=>this.rail.parts.includes(id))
  }

  stageMusic() {
    const watchQuiet = this.watch && (this.watch.phase==='won' || this.watch.phase==='signal' && this.watch.cue>0)
    const silent = watchQuiet || this.entering && this.director.silent(this)
    setStageAudio(this.stageId, this.room.index, silent)
    const opening=this.info.finalBattle && this.bossForm===2?2:0
    setMusic(silent || this.finale ? null : this.music, this.info.bossMusic, { reactor: this.isReactor, immediate: silent, opening })
  }

  createBoss() {
    const flight=this.bossInfo.model==='hunter' || this.bossInfo.model==='kite'
    const boss=createEnemy(bossX(this.bossRoom,flight?387:428),flight?146:floor-38,'boss',this.bossInfo,this.bossInfo)
    boss.arena = this.bossRoom
    return boss
  }

  spawnFromPort(portId, kind, { drop, rank, armorRule, elementHooks } = {}) {
    const port = this.room.spawnPorts.find(({ id }) => id === portId)
    const { x, y } = spawnExit(port)
    const enemy = createEnemy(x, y, kind, this.info, { rank, armorRule, elementHooks })
    enemy.drop = drop
    beginEnemyEntry(enemy, port, this.time)
    if(this.rail)port.usedAt=this.time
    this.enemies.push(enemy)
    play('doorAlarm')
    this.emit('enemyEntry', { enemy, port, phase: 'warning' })
    return enemy
  }

  updateEnemyEntries() {
    while(this.ropes.length && this.time-this.ropes[0].at>2.3) this.ropes.shift()
    for (const enemy of this.enemies) {
      if (!enemy.entry) continue
      const { port } = enemy.entry
      if(port.type==='hive')trackHangar(this.challenge.target,enemy)
      const rope=port.type==='canopy' || port.type==='dropship'
      const phase=rope?advanceRope(this,enemy):stepEnemyEntry(enemy,this.time)
      if (phase) {
        if (phase==='warning') play(port.type==='dropship'?'engineStart':'latch')
        if (phase==='entering') play(rope?'cable':'metalDoor')
        if (phase==='active' && rope) {
          play('stomp')
          this.burst(enemy.x,enemy.y+13,5,'#efc188')
        }
        this.emit('enemyEntry', { enemy, port, phase })
      }
    }
  }

  get music() {
    if(this.watch?.phase==='fight')return this.info.bossMusic
    if (this.isReactor && this.room.id === 'boilerArena' && this.reactor.started && this.reactor.tracked[0].hp > 0)
      return this.reactor.objects[0].firedAt >= 0 ? musicScore.paperTigerRush : musicScore.paperTiger
    if (this.room.kind === 'elite' && this.challenge && !this.challenge.beaten)
      return this.challenge.broken ? musicScore.paperTigerRush : musicScore.paperTiger
    return this.room.kind === 'boss' ? this.info.bossMusic : this.info.music
  }

  get section() {
    if (this.checkpoint === 3 && this.bossForm === 2) return secondFormSection
    return this.checkpoint === this.room.checkpoint ? this.room.section : 0
  }

  // Clearing a gate releases the simulation immediately. Pan across the
  // space the player already covered instead of jumping a screen in one tick.
  get displayCamera() {
    const pan=this.gatePan
    if(!pan || this.time>=pan.at+pan.duration)return this.camera
    const t=(this.time-pan.at)/pan.duration
    const offset=pan.distance*(1+2*t)*(1-t)*(1-t)
    return Math.max(this.p.x-W+20,this.camera-offset)
  }

  get teammate() {
    return this.party.find((p) => p !== this.p)
  }

  get showingFinale() {
    return Boolean(this.lastLight && !this.lastLight.done || this.rail && this.rail.arrival && !this.rail.arrival.done)
  }

  get signaling() {
    return this.finale && this.finale.phase!=='counter'
  }

  get comboReady() {
    return this.finale?.phase === 'await' ||
      (this.info.allowsCombo && !this.entering && this.party.every((hero) => hero.hp > 0 && hero.ready))
  }

  get battlePrompt() {
    if (this.finale?.phase === 'await') return { ...this.info.rescueIntro, key: 'U', title: '双灯回响' }
    return this.lesson?.phase === 'ready' ? this.lesson : null
  }

  get comboAssault() {
    const teammate = this.teammate
    return !!teammate?.hp && teammate.protected && this.time - this.comboStartedAt < this.p.skillTicks / tickRate
  }

  startDuel() {
    this.entering = false
    this.camera = this.end
    this.until = this.time
    if(this.sunBoards && this.firstFormWreck)settleSun(this,1)
    this.firstFormWreck = null
    if(this.rail)this.challenge.target.combat.at=this.time
    if (this.isReactor) {
      const boss = this.reactor.tracked[0]
      boss.combat = { phase: 'windup', at: this.time, duration: 0.85 }
    }
    this.stageMusic()
    this.emit('bossEntrance', { phase: 'fight', form: this.bossForm })
  }

  chargeFinalForm() {
    const growth = this.info.secondForm.growthBoost
    for (const hero of this.party) {
      hero.hp = hero.maxHp = 5 + growth
      hero.skillTicks = (3 + growth) * tickRate
      hero.charge = hitGoal
      hero.cooldown = 0
    }
  }

  advanceBossForm(wreck) {
    this.bossForm = 2
    this.bossInfo = { ...this.info, ...this.info.secondForm }
    this.firstFormWreck = wreck
    this.entering = true
    this.camera = this.end
    this.wind = null
    this.gravityWell = null
    this.pressureHits = null
    this.readyTicks = 0
    this.comboStartedAt = -Infinity
    this.shots = []
    this.enemies = [this.createBoss()]
    for (const hero of this.party) {
      hero.moving=hero.crouch=false
      hero.face=hero.x<wreck.x?1:-1
      hero.dash=0
      hero.safe = 1.2
      hero.flame = null
      hero.flameUntil = hero.cool = hero.recharge = 0
    }
    this.aiAt = this.time
    if (this.info.secondForm.growthBoost) {
      this.director.recordGrowth(this,true)
      this.chargeFinalForm()
      this.grenades = Math.max(this.grenades, grenadeReserve)
    }
    this.bank = this.score
    enterDuoEncounter(this)
    this.checkpointSnapshot()
    this.director.intro(this,false)
    this.emit('bossEntrance', { phase: 'intro', form: this.bossForm })
    this.save()
  }

  message(text, duration = 1.35) {
    this.notice = text
    this.until = this.time + duration
  }

  save() {
    this.savedScore = this.score
    this.emit('writeSnapshot', this.snapshot)
    this.onSave({
      stage: this.stage,
      stageId: this.stageId,
      checkpointId: this.bossForm === 2 ? 'second_form' : this.room.checkpointId,
      cleared: this.result === 'win',
      checkpoint: this.checkpoint,
      section: this.section,
      bank: this.bank,
      score: this.watch?.phase==='signal' ? this.watch.entry.score : this.score,
      snapshot: structuredClone(this.snapshot)
    })
  }

  burst(x, y, n, color, blastSize = 0) {
    if (blastSize) {
      if (this.blasts.length === 12) this.blasts.shift()
      this.blasts.push({ x, y, size: blastSize, at: this.time })
    }
    for (let i = 0; i < n; i++) {
      this.sparks.push({
        x,
        y,
        vx: Math.random() * 170 - 85,
        vy: Math.random() * 160 - 125,
        life: 0.13 + Math.random() * 0.38,
        color: i % 3 ? color : '#fff5ae'
      })
    }
  }

  hurt(p, { fall = false, source, damage = 1 } = {}) {
    if (fall && p.missedCar) recoverOnTrain(this,p)
    else if (fall) {
      const ledge = this.platforms.find((s) => s.ground && s.x + s.w > p.x)
      p.x = clamp(p.x, ledge.x + 12, ledge.x + ledge.w - 12)
      p.y = deckY(ledge,p.x) - 34
      p.vy = 0
    }
    if (p !== this.p && p.hp <= 2) return false
    if (p.protected && !fall) {
      if (!p.hidden && !this.comboAssault) this.emit('shieldBlock', { hero: p, source })
      if (!p.hidden && this.time - (p.deflectAt ?? -1) > 0.09) {
        p.deflectAt = this.time
        this.burst(p.x + p.face * 12, p.y - 16, 4, pilots[p.pilot].color)
      }
      return true
    }
    if (!fall && (p.safe > 0 || p.dash > 0)) return true
    this.shake = 5
    play(this.brawl && source ? injurySound(source) : 'hit')
    this.burst(p.x, p.y - 15, 12, '#ff4631')
    p.safe = this.brawl ? brawlHealth.protection : 1.6
    if (this.brawl) {
      this.brawl.injuredAt=this.time
      this.brawl.redHp=p.hp
      this.brawl.lostHp=Math.min(p.hp,damage)
    }
    p.hp = Math.max(0,p.hp-damage)
    if (this.pressureHits) this.pressureDamaged=true
    this.emit('heroDamaged', { hero: p, fall })
    if (p.hp === 0) {
      if (this.teammate?.hp) this.switchHero(true)
      else this.finish(false)
    }
    return true
  }

  finish(won) {
    if (this.result) return
    this.result = won ? 'win' : 'lost'
    this.delay = won ? 1 : 0.45
    if (won) {
      this.shots = []
      this.wind = null
      if (this.gunRoute) {
        this.items.length = this.weaponDrops.length = this.challenge.pools.length = 0
        this.enemies.length = 0
      }
      for (const hero of this.party) {
        hero.flame = null
        hero.flash = 0
        hero.moving = false
      }
      if (this.isReactor) {
        const wreck = this.reactor.tracked[0]
        wreck.hit = 0
        wreck.combat = { phase: 'wreck' }
      }
      this.director.clear(this)
      if(this.rail)arriveAtCliff(this)
      if(this.info.model==='admiral'||this.info.finalBattle)beginLastLight(this)
      this.score += 2000 + this.director.life
      this.bank = this.score
      this.shake = 8
    }
    setMusic(null)
    setStageAudio()
    if (!won) play(this.result)
    this.emit('stageEnded', { won })
    this.save()
  }

  switchHero(automatic = false) {
    const next = this.teammate
    if (!next?.hp) return
    const previous = this.p
    previous.throwQueued = false
    previous.flame = null
    previous.flameUntil = 0
    previous.weld = null
    setTorch(false)
    this.p = next
    if(this.rail && this.room.cars.length)handOffJump(this,previous,next)
    this.emit('heroSwitched',{previous,next,automatic})
    this.aiAt = this.time
    this.message(pilots[next.pilot].name + (automatic ? '接管战斗' : '　·　现在由你操作'), 1)
    play('ping')
  }

  primeSkill(){
    this.p.cooldown=0
    this.p.charge=hitGoal
  }

  activateSkill(p) {
    p.cooldown = cooldownTicks
    p.charge = 0
    this.burst(p.x, p.y - 16, 16, pilots[p.pilot].color)
  }

  usePersonalSkill() {
    this.activateSkill(this.p)
    this.emit('personalSkill', { hero: this.p })
    this.skillCutIn = { pilot: this.p.pilot, at: this.time }
    this.message(pilots[this.p.pilot].skill + '开启  ·  免伤 ' + this.p.skillTicks / tickRate + ' 秒', 0.75)
    play(this.p.hidden ? 'cloak' : 'shield')
  }

  startLesson() {
    const lesson = this.lesson
    const grenade = lesson.kind === 'grenade'
    this.p.face = 1
    this.p.angle = 0
    this.p.crouch = false
    this.p.moving = false
    this.p.dash = 0
    this.shots = []
    this.until = this.time
    lesson.key = grenade ? 'H' : 'I'
    lesson.title = grenade ? '追踪榴弹' : pilots[this.p.pilot].skill
    lesson.phase = 'ready'
    if (grenade) {
      this.emit('enemySeen',{enemy:lesson.target})
      this.hasGrenades = true
      this.grenades = grenadeReserve
    } else {
      lesson.startX = lessonTrigger
      this.hasSkill = true
      this.p.charge = hitGoal
    }
    play('ready')
  }

  updateLesson(dt, keys, press) {
    const lesson = this.lesson
    const p = this.p
    if (lesson.phase === 'ready') {
      if (lesson.kind === 'grenade') {
        this.throwGrenade(p, 0, lesson.target)
        lesson.phase = 'flight'
      } else {
        this.usePersonalSkill()
        lesson.phase = 'crossing'
        this.message('免伤开启  ·  按住 D / → 穿过火网', 3)
        play('volley')
      }
      return
    }
    if (lesson.phase === 'flight') {
      this.bullets(dt)
      if (lesson.target.hp === 0) {
        this.lesson = null
        this.message('巡逻机击落  ·  G 补充榴弹', 1.8)
      } else if (!this.shots.some(b=>b.grenade && b.target===lesson.target)) {
        // The lesson waits for a confirmed impact, including after a miss.
        this.grenades++
        lesson.phase = 'ready'
      }
      return
    }
    p.cooldown--
    if (!p.protected) {
      p.x = lesson.startX
      this.camera = p.x - 160
      p.y = floor
      p.vy = p.jumps = p.dash = p.cooldown = 0
      p.ground = true
      p.face = 1
      p.angle = 0
      p.moving = p.crouch = false
      p.charge = hitGoal
      lesson.phase = 'ready'
      lesson.line = lesson.kind==='cloak' ? '折光时间到了！再开隐身立刻向右穿过火网！' :
        '护持时间到了。再按 I，立刻向右移动穿过整段火网。'
      return
    }
    this.move(dt, p, keys, press)
    meetField(this)
    this.bullets(dt)
    if (p.x >= this.lessonField.exitX) {
      this.lesson = null
      if (lesson.kind === 'cloak') this.emit('cloakCalibrated',{})
      this.message('成功穿过火网  ·  命中敌人 10 次可重新充能', 2)
      play('ready')
    }
  }

  combo() {
    this.emit('comboFired',{pressure:this.pressureHits!==null, clean:this.pressureHits!==null &&
      !this.pressureDamaged && this.shots.some(b=>b.pressure), rescue:Boolean(this.finale)})
    this.pressureHits = null
    this.readyTicks = 0
    for (const p of this.party) this.activateSkill(p)
    this.teammate.cool = 0
    this.comboStartedAt = this.time
    this.comboGrenadeUsed = false
    const [a, b] = this.party
    const talking = [...this.director.bubbles.values()].some(cue=>
      !cue.floating && cue.until>this.time && cue.actor.x-this.camera<248)
    const onRight=Boolean(this.finale) || this.room.kind!=='boss' &&
      (talking || this.party.some(hero=>hero.x-this.camera<244 && hero.y<215))
    this.comboOrigin = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 18, a, b, onRight,
      below:Boolean(this.rail && this.room.cars.length && this.room.kind!=='boss' && this.p.y<=roof) }
    this.shots = this.shots.filter((b) => {
      if (!b.enemy) return true
      if (b.x >= this.camera && b.x <= this.camera + W && b.y >= 0 && b.y < floor) {
        this.burst(b.x, b.y, 4, (b.x + b.y) % 2 > 1 ? '#81fff1' : '#ffcc58')
      }
      return false
    })
    this.until = this.time
    play('shield')
    play('cloak')
    play('resonance', 0.12)
    if (!this.finale) {
      for (const enemy of this.enemies) {
        if (enemy.hp > 0 && enemy.origin < this.room.x1 && enemy.x >= this.camera && enemy.x <= this.camera + W) {
          applyEnemyHit(this, enemy, { kind: 'combo', owner: this.p, damage: 4, x: enemy.x, y: enemy.y, sourceX: this.comboOrigin.x })
          if (this.entering || this.result) break
        }
      }
      this.enemies = this.enemies.filter((enemy) => enemy.hp > 0)
    }
  }

  updatePressure() {
    if (!this.info.hasPressureBarrage || this.room.id==='departure' && !this.gate) return
    if (!this.comboReady) {
      this.readyTicks = 0
      if (this.pressureHits) {
        this.shots = this.shots.filter((shot) => !shot.pressure)
        this.pressureHits = null
      }
      return
    }
    if (this.pressureHits) {
      if (!this.shots.some((shot) => shot.pressure)) {
        this.pressureHits = null
        this.readyTicks = 0
      }
      return
    }
    if (++this.readyTicks < pressureTicks) return
    const boss = this.room.kind === 'boss' && this.enemies.find((enemy) => enemy.kind === 'boss')
    if (boss && (boss.buried || (boss.combat && boss.combat.phase !== 'windup') ||
        this.shots.some((shot) => shot.bossShot))) return
    const ports = boss ? bossPorts(boss) : relayPorts(this.camera, this.end)
    const clear = ports.filter(([x, y]) => this.party.every((p) => Math.hypot(x - p.x, y - p.y + 16) > 42))
    this.shots.push(...pressureVolley(clear.length ? clear : ports))
    this.pressureHits = new Set()
    this.pressureDamaged=false
    play('barrageImpact')
  }

  updateFinale(dt, keys, press) {
    const finale = this.finale
    if (finale.phase === 'fire') {
      const age=this.time-finale.startedAt
      if(!finale.cannons)settleWreck(this,finale.wreck,age)
      if (!finale.cannons && age>=batteryTime) {
        const wreck=finale.wreck
        finale.cannons = [mortar(wreck,this.time),sternGun(wreck)].map(gun=>{
          const turret=createEnemy(gun.tipX,gun.tipY,'tower',this.info)
          turret.wreckBattery=true
          return turret
        })
        wreck.face = -1
        wreck.hit = 0
        this.enemies = finale.cannons
        this.shots = rescueVolley(wreck,finale.cannons)
        play('barrageImpact')
      }
      for (const [at,sound] of rescueCues) if (age>=at && age-dt<at) play(sound)
      for (const b of this.shots) {
        const step = dt * (age > .79 ? .3 : 1.38)
        b.x += b.vx * step
        b.y += b.vy * step
      }
      if (age >= 1.65) {
        finale.phase = 'await'
        for (const hero of this.party) {
          if (!hero.hp) {
            hero.hp = 2
            hero.x = clamp(this.p.x - 24, this.end + 12, this.bossRoom.x1 - 12)
            hero.y = floor
            hero.vy = hero.jumps = 0
          }
          hero.charge = hitGoal
          hero.cooldown = 0
        }
      }
      return
    }
    if (finale.phase === 'await') {
      if (press.has('u')) {
        finale.phase = 'counter'
        this.combo()
      }
      return
    }
    if (this.time - this.comboStartedAt >= this.p.skillTicks / tickRate) {
      for (const cannon of this.enemies) this.burst(cannon.x, cannon.y, 18, '#ff6320')
      this.enemies = []
      this.score += 200
      this.finale = null
      this.finish(true)
      return
    }
    if (press.has('tab')) this.switchHero()
    this.move(dt, this.p, keys, press)
    this.moveTeammate(dt, this.teammate)
    this.bullets(dt)
  }

  targetGrenade(x, y, aim) {
    let target = null
    let best = Infinity
    for (const e of this.enemies) {
      // Legacy reinforcements could be locked onto during their ghost fade.
      if (e.hp <= 0 || e.buried || e.entry || e.origin >= this.room.x1 || e.x < this.camera || e.x > this.camera + W) continue
      if(this.rail && bulkhead(this,x,y,e.x,e.y))continue
      const open = bossExposed(e)
      const [tx, ty] = open ? bossCore(e) : [e.x, e.y]
      const dx = tx - x
      const dy = ty - y
      const distance = Math.hypot(dx, dy)
      const alignment = Math.cos(aim - Math.atan2(dy, dx))
      if (alignment < 0.35 || distance > 445) continue
      const rank = distance + (1 - alignment) * 160 - (open ? 180 : 0)
      if (rank < best) {
        best = rank
        target = e
      }
    }
    return target
  }

  throwGrenade(p, aim, lockedTarget) {
    const x = p.x + Math.cos(aim) * 13
    const y = p.y - (p.crouch ? 8 : 17)
    const angle = aim - Math.cos(aim) * 0.46
    const target = lockedTarget ?? this.targetGrenade(x, y, aim)
    this.shots.push({
      x,
      y,
      vx: grenadeSpeed * Math.cos(angle),
      vy: grenadeSpeed * Math.sin(angle) - (target ? 0 : 65),
      enemy: false,
      owner: p,
      grenade: true,
      target,
      life: 2.3
    })
    this.grenades--
    this.emit('grenadeFired', { hero: p })
    if(this.sunBoards){
      // The two weapons share the first beat. The launcher still has
      // its original reload, even across a switch or an assault.
      p.grenadeAt=this.time+.54
      p.cool=shotInterval
    }else p.cool = this.room.kind === 'boss' ? 0.54 : shotInterval
    play('grenade')
  }

  move(dt, p, keys, press, aim = null, assault = false) {
    for (const k of ['cool', 'safe', 'dash', 'recharge', 'flash', 'timer']) p[k] -= dt
    if (p.timer <= 0) p.power = ''
    let dx = Number(keys.has('d')) - Number(keys.has('a'))
    if(p.heldAfterFall) {
      if(dx!==p.heldAfterFall || press.has('k') || press.has('l'))p.heldAfterFall=0
      else dx=0
    }
    const dy = Number(keys.has('s')) - Number(keys.has('w'))
    p.moving = dx !== 0
    if (dx && p.dash <= 0) p.face = dx
    const train=this.rail && this.room.cars.length
    if(train && p.ground) {
      p.takeoffX=p.x
      p.takeoffY=p.y
    }
    if (press.has('k') && p.jumps < 2 && (!p.missedCar || p.y<p.takeoffY+26)) {
      if(p.missedCar)p.missedCar=null
      if (dy > 0 && p.ground && p.y < groundY(this.room,p.x)) {
        if(!this.rail || !this.room.cars.length || downThrough(this,p)) {
          p.y += 2
          p.vy = 50
          p.ground=false
        }
      } else {
        p.vy = -motion.jump
        p.jumps++
        if (p === this.p) play('jump')
        p.ground = false
      }
    }
    if (press.has('l') && p.recharge <= 0 && !p.missedCar) {
      p.dash = 0.17
      p.recharge = 1.1
      play('dash')
    }
    const dash = p.dash > 0
    p.crouch = dy > 0 && p.ground && !dx
    const gate = this.gate
    let boundary = gate ? gate.right-13 : this.bossRoom.x1-12
    if(this.room.id==='departure' && !gate)boundary=this.room.x1-26
    if(this.room.id==='powerDeck')boundary=this.end+perch.x+perch.w-10
    if(this.sunBoards)boundary=this.end+334
    const right = p === this.p || train && p.crossing ? boundary : Math.min(boundary, Math.max(p.x, this.p.x + 64))
    const wind = this.wind && p.x >= this.wind.x && p.x <= this.wind.x + this.wind.w ? this.wind.speed : 0
    const viewLeft = gate?.engaged ? Math.max(this.camera, gate.left) : this.camera
    let left=this.watch?.phase==='patrol' ? this.room.x0 : viewLeft
    if(train && (p!==this.p || gate && p.x<gate.left+11))left=Math.min(left,p.x-11)
    if(this.room.id==='powerDeck')left=this.end+17
    const stride = this.time < p.chilledUntil ? motion.speed * 0.55 : motion.speed
    const pull = this.gravityWell ? Math.sign(this.gravityWell.x-p.x)*this.gravityWell.power : 0
    const nextX = clamp(p.x + dt * (dash ? p.face * 490 : dx * stride + wind + pull), left + 11, right)
    const prevX = p.x
    p.x = this.isReactor ? stopAtReactorBarrier(this, p.x, nextX, p.y) : nextX
    if (this.gunRoute) p.x = blockByDoor(this,prevX,p.x,11)
    const apron=this.watch?.gunShield
    if(apron && p.y>apron.top && Math.abs(p.x-apron.x)<12){
      // The plate rolls with the gun. Jumping over its lip clears it.
      p.x=apron.x+(prevX<apron.x?-12:12)
    }
    if (train) p.x = walkTrain(this,p,prevX,p.x)
    if (p===this.p && gate && p.x >= gate.trigger) gate.engaged = true
    if (dash) this.burst(p.x, p.y - 9, 1, '#72ebff')
    const prev = p.y
    if (!dash) {
      p.vy += motion.gravity * dt
      p.y += p.vy * dt
      if(this.rail && this.room.cars.length)steelCeiling(this,p,prev)
    }
    p.ground = false
    for (const s of this.platforms) {
      if (p.vy < 0 || !landsOn(s,p.x,prevX,p.y,prev)) continue
      if (s.rung && p.dropLadder) continue
      p.y = deckY(s,p.x)
      p.vy = p.jumps = 0
      p.ground = true
    }
    if(train)trainFooting(this,p)
    if(p.dropLadder && (p.ground || p.vy<0))p.dropLadder=false
    stepFeet(p, p.moving && p.ground && !dash ? (p.x-prevX)*p.face : 0, gunScale*footCycle)
    if (!p.ground && p.jumps === 0) p.jumps = 1
    if (p.y > H + 10) this.hurt(p, { fall: true })
    if (p.protected && (prevX !== p.x || prev !== p.y)) this.emit('heroMoved', { hero: p })
    if (p === this.p) {
      let limit = gate ? gate.cameraLimit : Math.max(this.end, this.bossRoom.x1 - W)
      // Crossing from the previous corridor leaves about 100 px of that room
      // in view. Pan to the sealed arena even if the player stops at the lock.
      if (gate?.engaged && this.camera < gate.left)
        this.camera = Math.min(gate.left, this.camera + 320 * dt,
          train ? Math.max(this.camera,p.x-18) : gate.left)
      // Keep the resupply hatch and its pickup reachable even at the locked door.
      if (this.room.id === 'steamValveHall' && !this.reactor.objects[0].open)
        limit = this.room.spawnPorts[0].x - 32
      if (this.gunRoute && this.challenge.door && !this.challenge.door.open)
        limit = Math.min(limit, this.room.spawnPorts[0].x - 34)
      if(this.rail && this.rail.hold) {
        // Keep the unlocked rear door reachable while a pilot is inside.
        const h=this.rail.hold
        if(p.y>roof && p.x<h.front.x+25)
          limit=Math.max(this.camera,Math.min(limit,h.rear.x-61))
      }
      if(this.room.id==='departure' && !gate) {
        // The closed gate holds the camera behind the player. Release that
        // distance gradually as the cab comes in from the left.
        limit=Math.min(this.room.x1-W,Math.max(this.camera+172*dt,p.x-440))
      }
      const backtrack=this.watch?.phase==='patrol'
      const follow=Math.min(limit,Math.max(backtrack?this.room.x0:this.camera,p.x-160))
      // Even a dash travels at most 490 logical pixels per second.
      if(!this.rail && follow-this.camera>490*dt+1) {
        const distance=follow-this.displayCamera
        this.gatePan={at:this.time,distance,duration:.19+distance/465}
      }
      this.camera=follow
    }

    if (p === this.p && p.captured && press.has('q')) {
      p.weld = null
      p.useCaptured = !p.useCaptured && p.captured.ammo > 0
      p.flameUntil = 0
    }
    if(this.watch && p===this.p){
      if(this.watch.held)return
      if(keys.has('j')||press.has('j'))this.watch.shots=true
    }
    const tool = p === this.p && p.useCaptured
    p.angle = dy && (!p.crouch || tool) ? dy * (dx ? Math.PI / 4 : Math.PI / 2) : 0
    if (dash || p.missedCar || p.hp <= 0) return
    if (p === this.p && this.hasGrenades && press.has('h')) {
      if (!this.grenades) this.message('榴弹用尽　·　寻找 G 补给箱', 0.8)
      else p.throwQueued = true
    }
    if (tool && (keys.has('j') || press.has('j') || p.weld || this.time < p.flameUntil) && !keys.has('h') && !p.throwQueued) {
      fireCaptured(this, p, Math.atan2(Math.sin(p.angle), p.face * Math.cos(p.angle)), dt, keys, press)
      return
    }
    if (p.cool > 0) return
    const loaded=!this.sunBoards || this.time>=p.grenadeAt
    if (loaded && p === this.p && this.grenades && (keys.has('h') || p.throwQueued)) {
      p.throwQueued = false
      this.throwGrenade(p, Math.atan2(Math.sin(p.angle), p.face * Math.cos(p.angle)))
      return
    }
    if(!loaded && tool && (keys.has('h') || p.throwQueued))return
    if (loaded && assault && !this.comboGrenadeUsed && this.grenades && aim !== null) {
      const target = this.enemies.find(bossExposed)
      if (target) {
        this.throwGrenade(p, aim, target)
        this.comboGrenadeUsed = true
        return
      }
    }
    if (keys.has('j') || press.has('j')) {
      if (p === this.p && closeStrike(this, p)) {
        p.cool = 0.29
        return
      }
      if (p !== this.p && !assault) p.cool = p.power === 'R' ? 0.28 : 0.42
      else if (p.power === 'R') p.cool = 0.095
      else p.cool = assault ? 0.11 : shotInterval
      p.flash = 0.06
      if (p === this.p) play('shoot')
      if (aim !== null) {
        p.face = Math.cos(aim) < 0 ? -1 : 1
        p.angle = Math.atan2(Math.sin(aim), Math.abs(Math.cos(aim)))
      }
      for (const offset of p.power === 'S' ? [-0.23, 0, 0.23] : [0]) {
        const a = p.angle + offset
        const vx = Math.cos(a) * p.face,
          vy = Math.sin(a)
        this.shots.push({
          fromX: p.x, fromY: p.y, shielded: p.protected,
          x: p.x + vx * 12,
          y: p.y - (p.crouch ? 7 : 17) + vy * 12,
          vx: vx * 415,
          vy: vy * 415,
          enemy: false,
          pellet: offset !== 0,
          owner: p
        })
      }
    }
  }

  moveTeammate(dt, p) {
    const train=this.rail && this.room.cars.length
    if (!train && p.x < this.camera + 6) {
      const ledge = this.platforms.find((s) => s.ground && s.x + s.w > this.camera + 20 && s.x <= this.p.x)
      if (ledge) {
        p.x = Math.max(this.camera + 12, ledge.x + 12)
        p.y = deckY(ledge,p.x)
        p.vy = p.jumps = 0
        p.ground = true
        this.aiAt = this.time
      }
    }
    let jump = false
    const assault = this.comboAssault
    if (this.time >= this.aiAt || this.aiAssault !== assault) {
      const enemies = this.enemies.filter(
        (e) => !e.entry && e.origin < this.room.x1 && e.x >= this.camera && e.x <= this.camera + W &&
          (!this.rail || !bulkhead(this,p.x,p.y-17,e.x,e.y))
      )
      const intent = chooseCompanionMove(
        p,
        this.p,
        this.platforms,
        this.shots,
        enemies,
        this.camera + 11,
        Math.min(this.bossRoom.x1 - 12, Math.max(p.x, this.p.x + 64)),
        assault
      )
      if(this.rail)railIntent(this,p,intent)
      this.aiKeys = new Set()
      if (intent.dx) this.aiKeys.add(intent.dx > 0 ? 'd' : 'a')
      if (intent.crouch) this.aiKeys.add('s')
      if (intent.aim !== null) this.aiKeys.add('j')
      this.aiAim = intent.aim
      this.aiAssault = assault
      jump = intent.jump
      this.aiAt = this.time + 0.1
    }
    const keys=train?new Set(this.aiKeys):this.aiKeys
    const press=new Set(jump?['k']:[])
    if(train)crossCoupling(this,p,keys,press)
    this.move(dt,p,keys,press,this.aiAim,assault)
  }

  updateGate() {
    const gate = this.gate
    if (!gate || this.p.x < gate.trigger && !gate.alive && !gate.engaged) return
    if (gate.alive?.size) return
    if (gate.next === gate.waves.length) {
      if(this.rail)this.room.openedAt=this.time
      this.emit('gateCleared',{room:this.room})
      this.gate = null
      const destination = this.rooms[this.room.index + 1].name
      // Signs already point to the tail. Keep the approaching train and the
      // tunnel reveal clear of a second, overlapping exit prompt.
      if(this.room.id!=='departure' && this.room.id!=='escortGate')
        this.message('封锁解除  ·  通往' + destination, 2)
      play('bonus')
      return
    }
    if (gate.waveAt === undefined) {
      gate.waveAt = this.time + 0.62
      this.message('封锁闸门  ·  第 ' + (gate.next + 1) + ' / ' + gate.waves.length + ' 波', 1.6)
      play('ready')
      return
    }
    if (this.time < gate.waveAt) return
    gate.alive = new Set(gate.waves[gate.next++].map((spawn, i) => {
      if (!Array.isArray(spawn)) {
        const enemy=this.spawnFromPort(spawn.port,spawn.kind,spawn)
        if (this.gunRoute) enemy.gateUnit=true
        if (enemy.kind==='guardian') {
          enemy.y=enemy.base=floor-32
          enemy.cycle=enemy.fired=0
          enemy.combat={phase:'windup',fired:0}
        }
        return enemy
      }
      const [kind, x, y = floor - 14, drop] = spawn
      const enemy = createEnemy(gate.left + x, y, kind, this.info)
      enemy.drop = drop
      enemy.gateUnit = true
      enemy.arrives = this.time + 0.32
      enemy.cool += i * 0.13
      this.enemies.push(enemy)
      return enemy
    }))
    gate.waveAt = undefined
  }

  enterRoom(room, previous) {
    const start = room.x0
    this.room = room
    this.watch=null
    this.gate = openRoomLock(room)
    this.entering = room.kind === 'boss'
    this.checkpoint = room.checkpoint
    const newCheckpoint = this.checkpoint !== previous.checkpoint || room.section !== previous.section
    if (newCheckpoint) this.bank = this.score
    this.enemies = this.enemies.filter((e) => e.origin >= start)
    this.items = this.items.filter((item) => item.x >= start)
    this.shots = this.entering ? [] : this.shots.filter((b) => b.pressure)
    if (this.entering) this.pressureHits = null
    if (!this.brawl && room.id!=='serviceTail') {
      for (const hero of this.party) if (hero.hp) hero.hp = Math.min(hero.hp + 1, hero.maxHp)
      this.emit('healed', {})
    }
    const teammate = this.teammate
    if (teammate?.hp && teammate.x < start && !(this.rail && room.cars.length)) {
      teammate.x = start + 12
      teammate.y = floor
      teammate.vy = teammate.jumps = 0
      teammate.ground = true
      this.aiAt = this.time
    }
    this.weaponDrops = this.weaponDrops.filter(({ x }) => x >= start)
    this.effects = []
    if (this.isReactor) this.reactor = reactorEncounter(this)
    else if (this.brawl) enterBrawlRoom(this)
    else if (this.info.duo) enterDuoEncounter(this)
    else enterSoloEncounter(this)
    if(this.rail)enterRail(this)
    if(room.id==='survey')enterWatch(this,false,this.hooks.watchLearned)
    if (newCheckpoint) this.checkpointSnapshot()
    if (this.entering) this.director.intro(this, false)
    else this.stageMusic()
    if (room.id === 'forgeWalk') this.director.radio(this, 'qin', '陆骁，越过热流廊道。林汐等着你切断电源。', 3.8)
    if (!this.entering) this.message(newCheckpoint ? '检查点  ·  ' + room.name : room.name)
    this.emit('roomChanged', { room, previous })
    if (this.entering) this.emit('bossEntrance', { phase: 'intro', form: this.bossForm })
    if (newCheckpoint) this.save()
  }

  advance() {
    const p = this.p
    if (this.room !== this.bossRoom && !this.gate) {
      const next = roomAt(this.rooms, this.room.x1)
      const waitForPartner=this.rail && next===this.bossRoom && this.teammate.hp &&
        (this.teammate.x<this.end+29 || this.teammate.missedCar)
      if (!waitForPartner && p.x >= next.x0 + next.enterOffset) this.enterRoom(next, this.room)
    }
    const teammate = this.teammate
    for (const item of this.items) {
      if (item.taken) {
        if (!item.respawnDelay || this.time < item.respawnAt) continue
        item.taken = false
        this.burst(item.x, item.y, 14, palette[item.kind])
      }
      if(item.fromCrate && this.time-item.fromCrate.at<crateFlight)continue
      const touches = (hero) => hero.hp && Math.abs(item.x - hero.x) <= 18 && Math.abs(item.y - hero.y + 15) <= 24
      const teammateCanPickUp = this.room.kind !== 'boss' && (item.kind === 'S' || item.kind === 'R')
      const picker = touches(p) ? p : teammateCanPickUp && teammate && touches(teammate) ? teammate : null
      if (!picker) continue
      if (item.kind === 'H' && !this.party.some(hero => hero.hp > 0 && hero.hp < hero.maxHp))
        continue
      if (item.kind === 'G' && (!this.hasGrenades || this.grenades === grenadeCapacity)) continue
      item.taken = true
      if (item.respawnDelay) item.respawnAt = this.time + item.respawnDelay
      if (item.kind === 'H') {
        const gains = []
        for (const hero of this.party) {
          if (hero.hp <= 0 || hero.hp === hero.maxHp) continue
          const amount = Math.min(this.brawl ? brawlHealth.heal : 2, hero.maxHp - hero.hp)
          hero.hp += amount
          const name = this.info.duo ? pilots[hero.pilot].name : '生命补给'
          gains.push(name + ' +' + amount)
        }
        this.emit('healed', {})
        this.message(gains.join('　·　'))
      } else if (item.kind === 'G') {
        const added = Math.min(item.grenades ?? grenadePack, grenadeCapacity - this.grenades)
        this.grenades += added
        this.message('榴弹补给　+' + added)
      } else {
        picker.power = item.kind
        picker.timer = 10
        const label = item.kind === 'S' ? '散射强化' : '速射强化'
        this.message(picker === p ? label : pilots[picker.pilot].name + ' · ' + label)
      }
      play('bonus')
    }
  }

  moveBoss(e, dt) {
    if (this.isReactor) {
      updateReactorBoss(e, this, dt)
      return
    }
    if (this.solo) soloBoss(this,e,dt)
    else updateDuoBoss(this,e,dt)
    if (this.info.supplyCarrier) this.callSupplyCarrier(e,this.enemies.filter(unit=>unit.bossSupport && unit.hp>0).length)
  }

  hasBossSupply(kind) {
    return this.items.some((item) => item.kind === kind && !item.taken) ||
      this.enemies.some((unit) => unit.drop === kind && unit.hp > 0)
  }

  callSupplyCarrier(boss, supportCount) {
    boss.lastCourierAt ??= this.time
    if (supportCount >= 3 ||
        this.pressureHits || this.readyTicks >= pressureTicks ||
        this.enemies.some((unit) => unit.courier && unit.hp > 0)) return
    const phase = boss.combat.phase
    if (phase !== 'windup' && phase !== 'settle') return
    const needsHealth = this.party.some((hero) => hero.hp > 0 && hero.hp <= hero.maxHp - 2)
    const kind = this.grenades <= 5 && !this.hasBossSupply('G') ? 'G' :
      needsHealth && !this.hasBossSupply('H') ? 'H' :
      !this.party.some((hero) => hero.hp > 0 && hero.power === 'R') && !this.hasBossSupply('R') ? 'R' : null
    if (!kind) return
    const cooldown = kind === 'G' && !this.grenades ? 6 : courierInterval[kind]
    if (this.time - boss.lastCourierAt < cooldown) return
    const right = this.bossRoom.x1
    let x = clamp(this.p.x + (this.p.x < this.end + this.bossRoom.width / 2 ? 1 : -1) * 116, this.end + 62, right - 62)
    if ((boss.x - this.p.x) * (boss.x - x) <= 0 || Math.abs(boss.x - x) < 84) {
      x = clamp(this.p.x - (x - this.p.x), this.end + 62, right - 62)
    }
    const unit = createEnemy(x, 153, boss.info.supplyCarrier, this.info)
    unit.bossSupport = true
    unit.courier = this.time
    unit.drop = kind
    if (this.gunRoute) {
      const port = this.bossRoom.spawnPorts.find(p=>p.id==='wing')
      beginEnemyEntry(unit,port,this.time)
      play('doorAlarm')
    }
    this.enemies.push(unit)
    boss.lastCourierAt = this.time
    this.message(kind === 'G' ? '运输机入场  ·  击落补充榴弹' :
      kind === 'H' ? '运输机入场  ·  携带血包' : '运输机入场  ·  携带速射补给', 1.2)
    play('hatch')
  }

  robots(dt) {
    const boss = this.room.kind === 'boss' && this.enemies.find((e) => e.kind === 'boss')
    this.wind = null
    for (const e of this.enemies) {
      if (this.result || this.entering) return
      if (e.hp <= 0) continue
      if (e.kind === 'hammer' && this.time < e.wakeAt) continue
      if (e.origin >= this.room.x1 || e.x < this.camera - 55) continue
      if (e.x > this.camera + W + 15 && e.origin > this.camera + W + 15) continue
      if (enemyEntering(e, this.time)) continue
      e.hit -= dt
      if(this.watch && watchRobot(e,this,dt))continue
      const previousX=e.x
      if (e === boss) this.moveBoss(e, dt)
      else {
        const active=updateMinion(e,this,dt,boss?.combat?.phase)
        if(e.insideVan) {
          const {rear,front}=this.rail.hold
          e.x=clamp(e.x,rear.x+26,front.x-26)
        }
        if (e.followsGround) followGround(e,this.room)
        if (!active) {
          if (patrolSteps[e.kind]) e.stride=null
          continue
        }
      }
      if (e.gateUnit) e.x = clamp(e.x, Math.max(this.gate.enemyLeft,this.camera+16), this.gate.right - 25)
      if (this.gate && (e.rank === 'miniboss' || e.rank === 'elite'))
        e.x = clamp(e.x, this.gate.enemyLeft, this.gate.right - 25)
      if (patrolSteps[e.kind]) {
        const travel=(e.x-previousX)*e.face
        stepFeet(e,Math.abs(travel)<=100*dt ? travel : 0,patrolSteps[e.kind])
      }
      if (e.combat?.phase === 'recovery') continue
      for (const hero of this.party) {
        if (!hero.hp || hero.hidden) continue
        const cy = hero.y - (hero.crouch ? 7 : 17)
        const halfHeight = hero.crouch ? 6 : 12
        const contact = e === boss
          ? bossContact(e, hero.x, cy, halfHeight)
          : Math.abs(hero.x - e.x) < e.w + 7 && Math.abs(cy - e.y) < e.h + halfHeight
        const source = contact ? e : e.beams?.find((beam) => beamHits(beam, hero))
        if (source) this.hurt(hero, { source })
        if (this.result) return
      }
    }
  }

  skillReady(p) {
    if (p === this.p) {
      play('ready')
      this.message('技能就绪  ·  I  ' + pilots[p.pilot].skill, 1)
    }
  }

  onEnemyImpact({ shot }) {
    if (!shot) return
    this.chargeHit(shot.owner)
    this.burst(shot.x, shot.y, shot.grenade ? 19 : 3, shot.grenade ? palette.G : '#ffb62f', shot.grenade ? 35 : 0)
    if (shot.grenade) play('boom')
  }

  chargeHit(hero) {
    if (!this.hasSkill || hero.charge >= hitGoal) return
    hero.charge++
    if (hero.hp && hero.ready) this.skillReady(hero)
  }

  onEnemyReflected(enemy, hit, reason) {
    if (enemy.kind === 'insulator' && reason === 'environment_only') insulatorReflect(this, enemy, hit)
    if (reason !== 'entry' && reason !== 'buried') {
      const { x, y } = hit.shot ?? hit
      this.burst(x, y, 4, '#8feaff')
    }
    this.emit('enemyReflected', { enemy, hit, reason, engaged: Boolean(this.gate?.engaged) })
  }

  onEnemyDamaged(target, barsBefore) {
    if(this.watch)watchHit(this,target,false)
    if (barsBefore <= 1) return
    const bars = remainingBars(target)
    if (bars >= barsBefore) return
    if (this.isReactor) battleSection(this.info.bossMusic,1)
    if(this.rail)intensifyDragon(this,bars)
    if (target.info.bossSupport) {
      for (let bar = barsBefore - 1; bar >= bars; bar--) {
        const wave = target.info.bossSupport[bar]
        if (wave) (target.supportWaves ??= []).push(wave)
      }
    }
    this.burst(target.x, target.y, 32, bossBarColors[barsBefore - 1], 62)
    this.shake = Math.max(this.shake, 4)
    this.message('击破血条　·　剩余 ' + bars + ' 管', 0.85)
    play('boom')
    if (this.info.finaleMode === 'rescue' && barsBefore === this.info.bossBars) {
      const upper = this.spawnFromPort('support','repair',{drop:'G'})
      const lower = this.spawnFromPort('wing','repair',{drop:'H'})
      upper.bossSupport = lower.bossSupport = true
    }
  }

  onBossComponentBroken(target) {
    this.emit('partBroken', {enemy:target})
    this.burst(...target.component, 18, '#ffe299')
    this.message('击破部件  ·  趁势反击', 1.3)
    play('boom')
  }

  waveSupply(kind) {
    // A gate never relies on supplies beyond its exit. One H heals both
    // living heroes. A dropped G refills one shared magazine, not two.
    const soloHealth=this.solo && this.hasGrenades && this.room.kind==='arena' && kind==='H'
    const sharedPack=this.info.duo && (kind==='H' || kind==='G')
    if(!soloHealth && !sharedPack)return true
    const left=Math.max(this.camera,this.gate.left),right=this.gate.right
    const available=this.items.filter(i=>i.kind===kind && !i.taken && i.x>=left && i.x<=right).length
    if(kind==='G')return this.grenades<=grenadeCapacity-grenadePack && !available
    return this.party.some(p=>p.hp>0 && p.maxHp-p.hp>2*available)
  }

  usefulDrop(e){
    if(e.gateUnit)return this.waveSupply(e.drop)
    if(!this.info.bossSupport || !e.bossSupport || e.courier)return true
    // A crate on a high ledge is a reason to climb. Leave one lower
    // alternative when the squad cannot afford to cross the room.
    const kind=e.drop
    const held=this.items.filter(i=>i.kind===kind && !i.taken)
    if(kind==='G')return this.grenades<=grenadeCapacity-grenadePack &&
      !held.some(i=>i.y>=floor-30) && (this.grenades===0 || !held.length)
    if(kind==='H')return this.party.some(p=>p.hp>0 && p.maxHp-p.hp>2*held.length)
    return !held.length && !this.party.some(p=>p.hp>0 && p.power===kind && p.timer>2)
  }

  onEnemyKilled(target, hit) {
    const boss = target.rank === 'boss'
    if (this.gate?.alive) this.gate.alive.delete(target)
    if(this.watch)watchHit(this,target,hit.silent)
    if (!this.brawl && !hit.silent && !(boss && this.info.finalBattle && this.bossForm===2)) {
      this.burst(target.x, target.y, boss ? 110 : 18, '#ff6320', boss ? 105 : target.rank === 'grunt' ? 37 : 51)
      play('boom')
    }
    if (boss && this.info.finaleMode === 'rescue') {
      wreckBorer(this,target)
      this.finale = { phase: 'fire', startedAt: this.time, wreck: target }
      this.emit('enemyKilled', { enemy: target, hit })
      return
    }
    if (target !== this.lesson?.target && !hit.uncredited) this.score += target.kind === 'tower' ? 300 : 200
    if (Object.hasOwn(weapons,target.kind)) {
      const x = clamp(target.x, Math.max(this.camera,this.room.x0) + 19, this.room.x1 - 22)
      const onTop=this.rail && this.room.cars.length && target.y<=roof
      const support = this.room.platforms.filter(s=>onTop?s.y===roof:s.ground).reduce((a,s) =>
        Math.abs(x-clamp(x,s.x,s.x+s.w)) < Math.abs(x-clamp(x,a.x,a.x+a.w)) ? s : a)
      const onBank=clamp(x,support.x+15,support.x+support.w-15)
      dropWeapon(this,target.kind,onBank,deckY(support,onBank)-19)
    }
    if (target.kind === 'insulator') this.stageMusic()
    if (target.drop && this.usefulDrop(target)) {
      const x = this.room.kind === 'boss' ? clamp(target.x, this.end + 30, this.bossRoom.x1 - 30) : target.x
      const onTop=this.rail && this.room.cars.length && target.y<=roof
      const item = { x, y: (onTop?roof:groundY(this.room,x)) - 19, kind: target.drop }
      if (target.courier && target.drop === 'G') item.grenades = courierGrenades
      this.items.push(item)
    }
    // A passing train can kill a soldier who walked on the track unaided.
    // Release the gate and drops, but don't credit the player's bestiary.
    if (!hit.uncredited) this.emit('enemyKilled', { enemy: target, hit })
    if (this.info.duo && target.rank === 'elite') finishDuoElite(this,target)
    else if (this.gunRoute && target.rank === 'elite') {
      this.challenge.beaten = true
      this.emit('eliteDefeated', { enemy:target, broughtFuel:this.challenge.prepared, resupplied:this.challenge.resupplied })
      if (this.challenge.prepared && !this.challenge.resupplied) {
        this.score += 1500
        this.say(this.p.pilot,'战术智取  +1500',this.p,1.6,true)
      }
      if (this.room === this.bossRoom) this.finish(true)
      else this.stageMusic()
    }
    if (boss && this.info.secondForm && this.bossForm === 1) this.advanceBossForm(target)
    else if (boss) this.finish(true)
  }

  dropBossSalvage(boss) {
    if (this.time < (boss.salvageAt ?? 0)) return
    const hurt = this.party.some((hero) => hero.hp > 0 && hero.hp <= hero.maxHp - 2)
    const needsHealth = hurt && !this.hasBossSupply('H')
    const needsAmmo = this.grenades <= 5 && !this.hasBossSupply('G')
    const kind = needsAmmo && (!needsHealth || boss.lastSalvage === 'H') ? 'G' : needsHealth ? 'H' : null
    if (!kind) return
    const side = this.p.x < this.end + this.bossRoom.width / 2 ? 1 : -1
    const x = clamp(this.p.x + side * 92, this.end + 42, this.bossRoom.x1 - 42)
    this.items.push({ x, y: floor - 19, kind })
    boss.lastSalvage = kind
    boss.salvageAt = this.time + 11
  }

  bullets(dt) {
    const bubbles = this.shots.filter((shot) => shot.bubble)
    const relief = this.room.platforms.some(s => s.ground && s.heights)
    const fragments = []
    const remaining = this.shots.filter((b) => {
      if (this.result || this.entering || this.finale?.phase === 'fire' || b.hp === 0) return false
      if (b.pressure) {
        if (!stepPressure(b, this.camera, dt)) return true
        if (b.x < this.camera - 12 || b.x > this.camera + W + 12) return false
        for (const hero of this.party) {
          if (!hero.hp || this.pressureHits.has(hero) || hero.dash > 0 || hero.safe > 0 || hero.protected) continue
          if (Math.abs(hero.x - b.x) < 9 && Math.abs(hero.y - (hero.crouch ? 8 : 16) - b.y) < (hero.crouch ? 9 : 16)) {
            this.hurt(hero)
            this.pressureHits.add(hero)
          }
        }
        return true
      }
      if (b.wait > 0) {
        b.wait -= dt
        return true
      }
      if(b.forgeReturn){
        if(returningIron(this,b,dt))return true
        const target=this.reactor.tracked[0]
        this.burst(b.x,b.y,18,'#ffec80',57)
        this.shake=3.5
        play('hammerHit')
        this.message('光盾反弹  ·  炮口回击',.81)
        applyEnemyHit(this,target,{kind:'environment',owner:this.p,damage:5,x:b.x,y:b.y})
        return false
      }
      if (b.molten && b.y + b.vy * dt >= floor) {
        for (const direction of [-1, 1]) fragments.push({ x: b.x, y: floor - 7,
          vx: direction * 156, vy: 0, enemy: true, bossShot: true, hotWave: true, sandWave: 14, life: 2.4 })
        this.burst(b.x, floor - 4, 18, '#ff6a3f', 31)
        play('hammerHit')
        return false
      }
      if (b.enemy && b.life !== undefined) {
        b.life -= dt
        if (b.life <= 0) return false
      }
      if (b.gravity) b.vy += b.gravity * dt
      if (b.grenade || b.bubble) {
        if (b.grenade) b.life -= dt
        const target = b.bubble ? this.p : b.target
        if (target?.hp > 0 && !target.buried && !target.hidden) {
          const [x, y] = bossExposed(target) ? bossCore(target) : target.component ?? [target.x, target.y]
          const aim = Math.atan2(y - (b.bubble ? 16 : 0) - b.y, x - b.x)
          const heading = Math.atan2(b.vy, b.vx)
          const turn = Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading))
          const limit = (b.bubble ? 0.72 : 5.4) * dt
          const next = heading + clamp(turn, -limit, limit)
          const speed = b.bubble ? 138 : grenadeSpeed
          b.vx = speed * Math.cos(next)
          b.vy = speed * Math.sin(next)
        } else if (b.grenade) {
          b.vy += 420 * dt
        }
      }
      const nextX = b.x + b.vx * dt
      if (this.isReactor && stopAtReactorBarrier(this, b.x, nextX, b.y) !== nextX) return false
      if (this.gunRoute && blockByDoor(this,b.x,nextX,0) !== nextX) return false
      const startX=b.x
      b.x = nextX
      const nextY = b.y + b.vy * dt
      if (b.waveY !== undefined && (b.vy > 0 ? nextY >= b.waveY : nextY <= b.waveY)) {
        b.y = b.waveY
        b.vy = 0
      } else {
        b.y = nextY
      }
      if (this.isReactor && b.geyser && blockGeyser(this,b)) return false
      if (this.sunBoards && sunBoardsStop(this,b,dt))return false
      if (this.gunRoute && this.challenge.span && strikesSpan(this,this.challenge.span,b,dt))return false
      if (this.rail && (cargoBlock(this,b) || hitTruck(this,b) || roofStops(this,b,dt) || lockImpact(this,b,startX,dt)))return false
      if (this.room.covers.length) {
        const cover=interceptCover(this.room,b,startX,this.time)
        if (cover) {
          if(!cover.hp && cover.drop)this.items.push(crateSupply(this.room,cover,this.time))
          if(!cover.hp && cover.part)releasePart(this,cover)
          this.burst(b.x,b.y,cover.hp?4:17,'#efab53',cover.hp?6:23)
          play(b.grenade?'boom':cover.hp?'crawl':'deckSlam')
          return false
        }
      }
      if (relief && !b.sandWave) {
        const bank=groundY(this.room,b.x)
        if (bank<floor && b.y>=bank) {
          this.burst(b.x,bank,b.grenade?12:3,this.stageId==='shipwreck_dunes'?'#f0bd76':this.info.pilot==='lin'?'#a3eaff':'#e1e986',b.grenade?27:0)
          if (b.grenade) play('boom')
          return false
        }
      }
      if (b.cannon && b.y>=floor) {
        this.burst(b.x,floor,8,'#ffd080',22)
        return false
      }
      if (this.info.duo && duoShot(this,b,dt)) return false
      if (this.gunRoute && shotEffect(this,b,fragments)) return false
      if (b.grenade && (b.life <= 0 || b.y >= floor)) {
        this.burst(b.x, Math.min(b.y, floor), 13, palette.G, 34)
        play('boom')
        return false
      }
      if (b.x < this.camera - 12 || b.x > this.camera + W + 12 || b.y < (b.grenade ? -85 : 0) || b.y > floor + 3)
        return false
      if (b.enemy) {
        for (const hero of this.party) {
          if (!hero.hp || hero.hidden) continue
          if (b.sandWave) {
            if (Math.abs(hero.x - b.x) >= 18 || hero.y <= floor - b.sandWave) continue
          } else if (Math.abs(hero.x - b.x) >= 9 ||
              Math.abs(hero.y - (hero.crouch ? 8 : 16) - b.y) >= (hero.crouch ? 9 : 16)) continue
          const was = hero.hp
          const hit = this.hurt(hero, { source: b })
          if (hit && this.isReactor && b.molten && hero.pilot==='lu' && hero.protected &&
              cooldownTicks-hero.cooldown<=.22*tickRate)fragments.push(ricochet(this,b))
          if (hero.hp < was && b.chill) hero.chilledUntil = this.time + 0.95
          if (hero.hp < was && b.gust) {
            hero.x = clamp(hero.x+Math.sign(b.vx)*38,this.camera+13,this.room.x1-13)
            if (relief) hero.y = Math.min(hero.y,groundY(this.room,hero.x))
          }
          if (hit && !b.slash && !b.sandWave) return false
        }
        return true
      }
      const bubble = bubbles.find((shot) => shot.hp > 0 &&
        Math.abs(shot.x - b.x) < 9 && Math.abs(shot.y - b.y) < 9)
      if (bubble) {
        bubble.hp = Math.max(0, bubble.hp - (b.grenade ? grenadeDamage : 1))
        this.burst(b.x, b.y, 5, '#9affcf')
        return false
      }
      if(this.watch?.phase==='fight' && hitMachine(this,b))return false
      if (this.gunRoute && hitScenery(this,b)) return false
      const targets = this.lesson?.phase === 'flight' ?
        b.grenade && b.target===this.lesson.target ? [this.lesson.target] : [] : this.enemies
      const hit = (e) =>
        e.hp > 0 && !enemyEntering(e, this.time) &&
        e.origin < this.room.x1 &&
        (e.kind === 'boss' ? hitsBoss(e, b)
          : Math.abs(e.x - b.x) < e.w + 3 && Math.abs(e.y - b.y) < e.h + 2)
      // The carrier is drawn in front of the boss, including when their bounds overlap.
      const target = (this.bossInfo.supplyCarrier && targets.find((e) => e.courier && hit(e))) || targets.find(hit)
      if (!target) return true
      applyEnemyHit(this, target, { kind: 'projectile', shot: b, element: b.element })
      return false
    })
    this.shots = this.entering || this.finale?.phase === 'fire' || this.result ?
      [] : remaining.concat(fragments)
    if (this.gunRoute && this.challenge.interruptedAt === this.time)
      this.shots = this.shots.filter(b=>!b.bossShot)
    this.enemies = this.enemies.filter((e) => e.hp > 0)
  }

  collectArtifact(item) {
    const p = this.p
    if (item.taken || Math.abs(p.x - item.x) > 19 || Math.abs(p.y - 15 - item.y) > 24) return
    item.taken = true
    if (this.artifacts[item.id]) {
      this.score += 500
      this.say(p.pilot, '探索  +500', p, 1.3, true)
      play('bonus')
      return
    }
    this.artifacts[item.id] = { read: false }
    this.artifactHold = { id: item.id, elapsed: 0, flying: false }
    this.emit('artifactFound', { id: item.id })
    setTorch(false)
    play('discovery')
  }

  stepArtifact(dt, press) {
    const hold = this.artifactHold
    hold.elapsed += dt
    if (hold.flying) {
      if (hold.elapsed + 1e-8 >= 1.8) this.artifactHold = null
      return false
    }
    const skip = hold.elapsed + 1e-8 >= 0.35 && ['j', 'k', 'confirm'].some((key) => press.has(key))
    if (!skip && hold.elapsed + 1e-8 < 1.45) return true
    hold.elapsed = 1.45
    hold.flying = true
    for (const hero of this.party) hero.safe = Math.max(0.6, hero.safe)
    return true
  }

  tick(dt, keys, press) {
    if(this.watch){
      if(this.watch.awaiting)return
      dt=watchClock(this,dt)
      if(!dt)return
    }
    if (this.artifactHold && this.stepArtifact(dt, press)) return
    if (this.finale?.phase === 'await' && !press.has('u')) return
    if(this.lessonField){
      if(fieldGone(this))this.lessonField=null
      else moveField(this.lessonField,dt)
    }
    if (this.lesson?.phase === 'ready' && !press.has(this.lesson.key.toLowerCase())) return
    if (this.brawl) dt=executionClock(this,dt,press)
    if (this.brawl && this.brawl.hitstop>0) {
      this.brawl.hitstop -= dt
      for (const key of press) this.brawl.queue.add(key)
      return
    }
    if (this.brawl && this.brawl.queue.size) {
      press = new Set([...press,...this.brawl.queue])
      this.brawl.queue.clear()
    }
    this.time += dt
    if(this.rail)rollTrain(this,dt)
    this.shake = Math.max(0, this.shake - 23 * dt)
    while (this.blasts.length && this.time - this.blasts[0].at >= 0.45) this.blasts.shift()
    this.sparks = this.sparks.filter((s) => {
      s.life -= dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vy += 300 * dt
      return s.life > 0
    })
    // Keep the real cloak duration when the pressure floor sounds the alarm.
    if(this.watch?.phase==='signal')this.p.cooldown=Math.max(0,this.p.cooldown-dt*tickRate)
    if(this.watch && (!this.result || this.watch.phase==='down') && stepWatch(this,dt,keys,press))return
    if (this.result) {
      if (this.gunRoute && this.result==='win') {
        if(this.lastLight) {
          if(!this.lastLight.done)stepLastLight(this,press)
        } else if(!this.rail)this.director.stepClear(this,dt)
        else if(!this.rail.arrival.done)approachStation(this,press,dt)
      }
      this.delay -= dt
      if (this.delay <= 0 && this.result !== 'win') {
        this.onEnd(this.result)
      }
      return
    }
    if(this.rail && this.rail.board) {
      boarding(this)
      return
    }
    if (this.rail && this.rail.brake) {
      reverseBrake(this)
      return
    }
    if (this.entering) {
      this.director.stepIntro(this, press, dt)
      return
    }
    if (this.finale) {
      this.updateFinale(dt, keys, press)
      return
    }
    if (this.lesson && this.lesson.phase !== 'approach') {
      this.updateLesson(dt, keys, press)
      return
    }
    this.updateEnemyEntries()
    for (const enemy of this.enemies) {
      if (!enemy.seen && !enemy.entry && enemy.origin<this.room.x1 &&
          enemy.x>=this.camera-16 && enemy.x<this.camera+W && !enemy.courier) {
        enemy.seen=true
        this.emit('enemySeen',{enemy})
      }
    }
    if (this.brawl) {
      const before = this.brawl.kills
      stepBrawl(this,dt,keys,press)
      const level = tallyStreak(this, this.brawl.kills - before)
      const radio = this.director.transmission
      if (level && !(radio && radio.until > this.time)) announceStreak(level)
      this.autoSave(dt)
      return
    }
    if (press.has('tab')) this.switchHero()
    for (const hero of this.party) {
      if (hero.hp && hero.cooldown > 0) {
        hero.cooldown=Math.max(0,hero.cooldown-(this.watch ? dt*tickRate : 1))
        if (hero.ready) this.skillReady(hero)
      }
    }
    if (press.has('u') && this.comboReady) this.combo()
    else if (press.has('i') && this.hasSkill && this.p.ready && !this.pressureHits) this.usePersonalSkill()
    if (this.result || this.entering) return
    const active = this.p
    active.flame = null
    this.move(dt, active, keys, press)
    if (this.isReactor || this.info.duo) setTorch(Boolean(active.flame))
    if (this.result || this.rail && this.rail.brake) return
    if (this.lesson && this.p.x >= lessonTrigger) {
      this.startLesson()
      return
    }
    const teammate = this.teammate
    if (this.p === active && teammate?.hp) this.moveTeammate(dt, teammate)
    if (this.isReactor) updateReactorEncounter(this, dt)
    else if (this.info.duo) {
      stepDuoEncounter(this,dt)
      if(this.rail) {
        railStep(this)
        if(this.rail.board || this.result)return
      }
      duoSupply(this)
    }
    else stepSoloEncounter(this, dt)
    if (this.result) return
    collectWeapons(this, press)
    if (this.room.artifact && !(this.room.id==='kiln' && !this.challenge.beaten)) {
      this.collectArtifact(this.room.artifact)
      if (this.artifactHold && !this.artifactHold.flying) return
    }
    if(!this.watch)this.updateGate()
    else surveySight(this)
    this.advance()
    if (this.entering) return
    this.updatePressure()
    this.robots(dt)
    this.bullets(dt)
    if(this.watch)resolveWatch(this)
    if(this.watch?.phase!=='signal')this.autoSave(dt)
  }

  autoSave(dt) {
    this.autosave -= dt
    if (this.autosave <= 0) {
      if (this.score !== this.savedScore) this.save()
      this.autosave = 3
    }
  }

  draw(c, _entranceTime = 0, reducedMotion = false) {
    if(this.watch?.rewind)return drawWatchRewind(c,this,reducedMotion)
    c.imageSmoothingEnabled = true
    if(this.lastLight) {
      drawLastLight(c,this,reducedMotion)
      if(this.lastLight.done && this.firstGrowth)drawGrowth(c,this,reducedMotion)
      return
    }
    if(this.rail && this.rail.board)return drawBoard(c,this,reducedMotion)
    if(this.rail && this.rail.arrival && stationFilm(c,this,reducedMotion))return
    const cam = Math.round(this.displayCamera)
    const t = this.time
    c.save()
    if (this.shake > 0 && !this.artifactHold && !reducedMotion)
      c.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake))
    if(this.watch && this.watch.zoom>1 && !reducedMotion){
      const focus=this.watch.phase==='fight'?512:256
      c.translate(focus,220)
      c.scale(this.watch.zoom,this.watch.zoom)
      c.translate(-focus,-220)
    }
    if (this.brawl) {
      this.brawl.view=brawlView(this,cam,reducedMotion)
      const {x,y,zoom}=this.brawl.view
      c.scale(zoom,zoom)
      c.translate(cam-x,-y)
    }
    if (this.isReactor) drawReactorDistance(c, this, cam, t)
    else if(this.brawl && this.brawl.showdown) {
      // Allow the fight to use the edge of the deck while keeping the
      // much deeper skyline inside its painted panorama.
      const {x,zoom}=this.brawl.view
      c.save()
      c.translate((x-cam-256+256/zoom)*.72,0)
      drawSoloDistance(c,this,cam,reducedMotion)
      c.restore()
    } else drawSoloDistance(c,this,cam,reducedMotion)
    if(this.rail && this.rail.view) {
      const view=this.rail.view
      c.scale(view.zoom,view.zoom)
      c.translate(-view.x,-view.y)
    } else c.translate(-cam, 0)
    if (this.isReactor) drawReactorRoom(c, this, cam, t)
    else drawSoloRoom(c,this,cam,reducedMotion)
    if(this.watch)drawWatchRoom(c,this,reducedMotion)
    if (this.room.id==='coreChamber') furnace(c,this,reducedMotion)
    if (this.sideRoute) drawEntrance(c,this)
    if (this.info.hasPressureBarrage && this.room.kind !== 'boss') {
      if (!this.rail) {
        for (const [x, y] of relayPorts(cam, this.end)) drawRelay(c, x, y)
      } else if (this.room.cars.length && this.readyTicks > pressureTicks - tickRate) {
        const charge = 1 - (pressureTicks - this.readyTicks) / tickRate
        for (const [x, y] of relayPorts(cam, this.end)) airborneRelay(c,x,y,charge,t,reducedMotion)
      }
    }
    if (this.isReactor || this.info.duo) drawReactorEffects(c,this,cam,t,reducedMotion)
    for (let index = 1; index < this.rooms.length; index++) {
      const { x0 } = this.rooms[index]
      const x = x0 + 17
      if (this.watch?.ledges && this.watch.phase!=='open' || x < cam - 28 || x > cam + W + 4) continue
      drawReactorMarker(c, x, number(index + 1), index <= this.room.index)
    }
    if (this.room.artifact && !(this.room.id==='kiln' && !this.challenge.beaten))
      drawArtifact(c,this.room.artifact,t,this.artifacts)
    for (const { kind, x, y, taken, fromCrate } of this.items) {
      if (taken || x < cam - 22 || x > cam + W + 22) continue
      drawPickup(c, kind, x, y, palette[kind], t, reducedMotion,fromCrate)
    }
    if (this.wind) {
      const { x: start, w, speed } = this.wind
      const direction = Math.sign(speed)
      c.fillStyle = '#89e8ff12'
      c.fillRect(start, 108, w, floor - 108)
      c.strokeStyle = '#b6edff93'
      c.lineWidth = 1.5
      c.beginPath()
      for (let n = 0; n < 15; n++) {
        const x = start + ((n * 41 + (reducedMotion ? 0 : t * speed * 1.8)) % w + w) % w
        const y = 125 + (n % 4) * 31
        c.moveTo(x - 9 * direction, y)
        c.lineTo(x, y)
        c.lineTo(x - 5 * direction, y - 3)
      }
      c.stroke()
    }
    if (this.ropes.length) drawRopes(c,this,t,reducedMotion)
    if (this.brawl) drawBrawl(c,this,cam,reducedMotion)
    else for (const e of this.enemies) {
      if (e.entry && (e.entry.phase!=='entering' || e.entry.port.type==='dropship' || e.entry.port.type==='canopy')) continue
      if(e.wreckBattery || e.kind==='boss' && this.bossInfo.giant)continue
      if (this.entering && e.kind === 'boss') {
        const rise = this.director.rise(this)
        if (rise > 0 || e.suit && this.firstFormWreck) {
          c.save()
          c.beginPath()
          c.rect(cam, 0, W, floor)
          c.clip()
          if (this.bossInfo.entrance === 'swoop') c.translate((1-rise)*92,-(1-rise)*140)
          else if(this.bossInfo.entrance==='drop' && !e.vane && !e.suit)c.translate(0,-(1-rise)*227)
          else if(!e.hive && !e.vane && !e.hoist && !e.suit)c.translate(0, (1 - rise) ** 2 * 118)
          if(!this.gunRoute || !drawSceneUnit(c,e,t,this,reducedMotion))drawRobot(c,e,t,true)
          c.restore()
        }
      }
      else if (e.x > cam - 55 && e.x < cam + W + 52) {
        if (e.locked) {
          const [x, y] = enemyPort(e)
          c.strokeStyle = '#ffb85cbe'
          c.lineWidth = 1.5
          c.setLineDash([5, 6])
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + Math.cos(e.aim) * W, y + Math.sin(e.aim) * W)
          c.stroke()
          c.setLineDash([])
        }
        if(e.lane && this.stageId==='shipwreck_dunes') sandTell(c,e,t,reducedMotion)
        else if (e.lane) {
          const [start, end, height] = e.lane
          const laneFloor=this.rail && this.room.cars.length?e.base+14:floor
          const step = Math.sign(end - start)
          c.fillStyle = e.info.color + '38'
          c.fillRect(Math.min(start, end) - 15, laneFloor - height, Math.abs(start - end) + 30, height)
          c.fillStyle = '#ffdb80'
          for (let x = start; (end - x) * step > 0; x += 19 * step) {
            c.fillRect(x, laneFloor - 7, 5, 2)
            c.fillRect(x + step * 4, laneFloor - 5, 5, 2)
            c.fillRect(x, laneFloor - 3, 5, 2)
          }
        }
        if (e.mound) {
          for (let n = -10; n <= 10; n++) {
            const h = (11 - Math.abs(n)) * (1.5 + Math.sin(t * 27 + n) * 0.65)
            c.fillStyle = n % 2 ? '#ed943d' : '#ffce61'
            c.fillRect(e.mound + n * 6, floor - h, 6, h)
          }
        }
        c.save()
        if(e.barracksDepth){
          c.translate(e.x,e.y+14-12*e.barracksDepth)
          c.scale(1-.35*e.barracksDepth,1-.35*e.barracksDepth)
          c.translate(-e.x,-e.y-14)
          c.globalAlpha*=1-e.barracksDepth
        }
        if(e.nod){
          // Pivot around planted boots, not the centre of the sprite.
          c.translate(e.x,e.y+14)
          c.rotate(e.face*.066*e.nod)
          c.translate(-e.x,-e.y-14)
        }
        if (e.arrives > t && !e.role) c.globalAlpha = 0.45
        if (e.entry) enterDeck(c,this,e)
        if (!this.gunRoute || !drawSceneUnit(c,e,t,this,reducedMotion)) drawRobot(c,e,t,true)
        c.restore()
        if (e.courier) {
          const x = Math.round(e.x), y = Math.round(e.y)
          c.fillStyle = '#152334'
          c.fillRect(x - 7, y - 23, 14, 14)
          c.strokeStyle = palette[e.drop]
          c.lineWidth = 1
          c.strokeRect(x - 7, y - 23, 14, 14)
          c.fillStyle = palette[e.drop]
          c.font = 'bold 11px monospace'
          c.fillText(e.drop === 'H' ? '+' : e.drop, x - 3, y - 12)
        }
        if (e.component) {
          const [x, y] = e.component
          c.lineWidth = 1
          c.strokeStyle = '#ffe485'
          c.strokeRect(x - 11, y - 11, 22, 22)
          c.fillStyle = '#fff1b1'
          c.fillRect(x - 9, y - 15, e.combat.componentHp * 3, 2)
        }
        if (e.electrodes) {
          for (const [x, y, tx, ty] of e.electrodes) {
            for (const [px, py] of [[x, y], [tx, ty]]) {
              c.fillStyle = '#1d263a'
              c.fillRect(px - 6, py - 5, 12, 10)
              c.fillStyle = '#628ea0'
              c.fillRect(px - 5, py - 4, 10, 2)
              c.fillRect(px - 5, py + 3, 10, 1)
              c.fillStyle = '#8bf6ff'
              c.fillRect(px - 2, py - 2, 4, 4)
            }
          }
        }
        if (e.welding) {
          const [x, y, tx, ty] = e.welding
          c.strokeStyle = '#ffd28caa'
          c.lineWidth = 3
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(tx, ty)
          c.stroke()
        }
        if (e.kind==='archon') deckCannon(c,e,t,reducedMotion)
        else for (const path of e.beams ?? e.tell ?? []) {
          const firing = Boolean(e.beams)
          if(e.hoist && (e.clawSweep || e.combat.special))continue
          if(e.suit && firing && e.combat.move==='cross'){
            crossTrail(c,path,reducedMotion)
            continue
          }
          if (firing && e.electrodes) {
            const [x, y, tx] = path
            const span = tx - x
            c.fillStyle = '#65d9fa6e'
            c.fillRect(x, y - 6, span, 12)
            c.fillStyle = '#152634'
            c.fillRect(x, y - 2, span, 4)
            for (let d = 0; d < Math.abs(span); d += 5) {
              const flicker = Math.sin(d * 0.45 - (reducedMotion ? 0 : t * 21))
              c.fillStyle = flicker > 0.3 ? '#e9ffff' : '#55d9fa'
              c.fillRect(x + Math.sign(span) * d, y - 1 + Math.round(flicker * 3), 4 * Math.sign(span), 2)
            }
            continue
          }
          c.save()
          c.lineJoin='round'
          c.beginPath()
          c.moveTo(path[0], path[1])
          for (let i = 2; i < path.length; i += 2) c.lineTo(path[i], path[i + 1])
          c.strokeStyle = firing ? e.hotFloor || e.clawSweep ? '#ff5d286e' : e.info.color + 'a9' : '#ffd28cbb'
          c.lineWidth = firing ? 15 : 2
          if (!firing) c.setLineDash([6, 5])
          c.stroke()
          if (firing && (e.clawSweep || e.hotFloor)) {
            const [x, y, tx, ty] = path
            for (let n = 0; n < 13; n++) {
              const t = (n / 13 + this.time * (e.hotFloor ? 1.2 : 2.3)) % 1
              c.fillStyle = n % 3 ? '#ff984b' : '#fff6aa'
              c.fillRect(x + (tx - x) * t, y + (ty - y) * t - (3 + n % 4), 4 + n % 4, 2)
            }
          } else if (firing) {
            c.strokeStyle = '#fff6d8'
            c.lineWidth = 3
            c.stroke()
          }
          c.restore()
        }
        if (e.combat?.phase === 'counter' && e.tell) {
          const [x, y] = e.combat.mark
          const r = 12 + Math.round(e.cool * 14)
          for (const dx of [-1, 1]) {
            for (const dy of [-1, 1]) {
              c.fillStyle = '#301532'
              c.fillRect(x + dx * (r + 1), y + dy * (r + 1), -dx * 9, -dy * 4)
              c.fillRect(x + dx * (r + 1), y + dy * (r + 1), -dx * 4, -dy * 9)
              c.fillStyle = e.cool < 0.18 ? '#ff5651' : '#ffd55c'
              c.fillRect(x + dx * r, y + dy * r, -dx * 7, -dy * 2)
              c.fillRect(x + dx * r, y + dy * r, -dx * 2, -dy * 7)
            }
          }
        }
      }
    }
    if(this.room.kind==='boss' && this.info.model==='welder')drawDuoDevice(c,this,this.challenge.devices[1],reducedMotion)
    if (this.lesson || this.lessonField) drawTraining(c,this,reducedMotion)
    // Only these scripted shots are harmless. Keep them behind the signal
    // and the two heroes, whichever side the drill was on when it fell.
    if (this.signaling) drawReactorOrdnance(c,this,cam,reducedMotion)
    if (this.stageId==='shipwreck_dunes' && (this.finale || this.result==='win'))
      duneRescue(c,this,reducedMotion)
    const teammate = this.teammate
    if (teammate?.hp) {
      const cue=this.director.growthCue
      if(this.entering && cue && cue.overload && cue.before[teammate.pilot].down && t<cue.at) {
        glow(c,teammate.pilot==='lu'?'#ffc347':'#3cffff',teammate.x,teammate.y-4,13,4,.7)
      }else if(teammate.missedCar)drawRailFall(c,teammate,t,false)
      else drawHero(c,teammate,t,true,false)
    }
    if (this.p.hp && !this.brawl && !(this.watch && drawWatchHero(c,this))) {
      if(this.p.missedCar)drawRailFall(c,this.p,t,true)
      else drawHero(c, this.p, t, true)
      if (this.info.duo && !this.entering) {
        const { x, y, pilot } = this.p
        c.fillStyle = pilots[pilot].color
        c.beginPath()
        c.moveTo(x - 5, y - 43)
        c.lineTo(x + 5, y - 43)
        c.lineTo(x, y - 38)
        c.fill()
      }
    }
    if (this.gunRoute) drawTools(c,this,reducedMotion)
    if (this.info.duo) drawDuoOverlay(c,this,cam,reducedMotion)
    if (!this.signaling) drawReactorOrdnance(c, this, cam, reducedMotion)
    const comboAge = t - this.comboStartedAt
    if (comboAge < 0.76) {
      this.drawCombo(c, comboAge, reducedMotion)
    }
    c.restore()
    if (this.isReactor) drawReactorForeground(c, this, cam, t)
    else drawSoloForeground(c,this,cam,reducedMotion)
    if (!this.entering && this.result !== 'win') {
      if(this.rail && this.room.cars.length && this.p.y<95) {
        c.save()
        c.globalAlpha=.34+.66*clamp((this.p.y-39)/56,0,1)
        this.hud(c,reducedMotion)
        c.restore()
      }else this.hud(c,reducedMotion)
      if (this.brawl) drawStreak(c, this, reducedMotion)
    }
    else if (this.director.growthCue) drawGrowth(c,this,reducedMotion)
    if(this.watch)drawWatchOverlay(c,this,cam,reducedMotion)
  }

  drawCombo(c, comboAge, reducedMotion) {
    const { x, y, a, b } = this.comboOrigin
    const progress = comboAge / 0.76
    c.save()
    c.globalAlpha = (1 - progress) ** 1.4
    for (const [i, hero] of [a, b].entries()) {
      const color = pilots[hero.pilot].color
      const radius = reducedMotion ? 100 : 14 + Math.sqrt(progress) * 455 - i * progress * 62
      c.beginPath()
      c.ellipse(x, y, radius, radius * 0.66, i ? -0.14 : 0.14, 0, Math.PI * 2)
      c.strokeStyle = color
      c.lineWidth = 8 - progress * 5
      c.stroke()
      c.lineWidth = 1.5
      c.strokeStyle = '#fff9de'
      c.stroke()
      if (!reducedMotion) {
        c.lineWidth = 2.5
        c.beginPath()
        c.moveTo(hero.x, hero.y - 17)
        c.quadraticCurveTo(hero.x + (i ? -32 : 32), y - 55, x, y)
        c.strokeStyle = color
        c.stroke()
      }
    }
    c.restore()
  }

  hud(c,reducedMotion) {
    const p = this.p
    c.fillStyle = '#051020df'
    c.fillRect(8, 7, 115, 31)
    c.fillRect(370, 7, 105, 23)
    c.fillRect(184, 7, 144, 23)
    c.fillStyle = '#fff'
    c.font = 'bold 12px monospace'
    c.fillText('1P', 14, 22)
    if (this.brawl) drawBrawlHealth(c,this)
    else drawHealth(c,p.hp,p.maxHp,35,13,82)
    c.font = 'bold 8px monospace'
    c.fillStyle = '#6ce7ff'
    c.fillText('DASH', 14, 33)
    const recharge = this.brawl ? 1.2 : 1.1
    c.fillRect(37, 28, Math.floor(79 * (1 - Math.max(0, p.recharge) / recharge)), 4)
    // The left ledge is a real escape route. During giant encounters
    // keep consumables below the floor, away from a jumping player's face.
    const leavingStation=(this.room.id==='departure'||this.room.id==='escortGate') && !this.gate
    const wide=this.room.kind==='boss' && (this.bossInfo.giant || this.bossInfo.model==='angel') ||
      leavingStation || this.rail && this.room.cars.length>0
    let y=wide?258:40
    if(wide)c.save()
    if (this.hasSkill) {
      const pilot = pilots[p.pilot]
      c.fillStyle = '#051020df'
      c.fillRect(8, y, 115, 22)
      c.font = 'bold 10px "Microsoft YaHei",sans-serif'
      c.fillStyle = pilot.color
      c.fillText('I  ' + (this.info.duo ? pilot.name + ' ' : '') + pilot.skill, 14, y + 11)
      c.textAlign = 'right'
      const remainingTicks = p.cooldown - cooldownTicks + p.skillTicks
      const status = this.pressureHits ? '用 U' : p.protected
        ? (Math.ceil(remainingTicks / (tickRate / 10)) / 10).toFixed(1) + 's'
        : p.cooldown
          ? '冷却 ' + Math.ceil(p.cooldown / tickRate) + 's'
          : p.ready
            ? '就绪'
            : p.charge + ' / ' + hitGoal
      c.fillText(status, 116, y + 11)
      c.textAlign = 'start'
      for (let n = 0; n < hitGoal; n++) {
        c.fillStyle = n < p.charge ? pilot.color : '#44516a'
        c.fillRect(14 + n * 10.5, y + 15, 9, 4)
      }
      if(wide)c.translate(124,3)
      else y += 24
    }
    // During the scripted run-in shots cannot be fired. Leave the ridge
    // below the skill meter clear for the rider approaching from the left.
    const signaling=this.signaling
    if (this.hasGrenades && !signaling) {
      c.fillStyle = '#051020df'
      c.fillRect(8, y, 115, 16)
      c.fillStyle = this.grenades ? palette.G : '#ff8b74'
      c.font = 'bold 10px "Microsoft YaHei",sans-serif'
      c.fillText('H  追踪榴弹　' + this.grenades + ' / ' + grenadeCapacity, 14, y + 12)
      if(!wide)y += 18
    }
    if (p.power && !signaling) {
      if(wide)c.translate(248,0)
      c.fillStyle = '#051020df'
      c.fillRect(8, y, 53, 16)
      c.fillStyle = palette[p.power]
      c.font = 'bold 11px monospace'
      c.fillText(p.power + '  ' + Math.ceil(p.timer) + 's', 14, y + 12)
      if(wide)c.translate(-248,0)
      else y += 18
    }
    if(wide)c.translate(124,-3)
    if (this.isReactor && this.room.index >= 2) drawWeaponBadge(c, p, y, this.time)
    else if (this.gunRoute && p.captured && !signaling) drawToolBadge(c,this,y)
    if(wide)c.restore()
    if (this.brawl) drawBrawlHud(c,this,reducedMotion)
    c.font = 'bold 12px monospace'
    c.fillStyle = '#ffbf31'
    c.fillText('SCORE', 376, 23)
    c.fillStyle = '#fff'
    c.fillText(points(this.score), 425, 23)
    const teammate = this.teammate
    if (teammate) {
      const partner = pilots[teammate.pilot]
      c.fillStyle = '#051020df'
      c.fillRect(370, 32, 105, 30)
      c.fillStyle = teammate.hp ? partner.color : '#9aa7b9'
      c.font = 'bold 10px "Microsoft YaHei",sans-serif'
      c.fillText(partner.name + (this.comboAssault ? ' · 强攻' : teammate.hp ? ' · 队友' : ' · 倒地'), 376, 44)
      if (teammate.hp) {
        if (teammate.power) {
          c.textAlign = 'right'
          c.fillStyle = palette[teammate.power]
          c.fillText(teammate.power + ' ' + Math.ceil(teammate.timer) + 's', 469, 44)
          c.textAlign = 'start'
        }
        const step = teammate.maxHp > 5 ? 4.5 : 7
        for (let i = 0; i < teammate.maxHp; i++) {
          c.fillStyle = i < teammate.hp ? '#ff575b' : '#44516a'
          c.fillRect(376 + i * step, 51, step - 1, 5)
        }
        c.textAlign = 'right'
        c.fillStyle = partner.color
        c.fillText(
          teammate.cooldown
            ? teammate.protected ? '免伤 ' + Math.ceil((teammate.cooldown - cooldownTicks + teammate.skillTicks) / tickRate) + 's'
              : '冷却 ' + Math.ceil(teammate.cooldown / tickRate) + 's'
            : teammate.ready
              ? '就绪'
              : teammate.charge + ' / ' + hitGoal,
          469,
          56
        )
        c.textAlign = 'start'
        if (teammate.captured) {
          c.save()
          if(this.rail && this.room.cars.length)c.translate(-362,-23)
          drawPartnerGear(c,teammate)
          c.restore()
        }
      }
      c.fillStyle = this.comboReady ? '#143d42' : '#051020df'
      c.fillRect(184, 33, 144, 15)
      c.fillStyle = this.comboReady ? '#a8fff1' : '#9aa7b9'
      c.textAlign = 'center'
      const teamStatus = signaling && this.finale.phase==='fire' ? '引航灯信号' : this.comboReady
        ? this.pressureHits ? 'U 双灯回响　·　清弹' : 'U 双灯回响'
        : !teammate.hp
          ? '单人接管'
          : this.comboAssault
            ? '双灯回响　·　双人强攻'
            : 'TAB 切换'
      c.fillText(teamStatus, 256, 44)
    }
    c.textAlign = 'center'
    c.font = 'bold 11px "Microsoft YaHei",sans-serif'
    const boss = this.enemies.find((e) => e.kind === 'boss')
    const fight = boss && this.room.kind === 'boss'
    const bars = fight ? remainingBars(boss) : 0
    if (fight) {
      const form = this.info.secondForm ? (this.bossForm === 2 ? ' Ⅱ' : ' Ⅰ') : ''
      c.fillText('BOSS   ' + this.info.boss + form + (boss.info.bossBars ? '  ×' + bars : ''), 256, 21)
      const hpInBar = boss.hp - (bars - 1) * boss.info.hp
      c.fillStyle = bars > 1 ? bossBarColors[bars - 2] : '#263148'
      c.fillRect(184, 27, 144, 3)
      c.fillStyle = bossBarColors[bars - 1]
      c.fillRect(184, 27, Math.floor(144 * (hpInBar / boss.info.hp)), 3)
      if (boss.info.model === 'guard') {
        const open = bossExposed(boss)
        c.fillStyle = '#061124dc'
        c.fillRect(217, 33, 78, 15)
        c.fillStyle = open ? '#ffdf6b' : '#86edff'
        c.font = 'bold 10px "Microsoft YaHei",sans-serif'
        c.fillText(open ? '撤盾 · 反击' : '举盾 · 免伤', 256, 44)
      }
    } else {
      c.fillText(number(this.stage) + '   ' + this.info.name, 256, 21)
      c.fillStyle = '#ffbc39'
      c.fillRect(184, 27, Math.floor(144 * Math.min(1, p.x / this.end)), 3)
      const gate = this.gate
      if (gate?.alive && gate.waves.length && (!this.watch || this.watch.phase==='fight' && !this.watch.battle.intro && !this.watch.battle.exitAt)) {
        c.fillStyle = '#051020df'
        const waveY = this.solo ? 34 : 51
        c.fillRect(184, waveY, 144, 15)
        c.fillStyle = '#ffd895'
        const left = gate.alive.size+(this.watch?this.watch.pending.length:0)
        const status = left ? '第 ' + gate.next + ' 波  ·  剩 ' + left + ' 名敌人' :
          this.watch && gate.next===gate.waves.length ? '炮组全灭  ·  等待开闸' : '下一波增援即将到达'
        c.fillText(status, 256, waveY + 11)
      }
    }
    if (this.rail && this.rail.assembled && this.time-this.rail.assembled<1.89) drawPartAssembly(c,this.image.extras)
    else if (this.time < this.until && !this.result && !this.finale && !this.artifactHold) {
      const row=this.rail && fight?87:wide&&!this.info.duo?33:this.info.duo && this.gate?.waves.length && this.gate.alive ? 68 : 52
      c.font = (wide?'bold 11px':'bold 14px')+' "Microsoft YaHei",sans-serif'
      const w = Math.ceil(c.measureText(this.notice).width / 2) + 16
      c.fillStyle = '#031224d9'
      c.fillRect(256 - w, row, w * 2, wide?20:29)
      c.fillStyle = '#ffcd44'
      c.fillText(this.notice, 256, row+(wide?14:20))
    }
    c.textAlign = 'start'
  }
}
