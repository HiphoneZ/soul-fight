import { stepFeet, duelScale, footCycle } from './stride.js'
import { signatureKeys, signatureEdge, signatureOpener, holdOpener, jumpWindow, signatureTrack, stepSignature } from './signature-moves.js'
import { lines } from './duel-lines.js'
import { playerMoves, opponentMoves, chooseAction, readPattern } from './duel-moves.js'
import { finisherTrack, sampleFinisher } from './duel-finisher.js'
import { throwInput, throwTrack, sampleThrow } from './grapple.js'
import { unarmedHit, airStrike, groundStrike, isAirStrike, kickStart, punchStart,
  launchFrames, launchLift, launchTravel } from './martial-frames.js'
import { pursuitTrack, queuePursuit, stepPursuit, releasePursuit, pursuitDamage, pursuitEnergy } from './pursuit.js'
import { flurryHit, flurryForm, flurryOpener, flurryCooldown, flurryInput, kickLift, retreat } from './flurry.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ring=x=>clamp(x,36,476)
const tick=0.5
const ringScale=2.1
const decay=(x,n=tick)=>Math.max(0,x-n)
const axis=keys=>Number(keys.has('d'))-Number(keys.has('a'))
const color={lu:'#ffcf57',lin:'#72fff8',anchor:'#ff884f',mist:'#bd9aff',pilot:'#9ef0a2',staff:'#9ef0a2'}

// Weapon contacts belong to Ling's blades. Her descending kick is a leg strike.
const opponentHit={
  steel:'fist', cross:'punch', slide:'heel', anchor:'punch', reverse:'hook',
  edge:'twin', slash:'backhand', cut:'scissor', dive:'boot', pierce:'twin', mist:'scissor',
  old:'fist', palm:'punch', shoulder:'boot', mountain:'punch',
  dot:'fist', echo:'hook', dash:'punch', staff:'heel', prism:'punch', columns:'slam'
}

function fighter(skin, hp, hero) {
  return {
    skin,hp,max:hp,red:hp,color:color[skin],hero,x:hero?129:383,y:0,face:hero?1:-1,
    guard:false,low:false,walk:0,velocity:0,vertical:0,move:null,cd:0,safe:0,hit:0,stun:0,
    block:0,crack:0,braced:0,braceTimer:0,speed:0,down:0,half:false,charge:0,combo:0,comboTime:0,backHit:0,
    columnCd:0,patternTime:0,patternCount:0,pattern:'',reply:false,blinkCounter:false,airUsed:false
  }
}

function see(hero,signature) {
  const opening=signature && signature.frame===tick?'signature':hero.move && hero.move.age===tick?hero.move.name:null
  return {opening,x:hero.x, air:hero.y>0, attacking:Boolean(hero.move), down:hero.down, safe:hero.safe,
    low:hero.low || hero.move && hero.move.name==='sweep'}
}

const free=f=>!f.down && !f.stun && !f.block && !f.move && !f.launch
const active=m=>m && m.age>=m.start && m.age<m.end
const intangible=f=>f.move && (f.move.name==='step' && active(f.move) ||
  f.move.name==='super' && f.move.age<f.move.start || f.move.age<f.move.blink)
const through=f=>f.move && (f.move.blink && f.move.age<=f.move.blink ||
  f.move.name==='step' && active(f.move) || f.move.name==='super' && f.skin==='lin' && f.move.age<f.move.end)

export class Duel {
  constructor(info, {round=1, retry=false, sound=()=>{}, onEvent=()=>{}}={}) {
    this.info=info
    this.sound=sound
    this.onEvent=onEvent
    this.script=lines[info.id]
    this.time=0
    this.elapsed=0
    this.seed=0x41a7+info.code.charCodeAt(2)*53+round*7
    this.result=null
    this.retriedSecond=round===2 && retry
    this.stats={hits:0,damage:0,guard:0,evades:0,chain:0,counters:0,breaks:0,perfect:true,signature:false,breakUlt:false}
    this.resetRound(round)
    this.scene(retry?'fight':'intro')
  }

  resetRound(round) {
    this.round=round
    this.p=fighter(round===2?'lin':this.info.hero,100,true)
    this.e=fighter(round===2?'staff':this.info.skin,this.info.hp,false)
    this.pair=[this.p,this.e]
    this.history=Array.from({length:25},()=>see(this.p))
    this.readAt=0
    this.plan=null
    this.buffer=null
    this.clinch=this.pursuit=this.signatureMove=this.toss=this.flurry=this.finisher=null
    this.signatureIntent=this.flurryWait=0
    this.flurryIntent=null
    this.jumpAt=-10
    this.throwIntent=false
    this.idle=this.freeze=this.shake=this.bannerTime=0
    this.effects=[]
    this.camera=0
    this.halfLine=0
    this.sinceBreak=Infinity
    this.summon=false
    this.visor=this.finishPosition=null
    this.rings=[]
  }

  random() {
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return this.seed/4294967296
  }

  scene(phase) {
    this.phase=phase
    this.age=this.lineAge=this.lineIndex=0
    this.buffer=null
    this.onEvent('phase',phase)
    if (phase==='fight') this.sound('rush')
    if (phase==='ko') {
      this.sound('barrageImpact')
      this.rings=[]
    }
    if (phase==='switch') this.sound('resonance')
    if (phase==='prize') this.sound('discovery')
  }

  get paired() { return this.clinch || this.pursuit || this.signatureMove || this.toss || this.flurry || this.finisher }

  get radioCall(){
    return this.info.id==='duel1' && this.phase==='intro' && this.line && this.line[0]==='林汐'
  }

  // In Qin's ending Lu runs into the ring during the sixth line.
  get canAdvanceLine() {
    return this.phase==='intro' || this.phase==='outro' &&
      !(this.info.ending && this.lineIndex===5 && this.lineAge<.86*60)
  }

