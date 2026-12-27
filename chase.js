import { flyFalcon, barrelReach, hitFalcon, mountFalcon, sweepDepth, crossesDeck } from './chase-flight.js'
import { stepFeet, footCycle } from './stride.js'
import { gunships, road, reliefGaps, roadSight, ammoLifts, beltCapacity, beltRounds, crewHp, escortHp, gunshipHp,
  threats, carriers, supplies, chaseLength, chasePoints, chaseAwards } from './chase-course.js'

export const stepRate = 120
const frontAxle = 57.4
const rearAxle = 61
const axleGap = frontAxle+rearAxle
export const wheelX = 128+frontAxle
// Props approach in the gap between the two convoys. The front axle enters
// the near plane at full road speed. The ramp needs its entire run-up, so
// vehicles in its lane pull ahead until the rear wheels pass the crest.
export const roadScale = 9.6
export const rampWidth = 151
export const rampHeight = 36
export function roadOffset(metres,ramp=false) {
  const near=ramp?16:3
  const d=Math.max(0,metres-near)
  return roadScale*(Math.min(metres,near)+d/(1+d/(ramp?8.5:5)))+(ramp?0:.29*d)
}
export const deckX = 95
export const gunBaseX = deckX+14
export const deckHeight = 60
export const luHearts=10, plateStrength=6
export const shieldTicks=8*stepRate, shieldRecharge=20*stepRate
export const repairTicks=9*stepRate
const guardInterval=3.85*stepRate
const gunshipDamage=24
// Side elevation: the shield stands just forward of the entire gun station.
export const plateX=180, plateHeight=21, crouchHeight=20
export const vestHeight = 78
export const barrelLength = mounted=>mounted?26:12
export const carrierWidth = 176
export const guardFloor = deck=>deck ? deckHeight : 28
export const guardBarrel = e=>!e.deckAim ? 13 : e.lean ? 25 : 22.5
export const columnX = [319,371,423]
export const crateX = 63
export const laneY = lane => 176 + lane * 37
export const bounded = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const smooth = t => t*t*(3-2*t)
export const forward = [1,0]
export const upLeft = [-Math.SQRT1_2,-Math.SQRT1_2]
export const upward = [0,-1]
export const headings = [forward,upLeft,upward]
const takeoffLift = rampHeight*(1-frontAxle/rampWidth)
const turnSteps = 34
const flySteps = 119
const step = 1 / stepRate
const isObstacle = t => t.kind !== 'ramp' && !supplies.has(t.kind)
const stepToward = (x, goal, speed) => x + bounded(goal - x,-speed*step,speed*step)
const zones = [ // rear skirt, side door, nose
  [-22,-22],[33,-23],[75,-22]
]
export const zoneCenter = i => zones[i]

// All action and scoring run at the same fixed rate as the campaign. Cosmetic
// mishaps never change lane targets, projectiles, timers or random sequences.
export class Chase {
  constructor({ sound, unlock, record, mistakes = true }) {
    this.sound = sound
    this.unlock = unlock
    this.record = record
    this.mistakes = mistakes
    this.frame = this.m = this.nextRoad = this.nextThreat = this.nextLift = 0
    this.route=road.map(item=>({...item}))
    this.reveal=this.nextGap=0
    this.driver = true
    this.blocked = new Set()
    this.switches = this.switchFrame = 0
    this.lane = this.targetLane = this.fromLane = 1
    this.convoy=carriers.map(c=>({...c, remaining:c.crew.length, released:0, decks:[null,null], unit:null,
      x:columnX[c.lane], y:laneY(c.lane), skid:0, gone:false}))
    this.rivalX=475
    this.rivalY=laneY(0)
    this.rush=this.braking=this.passGain=0
    this.velocity=98
    this.climb=0
    this.airView=0
    this.turn = this.queuedLane = this.flight = this.landing = 0
    this.engine = this.armor = 100
    this.fuel = 75
    this.hits = [0,0,0]
    this.patches = this.shock = this.safeUntil = 0
    this.vest = false
    this.cargo = []
    this.repairs = this.foam = this.defense = 0
    this.barrelAngle = 0
    this.mounted = false
    this.claimedGun = false
    this.ammo = beltCapacity
    this.hp=luHearts
    this.safeDeck=0
    this.shield=0
    this.shieldWait=0
    this.deflectAt=-1
    this.skillCutIn=null
    this.ducking=false
    this.plateHp=plateStrength
    this.plateRepair=0
    this.plateHit=-1000
    this.plateNotice=false
    this.nextDeckAim=0
    this.guardCall=-guardInterval
    this.guardDecks=0
    this.luX = deckX
    this.angle = this.jump = this.crates = this.reload = this.nextFire = 0
    this.walking = this.lastLift = 0
    this.atCrate=false
    this.lastFired = -1000
    this.lastHit = -1000
    this.shots = []
    this.hostile = []
    this.enemies = []
    this.effects = []
    this.totals = { lin:0, lu:0 }
    this.events = []
    this.earned = new Set()
    this.hitAngles = this.dodges = this.reloadStage = 0
    this.collected = new Set()
    this.evasion = new Map()
    this.emptyBurst = 0
    this.lines = []
    this.spoken = new Set()
    this.lastChat = this.lastMistake = -3000
    this.jokes = this.slips = 0
  }
  get time() { return this.frame * step }
  get speed() { return this.velocity }
  accelerate() {
    const powered=this.fuel>0 && this.engine>0
    const stretch=this.m<1960?0:this.m<3200?-5:this.m<4520?-8:this.m<5780?7:this.m<6760?-4:3
    const pace=26+stretch+3.2*Math.sin(this.m/88)
    const boost=24*Math.min(1,this.rush/87)
    const cruising=powered ? 160+pace*this.engine/100+boost : 160
    const target=cruising-this.braking*.43
    this.velocity=stepToward(this.velocity,target,this.braking>43?168:this.time<2.1?47:41)
    if (this.rush) this.rush--
    if (this.braking) this.braking--
    if (this.passGain>0) this.passGain=Math.max(0,this.passGain-.17)
  }
  get pilot() { return this.driver ? 'lin' : 'lu' }
  get score() { return this.totals.lin + this.totals.lu }
  get ground() { return laneY(this.fromLane + (this.targetLane-this.fromLane)*smooth(1-this.turn/turnSteps)) }
  get airTime() { return 1-this.flight/flySteps }
  get lift() {
    if (this.flight) return (1-this.airTime)*(takeoffLift+188*this.airTime)
    const rear=Math.max(0,this.climb-axleGap*rampHeight/rampWidth)
    return (this.climb*rearAxle+rear*frontAxle)/axleGap
  }
  get pitch() {
    if (this.flight) return -.232*(1-this.airTime)+.093*Math.sin(this.airTime*Math.PI)
    if (this.climb) return -Math.atan(Math.min(rampHeight/rampWidth,this.climb/axleGap))
    if (this.turn) return .031*Math.sin(this.turn/turnSteps*Math.PI)*(this.targetLane-this.fromLane)
    return this.landing ? .044*Math.sin(this.landing/28*Math.PI):0
  }
  get base() { return this.ground - this.lift }
  get luJump() { return 76 * (this.jump/62) * (1-this.jump/62) }
  get atMount() { return Math.abs(this.luX-deckX)<=15 && !this.jump && !this.reload }
  get ammoReady() { return this.crates>0 && this.ammo<beltCapacity }
  get behindPlate() { return this.luX<plateX && !this.jump }
  get sheltered() { return this.ducking && this.behindPlate && this.plateHp>0 }
  get danger() {
    // These are already airborne. A sweep has no advance lock or reticle.
    if(this.hostile.some(b=>b.sweep && !b.front && !b.dead && crossesDeck(b,this.ground) && b.y<this.base-deckHeight &&
      b.x<this.luX+9 && !b.round.deckSpent))return 'air'
    const shot=this.hostile.find(b=>(b.vest || b.threat && b.x>=this.luX) && !b.cover && !b.dead)
    if (shot) return shot.front?'front':'air'
    const threat=this.enemies.find(e=>e.warning && e.deckAim && !e.cover)
    return threat ? (threat.angle===0?'front':'air') : null
  }
  get disabled() { return this.convoy.filter(c=>c.skid).length }
  get done() { return this.m>=chaseLength && this.convoy.every(c=>c.gone) }
  get socketX() { return this.luX-128+(this.mounted?[10,-6,1]:[4,-3,0])[this.angle] }
  get socketY() { return -this.luJump-(this.mounted?[83,87,90]:[81,81,84])[this.angle] }
  get gunX() { return 128+this.socketX*Math.cos(this.pitch)-this.socketY*Math.sin(this.pitch) }
  get gunY() { return this.base+this.socketX*Math.sin(this.pitch)+this.socketY*Math.cos(this.pitch) }
  get line() { return this.lines[0] }
  get falcon() { return this.enemies.find(e=>e.kind==='blackFalcon') }

