import { stepFeet, footCycle } from './stride.js'
import { road, ammoLifts, threats, carriers, passes, supplies, chaseLength, chasePoints, chaseAwards } from './chase-course.js'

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
export const deckX = 121
export const deckHeight = 60
export const vestHeight = 78
export const barrelLength = mounted=>mounted?26:12
export const carrierWidth = 115
const columnX = [385,363,406]
export const crateX = 89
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
export const supplyNames = {fuel:'燃油', engine:'发动机', plate:'外甲'}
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
    this.driver = true
    this.blocked = new Set()
    this.switches = this.switchFrame = 0
    this.lane = this.targetLane = this.fromLane = 1
    this.convoy=carriers.map(c=>({...c, remaining:c.crew.length, released:0, unit:null,
      x:columnX[c.lane], y:laneY(c.lane), skid:0, gone:false}))
    this.rivalX=475
    this.rivalY=laneY(1)
    this.rush=this.braking=this.passGain=0
    this.velocity=98
    this.climb=0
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
    this.ammo = 300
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
  get ammoReady() { return this.crates > 0 && this.ammo < 300 }
  get disabled() { return this.convoy.filter(c=>c.skid).length }
  get done() { return this.m>=chaseLength && this.convoy.every(c=>c.gone) }
  get socketX() { return this.luX-128+(this.mounted?[10,-6,1]:[4,-3,0])[this.angle] }
  get socketY() { return -this.luJump-(this.mounted?[79,87,90]:[80,81,84])[this.angle] }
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
    this.effect('points',x,y,.82,{amount,by})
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
    this.blocked=new Set([...keys].filter(k=>'adws'.includes(k)))
    if (this.driver) {
      // A shot already fired keeps its source. The AI never empties the deck gun.
      this.mounted=false
      this.atCrate=false
      const near=road[this.nextRoad]
      if (near && isObstacle(near) && near.m-this.m<18 && !this.turn) this.autoSteer()
    } else {
      for (const e of this.enemies) if (e.warning>0 && e.warning<=60) e.cover=true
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
      for (let i=this.nextRoad;i<road.length && road[i].m<=this.m+110;i++) {
        const t=road[i]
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
    for (const c of this.convoy) {
      if (c.gone) continue
      if (c.skid) {
        // The damaged truck drops behind the camera on the shoulder.
        c.skid++
        c.x-=Math.min(6.5,c.skid*.055)
        c.y=laneY(c.lane)+Math.min(7,c.skid*.17)
        c.gone=c.x< -carrierWidth
        continue
      }
      const ripple=6*Math.sin(this.m/74+c.lane*2.3)+4*Math.cos(this.m/43)
      let x=columnX[c.lane]+ripple+gap
      const ramp=road.find(item=>item.kind==='ramp' && item.lane===c.lane && item.m>=this.m-24)
      if (ramp) {
        const d=ramp.m-this.m
        if (d<192) {
          const lead=smooth(bounded((192-d)/62,0,1))*smooth(bounded((d+24)/44,0,1))
          x+=(497-x)*lead
        }
      }
      const last=c.x
      c.x=stepToward(c.x,x,196)
      c.vx=(c.x-last)*stepRate
    }
    // Keep the command car just beyond the centre carrier's bumper. It
    // breaks formation only when the last screen is lost.
    const middle=this.convoy[1]
    const protectedX=Math.max(464+gap,middle.x+112)
    const exit=smooth(bounded((this.m-9370)/230,0,1))
    const soloX=370+22*Math.sin(this.m/92)-gain*.46
    const next=this.disabled<3?protectedX:soloX+(369-soloX)*exit
    this.rivalX=stepToward(this.rivalX,next,205)
  }
  autoSteer() {
    if (this.turn || this.flight) return
    const t=road[this.nextRoad]
    if (!t || t.m-this.m>65) return
    const other=road[this.nextRoad+1]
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
    this.climb=0
    for (let i=this.nextRoad;i<road.length && road[i].m-this.m<16;i++) {
      const ramp=road[i]
      if (ramp.kind==='ramp' && ramp.lane===this.lane && !this.flight)
        this.climb=rampHeight*bounded(1-(ramp.m-this.m)*roadScale/rampWidth,0,1)
    }
    while (this.nextRoad<road.length && road[this.nextRoad].m<=this.m) {
      const row=road[this.nextRoad].m
      let hit=false
      do {
        const t=road[this.nextRoad++]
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
          this.impact('发动机',18,wheelX,this.base-12)
          this.say('bump',1,['lu','你管这叫抄近道？'],['qin','少说两句，扶稳了。'])
        }
      } while (this.nextRoad<road.length && road[this.nextRoad].m===row)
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
    this.effect('gain',172,this.base-60,.95,{text:supplyNames[kind]+(amount?' +'+amount:' · 备用')})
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
  impact(label,loss,x,y) {
    this.shock=26
    this.sound('hammerHit')
    this.effect('spark',x,y,.36)
    this.effect('loss',x,y-14,.88,{text:label+' −'+loss})
  }
  strike(b) {
    const {round,zone}=b
    if (b.cover) {
      this.defense=28
      this.sound('shield')
      return
    }
    if (b.vest && Math.abs(b.x-this.luX)<12 && Math.abs(b.y-(this.base-vestHeight-this.luJump))<12) {
      this.lastHit=this.frame
      this.vest=true
      this.sound('armorPing')
      this.effect('spark',b.x,b.y,.17)
      this.say('vest',0,['lin','陆骁？！'],['lu','衣服替我挨的。'])
      return
    }
    if (b.vest || Math.abs(this.base-b.ground)>18) return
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
      this.impact('外甲',loss,b.x,b.y)
    } else {
      const loss=Math.min(this.engine,6)
      this.engine-=loss
      this.impact('发动机',loss,b.x,b.y)
    }
  }
  controls(keys,press) {
    if (this.reload) this.reload--
    if (this.jump) this.jump--
    if (this.driver) {
      this.luX=stepToward(this.luX,deckX,92)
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
    this.luX=bounded(this.luX+dir*90*step,84,156)
    if (this.luX>crateX+6) this.atCrate=false
    if (this.ammoReady && !this.atCrate && this.luX<=crateX+6 && !this.jump && !this.reload) {
      this.atCrate=true
      this.crates--
      this.reload=32
      const extra=Math.min(100,300-this.ammo)
      this.ammo+=extra
      if (this.reloadStage===1) this.reloadStage=2
      this.effect('gain',this.luX,this.base-91,1,{text:'机枪 +'+extra})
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
    if (target && !angle) {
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
    if (e.warning) {
      e.interrupt+=damage
      if (e.interrupt>=4) {
        e.warning=0
        this.sound('shortCircuit')
        this.effect('spark',e.x,e.y,.24)
      }
    }
    this.effect('spark',s.x,s.y,.12)
    if (!e.hp) this.defeat(e,s.manual,s.reloaded)
  }
  defeat(e,manual,reloaded) {
    e.hp=e.warning=0
    e.fall=1
    this.sound(e.kind==='guard'?'hit':'boom')
    if (e.kind!=='carrier') this.record('kill',e.kind==='guard'?'tideGuard':e.kind)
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
        const inside=e.kind==='blackFalcon' ? dx>=-36 && dx<=23 && Math.abs(dy)<12 :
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
      if (b.sweep) this.crossHull(b)
      if (!--b.left) {
        if (!b.sweep) this.strike(b)
        b.dead=true
      }
    }
    this.hostile=this.hostile.filter(b=>!b.dead)
  }

  // Enemy bursts share a receipt. Deflecting the lead round does not grant
  // invincibility to the rest, but a single burst can damage the car only once.
  salvo(e) {
    const count=e.angle===2?2:3
    const round={spent:false}
    const cover=e.cover
    this.sound('volley')
    for (let i=0;i<count;i++) {
      const vest=i===0
      const left=e.angle===0?45:31
      const zone=(e.m+i)%3
      const [ox,oy]=zoneCenter(zone)
      const x=vest?this.luX:128+ox
      const y=e.aimY+(vest?-vestHeight:oy)
      this.hostile.push({x:e.x,y:e.y,dx:(x-e.x)/left,dy:(y-e.y)/left,
        left,zone,round,vest,cover,ground:e.aimY,start:this.frame+i*11,
        white:e.angle===2,force:e.kind==='guard'?12:16})
    }
  }
  // Riflemen step out of the rear flap in a fixed order. A dead soldier
  // occupies the footboard only for his fall animation. Never recycle an ID.
  deploy(c) {
    const next=c.crew[c.released]
    let e=c.unit
    if (e && e.fall && ++e.fall>50) {
      e.escaped=true
      c.unit=e=null
    }
    if (!e) {
      if (next && this.m<next.m) return
      if (next) {
        c.released++
        e={...next,hp:9,maxHp:9}
        this.record('seen','tideGuard')
        this.sound('hatch')
      } else {
        e={id:c.id,kind:'carrier',lane:c.lane,angle:0,hp:27,maxHp:27}
        this.sound('shortCircuit')
        this.say('motor',3,['qin','篷里没人了，打后面的机芯！',2.15])
      }
      Object.assign(e,{since:this.frame,flash:0,warning:0,fall:0,cover:false,support:0})
      this.enemies.push(e)
      c.unit=e
    }
    const age=this.frame-e.since
    const motor=e.kind==='carrier'
    e.exposure=smooth(bounded(age/(motor?39:86),0,1))
    e.x=c.x-carrierWidth*.5+(motor?14:14-11*e.exposure)
    e.y=c.y-(motor?20:16+7*e.exposure)
    if (!e.hp) return
    e.inRange=e.exposure>.74
    if (!e.inRange) return
    if (!motor) this.prepareSalvo(e)
    // Qin uses a separate rescue winch. A late shot from the player can
    // still get there first. Neither intervention uses deck gun ammunition.
    if (e.support) {
      if (!--e.support) {
        this.effect('spark',e.x,e.y,.31)
        this.defeat(e,false,false)
      }
      return
    }
    const due=motor ? this.m>=c.cutoff-32 : age>=460
    if (!due) return
    if ((motor?this.m<c.cutoff:age<510) && this.shots.some(s=>s.target===e && s.manual)) return
    e.support=motor?50:30
    this.sound(motor?'cable':'latch')
    if (!motor) this.say('cover',1,['qin','别光顾着看，我的绞盘也能打。'])
  }
  prepareSalvo(e) {
    if (!e.attacked && !this.flight) {
      e.attacked=true
      e.aimY=laneY(this.lane)
      e.warning=180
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
    const direction=[Math.PI-.15,.67,1.13][e.angle]+(i-2)*.14
    const dx=Math.cos(direction),dy=Math.sin(direction)
    e.cannon=direction
    e.fired=this.frame
    if (!i) {
      e.burst={spent:false}
      this.sound('barrageImpact')
    }
    const x=e.x+[ -28,28,-14 ][e.angle]+dx*14
    const y=e.y+8+dy*14
    this.hostile.push({x,y,dx:dx*2.8,dy:dy*2.8,left:150,start:this.frame,
      round:e.burst,sweep:true,force:24,white:i===2,cover:false})
    e.nextRound=this.frame+(i===4?84:9)
    e.rounds++
  }
  crossHull(b) {
    const localX=b.x-128,localY=b.y-this.base
    const cos=Math.cos(this.pitch),sin=Math.sin(this.pitch)
    const x=localX*cos+localY*sin,y=localY*cos-localX*sin
    if (Math.abs(x-(this.luX-128))<7 && Math.abs(y+vestHeight+this.luJump)<10) {
      b.vest=true
    } else if (Math.abs(x)>82 || y< -56 || y> -8) return
    b.ground=this.base
    b.zone=x<8?0:x<53?1:2
    this.strike(b)
    b.dead=true
  }
  position(angle) {
    if (!angle) return [378,99]
    const rise=bounded((this.ground-123)*.82,45,88)
    return angle===1 ? [deckX-7-rise,this.ground-85-rise] : [deckX+2,bounded(this.ground-126,50,70)]
  }
  place(e) {
    const boss=e.kind==='blackFalcon'
    const m=this.m
    if (e.fall) {
      e.fall++
      if (boss) {
        e.x+=e.angle===0?-.57:1.62
        e.y+=(133-e.y)*(.006+.00043*e.fall)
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
    let aim=e.angle
    if (boss) {
      const pass=passes.find(p=>m>=p.start && m<p.end)
      if (!pass) {
        e.inRange=false
        e.warning=0
        const i=m<8400?0:m<8760?1:2
        const prev=passes[i]
        const u=smooth(bounded((m-prev.end)/[80,120,120][i],0,1))
        const [ax,ay]=this.position(prev.angle)
        const [bx,by]=i===2?[590,-52]:this.position(passes[i+1].angle)
        e.x=ax+(bx-ax)*u
        e.y=ay+(by-ay)*u-Math.sin(Math.PI*u)*16
        if (m>=9120) e.escaped=true
        return
      }
      aim=pass.angle
      if (e.pass!==pass) {
        e.pass=pass
        e.nextRound=this.frame
        e.rounds=0
        e.cannon=[Math.PI-.15,.67,1.13][aim]
      }
    }
    e.angle=aim
    const [x,y]=this.position(aim)
    const age=m-e.m
    const end=boss?9120:Math.min(e.m+200,8200)
    const entering=bounded(1-age/(boss?14:34),0,1)
    const exiting=bounded(1-(end-m)/28,0,1)
    e.exposure=1-entering-exiting
    e.x=x+(entering*entering+exiting*exiting)*(aim===1?-135:aim===2?65:195)
    e.y=y+(!boss && aim?Math.sin(this.frame*.055)*3:0)-(aim===2?(entering+exiting)*100:0)
    e.inRange=entering<.2 && exiting<.35
    if (m>=end) {e.escaped=true;return}
    if (!e.inRange) {e.warning=0;return}
    if (boss) this.strafe(e)
    else this.prepareSalvo(e)
  }
  traffic() {
    for (const c of this.convoy) if (!c.skid) this.deploy(c)
    while (this.nextThreat<threats.length && this.m>=threats[this.nextThreat].m) {
      const e=threats[this.nextThreat++]
      const hp=e.kind==='blackFalcon'?45:9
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
    if (cross(14)) this.say('start',2,['lin','三辆运兵车，把路堵死了！'],['qin','先清车尾的近卫，再打机芯。'])
    if (cross(960)) this.say('sky',2,['lu','天上那架我来！'])
    if (cross(1970)) this.say('tunnel',2,['lin','前方海底隧道，看闸灯！'],['lu','头顶那条鱼，比车还大。'])
    if (cross(3180)) this.say('breakers',2,['qin','浪上堤了，避开白沫！'],['lin','有坡就冲过去！'])
    if (cross(4536)) this.say('train',2,['lu','师父，旁边那列车也在追？'],['qin','人家按点上班。'])
    if (cross(5788)) this.say('hoist',2,['qin','看地上的影子，躲吊箱！'])
    if (cross(6764)) this.say('years',2,['lu','七年。海上有船，天上有舰……',2],
      ['lu','他哪儿弄来这么大家底？',1.85],['qin','他走的时候，手里只有一条艇。',2.15],
      ['qin','头几家船厂，是自己把码头钥匙交给他的。',2.7])
    if (cross(7250)) this.lines=[]
    if (cross(8060)) this.say('rotors',3,['lin','陆骁，左后方！'])
    if (cross(9220) && this.disabled<3) this.say('last',3,['lin','还剩一辆！'],['qin','别急，渡台有拦车索。'])
    if (cross(9490)) this.sound('beaconTone')
    if (cross(744)) this.say('driver',0,['lin','师父，这车您会开吗？'],['qin','会修。'],['lu','那就别换了。'])
    if (this.m>8040 && this.m<9040 && this.frame%16===0 &&
        (this.m<8200 || this.falcon && this.falcon.hp)) this.sound('chopper')
    if (!this.flight && this.frame%30===0) this.sound('diesel')
    if (!this.flight && Math.floor(before/25)!==Math.floor(this.m/25)) this.sound('axle')
  }
  tick(keys,press) {
    if (this.done) return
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
    const lastX=this.luX
    this.controls(keys,press)
    this.walking=Math.sign(this.luX-lastX)
    stepFeet(this,this.jump?0:Math.abs(this.luX-lastX),30*footCycle/342)
    this.traffic()
    this.gunner(keys)
    this.flyBullets()
    this.cues(before)
  }
}