  get line() {
    if (this.phase==='fight') return this.halfLine && !this.paired?this.script.half[0]:null
    if (this.phase==='trick') return this.age>=66 && this.age<168?this.script.feint[0]:null
    const dialogue=this.script[this.phase]
    return dialogue ? dialogue[this.lineIndex] : null
  }

  get score() {
    return this.stats.hits*50+this.stats.counters*100+this.stats.evades*50+
      this.stats.breaks*100+this.stats.chain*50+(this.result==='win'?2000+this.p.hp*10:0)
  }

  cutscene(press) {
    const {p,e,age,phase}=this
    const skip=press.has('confirm') || press.has('j') || press.has('k')
    if (phase==='ready') {
      if (age>=57) this.scene('fight')
    } else if (phase==='ko') {
      if(this.pursuit)this.stepPursuit()
      if (p.move) this.move(p,e)
      if (!e.hp && e.launch) this.fly(e)
      if(!e.hp && e.skin!=='staff' && !this.pursuit && !e.launch && !p.move && age>=18){
        // Finish on the same side of the ring as the last hit. The winner
        // lowers guard and steps away, without changing the scored position.
        if(!this.finishPosition){
          const dir=Math.sign(e.x-p.x) || p.face
          const ex=dir>0?Math.max(152,e.x):Math.min(360,e.x)
          const px=clamp(ex-dir*Math.max(151,Math.abs(e.x-p.x)),60,452)
          this.finishPosition={p:p.x,e:e.x,dir,px,ex,at:age}
        }
        this.camera*=.945
      }
      if (age<70) return
      if (!p.hp) return this.settle('lost')
      if (e.skin==='pilot') this.scene('switch')
      else this.scene('outro')
    } else if (phase==='catch') {
      const {fromP,fromE,dir,pivot}=this.catchStart
      const u=clamp(age/25,0,1)
      const k=u*u*(3-2*u)
      e.x=fromE+(pivot-fromE)*k
      p.x=fromP+(pivot+dir*50-fromP)*k
      if (age>=30) {
        // Stage the throw with enough space on its landing side, even in a corner.
        e.face=dir
        p.face=-e.face
        e.x=pivot
        this.startX=p.x=e.x+e.face*50
        this.exitX=e.x-e.face*127
        this.scene('trick')
        this.sound('redWarn')
      }
    } else if (phase==='trick') {
      // A scripted toss can never cost the second round. Its damage does not
      // count against a clean run; only hits taken under player control do.
      const k=clamp((age-10)/32,0,1)
      if (age<=42) {
        p.x=this.startX+(this.exitX-this.startX)*k
        p.y=Math.sin(k*Math.PI)*91
        if (age===42) {
          p.hp=Math.max(1,p.hp-18)
          p.face=Math.sign(e.x-p.x)
          e.face=-p.face
          this.impact(p.x,243,'#ffb980',15)
          this.sound('slam')
        }
      } else if (age===138) {
        e.face=p.face
        this.sound('ping')
      } else if (age>=161) {
        const leap=clamp((age-161)/23,0,1)
        p.x=this.exitX+(e.x-p.face*49-this.exitX)*leap
        p.y=42*Math.sin(leap*Math.PI*0.82)
        if (age===161) this.sound('cloak')
        if (age===184) {
          e.hp=0
          e.hit=12
          this.impact(e.x,187,p.color,22)
          this.sound('boot')
          this.freeze=10
          this.scene('ko')
        }
      }
    } else if (phase==='prize') {
      if (age>=127 || age>26 && skip) this.settle('win')
    } else {
      const text=this.line[1]
      this.lineAge+=tick
      if (phase==='switch') {
        if (!this.lineIndex && (this.lineAge===20 || this.lineAge===52)) this.sound('swish')
        if (this.lineIndex===1 && this.lineAge===51) this.sound('lunge')
        if (this.lineIndex===1 && this.lineAge===79) this.sound('latch')
        if (this.lineIndex===1 && this.lineAge===155) this.sound('ready')
        if (this.lineIndex===2 && this.lineAge===35) this.sound('latch')
      }
      const minimum=phase==='switch' ? [195,192,202,185][this.lineIndex] : 126
      if (this.canAdvanceLine && press.has('confirm')) {
        const reunion=phase==='outro' && this.info.ending && this.lineIndex<5
        this.lineIndex=reunion?5:this.script[phase].length
        this.lineAge=0
      } else if (this.lineAge>=Math.max(minimum,text.length*(this.info.ending?5.3:6.3)) ||
          this.canAdvanceLine && this.lineAge>7 && skip) {
        this.lineAge=0
        this.lineIndex++
        this.sound('clearTick')
      }
      if (this.lineIndex===this.script[phase].length) {
        if (phase==='outro') this.scene('prize')
        else {
          if (phase==='switch') this.resetRound(2)
          this.scene('ready')
        }
      }
    }
  }

  settle(result) {
    this.result=result
    this.scene('result')
    this.onEvent('result',result)
  }

  banner(text,color) {
    this.bannerText=text
    this.bannerColor=color
    this.bannerTime=42
  }

  impact(x,y,color,power,slamFrame=null) {
    this.shake=Math.max(this.shake,power*0.35)
    this.effects.push({x,y,color,power,age:0,slamFrame})
  }

  attack(f,spec,direction=f.face) {
    f.walk=0
    f.guard=false
    f.low=false
    const m=f.move={...spec,age:0,direction,contact:false,from:f.x}
    if (m.name==='step') {
      if (!f.hero) f.charge=0
      f.cd=72
      this.sound('dash')
    } else if (m.name==='super') {
      f.charge=0
      this.sound(f.skin==='lu'?'shield':'cloak')
      this.banner(f.skin==='lu'?'破浪七击':'折光连踢',f.color)
    } else if (m.level==='throw') this.sound('redWarn')
    else if (m.level==='break') this.sound('hammerWind')
    else if (m.blink) {
      m.to=ring(this.seenX+f.face*52)
      if (Math.abs(m.to-this.seenX)<36) m.to=ring(this.seenX-f.face*52)
      this.sound('cloak')
    } else if (m.name==='columns') {
      const center=clamp(this.history[(this.readAt+5)%25].x,140,372)
      this.rings=[0,1,-1].map((i,index)=>({x:center+i*83*f.face,when:[26,45,74][index],hit:false}))
      f.columnCd=460
      this.sound('resonance')
    } else if (m.tell) this.sound('rush')
    if (!f.hero) this.plan=null
    if (isAirStrike(m.name)) f.airUsed=true
    this.onEvent(f.hero?'attack':'enemy',m.name)
  }