  effect(kind,x,y,life,detail={}) {
    this.effects.push({kind,x,y,life,age:0,...detail})
  }
  award(index) {
    const id=chaseAwards[index]
    if (!this.earned.has(id)) {
      this.earned.add(id)
      this.unlock(id)
    }
  }
  credit(id,by,x,y) {
    const amount=chasePoints(id,by)
    if (!amount) return
    this.events.push({id,by})
    this.totals[by]+=amount
    if (by==='lu') this.effect('points',x,y,.82,{amount,by})
    const last=this.lastScore
    if (last && by!==last.by && this.frame-last.frame<=720 && this.switches>last.switches) this.award(5)
    this.lastScore={by,frame:this.frame,switches:this.switches}
  }
  say(id,priority,...parts) {
    if (this.spoken.has(id) || this.line && this.line.priority>=priority) return
    if (priority<2) {
      if (this.frame-this.lastChat<1440 || this.m>=9120 || priority===1 && this.jokes>=3) return
      this.lastChat=this.frame
      if (priority===1) this.jokes++
    }
    this.spoken.add(id)
    this.lines=parts.map(([pilot,text,seconds=1.85])=>({pilot,text,priority,left:Math.round(seconds*stepRate)}))
  }
  mistake(who) {
    if (!this.mistakes || this.slips>=3 || this.frame-this.lastMistake<2400 || this.time<12 ||
        this.fuel<20 || this.engine<25 || this.armor<25 || this.frame-this.switchFrame<120 ||
        this.m>8020 || this.m>=6740 && this.m<7240 || this.enemies.filter(e=>e.warning).length>1) return
    // Stable event sample. No calls to a shared random generator.
    const sample = Math.abs(Math.sin((this.frame+who.length)*78.233)*43758.5453) % 1
    if (sample>=.08) return
    this.slips++
    this.lastMistake=this.frame
    this.slip=who
    if (who==='lin') this.say('scrape',1,['lu','你管这叫抄近道？'],['qin','少说两句，扶稳了。'])
    if (who==='lu') this.say('cloud',1,['lin','那朵云得罪你了？'],['qin','不错。云散了。'])
    if (who==='qin') this.say('tool',1,['lin','师父，东西掉了！'],['lu','还好，掉的不是师父。'])
  }
  switchPilot(keys) {
    this.driver=!this.driver
    this.switches++
    this.switchFrame=this.frame
    this.queuedLane=0
    this.ducking=false
    this.blocked=new Set([...keys].filter(k=>'adws'.includes(k)))
    if (this.driver) {
      // A shot already fired keeps its source. The AI never empties the deck gun.
      this.mounted=false
      this.atCrate=false
      const near=this.route[this.nextRoad]
      if (near && isObstacle(near) && near.m-this.m<18 && !this.turn) this.autoSteer()
    } else {
      for (const e of this.enemies) if (e.warning>0 && e.warning<=60 || e.volley) e.cover=true
      for (const bullet of this.hostile) if (bullet.left<=48) bullet.cover=true
    }
    this.sound('latch')
  }
  steer(direction,manual) {
    if (!direction || this.flight || this.climb>0) return
    if (this.turn) {
      if (manual) this.queuedLane=direction
      return
    }
    const target=bounded(this.lane+direction,0,2)
    if (target===this.lane) return
    if (manual) {
      for (let i=this.nextRoad;i<this.route.length && this.route[i].m<=this.m+110;i++) {
        const t=this.route[i]
        if (isObstacle(t) && t.lane===this.lane) this.evasion.set(t.m,true)
      }
    } else this.mistake('lin')
    this.fromLane=this.lane
    this.targetLane=target
    this.turn=turnSteps
  }
  steerConvoy() {
    const gain=this.passGain+this.rush*.17+this.lift*.45
    const gap=bounded((100-this.engine)*.26+this.braking*.45-gain*.32,-12,40)
    const ramp=this.route.find(item=>item.kind==='ramp' && item.m>=this.m-24)
    const distance=ramp ? ramp.m-this.m : 192
    const lead=smooth(bounded((192-distance)/62,0,1))*smooth(bounded((distance+24)/44,0,1))
    for (const c of this.convoy) {
      if (c.gone) continue
      if (c.skid) {
        // Cross the shoulder line before falling back past the recovery truck.
        c.skid++
        const leave=smooth(Math.min(1,c.skid/(47+16*c.lane)))
        c.x-=Math.min(5.6,Math.max(0,c.skid-23)*.048)*leave
        c.y=laneY(c.lane)+(153-laneY(c.lane))*leave
        c.gone=c.x< -carrierWidth
        continue
      }
      const ripple=6*Math.sin(this.m/74+c.lane*2.3)+4*Math.cos(this.m/43)
      let x=columnX[c.lane]+ripple+gap*.48
      // Pull the entire echelon ahead before a ramp. Its three boarding
      // steps must remain staggered, including during the return to formation.
      if (lead) x+=(397+47*c.lane-x)*lead
      // Open the same gap for the far lane's low obstacles. The road
      // remains behind a nearer vehicle, including during a ramp jump.
      const stretch=this.route[this.nextRoad]
      if(stretch && stretch.lane<2 && stretch.kind!=='ramp'){
        const room=smooth(bounded((190-(stretch.m-this.m))/63,0,1))
        const gapX=(stretch.lane===0?403:361)+c.lane*46
        x+=Math.max(0,gapX-x)*room
      }
      const last=c.x
      c.x=stepToward(c.x,x,196)
      c.vx=(c.x-last)*stepRate
    }
    // The jeep runs ahead in the far lane. It moves to the centre as
    // soon as the escorts are disabled, lining up the tyre shot.
    const protectedX=Math.max(459+gap*.25,this.convoy[0].x+134)
    this.rivalY=stepToward(this.rivalY,laneY(this.disabled<3?0:1),66)
    const exit=smooth(bounded((this.m-9370)/230,0,1))
    const soloX=370+22*Math.sin(this.m/92)-gain*.46
    const next=this.disabled<3?protectedX:soloX+(369-soloX)*exit
    this.rivalX=stepToward(this.rivalX,next,205)
  }
  // Decide once before the item enters view. Use the existing opportunity's
  // ID even when we bring it forward; a rescue cannot mint a second score.
  urgentPart() {
    // Budget one more burst while a gunship can fire. The player still
    // needs to reach the plate before the next pass.
    const plane=this.falcon
    const armorTarget=60+(plane && plane.hp>0 ? gunshipDamage : 0)
    const fuel=this.fuel-33,plate=this.armor-armorTarget,engine=this.engine-52
    if (this.fuel<11) return 'fuel'
    if (this.engine<16) return 'engine'
    if (Math.min(fuel,plate,engine)>=0) return ''
    if (fuel<=plate && fuel<=engine) return 'fuel'
    return plate<=engine?'plate':'engine'
  }
  revealRoad() {
    const route=this.route
    // The long gaps have an earlier clear stretch reserved for the same
    // supply. Never move a ramp, obstacle or anything already on screen.
    const gap=reliefGaps[this.nextGap]
    if (gap && this.m+roadSight>=gap[0]) {
      this.nextGap++
      if (this.urgentPart()) {
        const [pack]=route.splice(route.findIndex(t=>t.m===gap[1]),1)
        pack.m=gap[0]
        route.splice(route.findIndex(t=>t.m>pack.m),0,pack)
      }
    }
    while (this.reveal<route.length && route[this.reveal].m<=this.m+roadSight) {
      const t=route[this.reveal++]
      if (!supplies.has(t.kind)) continue
      const part=this.urgentPart()
      if (!part) continue
      t.kind=part
      t.urgent=true
      if (Math.abs(t.lane-this.targetLane)>1) t.lane=1
    }
  }
  autoSteer() {
    if (this.turn || this.flight) return
    const t=this.route[this.nextRoad]
    if (!t || t.m-this.m>65) return
    const other=this.route[this.nextRoad+1]
    let goal=this.lane
    if (isObstacle(t)) {
      const blocked=[t.lane]
      if (other && other.m===t.m && isObstacle(other)) blocked.push(other.lane)
      if (blocked.includes(goal)) goal=[1,0,2].find(i=>!blocked.includes(i))
    } else if (t.kind==='plate' && this.armor===100 && other && other.m===t.m) {
      goal=other.lane
    } else if (t.kind==='ramp' || t.kind==='engine' && this.engine<100 ||
        t.kind==='fuel' && this.fuel<85 || t.kind==='plate' && this.armor<100) goal=t.lane
    this.steer(Math.sign(goal-this.lane),false)
  }
  drive(press) {
    if (this.driver) {
      if (!this.turn && this.queuedLane) {
        this.steer(this.queuedLane,true)
        this.queuedLane=0
      }
      this.steer(Number(press.has('s'))-Number(press.has('w')),true)
    } else this.autoSteer()
    if (this.turn && --this.turn<=turnSteps/2) this.lane=this.targetLane
    if (this.landing) this.landing--
    if (this.flight && !--this.flight) {
      this.landing=28
      this.rush=196
      this.passGain=36
      this.sound('stomp')
      this.sound('engineStart')
      if (this.pilotAtRamp==='lin') this.award(2)
      this.foam=35
    }
    this.fuel=Math.max(0,this.fuel-step)
    if (this.fuel<20) this.say('lowFuel',3,['qin','油不多了，看黄罐！'])
    this.accelerate()
    this.m=Math.min(chaseLength,this.m+this.speed*step/3.6)
    this.revealRoad()
    this.climb=0
    for (let i=this.nextRoad;i<this.route.length && this.route[i].m-this.m<16;i++) {
      const ramp=this.route[i]
      if (ramp.kind==='ramp' && ramp.lane===this.lane && !this.flight)
        this.climb=rampHeight*bounded(1-(ramp.m-this.m)*roadScale/rampWidth,0,1)
    }
    while (this.nextRoad<this.route.length && this.route[this.nextRoad].m<=this.m) {
      const row=this.route[this.nextRoad].m
      let hit=false
      do {
        const t=this.route[this.nextRoad++]
        if (this.lane!==t.lane || this.flight) {
          if (t.kind==='fuel') this.say('missFuel',1,['qin','那桶油跟咱们挥手呢。'],['lu','我也跟它道别了。'])
          continue
        }
        if (supplies.has(t.kind)) this.collect(t)
        else if (t.kind==='ramp') {
          this.flight=flySteps
          this.climb=this.queuedLane=0
          this.pilotAtRamp=this.driver?'lin':'ai'
          this.sound(t.m===7288?'horn':'rush')
        } else {
          hit=true
          this.engine=Math.max(0,this.engine-18)
          this.rush=this.passGain=0
          this.braking=94
          this.impact(wheelX,this.base-12)
          this.say('bump',1,['lu','你管这叫抄近道？'],['qin','少说两句，扶稳了。'])
        }
      } while (this.nextRoad<this.route.length && this.route[this.nextRoad].m===row)
      if (!hit && this.driver && !this.flight && this.evasion.has(row) && ++this.dodges===2) this.award(0)
      this.evasion.delete(row)
    }
  }

  collect(t) {
    const {kind}=t
    const zone=this.hits.indexOf(Math.max(...this.hits))
    const field=kind==='plate'?'armor':kind
    const before=this[field]
    this[field]=Math.min(100,before+35)
    const amount=Math.round(this[field]-before)
    if (kind==='plate' && amount) {
      let fixed=amount
      while (fixed>0) {
        const pos=this.hits.indexOf(Math.max(...this.hits))
        const repair=Math.min(this.hits[pos],fixed)
        if (!repair) break
        this.hits[pos]-=repair
        fixed-=repair
        this.patches|=1<<pos
      }
    }
    this.cargo.push({kind,zone,age:0,amount,started:false})
    this.passGain=Math.min(45,this.passGain+22)
    this.effect('load',wheelX,this.ground-15,.34,{item:kind})
    if (this.driver) {
      this.credit(t.id,'lin',wheelX+24,this.ground-27)
      this.collected.add(kind)
      if (this.collected.has('engine') && this.collected.has('fuel')) this.award(1)
    }
    this.sound('bonus')
  }

  repair() {
    const part=this.cargo[0]
    if (!part || this.flight || this.turn) return
    if (!part.started) {
      part.started=true
      this.mistake('qin')
      if (part.kind==='plate' && part.zone===1 && part.amount) this.say('door',0,
        ['lin','师父，我这边漏风！'],['qin','现在呢？'],['lin','就剩陆骁那边吵了。'])
    }
    part.age++
    if (part.age===105 || part.age===155) this.sound(part.kind==='plate'?'rivet':'repair')
    if (part.age===192) {
      if (part.kind==='engine' && part.amount) this.say('fixed',0,['qin','老伙计，醒醒。'],['lin','醒了。您坐好！'])
      this.repairs++
      this.cargo.shift()
    }
  }
  impact(x,y) {
    this.shock=26
    this.sound('hammerHit')
    this.effect('spark',x,y,.36)
  }
  stepDefense(press) {
    if (this.safeDeck) this.safeDeck--
    if (this.shield) {
      if (!--this.shield) this.shieldWait=shieldRecharge
    } else if (this.shieldWait) this.shieldWait--
    if (!this.driver && press.has('i') && !this.shield && !this.shieldWait) {
      this.shield=shieldTicks
      this.skillCutIn={pilot:'lu',at:this.time}
      this.effect('spark',this.luX,this.base-vestHeight-this.luJump,.32)
      this.sound('shield')
    }
    if (this.plateRepair) {
      const left=--this.plateRepair
      if (left && left%stepRate===0 && left<=stepRate*3) this.sound('rivet')
      if (!left) {
        this.plateHp=plateStrength
        this.plateNotice=true
        this.sound('repair')
        this.effect('gain',plateX,this.base-94,.9,{text:'挡板已修复'})
      }
    }
    if (this.plateNotice && !this.line) {
      this.lines.push({pilot:'qin',text:'前挡板修好了！低弹交给它。',priority:2,left:2*stepRate})
      this.plateNotice=false
    }
  }
  hitDeck(b) {
    // A volley can hit the roof and the body independently. Several rounds
    // from the same helicopter burst must not remove several hearts.
    if (b.round.deckSpent) return
    b.round.deckSpent=true
    if (this.driver || this.shield) {
      this.effect('spark',b.x,b.y,.14)
      if (this.shield) {
        if (this.time-this.deflectAt>.09) this.deflectAt=this.time
        this.sound('armorPing')
      }
      return
    }
    if (this.safeDeck || !this.hp) return
    this.hp--
    this.vest=true
    this.lastHit=this.frame
    this.safeDeck=2*stepRate
    this.sound(this.hp?'armorPing':'hammerHit')
    this.effect('spark',b.x,b.y,.22)
    if (this.hp<=3 && this.hp) this.say('wound',3,['qin','陆骁，开盾！蹲到挡板后！'])
  }
  hitPlate(x,y) {
    this.plateHit=this.frame
    this.plateHp--
    this.sound('armorPing')
    this.effect('spark',x,y,.18)
    if (!this.plateHp) {
      this.plateRepair=repairTicks
      this.effect('loss',plateX,this.base-94,.92,{text:'挡板破损'})
      this.sound('shortCircuit')
      this.plateNotice=false
    }
  }
  interceptPlate(b) {
    // The front plate gets first contact, independently of the personal shield,
    // posture and body/vehicle damage cooldowns. Test the whole swept segment.
    if (!this.behindPlate || !this.plateHp || !b.front) return false
    const cos=Math.cos(this.pitch),sin=Math.sin(this.pitch)
    const dx=b.x-128,dy=b.y-this.base
    const ahead=dx*cos+dy*sin-(plateX+3-128)
    const stepX=b.dx*cos+b.dy*sin
    if (ahead>0 || ahead<=stepX) return false
    const back=ahead/stepX
    const x=dx-b.dx*back,y=dy-b.dy*back
    const height=x*sin-y*cos-deckHeight
    // Keep exact edge hits after rotating back out of the pitched frame.
    if (height< -1e-6 || height>plateHeight+1e-6) return false
    this.hitPlate(x+128,y+this.base)
    return true
  }
  strike(b) {
    const {round,zone}=b
    if (b.cover) {
      this.defense=28
      this.sound('shield')
      return
    }
    if (b.vest) {
      if (b.sweep || b.guard || (Math.abs(b.x-this.luX)<12 && Math.abs(b.y-(this.base-vestHeight-this.luJump))<12))
        this.hitDeck(b)
      return
    }
    if (Math.abs(this.base-b.ground)>18) return
    this.effect('spark',b.x,b.y,.2)
    if (round.spent) return
    round.spent=true
    if (this.frame<this.safeUntil) return
    this.safeUntil=this.frame+180
    if (this.armor>0) {
      const loss=Math.min(b.force,this.armor)
      this.armor-=loss
      const before=this.hits[zone]
      this.hits[zone]+=loss
      if (before<40 && this.hits[zone]>=40 || this.armor<=25)
        this.effect('debris',b.x,b.y,.64)
      this.impact(b.x,b.y)
    } else {
      const loss=Math.min(this.engine,6)
      this.engine-=loss
      this.impact(b.x,b.y)
    }
  }
  controls(keys,press) {
    if (this.reload) this.reload--
    if (this.jump) this.jump--
    this.ducking=false
    if (this.driver) {
      this.luX=stepToward(this.luX,deckX,92)
      this.ducking=!this.jump && !this.reload && this.hostile.some(b=>b.threat && b.x>=this.luX-8 && b.x<233)
      return
    }
    if (press.has('e') && this.atMount) {
      if (this.mounted) this.mounted=false
      else if (this.ammo>0) {
        this.luX=deckX
        this.mounted=true
        if (!this.claimedGun) {
          this.claimedGun=true
          this.record('picked','deckGun')
        }
      } else this.say('dry',2,['qin',this.crates?'后平台，捡弹箱！':'弹箱还没送上来，先用冲锋枪！'])
      this.sound('latch')
    }
    // A mounted gunner can duck without losing his place at the handles.
    // Away from the panel S is only a low stance, not a damage exemption.
    if (keys.has('s') && !this.jump && !this.reload && (this.mounted || !keys.has('a') && !keys.has('d'))) {
      this.ducking=true
      return
    }
    if (this.mounted) {
      this.atCrate=false
      return
    }
    if (press.has('k') && !this.jump) {
      this.jump=62
      this.sound('jump')
    }
    const aiming=keys.has('w')
    const dir=aiming ? 0 : Number(keys.has('d'))-Number(keys.has('a'))
    this.luX=bounded(this.luX+dir*90*step,crateX-5,plateX-11)
    if (this.luX>crateX+6) this.atCrate=false
    if (this.ammoReady && !this.atCrate && this.luX<=crateX+6 && !this.jump && !this.reload) {
      this.atCrate=true
      this.crates--
      this.reload=32
      const extra=Math.min(beltRounds,beltCapacity-this.ammo)
      this.ammo+=extra
      if (this.reloadStage===1) this.reloadStage=2
      this.sound('latch')
    }
  }
  // Choose a visible target in the selected firing sector. In-flight damage
  // matters when the player hands off the gun before a final round connects.
  targetFor(ai,angle) {
    let best=null,rank=-Infinity
    for (const e of this.enemies) {
      if (!e.hp || !e.inRange || !ai && e.angle!==angle) continue
      if (ai && e.kind==='carrier' && this.frame-e.since<480) continue
      let pending=0
      for (const s of this.shots) if (s.target===e) pending+=this.power(s)
      if (pending>=e.hp) continue
      const priority=e.kind==='blackFalcon'?8:e.kind==='carrier'?6:e.kind==='escort'?4:
        2+(e.lane===this.lane ? .5 : 0)+Math.min(1,(this.frame-e.since)/240)
      if (priority>rank) { best=e;rank=priority }
    }
    return best
  }
  gunner(keys) {
    if (this.ducking) {
      this.angle=0
      this.barrelAngle=.06
      return
    }
    const ai=this.driver
    const input=keys.has('w') ? (keys.has('a')?1:2) : 0
    const target=this.targetFor(ai,input)
    const angle=ai ? (target?target.angle:0) : input
    this.angle=angle
    const mg=this.mounted
    const speed=mg?640:575
    const barrel=barrelLength(mg)
    const sx=this.gunX,sy=this.gunY
    let [dx,dy]=headings[angle]
    // The two ground lanes to either side are still in the forward sector.
    // Shoot straight on release, with a short lead on an accelerating truck.
    // A+W selects the upper-left sector. Correct its elevation on release
    // because the helicopter no longer rises and falls with our lane.
    if (target && (!angle || angle===1 && target.kind==='blackFalcon' && target.y<sy && target.x<sx)) {
      const travel=(target.x-sx-barrel)/speed
      const lead=target.kind==='guard' || target.kind==='carrier' ?
        bounded(this.convoy[target.lane].vx*travel,-24,24):0
      const tx=target.x+lead-sx,ty=target.y-sy
      const length=Math.hypot(tx,ty)
      dx=tx/length
      dy=ty/length
    }
    if (target || this.frame-this.lastFired>28 || angle) this.barrelAngle=Math.atan2(dy,dx)-this.pitch
    if (this.frame<this.nextFire || this.reload ||
        (ai ? !target : !keys.has('j'))) return
    const x=sx+dx*barrel, y=sy+dy*barrel
    this.barrelAngle=Math.atan2(dy,dx)-this.pitch
    if (ai && !target.aimed) {
      target.aimed=true
      this.mistake('lu')
    }
    this.shots.push({x,y,vx:dx*speed,vy:dy*speed,mg,angle,target,manual:!ai,
      reloaded:mg && this.reloadStage===2})
    this.lastFired=this.frame
    this.nextFire=this.frame+(mg?10:18)
    this.sound(mg?'deckGun':'shoot')
    if (mg) {
      this.ammo--
      this.effect('shell',sx,sy,.38)
      if (!this.ammo) {
        this.mounted=false
        this.reloadStage=1
        this.say('empty',3,['qin','弹链空了，先用冲锋枪！'],['lin',this.crates?'后头有一箱，自己拿。':'后头升起弹箱再拿。'])
      }
    }
  }
  power(s) {
    return s.mg?3:1
  }
  hit(s,e) {
    const damage=this.power(s)
    e.hp=Math.max(0,e.hp-damage)
    e.flash=6
    this.emptyBurst=0
    if (s.manual && s.mg) {
      this.hitAngles|=1<<s.angle
      if (this.hitAngles===7) this.award(3)
    }
    if (e.warning || e.volley) {
      e.interrupt+=damage
      if (e.interrupt>=4) {
        e.warning=0
        e.volley=null
        this.sound('shortCircuit')
        this.effect('spark',e.x,e.y,.24)
      }
    }
    this.effect('spark',s.x,s.y,.12)
    if (!e.hp) this.defeat(e,s.manual,s.reloaded)
  }
  defeat(e,manual,reloaded) {
    e.hp=e.warning=0
    e.volley=null
    e.fall=1
    this.sound(e.kind==='guard'?'hit':'boom')
    if (e.kind!=='carrier') this.record('kill',e.kind==='guard'?'tideGuard':e.kind,e.id)
    if (e.kind==='blackFalcon')e.fallFrom=e.y
    if (e.kind==='guard') this.convoy[e.lane].remaining--
    if (e.kind==='carrier') {
      const c=this.convoy[e.lane]
      c.skid=1
      e.escaped=true
      this.effect('debris',c.x-39,c.y-8,.65)
      this.effect('spark',c.x-33,c.y-9,.42)
      if (this.disabled===3) this.say('clear',4,['lu','三辆全趴下了！'],['lin','前面只剩赫岚。'])
    }
    if (manual) {
      this.credit(e.id,'lu',e.x,Math.max(68,e.y-8))
      if (reloaded && e.kind!=='carrier') this.award(4)
      if (this.landing) this.say('airKill',0,['lu','你再飞一次，我还能打一个！'],['lin','合着我给你当准星呢？'])
    }
  }
  flyBullets() {
    for (const s of this.shots) {
      s.x+=s.vx*step
      s.y+=s.vy*step
      const intercepted=this.hostile.find(b=>b.white && !b.dead && Math.abs(s.x-b.x)<8 && Math.abs(s.y-b.y)<8)
      if (intercepted) {
        intercepted.dead=s.dead=true
        this.effect('spark',s.x,s.y,.27)
        this.sound('armorPing')
        continue
      }
      for (const e of this.enemies) {
        if (!e.hp || e.escaped || !e.inRange) continue
        const dx=s.x-e.x,dy=s.y-e.y
        const inside=e.kind==='blackFalcon' ? hitFalcon(e,dx,dy) :
          e.kind==='guard' || e.kind==='carrier'? Math.abs(dx)<11 && Math.abs(dy)<12 : Math.abs(dx)<19 && Math.abs(dy)<11
        if (!inside) continue
        this.hit(s,e)
        s.dead=true
        break
      }
      if (!s.dead && (s.x>518 || s.x< -6 || s.y< -6 || s.y>293)) {
        s.dead=true
        if (s.manual && this.enemies.some(e=>e.hp && e.inRange) && ++this.emptyBurst===12)
          this.say('miss',1,['lin','那朵云得罪你了？'],['qin','不错。云散了。'])
      }
    }
    this.shots=this.shots.filter(s=>!s.dead)
    for (const b of this.hostile) {
      if (b.dead || this.frame<b.start) continue
      b.x+=b.dx
      b.y+=b.dy
      if (b.sweep) {
        if (b.y>=b.impactY) {
          this.effect('grit',b.x,b.impactY,.23)
          b.dead=true
          continue
        }
        b.depth+=b.dz
        if (!crossesDeck(b,this.ground)) {
          b.left--
          continue
        }
      }
      if (this.interceptPlate(b)) {
        b.dead=true
        continue
      }
      if (b.sweep || b.guard) this.crossHull(b)
      if (!--b.left) {
        if (!b.sweep && !b.guard) this.strike(b)
        b.dead=true
      }
    }
    this.hostile=this.hostile.filter(b=>!b.dead)
  }