  bufferKeys(keys,press) {
    if(this.pursuit)return queuePursuit(this.pursuit,press)
    if (this.paired) return
    const dx=axis(keys)
    const lin=this.p.skin==='lin'
    if (this.canStartSignature() && signatureKeys(lin,keys,this.p.face)===4) {
      if (signatureEdge(lin,press,this.p.face)) {
        this.signatureIntent=this.p.face
        this.flurryIntent=null
        this.throwIntent=false
        this.buffer=null
      }
      return
    }
    const key=['i','l','j','k','w'].find(k=>press.has(k))
    const low=keys.has('s')
    if (key) {
      const follow=this.e.launch && keys.has('w') && (key==='j' || key==='k')
      const jumpAttack=(press.has('w') || follow) && !low && key!=='i' && key!=='l' &&
        (keys.has('j')?'plunge':keys.has('k')?'air':null)
      this.buffer={key,axis:dx,low,left:8,jumpAttack}
    }
    if (key==='i' || key==='l') return
    if (throwInput(keys,press)) this.throwIntent=true
    const button=flurryInput(keys,press,dx)
    if (button) {
      if (this.e.launch && this.buffer && this.buffer.jumpAttack) this.buffer.axis=dx
      else this.flurryIntent={dx,button}
    }
  }

  input(keys) {
    const f=this.p, m=f.move
    const moves=playerMoves[f.skin]
    if (this.buffer && !f.stun && !f.block && !f.down) {
      const {key,axis:dir,low,jumpAttack}=this.buffer
      let next
      if (f.y>0) {
        if ((key==='j'||key==='k') && !f.airUsed && !m) next=airStrike(key)
      } else if (m && m.name==='recoil' && m.contact && this.e.launch && m.age>=m.end && jumpAttack) {
        const automatic=dir===f.face && !this.flurryWait
        this.pursuit=pursuitTrack(this.e,f.face,jumpAttack==='plunge'?'j':'k',automatic,
          f.skin==='lin',false,f.x,64,448,ringScale,Math.min(3,4-f.combo))
        this.e.launch=null
        this.lockPair(f.face)
        this.sound('takeoff')
        return
      } else if (!m || jumpAttack && m.age<m.start && !m.contact &&
          (jumpAttack==='air'?kickStart(m.name):punchStart(m.name))) {
        if (key==='w' || jumpAttack) {
          f.guard=f.low=false
          this.jumpAt=this.age
          f.vertical=jumpAttack?5.2:6.6
          f.speed=f.walk=dir*2.26
          this.sound('takeoff')
          this.buffer=null
          if (jumpAttack) this.attack(f,moves[jumpAttack])
          return
        }
        if (key==='l' && !f.cd) next='step'
        if (key==='j' || key==='k') next=groundStrike(key,dir,f.face,low,key==='j'?'jab':'kick')
        if (key==='i' && f.charge===100) next='super'
      } else if (m.contact && m.age>=m.end) {
        if (key==='j') {
          if (m.name==='jab' || m.forwardOpener && m.openerDamage && (!dir || dir===f.face) && !low && !jumpAttack) next='hook'
          if (m.name==='hook' && !m.blocked) next='smash'
        }
        if (key==='k') {
          if (m.name==='kick') next='heel'
          if (m.name==='jab' || m.name==='hook' && !m.blocked) next=low?'sweep':'kick'
        }
        if (key==='i' && f.charge===100 && (m.name==='hook' && !m.blocked || this.e.crack)) next='super'
      }
      if (next) {
        this.buffer=null
        this.attack(f,moves[next],next==='step' && dir?dir:f.face)
        if(next==='hook' && m && m.forwardOpener && f.skin==='lin')f.move.fromPalm=true
      }
    }
    if (!free(f) || f.y) return
    const dir=axis(keys)
    f.low=keys.has('s')
    f.guard=dir===-f.face
    f.walk=f.low?0:dir*(f.guard?1.25:f.skin==='lin'?2.65:2.35)
  }

  think() {
    const f=this.e
    if (!free(f)) return
    if (this.summon) {
      if (this.retreat>0) {
        const side=Math.sign(f.x-this.history[(this.readAt+5)%25].x)||-f.face
        f.walk=side*6
        f.guard=false
        this.retreat-=tick
        return
      }
      this.summon=false
      return this.attack(f,opponentMoves.columns)
    }
    if (!this.plan || this.plan.frames<=0) {
      // 17–24 ticks = 142–200 ms at 120 Hz. Never inspect the keyboard.
      const at=(this.readAt+25-17-Math.floor(this.random()*8))%25
      this.seenX=this.history[at].x
      this.plan=chooseAction(f,this.history[at],this.idle>=180,()=>this.random())
      f.reply=false
      if (this.plan.attack) return this.attack(f,opponentMoves[this.plan.attack])
    }
    const plan=this.plan
    plan.frames-=tick
    f.low=plan.type==='duck'
    f.guard=f.low || plan.type==='block' || plan.type==='advance'
    const fast=f.skin==='mist'||f.skin==='staff'
    const speed=fast?1.76:1.05
    f.walk=plan.type==='advance'?plan.facing*speed*0.65:plan.type==='walk'?plan.facing*speed:plan.type==='retreat'?-plan.facing*2.4:0
  }

  fly(f) {
    const lift=f.launch
    lift.frame+=tick
    f.y=launchLift(lift.frame,lift.initial,ringScale)
    f.x=ring(f.x+lift.dx*launchTravel*ringScale*tick/launchFrames)
    if (lift.frame===launchFrames) {
      f.launch=null
      f.down=16
      f.stun=0
      this.impact(f.x,247,'#c1b4a3',4)
      this.sound('landing')
    }
  }