  // Enemy bursts share a receipt. Deflecting the lead round does not grant
  // invincibility to the rest, but a single burst can damage the car only once.
  // Aim before the burst, then let each round travel freely. Camera offsets
  // are removed at the muzzle, and used only to render the lane crossing.
  guardShot(e) {
    const salvo=e.volley
    const offsetX=columnX[e.lane]-columnX[e.aimLane]
    const offsetY=laneY(e.lane)-e.aimY
    const sx=e.x-9-offsetX,sy=e.y+11-guardBarrel(e)-offsetY
    const x=e.deckAim?e.aimX:179
    const y=e.aimY-e.aimHeight-[0,6,10][salvo.index]
    const dx=(x-sx)/45,dy=(y-sy)/45
    this.hostile.push({x:sx,y:sy,dx,dy,offsetX,offsetY,origin:sx,
      guard:true,front:true,threat:e.deckAim,cover:e.cover,round:salvo,force:6,
      start:this.frame,left:Math.ceil(-sx/dx)})
    e.fired=this.frame
    if (++salvo.index===3) e.volley=null
  }
  salvo(e) {
    this.sound('volley')
    if (e.kind==='guard') {
      e.volley={spent:false,index:0}
      return this.guardShot(e)
    }
    const count=e.angle===2?2:3
    const round={spent:false}
    for (let i=0;i<count;i++) {
      const vest=i===0 && e.deckAim
      const left=e.angle===0?45:31
      const zone=(e.m+i)%3
      const [ox,oy]=zoneCenter(zone)
      const x=vest?e.aimX:128+ox
      const y=e.aimY+(vest?-vestHeight:oy)
      this.hostile.push({x:e.x,y:e.y,dx:(x-e.x)/left,dy:(y-e.y)/left,
        left,zone,round,vest,cover:e.cover,front:e.angle===0,ground:e.aimY,start:this.frame+i*11,
        white:e.angle===2,force:14})
    }
  }
  // Six independent firing positions, two per truck. Each pair belongs to the
  // same manifest wave, so the core cannot appear while a deck is occupied.
  deploy(c) {
    for (let i=0;i<2;i++) {
      const e=c.decks[i]
      if (e && e.fall && ++e.fall>42) {
        e.escaped=true
        c.decks[i]=null
      }
    }
    if (!c.decks.some(Boolean) && !c.unit) {
      const next=c.crew[c.released]
      if (next && this.m<next.m) return
      if (next) {
        for(let deck=0;deck<2;deck++) {
          const e={...c.crew[c.released++],deck,hp:crewHp,maxHp:crewHp}
          c.decks[deck]=e
          this.deployUnit(e)
          this.record('seen','tideGuard')
        }
        this.sound('hatch')
      } else {
        c.unit={id:c.id,kind:'carrier',lane:c.lane,angle:0,hp:27,maxHp:27}
        this.deployUnit(c.unit)
        this.sound('shortCircuit')
        this.say('motor',3,['qin','两层都清了，打车尾机芯！',2.15])
      }
    }
    for (const e of c.decks) if(e) this.stepBoarder(c,e,false)
    if(c.unit) this.stepBoarder(c,c.unit,true)
  }
  deployUnit(e) {
    Object.assign(e,{since:this.frame,flash:0,warning:0,fall:0,cover:false,support:0})
    this.enemies.push(e)
  }
  stepBoarder(c,e,motor) {
    const age=this.frame-e.since
    e.exposure=smooth(bounded(age/(motor?39:56),0,1))
    e.x=c.x-carrierWidth*.5+(motor?16:46-33*e.exposure)
    e.y=c.y-(motor?68:guardFloor(e.deck)+11)
    if (!e.hp) return
    e.inRange=e.exposure>.74
    if (!e.inRange) return
    if (e.volley) {
      if (this.frame-e.fired>=11) this.guardShot(e)
    } else if (!motor) this.prepareSalvo(e)
    // Give the player the full firing window. A handoff to Qin neither
    // spends ammunition nor awards kills. Never recycle a manifest ID.
    if (e.support) {
      if (!--e.support) {
        this.effect('spark',e.x,e.y,.31)
        this.defeat(e,false,false)
      }
      return
    }
    const next=c.crew[c.released]
    const relief=motor?c.cutoff-32:next?next.m-58:c.cutoff-203
    if (this.m<relief) return
    if (this.m<relief+29 && this.shots.some(s=>s.target===e && s.manual)) return
    e.support=motor?50:30
    this.sound(motor?'cable':'latch')
    if (!motor) this.say('cover',1,['qin','别光顾着看，我的绞盘也能打。'])
  }
  prepareSalvo(e) {
    if (e.kind==='guard' && e.attacked && !e.warning && this.frame>=e.again) {
      e.attacked=false
      e.cover=false
    }
    if (!e.attacked && !this.flight) {
      if (e.kind==='guard') {
        // A fire team shares one warning window. Let each deck engage once.
        // Other guards wait for the next opening instead of firing through
        // each other continuously from all three lanes.
        if (this.frame-this.guardCall>=guardInterval) {
          this.guardCall=this.frame
          this.guardDecks=0
        }
        const bit=1<<e.deck
        if (this.frame-this.guardCall>42 || this.guardDecks&bit) return
        this.guardDecks|=bit
        e.deckAim=!this.sheltered || e.deck===0
        e.aimX=this.luX
        e.aimHeight=!e.deckAim?34:this.ducking?74:(e.deck===1?84:77)+this.luJump
        e.lean=e.deckAim && e.deck===0
      } else {
        e.deckAim=this.frame>=this.nextDeckAim
        if (e.deckAim) {
          e.aimX=this.luX
          this.nextDeckAim=this.frame+stepRate*3
        }
      }
      e.attacked=true
      e.aimLane=this.lane
      e.aimY=laneY(e.aimLane)
      e.warning=e.kind==='guard' ? 67+e.deck*34+e.lane*8 : 180
      e.again=this.frame+e.warning+93
      e.interrupt=0
      if (e.angle) this.sound('redWarn')
    }
    if (e.warning && !--e.warning) this.salvo(e)
  }