  move(f,target,holdOpener=false) {
    const m=f.move
    if (m && !holdOpener) {
      m.age+=tick
      // A connected palm plants the lead foot and draws back the rear
      // foot. A miss or a block still leaves Qin in reach for the punish.
      if (m.name==='palm' && m.contact && !m.blocked && m.age>=m.end)f.x-=m.direction*1.5*tick
      if (m.name==='back' && m.age<=m.start) f.x-=f.face*16*tick/m.start
      if (m.name==='step' && active(m)) f.x+=m.direction*(f.skin==='lin'?119:102)*tick/14
      if (m.name==='super' && f.skin==='lin' && m.age<=8)
        f.x+=m.direction*13.5*tick
      if (m.aerial) {
        if (m.age<=22) {
          f.y=Math.sin(Math.PI*m.age/22)*69
          f.x+=m.direction*tick*3.85
        }
      } else if (m.blink) {
        if (m.age===m.blink) {
          f.x=m.to
          f.face=Math.sign(target.x-f.x)||-f.face
          this.impact(f.x,209,f.color,5)
        }
      } else if (m.travel && active(m) && !m.contact) f.x+=m.direction*m.travel*tick/(m.end-m.start)
      else if (m.name==='columns') {
        for (const r of this.rings) if (m.age===r.when) this.sound('beam')
      } else if (m.age<=m.start && m.name!=='back' && m.name!=='step' &&
          !isAirStrike(m.name) && m.name!=='super' && m.level!=='throw') {
        const distance=m.advance || (m.heavy || m.level==='break'?11:6)
        f.x+=m.direction*distance*tick/m.start
      }
      // The cloth or blade leads contact. Facing and hit timing stay on the active frame.
      if (m.name!=='step' && m.name!=='columns' && m.age===Math.max(tick,m.start-(m.light?4:7))) {
        const blade=f.skin==='mist' && m.name!=='dive'
        this.sound(blade?'twinAir':m.light?'swish':'lunge')
      }
      if (m.age===m.start && m.name==='super' && f.skin==='lin') f.face=Math.sign(target.x-f.x)||f.face
      if (m.next && m.age>=m.end+3) this.attack(f,opponentMoves[m.next])
      else if (m.name==='anchor' && f.half && m.age===m.end+3) this.attack(f,opponentMoves.reverse)
      else if (m.age>=m.duration && !isAirStrike(m.name)) {
        if (m.name==='columns') this.rings=[]
        if (m.name==='step' && m.crossed) {
          f.backHit=23
          f.blinkCounter=m.signature
        }
        f.move=null
        if (!f.hero && m.name==='step') f.reply=true
        else if (!f.hero) this.plan=m.contact && !m.blocked?null:{type:'idle',frames:6}
      }
    }
    if (f.launch) this.fly(f)
    else if (f.y>0 || f.vertical) {
      if (!m || !m.aerial) {
        if (m && m.name==='plunge' && m.age>=m.start) f.vertical=Math.min(f.vertical,m.age>=m.end?-6:-1.35)
        f.vertical-=0.24*tick
        f.y=Math.max(0,f.y+f.vertical*tick)
        if (f.airUsed && m) f.x+=f.speed*tick
        if (!f.y) {
          f.vertical=0
          f.airUsed=false
          if (m && isAirStrike(m.name)) {
            f.move=null
            f.stun=4
          }
          this.impact(f.x,247,'#cbc8b5',2)
        }
      }
    }
    if (!f.stun && !f.down) f.x+=f.walk*tick
    f.x=ring(f.x+f.velocity*tick)
    f.velocity*=0.87
  }

  space() {
    const {p,e}=this
    if (p.move && p.move.name==='step' && active(p.move) && (e.x-p.x)*e.face>0) {
      p.move.crossed=true
      if (e.move && e.move.name==='dash' && e.move.age<e.move.end) p.move.signature=true
    }
    if (through(p) || through(e) || p.thrown || e.thrown) return
    const gap=Math.abs(p.x-e.x)
    if (gap>=41) return
    const side=Math.sign(e.x-p.x)||p.face
    const mid=clamp((p.x+e.x)/2,56.5,455.5)
    p.x=mid-20.5*side
    e.x=mid+20.5*side
  }

  gain(f,n) {
    const was=f.charge
    f.charge=Math.min(100,f.charge+n)
    if (was<100 && f.charge===100 && f.hero) this.sound('ready')
  }

  contact(f,target) {
    const m=f.move
    if (!active(m) || m.contact || m.name==='step') return
    const gap=(target.x-f.x)*f.face
    const burst=m.name==='super'
    if (m.name==='columns') {
      for (const r of this.rings) if (!r.hit && m.age>=r.when && m.age<r.when+6 && Math.abs(target.x-r.x)<26) {
        r.hit=true
        this.hit(f,target,m)
      }
      return
    }
    // A 25 px step spans twelve fractional updates. Count the exact tip.
    if (gap>m.reach+1e-7 || gap<(burst?-m.reach:-8)) return
    if (target.launch && (m.name==='recoil' || m.level==='low')) return
    if (m.level==='low' && target.y>13 || m.level==='throw' && target.y>0) return
    if (target.y-f.y>(m.anti || burst?103:56) || f.y-target.y>74) return
    if (m.level==='high' && f.y<6) return
    if (m.aerial && target.move && target.move.anti && target.move.age>=4 && target.move.age<=12) return
    this.hit(f,target,m)
  }

  hit(f,t,m) {
    if (t.down || t.safe || !t.hp) return
    if (intangible(t)) {
      if (t.hero && t.move.name==='step' && !t.move.evaded) {
        this.gain(t,15)
        t.move.evaded=true
        this.stats.evades++
        this.onEvent('evaded',m.name)
      }
      return
    }
    // I requires a real opening contact. Guard and shoulder armour cannot
    // stop it, but a miss, a protected get-up and a timed dodge still can.
    if (m.name==='super') return this.beginFinisher()
    const counter=t.move && t.move.age<t.move.start || f.backHit ||
      (m.name==='back'||m.name==='recoil') && t.move && (t.move.travel || t.move.aerial) && active(t.move)
    const cue=(f.hero?unarmedHit:opponentHit)[m.name]
    const canGuard=m.level==='mid' || m.level==='high' && !t.low || m.level==='low' && t.low
    const front=(f.x-t.x)*t.face>=0
    this.idle=0
    if (m.name!=='columns') m.contact=true
    const height=m.forwardOpener ? (f.skin==='lin'?60:64) : f.skin==='lu' && m.name==='jab'?69:55
    const x=t.x+t.face*13,y=248-t.y-(m.level==='low'?19:t.low?39:height)
    if (front && t.guard && canGuard) {
      m.blocked=true
      t.block=m.name==='sweep'?6:m.name==='smash'?13:m.name==='heel'?6:m.name==='hook'?2:m.light?8:13
      const readEnd=t.patternCount>=3 && (['drive','heel','knee'].includes(m.name) ||
        m.name==='jab' && t.patternCount%3===0)
      if (!t.hero && (readEnd || ['hook','smash'].includes(m.name) || m.name==='heel' && this.random()>0.3 || m.name==='sweep')) {
        this.plan=null
        t.reply=true
      }
      t.walk=0
      t.velocity=-t.face*(m.name==='shoulder'?6:m.heavy?1.3:0.75)
      if (t.hero) this.stats.guard++
      this.gain(t,6)
      this.impact(x,y,'#e3f8ff',4)
      this.sound(cue,0,true)
      this.onEvent('block',m.name)
      this.freeze=3
      if (m.heavy) {
        t.braced++
        t.braceTimer=88
        if (t.braced===3) {
          t.braced=t.block=0
          t.guard=t.low=false
          t.stun=t.crack=48
          this.stats.breaks++
          this.sinceBreak=0
          this.freeze=8
          this.impact(x,y,'#ff954c',13)
          this.sound('shortCircuit')
          this.banner('GUARD BREAK!','#ff9965')
          this.onEvent('break',m.name)
        }
      } else t.braced=0
      return
    }
    if(m.level==='throw')return this.startClinch(f,t,m)
    if (f.hero) {
      t.reply=false
      if (m.name==='sweep' && t.guard && !t.low) this.onEvent('sweep','standing')
      if (f.blinkCounter && f.backHit) this.stats.signature=true
      if (counter) {
        this.stats.counters++
        this.banner('COUNTER!','#ffdf69')
        if (m.name==='back') this.onEvent('back','counter')
      }
      this.stats.hits++
    } else this.stats.perfect=false
    f.blinkCounter=false
    f.backHit=0
    const damage=Math.round(m.damage*(counter && f.hero?1.25:1))
    const finale=this.deduct(f,t,m.name,damage)
    this.gain(f,m.energy || 8)
    f.combo=f.comboTime?f.combo+1:1
    f.comboTime=28
    t.comboTime=0
    if (f.hero) this.stats.chain=Math.max(f.combo,this.stats.chain)
    const power=m.name==='back' || m.name==='recoil'
    t.hit=m.light?5:7
    this.freeze=m.light?3:power?7:5
    this.impact(x,y,f.color,m.light?6:power?13:11)
    const armored=t.move && t.move.armor && t.move.age<t.move.end
    this.sound(cue,0,Boolean(armored))
    if (m.name==='recoil' && !armored && !finale && f.combo<4) {
      t.launch={frame:0,initial:t.y,dx:f.face}
      f.comboTime=launchFrames+2
    }
    if (this.afterDamage(t,finale)) return
    if (armored) {
      t.move.armor--
      return
    }
    if (f.hero && punchStart(m.name)) m.openerDamage=damage
    if (!t.hero) {
      this.plan=null
      this.rings=[]
    }
    t.move=null
    t.guard=t.low=false
    t.walk=t.braced=t.block=t.crack=0
    t.stun=m.light?15:m.push?11:16
    t.jabRecoil=Boolean(m.forwardOpener && !t.y)
    t.velocity=m.name==='recoil'?0:f.face*(m.push || 8)*0.26
    if (t.launch) t.vertical=0
    if (m.push && (t.x+f.face*m.push>476 || t.x+f.face*m.push<36))
      f.velocity=-f.face*m.push*0.2
    if (m.down || f.combo>=4 || t.y>0 && m.anti) {
      t.launch=null
      t.down=30
      t.stun=0
      t.vertical=2.5
      t.velocity=f.face*(m.push || 40)*0.26
      f.comboTime=0
    }
  }

  startClinch(f,t,m) {
    // Shen lifts then slams forward. Qin plants a foot and turns the
    // attacker over his shoulder. Keep both feet inside the ropes.
    const qin=m.name==='toss'
    const dir=f.face
    const end=qin?-dir:dir
    const pivot=end>0?Math.min(f.x,380):Math.max(f.x,132)
    this.clinch={age:0,from:f.x,victim:t.x,dir,end,pivot,qin}
    this.plan=this.buffer=t.move=null
    t.guard=t.low=false
    t.walk=t.velocity=t.vertical=t.stun=t.block=f.velocity=0
    f.comboTime=t.comboTime=0
    this.stats.perfect=false
    this.impact(t.x-dir*9,198,f.color,4)
    this.freeze=3
    this.sound('grip')
  }