  // The gunship fires immediately along preset bearings. There is no
  // crosshair, target snapshot or lock-on. Test contact as rounds cross
  // the current hull, including a lane change or a mid-flight jump.
  strafe(e) {
    const i=e.rounds%5
    if (this.frame<e.nextRound) return
    const direction=e.lastBearing=e.cannon
    const dx=Math.cos(direction),dy=Math.sin(direction)
    e.fired=this.frame
    if (!i) {
      e.burst={spent:false}
      this.sound('barrageImpact')
    }
    const [sx,sy]=mountFalcon(e)
    const x=sx+dx*barrelReach
    const y=sy+dy*barrelReach
    // The rotors start over the seawall. A rising car can cross above a
    // shot before it reaches the near lane, or drive away from its footprint.
    const impactY=sweepDepth(e,i),depth=148
    const flight=(impactY-y)/(dy*2.8)
    this.hostile.push({x,y,dx:dx*2.8,dy:dy*2.8,left:Math.ceil(flight)+1,start:this.frame,
      round:e.burst,sweep:true,impactY,depth,dz:(impactY-depth)/flight,front:e.angle===0,force:gunshipDamage,white:i===2,cover:false})
    e.nextRound=this.frame+(i===4?84:9)
    e.rounds++
  }
  crossHull(b) {
    const localX=b.x-128,localY=b.y-this.base
    const cos=Math.cos(this.pitch),sin=Math.sin(this.pitch)
    const x=localX*cos+localY*sin,y=localY*cos-localX*sin
    const height=-y-deckHeight-this.luJump
    const high=this.ducking || this.reload?crouchHeight:29
    if (Math.abs(x-(this.luX-128))<7 && height>=0 && height<=high) {
      b.vest=true
    } else if (Math.abs(x)>82 || y< (x>60?-42:-deckHeight) || y> -8) return
    b.ground=this.base
    b.zone=x<8?0:x<53?1:2
    this.strike(b)
    b.dead=true
  }
  position(angle) {
    if (!angle) return [338,74]
    const rise=bounded((this.ground-123)*.76,37,40)
    return angle===1 ? [deckX-7-rise,this.ground-85-rise] : [deckX+2,bounded(this.ground-126,50,70)]
  }
  place(e) {
    const boss=e.kind==='blackFalcon'
    const m=this.m
    if (e.fall) {
      e.fall++
      if (boss) {
        e.x+=e.angle===0?-.57:1.62
        const u=(e.fall-1)/97
        e.y=e.fallFrom+(133-e.fallFrom)*u*(.29+.71*u)
        if (e.fall===98) {
          this.effect('splash',e.x,133,.85)
          this.sound('wave')
        }
      } else {
        e.x-=.56
        e.y+=e.fall*.021
      }
      if (e.fall>(boss?103:47)) e.escaped=true
      return
    }
    if (boss) {
      flyFalcon(e,m,this.frame)
      if(e.inRange)this.strafe(e)
      return
    }
    const aim=e.angle
    const [x,y]=this.position(aim)
    const age=m-e.m
    const end=e.m+200
    const entering=bounded(1-age/34,0,1)
    const exiting=bounded(1-(end-m)/28,0,1)
    e.exposure=1-entering-exiting
    e.x=x+(entering*entering+exiting*exiting)*(aim===1?-135:aim===2?65:195)
    e.y=y+(aim?Math.sin(this.frame*.055)*3:0)-(aim===2?(entering+exiting)*100:0)
    e.inRange=entering<.2 && exiting<.35
    if (m>=end) {e.escaped=true;return}
    if (!e.inRange) {e.warning=0;return}
    this.prepareSalvo(e)
  }
  traffic() {
    for (const c of this.convoy) if (!c.skid) this.deploy(c)
    while (this.nextThreat<threats.length && this.m>=threats[this.nextThreat].m) {
      const e=threats[this.nextThreat++]
      const hp=e.kind==='blackFalcon'?gunshipHp:escortHp
      this.record('seen',e.kind)
      this.enemies.push({...e,hp,maxHp:hp,fired:-1000,
        flash:0,warning:0,fall:0,attacked:false,cover:false})
    }
    for (const e of this.enemies) {
      if (e.flash) e.flash--
      if (e.kind==='escort' || e.kind==='blackFalcon') this.place(e)
    }
    this.enemies=this.enemies.filter(e=>!e.escaped)
    if (this.nextLift<ammoLifts.length && this.m>=ammoLifts[this.nextLift]) {
      this.nextLift++
      if (!this.crates) {
        this.lastLift=this.time
        this.atCrate=false
      }
      this.crates++
      this.sound('hatch')
      this.effect('gain',crateX,this.base-78,1.1,{text:'弹箱 ↑'})
    }
  }
  cues(before) {
    const cross=m=>before<m && this.m>=m
    if (cross(14)) this.say('start',2,['lin','三辆车，都是双层的！'],['qin','前挡板拦低弹，按 S 躲高弹！'])
    if (cross(245)) this.say('reserve',2,['lu','机枪就三十发？'],['qin','留给黑隼。打完去后头取弹。'])
    if (cross(550)) this.say('sky',3,['lu','左上方，黑隼！'],['lin','我开稳点，你来！'])
    if (cross(3810)) this.say('second',3,['qin','浪后面又来了一架！'],['lu','谁给他们批的油钱？'])
    if (cross(1970)) this.say('tunnel',2,['lin','前方海底隧道，看闸灯！'],['lu','头顶那条鱼，比车还大。'])
    if (cross(3180)) this.say('breakers',2,['qin','浪上堤了，避开白沫！'],['lin','有坡就冲过去！'])
    if (cross(4536)) this.say('train',2,['lu','师父，旁边那列车也在追？'],['qin','人家按点上班。'])
    if (cross(5788)) this.say('hoist',2,['qin','看地上的影子，躲吊箱！'])
    if (cross(6764)) this.say('years',2,['lu','七年。海上有船，天上有舰……',2],
      ['lu','他哪儿弄来这么大家底？',1.85],['qin','他走的时候，手里只有一条艇。',2.15],
      ['qin','头几家船厂，是自己把码头钥匙交给他的。',2.7])
    if (cross(7250)) this.lines=[]
    if (cross(8040)) this.say('rotors',3,['lin','第三架！陆骁，左后方！'])
    if (cross(8870)) this.say('estuary',2,['lin','离开外堤了，沿河进山！'])
    if (cross(9220) && this.disabled<3) this.say('last',3,['lin','还剩一辆！'],['qin','别急，山口有拦车索。'])
    if (cross(9490)) this.sound('beaconTone')
    if (cross(744)) this.say('driver',0,['lin','师父，这车您会开吗？'],['qin','会修。'],['lu','那就别换了。'])
    if (this.frame%16===0 && this.falcon && this.falcon.hp) this.sound('chopper')
    if (!this.flight && this.frame%30===0) this.sound('diesel')
    if (!this.flight && Math.floor(before/25)!==Math.floor(this.m/25)) this.sound('axle')
  }
  tick(keys,press) {
    if (!this.hp || this.done) return
    this.frame++
    if (this.line && --this.line.left<=0) this.lines.shift()
    for (const effect of this.effects) effect.age+=step
    this.effects=this.effects.filter(effect=>effect.age<effect.life)
    if (this.shock) this.shock--
    if (this.foam) this.foam--
    if (this.defense) this.defense--
    if (press.has('tab')) this.switchPilot(keys)
    for (const k of this.blocked) if (!keys.has(k)) this.blocked.delete(k)
    if (this.blocked.size) {
      keys=new Set([...keys].filter(k=>!this.blocked.has(k)))
      press=new Set([...press].filter(k=>!this.blocked.has(k)))
    }
    const before=this.m
    this.drive(press)
    this.steerConvoy()
    this.repair()
    this.stepDefense(press)
    const lastX=this.luX
    this.controls(keys,press)
    this.walking=Math.sign(this.luX-lastX)
    stepFeet(this,this.jump?0:Math.abs(this.luX-lastX),30*footCycle/342)
    this.traffic()
    // Open headroom before the rotors clear the edge, then follow the
    // aircraft all the way to the water before tightening the view.
    const inFlight=this.falcon || gunships.some(m=>this.m>=m-64 && this.m<m)
    this.airView=stepToward(this.airView,inFlight?1:0,1)
    this.gunner(keys)
    this.flyBullets()
    this.cues(before)
  }
}