  stepClinch(){
    const {e,p,clinch:g}=this
    const a=g.age+=tick
    const m=e.move
    m.age+=tick
    const brace=clamp(a/13,0,1)
    e.x=g.from+(g.pivot-g.from)*brace*brace*(3-2*brace)
    const grip=clamp(a/6,0,1)
    const lift=clamp((a-4)/10,0,1)
    const slam=clamp((a-14)/9,0,1)
    const close=(g.victim-g.from)*(1-grip)+g.dir*29*grip
    const swing=close*(1-lift)+g.end*(5*lift+77*slam*slam)
    p.x=ring(e.x+swing)
    const high=g.qin?66:89
    p.y=high*Math.sin(lift*Math.PI*.5)*(1-slam*slam)
    if(a===10)this.sound('lunge')
    if(a===14)e.face=g.end
    if(a<23)return
    this.clinch=null
    p.face=-g.end
    p.y=0
    p.down=10
    p.thrown=true
    p.hit=7
    this.gain(e,8)
    this.impact(p.x,244,e.color,15)
    this.freeze=6
    this.sound('slam')
    this.afterDamage(p,this.deduct(e,p,m.name,m.damage))
  }

  timers(f) {
    f.hit=decay(f.hit)
    f.stun=decay(f.stun)
    if (!f.stun) f.jabRecoil=false
    f.block=decay(f.block)
    f.crack=decay(f.crack)
    f.cd=decay(f.cd)
    f.safe=decay(f.safe)
    f.columnCd=decay(f.columnCd)
    f.comboTime=decay(f.comboTime)
    f.backHit=decay(f.backHit)
    f.braceTimer=decay(f.braceTimer)
    if (!f.braceTimer) f.braced=0
    if (f.down) {
      f.down=decay(f.down)
      if (!f.down) {
        f.thrown=false
        f.safe=27
        f.y=f.vertical=0
      }
    }
  }

  // Special hits obey the same damage, second-round catch and KO rules
  // as the ordinary strikes. Their timing and movement stay on a single track.
  deduct(f,t,name,damage,priorDamage=0) {
    const before=t.hp
    const finale=t.skin==='staff' && t.hp-damage<=7
    t.hp=finale?7:Math.max(0,t.hp-damage)
    if (f.hero) this.stats.damage+=before-t.hp
    this.onEvent('hit',{hero:f.hero,name,damage:before-t.hp,hp:t.hp})
    // Round the defender's energy across the whole string.
    this.gain(t,Math.ceil((priorDamage+damage)*.9)-Math.ceil(priorDamage*.9))
    return finale
  }

  afterDamage(t,finale) {
    if (finale || !t.hp) {
      if (finale) this.pursuit=t.launch=null
      this.rings=[]
      this.halfLine=this.bannerTime=0
      this.plan=this.signatureMove=this.toss=this.flurry=this.finisher=null
      for (const actor of this.pair) {
        actor.guard=actor.low=false
        const m=actor.move
        if(this.pursuit)continue
        if (actor.hero && !t.hero && !finale && m && (m.name==='recoil' || m.name==='back' || m.forwardOpener)) continue
        actor.move=null
        actor.walk=actor.velocity=actor.vertical=actor.y=0
      }
      if(finale){
        const dir=Math.sign(this.p.x-this.e.x) || -this.p.face
        this.catchStart={fromP:this.p.x,fromE:this.e.x,dir,
          pivot:clamp(this.e.x,dir>0?185:116,dir>0?396:327)}
      }
      this.scene(finale?'catch':'ko')
      return true
    }
    if (!t.hero && !t.half && t.hp<=t.max/2) {
      t.half=true
      if(t.skin==='anchor')this.visor={at:this.time,x:t.x+t.face*12,y:248-t.y-(this.paired?52:88),dir:t.face}
      this.onEvent('half',t.skin)
      if (t.skin!=='pilot') {
        this.halfLine=168
        this.hitCue=t.skin
        this.sound(t.skin==='anchor'?'shortCircuit':'resonance')
        if (t.skin==='staff') {
          this.summon=true
          this.retreat=20
        }
      }
    }
    return false
  }

  inReach(dx,reach) {
    const {p,e}=this
    const gap=(e.x-p.x)*dx
    return gap>=0 && gap<=reach && !e.y && !e.launch && !e.safe && !e.down && !intangible(e) &&
      !(e.move && e.move.armor && e.move.age<e.move.end)
  }

  canStartSignature() {
    const p=this.p
    return !p.y || p.skin==='lin' && p.vertical>0 && this.age-this.jumpAt<=jumpWindow
  }

  startSpecial() {
    const {p,e,flurryIntent,throwIntent,signatureIntent}=this
    this.signatureIntent=0
    this.flurryIntent=null
    this.throwIntent=false
    if (p.stun || p.block || p.down) return
    const m=p.move
    const lin=p.skin==='lin'
    if (signatureIntent===p.face && this.canStartSignature() && this.inReach(p.face,101) &&
        (!m || signatureOpener(lin,m.name) && !m.contact && m.age<m.start)) {
      const blocked=(e.guard || e.block>0) && !e.low && (p.x-e.x)*e.face>=0
      this.signatureMove=signatureTrack(lin,p.face,p.x,e.x,66,446,2.1,p.y,e.hp,40,blocked,e.skin==='staff'?7:0)
      this.sound('lunge')
      this.onEvent('attack',this.signatureMove.move.action)
      this.lockPair(p.face)
      if (blocked) e.guard=true
      return
    }
    if (flurryIntent && !this.flurryWait && this.inReach(flurryIntent.dx,96) &&
        (!m || flurryOpener(flurryIntent.button,m.name) && !m.contact && m.age<m.start) &&
        (!p.y || p.vertical>0 && this.age-this.jumpAt<=6)) {
      const {dx,button}=flurryIntent
      const form=flurryForm(button,lin),gap=form.gap*ringScale
      // Reserve space for the full prone and airborne silhouettes at the rail.
      const freeSpace=(dx>0?448-p.x:p.x-64)-gap
      const start=Math.min(freeSpace,Math.max(0,(e.x-p.x)*dx-gap))
      this.flurry={dx,form,from:p.x,tx:e.x,fromY:p.y,start,travel:Math.min(202,freeSpace-start),
        guarded:e.guard || e.block>0,count:0,age:0,frame:0,release:false}
      this.sound('lunge')
      this.onEvent('attack','flurry')
    } else if (throwIntent && !p.y && (!m || punchStart(m.name) && m.age<=6 && (!m.contact || m.openerDamage)) &&
        !e.guard && !e.block && this.inReach(p.face,62)) {
      this.toss=throwTrack(p.skin==='lin',p.face,p.x,e.x,64,448,2.1)
      this.toss.damage=19-(m && m.contact?m.openerDamage:0)
      this.toss.energy=12-(m && m.contact?m.energy:0)
      this.banner(this.toss.name,p.color)
      this.sound('swish')
      this.onEvent('attack','backThrow')
    } else return
    this.lockPair((this.toss || this.flurry).dx)
  }

  lockPair(dx) {
    const {p,e}=this
    this.plan=this.buffer=null
    this.rings=[]
    this.idle=0
    p.face=dx
    e.face=-p.face
    for (const f of this.pair) {
      f.guard=f.low=f.reply=f.airUsed=f.blinkCounter=false
      f.move=null
      f.walk=f.velocity=f.vertical=f.speed=f.braced=f.stun=f.block=f.crack=f.backHit=0
    }
  }

  beginFinisher() {
    const {p,e}=this
    e.launch=null
    if ((p.blinkCounter && p.backHit) || (e.move && e.move.name==='shoulder' && e.move.age<e.move.end))
      this.stats.signature=true
    if (this.sinceBreak<=51) this.stats.breakUlt=true
    this.finisher=finisherTrack(p,e)
    this.lockPair(this.finisher.dx)
    this.stepFinisher()
  }

  stepFinisher() {
    const {finisher:s,p,e}=this
    const hit=sampleFinisher(s,p,e)
    if (hit) {
      this.countSpecial()
      const finale=this.deduct(p,e,'super',hit.damage,s.damage-hit.damage)
      this.freeze=hit.stop
      // Preserve the ground contact pose if this hit ends the round.
      const slamFrame=hit.shield ? s.keys[s.index] : null
      this.impact(e.x+e.face*13,248-e.y-hit.height,p.color,hit.power,slamFrame)
      this.sound(hit.cue)
      if (this.afterDamage(e,finale)) return
    }
    if (s.index===s.keys.length-1) {
      this.finisher=null
      e.down=16
      p.comboTime=0
    } else s.frame+=tick
  }

  countSpecial() {
    const {p,e}=this
    this.idle=0
    this.stats.hits++
    p.combo=p.comboTime?p.combo+1:1
    p.comboTime=28
    e.comboTime=0
    this.stats.chain=Math.max(p.combo,this.stats.chain)
  }

  specialHit(name,damage,energy,guarded,last) {
    const {p,e}=this
    this.countSpecial()
    const finale=this.deduct(p,e,name,damage)
    this.gain(p,energy)
    const slam=name==='backThrow'
    this.freeze=slam?6:last?5:1
    e.hit=last?6:3
    this.impact(e.x+(slam?0:e.face*15),slam?242:(name==='flurry'?187:198)-e.y,guarded?'#b6ecff':p.color,slam?19:last?12:5)
    if(slam)this.sound('slam')
    else this.sound(flurryHit(this.flurry.form.button,this.flurry.count,last),0,guarded)
    this.afterDamage(e,finale)
  }

  stepSignatureMove() {
    const {p,e,signatureMove:s}=this
    const beat=stepSignature(s,tick,e.hp)
    // After recognising a repeated high opener, start a visible reply as
    // the attacker recoils. Even the fastest reply leaves five free frames
    // after the original 27-frame guard sequence. No input is read here.
    if(s.blocked && s.frame===11 && e.pattern==='signature' && e.patternCount>=2) {
      s.reply=opponentMoves[({anchor:'slide',mist:'pierce',pilot:'shoulder',staff:'staff'})[e.skin]]
    }
    if(s.reply) {
      const u=clamp((s.frame-11)/14,0,1)
      const gap=Math.abs(s.ex-s.px)
      const reach=gap+Math.max(0,(e.skin==='staff'?85:141)-gap)*u*u*(3-2*u)
      const mid=(s.px+s.ex)*.5
      const focus=clamp(mid,48+reach*.5,464-reach*.5)
      s.px=focus-s.dx*reach*.5
      s.ex=focus+s.dx*reach*.5
      if(s.frame===s.end-s.reply.start+5)this.attack(e,s.reply)
      else if(e.move)e.move.age+=tick
    }
    p.x=s.px
    p.y=s.lift
    p.face=s.lin && !s.blocked && s.frame>=20?-s.dx:s.dx
    e.face=-p.face
    e.x=s.ex
    e.y=s.enemyLift
    if (beat && beat.blocked) {
      this.freeze=2
      this.impact(e.x-24*s.dx,193,'#87e4ff',6)
      this.sound(beat.cue,0,true)
    } else if (beat) {
      if (beat.first) {
        this.banner(s.move.title,p.color)
        if (s.lin) this.bannerTime=17
      }
      this.countSpecial()
      s.finale=this.deduct(p,e,s.move.action,beat.damage,beat.prior)
      if (s.lin?beat.last:beat.first) this.onEvent(s.move.event,this.round)
      this.freeze=beat.pause
      e.hit=beat.last?6:2
      this.shake=beat.first?2.4:beat.last?3.7:1.15
      this.sound(beat.cue)
      // Finish the last recoil and separate the pair before the KO cut.
      if (e.hp && !s.finale) this.afterDamage(e,false)
    }
    if (s.frame<s.end) return
    this.signatureMove=null
    if (s.finale || !e.hp) return this.afterDamage(e,s.finale)
    if (!s.blocked)e.down=17
    else if (!s.reply) { e.guard=true; e.block=6; e.reply=true }
    p.comboTime=0
  }

  stepThrow() {
    const {p,e,toss:s}=this
    const done=sampleThrow(s,s.frame+tick)
    if (s.whoosh) this.sound('swish')
    p.x=s.px
    e.x=s.ex
    e.y=Math.max(0,s.height-38)
    if (s.frame===s.release) {
      p.face=-s.dx
      e.face=s.dx
      this.sound('lunge')
    }
    if (s.frame===s.impact) {
      this.onEvent('throwLanded')
      this.specialHit('backThrow',s.damage,s.energy,false,true)
    }
    if (done) {
      this.toss=null
      e.down=17
      p.stun=4
      p.comboTime=0
    }
  }

  stepPursuit() {
    const {p,e,pursuit:s}=this
    const impact=stepPursuit(s,tick)
    p.x=s.x
    p.y=s.lift
    e.x=s.ex
    e.y=s.enemyLift
    if (impact) {
      this.countSpecial()
      if(s.count===1)this.banner(s.label,p.color)
      const damage=pursuitDamage(s,true)
      const airborne=p.y>0 && e.y>0
      const finale=this.deduct(p,e,'pursuit',damage,s.spent)
      s.spent+=damage
      this.gain(p,pursuitEnergy(s))
      if(!e.hp) {
        releasePursuit(s)
        if(airborne)this.onEvent('airKO')
      }
      e.hit=5
      this.freeze=s.release?5:s.sequence?1.5:3
      this.impact(e.x-s.dx*15,(s.handFlurry?187:207)-e.y,p.color,s.release?13:6)
      this.sound(s.sequence?flurryHit(s.last,s.count,s.release):s.last==='k'?'kick':'punch')
      if(this.afterDamage(e,finale))return
    }
    if (!s.done)return
    this.pursuit=null
    if (s.sequence && s.count)this.flurryWait=flurryCooldown*60
    p.comboTime=0
    p.stun=4
    if(e.hp)e.down=16
  }

  stepFlurry() {
    const {p,e,flurry:s}=this
    const {dx,guarded,form}=s
    const {gap,beats}=form
    const frame=s.frame+=tick
    if (s.release) {
      s.age=frame-53
      const k=s.age/17
      p.y=(kickLift(53)+3)*ringScale*(1-k*k)+6*Math.sin(k*Math.PI)
      e.x=clamp(s.exit+dx*(guarded?22:54)*k,64,448)
      e.y=0
      if (k>=1) {
        this.flurry=null
        this.flurryWait=flurryCooldown*60
        p.comboTime=p.y=e.y=0
        if (guarded) {e.block=6;e.guard=true;e.reply=true}
        else e.down=22
        p.stun=5
      }
      return
    }
    const first=Math.min(1,frame/9)
    const step=first*first*(3-2*first)
    const travel=dx*s.travel*retreat(frame,beats)
    p.x=s.from+dx*s.start*step+travel
    p.y=s.fromY*(1-step)+(kickLift(frame)+3)*ringScale*step
    e.x=s.tx+(s.from+dx*(s.start+gap*ringScale)-s.tx)*step+travel
    e.y=0
    s.age+=tick
    if (frame!==beats[s.count]) return
    s.age=0
    s.count++
    if (s.count===1) {
      if(form.button==='k')this.onEvent('flurryLanded')
      this.banner(form.label,p.color)
    }
    s.release=s.count===beats.length
    if (s.release) s.exit=e.x
    const damage=guarded ? [2,1,2,2,2,3] : [3,3,4,4,4,6]
    this.specialHit('flurry',damage[s.count-1],guarded?1:2,guarded,s.release)
  }

  tick(keys,press) {
    if (this.result) return
    this.time+=1/120
    if (this.phase==='fight') {
      this.elapsed+=1/120
      this.bufferKeys(keys,press)
      this.sinceBreak+=tick
    }
    if (this.freeze) {
      this.freeze=decay(this.freeze)
      return
    }
    this.age+=tick
    for (const fx of this.effects) fx.age+=tick
    while (this.effects.length && this.effects[0].age>23) this.effects.shift()
    this.shake*=0.9
    const {p,e}=this
    for (const f of this.pair) if (!f.hit) f.red=Math.max(f.hp,f.red-0.46)
    if (this.phase!=='fight') {
      for (const f of this.pair) f.hit=decay(f.hit)
      return this.cutscene(press)
    }
    this.idle+=tick
    this.bannerTime=decay(this.bannerTime)
    if (!this.paired) this.halfLine=decay(this.halfLine)
    this.timers(p)
    this.timers(e)
    this.flurryWait=decay(this.flurryWait)
    const busy=this.paired
    if (!busy && free(p) && !p.y) p.face=Math.sign(e.x-p.x)||p.face
    if (!busy && free(e) && !e.y) e.face=Math.sign(p.x-e.x)||e.face
    this.history[this.readAt]=see(p,this.signatureMove)
    readPattern(e,this.history[(this.readAt+5)%25].opening)
    if (!busy) this.think()
    this.readAt=(this.readAt+1)%25
    if (!busy) this.startSpecial()
    if (this.paired) {
      if (this.clinch) this.stepClinch()
      else if (this.pursuit) this.stepPursuit()
      else if (this.signatureMove) this.stepSignatureMove()
      else if (this.toss) this.stepThrow()
      else if (this.flurry) this.stepFlurry()
      else this.stepFinisher()
      this.camera*=0.94
      return
    }
    this.input(keys)
    if (this.buffer && (this.buffer.left-=tick)<=0) this.buffer=null
    const m=p.move
    const waiting=m && this.canStartSignature() && !m.contact && m.age+tick===m.start &&
      this.inReach(p.face,101) && holdOpener(p.skin==='lin',m,keys,p.face,tick)
    const px=p.x,ex=e.x
    this.move(p,e,waiting)
    this.move(e,p)
    this.space()
    stepFeet(p,free(p) && !p.y && p.walk ? (p.x-px)*p.face : 0,p.guard?46:duelScale*footCycle)
    stepFeet(e,free(e) && !e.y && e.walk ? (e.x-ex)*e.face : 0,e.skin==='mist'?60:54)
    this.contact(p,e)
    if (this.phase==='fight') this.contact(e,p)
    this.camera+=(clamp(((p.x+e.x)/2-256)*0.12,-10,10)-this.camera)*0.055
  }
}
