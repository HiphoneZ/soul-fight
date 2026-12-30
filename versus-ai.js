import { LEFT,RIGHT,pad } from './versus-match.js'
import { moves } from './versus-moves.js'

// Reactions are in 60 Hz design frames. Nothing below changes a move's
// frame data, the life bars, momentum, armour, or the result of a hit.
const behaviour=[
  {delay:14,jitter:5,think:9,rest:8,guard:.49,dodge:.32,punish:.36,link:.60,adapt:.02,super:.42},
  {delay:11,jitter:3,think:7,rest:5,guard:.65,dodge:.52,punish:.48,link:.75,adapt:.14,super:.61},
  {delay:10,jitter:3,think:5,rest:3,guard:.70,dodge:.61,punish:.67,link:.83,adapt:.36,super:.77},
  {delay:9,jitter:3,think:4,rest:2,guard:.78,dodge:.72,punish:.83,link:.91,adapt:.61,super:.87}
]
const {a:A,d:D,w:W,s:S,j:J,k:K,l:L,i:I}=pad
const ahead=face=>face>0?D:A
const direction=(x,y)=>x<y?D:A
const edgeDist=x=>Math.min(x-LEFT,RIGHT-x)
const direct=(f,back)=>ahead(back?-f.face:f.face)
const weapons=new Set(['mist','helan','staff','instructor','captain'])
export const strategies=['adapt','rush','counter','keep','throw','jump','repeat']

// Only project information the other side can see on the canvas. The
// history contains numbers and booleans, never fighters or input buffers.
function observe(v,f,shot,observerX){
  const m=f.move
  v.x=f.x
  v.y=f.y
  v.air=f.y>0
  v.closing=f.walk*f.face>0
  v.rising=f.vy>0
  v.guard=f.guard
  v.low=f.low
  v.charge=f.charge
  v.down=!!(f.down||f.launch)
  v.safe=!!f.safe
  v.busy=!!(f.stun||f.block||f.cooling)
  v.open=!!(f.cooling||m && m.age>=m.end)
  v.wind=!!(m && m.age<m.start)
  v.attack=m&&m.phase&&m.age<21?'mist':m&&m.name
  v.serial=f.serial
  v.linked=!!(m&&m.linked)
  v.kind=m&&m.level
  v.reach=v.attack==='mist'?78:m?m.reach:0
  v.forward=m&&m.advance||0
  v.early=!!(m&&m.age<m.start+3)
  v.chain=!!(m&&(m.light||m.name==='kick'))
  v.danger=!!(m && m.age<m.end && m.name!=='step' && m.level!=='counter' && m.level!=='vent')
  v.visible=!(m&&m.phase&&m.age>5&&m.age<21)
  v.side=v.visible?Math.sign(v.x-observerX):0
  v.phase=!!(m&&m.phase)
  v.flash=!!(m&&m.level==='signal')
  v.mark=v.flash?m.marks[Math.min(m.fired,m.marks.length-1)]:-1
  v.shot=!!shot
}

export class Computer{
  constructor(level,seed,style='adapt'){
    this.skill=level
    this.rule=behaviour[level]
    this.seed=seed>>>0
    this.style=style
    this.memory={air:0,low:0,guard:0,mash:0}
    this.last=''
    this.streak=0
    this.read=0
    this.delay=this.rule.delay+Math.floor(this.rand()*this.rule.jitter)
    this.frames=Array.from({length:this.delay+1},()=>({}))
    this.delayCount=0
    this.wait=this.delay
    this.hold=0
    this.serial=0
    this.reply=0
    this.finish=0
    this.repeat=0
    this.lastAttack=0
    this.pattern=0
    this.queued=0
    this.blockReply=0
    this.stepIn=0
    this.blockUntil=0
    this.blocks=0
    this.expected=null
    this.expires=0
    this.fogUntil=0
    this.beforeMist=0
    this.lastSide=0
    this.crosses=0
  }
  rand(){
    // Seeded decisions allow a failed bout to be replayed from inputs.
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return this.seed/4294967296
  }
  chance(p){return this.rand()<p}
  pick(...items){return items[Math.floor(this.rand()*items.length)]}
  for(frames,held){this.wait=frames;return this.hold=held}
  tap(mask){
    this.hold=0
    this.wait=this.rule.think
    return mask
  }
  remember(v){
    const h=this.memory
    const blend=(old,condition)=>old*.85+Number(condition)*.15
    h.air=blend(h.air,v.air)
    h.low=blend(h.low,v.low)
    h.guard=blend(h.guard,v.guard)
    if(v.phase&&!v.visible)this.fogUntil=this.delayCount+350
    if(v.serial!==this.serial&&v.attack&&!v.linked){
      this.streak=v.attack===this.last?this.streak+1:1
      this.serial=v.serial
      h.mash=blend(h.mash,v.attack===this.last)
      this.last=v.attack
      this.expires=this.delayCount+88
      this.expected=this.streak>=2&&this.chance([.04,.25,.62,.94][this.skill])?
        {name:v.attack,kind:v.kind,reach:v.reach+Math.max(0,v.forward),phase:v.phase,chain:v.chain,forward:v.forward}:null
    }
  }
  // Hit confirms are based on the computer's own contacts and do not
  // inspect the opponent. A decision to continue the string is made once.
  follow(p,m){
    const q=this.rule
    if(!m.contact||m.age<m.end-2||this.reply===p.serial)return 0
    const hero=p.hero,dir=direct(p),back=direct(p,true)
    if(this.finish>m.age)return 0
    this.reply=p.serial
    // Basic twin-blade pressure is easy even for a novice. Delaying or
    // withdrawing the second cut is a separate, harder decision.
    const confirm=p.skin==='instructor'&&m.light&&m.name!=='hook'?Math.max(.84,q.link):q.link
    if(!this.chance(confirm))return 0
    const id=p.skin
    if(m.launch&&!m.guarded){
      if(hero&&!p.flurry&&this.chance(.77))return W|dir|this.pick(J,K)
      if(id==='lin'&&this.chance(.23))return W|dir
      return W|this.pick(J,K)
    }
    if(m.name==='hook'){
      if(id!=='staff'&&p.charge===100&&!m.guarded&&this.chance(q.super))return I
      if(id==='helan'&&!m.guarded&&p.heat>=54)return K
      if(id==='staff'){
        const cautious=this.delayCount<this.fogUntil&&this.chance(q.guard)
        if(cautious)return this.pick(J,J,S|K)
        return !m.guarded&&this.chance(.63)?J:this.pick(S|K,K)
      }
      return this.chance(.72)?J:S|K
    }
    if(m.name==='jab'||m.name==='drive'&&m.light){
      if(id==='staff')return J
      if(id==='instructor'){
        if(this.chance(.40)){
          this.reply=0
          this.finish=m.end+6.5
          this.queued=J
          return 0
        }
        if(m.guarded&&this.chance(.33))return back|J
      }
      return m.guarded?this.pick(S|K,J,K):this.pick(J,J,J,K,S|K)
    }
    if(m.name==='kick')return K
    return 0
  }
  attack(p,v,d,punish,adapt){
    const dir=direct(p),back=direct(p,true),id=p.skin
    const stance=this.style
    const guard=v.guard || adapt&&this.memory.guard>.47
    const low=guard&&v.low
    const heavy=guard&&(!v.low||adapt&&this.memory.low<.1)
    const advancing=d>p.profile.range
    if(stance==='repeat'&&this.chance(.91))return dir|J
    if(p.charge===100 && (id==='staff'?d>99&&d<=230:d<=94) && this.chance(this.rule.super))return I
    if(stance==='throw' && d<59 && this.chance(.54)){
      if(id==='anchor')return back|J
      if(id==='pilot')return back|K
      if(p.hero&&!guard)return A|D|J
    }
    if(stance==='jump' && this.chance(.48) && d>55)return W|dir
    if(heavy&&d<74&&this.chance(.66)){
      if(id==='anchor')return back|J
      if(id==='pilot')return back|K
      if(id==='captain'||id==='mist')return this.pick(S|K,dir|K)
      return S|K
    }
    if(low && d<91 && this.chance(.68))return this.pick(W|K,W|J,dir|W)
    // Don't exchange a slow wind-up for an exposed chin. Use the short
    // attack at its real distance, even for a grappler or blade user.
    if(punish&&d<=moves[id].jab.reach)
      return J
    if(d<56&&this.chance(.32))return J
    if(p.hero){
      if(d<71&&!p.flurry&&this.chance(.27))return W|dir|this.pick(K,J)
      if(d<62&&!guard&&this.chance(.12))return this.pick(A|D|J,id==='lu'?dir|S|J|K:S|W|J|K)
      if(d<71&&this.chance(.23))return back|K
      if(id==='lin' && d>67&&this.chance(.29))return W|dir
      if(advancing){
        if(d>moves[id].drive.reach+moves[id].drive.advance)return dir|K
        return this.pick(dir|J,dir|J,dir|K,back|J)
      }
      return this.pick(J,J,K,S|K,back|J,back|K)
    }
    if(id==='captain'){
      if(d<62)return this.pick(J,J,J,K,S|K,back|J)
      if(d>106&&this.chance(.55))return dir|J
      if(d<95&&this.chance(.24))return S|K
      return this.pick(dir|J,dir|J,back|J,dir|K,back|K)
    }
    if(id==='instructor'){
      if(d>65)return this.pick(dir|J,dir|J,dir|K)
      return this.pick(J,J,dir|J,back|K,S|K,K)
    }
    if(id==='anchor'){
      if(d<66)return this.pick(back|J,K,J,J,J,dir|J)
      if(d<77&&punish)return this.pick(K,S|K,back|J)
      if(d<90&&adapt&&this.chance(.48))return this.pick(dir|J,back)
      return this.pick(dir|K,dir|J,dir|J,dir|K,back|K)
    }
    if(id==='mist'){
      if(d<60&&this.chance(.68))return J
      if(d<131&&this.chance(.51))return this.pick(back|J,back|J,back|K)
      if(d>76)return this.pick(dir|J,dir|K)
      return this.pick(dir|J,dir|K,S|K,J)
    }
    if(id==='pilot'){
      if(d<66)return this.pick(J,J,J,back|K,dir|K,back|J,K,dir|J)
      if(d<80&&punish)return this.pick(K,S|K)
      return this.pick(dir|J,dir|J,dir|K,back|J)
    }
    if(id==='staff'){
      if(d>138 || d>88&&this.chance(.13))return back|J
      if(d>80)return this.pick(dir|J,dir|J,back|K,dir|K)
      return this.pick(J,J,J,dir|K,K)
    }
    if(adapt){
      if(d<=68)return this.pick(J,J,J,K)
      if(p.heat>=64&&d<103)return this.pick(K,S|K)
      if(v.closing&&d<115&&p.heat<64)return dir|K
      if(d<=73&&p.heat>55)return K
      if(d<109)return this.pick(dir|J,S|K,dir|J)
      if(d<144&&p.heat<61)return dir|J
    }
    if(p.heat>=65&&d>119&&!punish&&this.chance(.56))return back|K
    if(d>100&&!punish&&!adapt&&this.chance(.59))return back|J
    if(d<68)return this.pick(J,K,dir|K,S|K)
    if(d<100&&adapt&&this.chance(.47))return this.pick(K,S|K,dir|K,dir|K)
    if(d>72&&!punish&&!adapt&&p.heat>=50&&this.chance(.37))return back|K
    if(p.heat>=60&&d<116&&this.chance(.34))return dir|K
    if(d>141)return this.pick(back|J,dir|K)
    return this.pick(dir|J,dir|J,dir|K,S|K)
  }

  // Pick a punish that reaches from *this* distance. If an opponent
  // changes the next opener, the prediction can be baited and punished.
  answer(p,d){
    const dir=direct(p),back=direct(p,true)
    if(d<=Math.min(62,p.profile.range)&&this.chance(.73))return J
    if(d<=71&&this.chance(.63))return this.pick(K,S|K)
    if(p.hero&&d<=76)return this.pick(dir|J,back|J,dir|J)
    if(p.skin==='mist'&&d<=76)return S|K
    if(p.skin==='staff'&&d<=81)return J
    return dir|J
  }
  predict(p,v,d,back,dir,delay){
    const r=this.expected
    if(r.phase){
      if(v.phase&&!v.visible){
        return this.for(1,0)
      }
      if(v.phase&&d<87&&!v.open)return this.for(4,back|S)
      if(d<110&&(v.open||v.busy))return this.tap(this.answer(p,d))
      return
    }
    if(r.kind!=='mid'&&r.kind!=='low')return
    const cover=back|S
    const mobile=r.forward>0
    const take=mobile?r.reach+11:r.reach+2
    const crossing=p.skin==='anchor'||p.skin==='pilot'
    if(v.linked&&v.danger&&d<78)return this.for(4,cover)
    if(d<take){
      if(p.skin==='pilot'&&r.kind==='mid'&&d<64&&!v.open&&this.chance(.45))
        return this.tap(back|J)
      // Guard in place, without backing all the way to the rail. For a
      // long whiff, advance on the visible recovery, not the next start.
      if(v.open&&!v.linked&&mobile&&d<115)return this.tap(this.answer(p,d))
      if(v.open&&r.kind==='low'&&d<78)return this.tap(this.answer(p,d))
      if(d>76&&crossing&&r.chain&&!v.danger&&this.chance(.45))return this.tap(dir|J)
      return this.for(Math.min(delay,4),cover)
    }
    if(!mobile){
      if(p.skin==='captain'||p.skin==='staff'||p.skin==='helan'&&p.heat<72)
        return this.tap(dir|J)
      if(crossing&&d>r.reach+21)return this.tap(dir|J)
      if(p.hero&&r.name==='kick'&&v.early&&d>81&&d<=96)return this.tap(dir|K)
      if(!r.phase&&v.early&&d<97){
        if(d<=73)return this.tap(K)
        if(d<=81&&p.hero||d<=94&&p.skin==='instructor'||p.skin==='mist')return this.tap(dir|J)
      }
      return this.for(Math.min(delay,3),dir)
    }
    if(d>r.reach+22&&p.skin==='captain')return this.tap(dir|J)
    if(d>r.reach+22&&p.skin==='helan'&&p.heat<=73)return this.tap(dir|J)
    return this.for(Math.min(delay,4),dir)
  }

  choose(p,v,quiet){
    const dir=p.x===v.x?direct(p):direction(p.x,v.x),back=dir===A?D:A
    const d=Math.round(Math.abs(v.x-p.x)*256)/256
    const q=this.rule,style=this.style
    const agile=p.skin==='lin'||p.skin==='mist'
    const range=p.profile.range+(style==='keep'?12:style==='throw'?-8:0)
    const crowded=edgeDist(p.x)<69 && d<99 && (p.x-256)*(v.x-p.x)<0
    const block=q.guard*(style==='counter'?1.16:style==='rush' ? .64 : 1)
    const adapt=this.chance(q.adapt)
    const learned=!!this.expected
    const delay=q.think+Math.floor(this.rand()*(q.think*.65+1))
    const aggressive=quiet>158||style==='rush'
    const mayStep=!p.cd&&this.chance(q.dodge)
    if(v.phase&&!v.visible&&this.beforeMist&&Math.abs(this.crosses)>=2&&adapt){
      // Commit to the side chosen in the last two reveals. Flags for
      // the current branch and outstanding buttons are never consulted.
      const toward=this.beforeMist>0?D:A
      const away=toward===D?A:D
      return this.for(7,S|(this.crosses>0?toward:away))
    }
    if(learned&&!v.down&&!v.safe&&d<139&&!v.air&&!v.flash&&quiet<112){
      const response=this.predict(p,v,d,back,dir,delay)
      if(response!==undefined)return response
    }
    if(v.down||v.safe){
      if(p.skin==='helan'&&d>=119&&p.heat>=61&&adapt)return this.tap(back|K)
      if(d>range+26)return this.for(delay,dir)
      if(d<range-8&&!crowded)return this.for(delay,back)
      return this.for(delay,this.chance(.67)?back:0)
    }
    if(v.shot&&!v.air&&this.chance(block+.23))return this.for(18,S|back)
    if(v.flash&&Math.abs(v.mark-p.x)<53&&this.chance(block+.15)){
      if(this.expected&&d<=76)return this.tap(this.answer(p,d))
      if(mayStep)return this.tap(dir|L)
      const leave=crowded?dir:v.mark===p.x?back:p.x<v.mark?A:D
      return this.for(19,leave)
    }
    // Don't throw out a fresh heavy move during the first beats of
    // wake-up protection. Probe from guard and watch the next step.
    if(p.safe>15&&d<127&&!v.open&&this.chance(q.adapt))
      return this.for(4,back|(this.chance(.62)?S:0))
    // Let the cloud clear before guessing which way to defend.
    const watchFog=p.skin==='staff'&&this.delayCount<this.fogUntil
    if(v.phase&&d<140&&!v.open&&(adapt||this.chance(block*.29)||watchFog&&this.chance(block))){
      if(!v.visible)return this.for(2,0)
      if(d<80)return this.for(7,back)
    }
    if(v.air && d<93 && this.chance(block+.09)){
      if(v.y>18&&d<76)return this.tap(S|J)
      if(v.rising)return this.for(Math.min(delay,7),back)
      if(mayStep)return this.tap(dir|L)
      return this.for(10,back)
    }
    if(v.danger && d<v.reach+v.forward+14 && !v.open){
      const red=v.kind==='hold'||v.kind==='break'
      if((red||v.phase||crowded)&&mayStep)return this.tap(dir|L)
      if(red && this.chance(block))return this.for(8,W)
      if(p.skin==='pilot' && d<=74 && v.kind==='mid'&&v.wind&&this.chance(q.punish))return this.tap(back|J)
      if(!red && this.chance(block+(learned ? .16 : 0))){
        const low=v.kind==='low'||v.kind==='burst'||!v.air&&v.kind==='mid'&&this.chance(.24)
        return this.for(delay+4,low?back|S:back)
      }
    }
    const opening=v.open||v.busy
    const punish=opening && this.chance(q.punish)
    if(p.skin==='instructor'&&d>95&&d<135&&this.chance(.34)){
      if(mayStep)return this.tap(dir|L)
      return this.for(delay,dir)
    }
    if(v.kind==='counter'&&d<=75&&this.chance(q.punish))return this.tap(S|K)
    // A short reach calls for a real approach. Don't launch the short
    // back kick from beyond its reach. Jump, step, or walk under a poke.
    if(p.hero&&d>91&&d<147&&this.chance(adapt ? .13 : .31)){
      if(mayStep)return this.tap(dir|L)
      if(this.chance(agile ? .41 : .21))return this.for(11,dir|W)
      return this.for(delay,dir)
    }
    if(p.skin==='helan'&&p.heat>68&&d>150&&this.chance(.63))return this.tap(back|K)
    if(p.skin==='helan'&&adapt&&d<124&&!v.open&&!v.busy&&!v.guard){
      if(d<=68)return this.tap(J)
      if(mayStep&&p.heat>=60&&this.chance(.43))return this.tap(dir|L)
      if(!aggressive&&this.chance(.63))return this.for(delay,back|S)
      if(d<102&&p.heat<58&&this.chance(.36))return this.tap(dir|K)
    }
    if(v.charge>=95&&adapt&&mayStep&&!punish&&d<91&&this.chance(.39))
      return this.tap(dir|L)
    if(!punish&&!aggressive&&adapt&&d>65&&d<121){
      if(this.memory.air>.23&&this.chance(.6))return this.for(7,back)
      if(!p.cd&&this.memory.mash>.38)return this.tap(dir|L)
      if(this.chance(.15))return this.for(6,back)
    }
    if(!aggressive && !punish && (d<range+30&&this.chance(style==='counter' ? .26 : .08))){
      if(crowded&&!p.cd)return this.tap(dir|L)
      return this.for(delay+1,back|(this.chance(.29)?S:0))
    }
    const burst=weapons.has(p.skin)?(p.skin==='helan'?211:145):p.skin==='anchor'?137:119
    if(d>range+31 && (d>burst||!this.chance(punish ? .67 : .39))){
      if(d>114 && !p.cd && d<216 && this.chance(aggressive ? .35 : .13))return this.tap(dir|L)
      if(d<194 && this.chance(style==='jump' ? .63 : agile ? .17 : .07))return this.for(12,dir|W)
      return this.for(delay,dir)
    }
    // A fast point leaves time to face the exit. A fake retreat
    // can still bait a short jab from outside its reach.
    if(watchFog&&d<124&&this.chance(q.link)){
      if(d<81)return this.tap(J)
      if(v.closing||v.open||d<109)return this.tap(dir|J)
      return this.for(4,back|S)
    }
    if(d<range-19&&style==='keep'&&!crowded&&!aggressive&&this.chance(.54))return this.for(delay,back)
    if(!punish&&!aggressive&&this.chance(this.skill===0 ? .38 : .06))return this.for(delay+q.rest,0)
    const cmd=this.attack(p,v,d,punish,adapt)
    if(cmd&W&&!(cmd&(J|K)))return this.for(11,cmd)
    if(cmd===this.lastAttack)this.repeat++
    else this.repeat=0
    this.lastAttack=cmd
    if(this.repeat>=2&&style!=='repeat'&&this.chance(.65))return this.tap(this.pick(K,J,dir|K,S|K))
    return this.tap(cmd)
  }

  // Sample once per animation frame. Decisions always use an older
  // complete observation, even on the very first attack of the round.
  input(g,side){
    if(g.time%1!==0)return this.hold
    const p=g.fighters[side],t=g.fighters[1-side]
    const next=this.frames[this.read]
    let threat=false
    if(g.shots.length)for(const bullet of g.shots)
      if(bullet.p===t && (bullet.x-p.x)*bullet.v<0){threat=true;break}
    observe(next,t,threat,p.x)
    this.read=(this.read+1)%this.frames.length
    const v=this.frames[this.read]
    if(this.delayCount++<this.delay)return 0
    if(!v.visible){
      if(!this.beforeMist)this.beforeMist=this.lastSide
      v.x=this.lastVisible
    }else{
      if(this.beforeMist&&v.side&&v.phase){
        const sign=this.beforeMist===v.side?-1:1
        this.crosses=this.crosses*sign>0?this.crosses+sign:sign
      }
      this.beforeMist=0
      // Overlapping centres have no side. Preserve the most recent
      // visible separation instead of giving world-left precedence.
      if(v.side)this.lastSide=v.side
      this.lastVisible=v.x
    }
    if(g.freeze>0)return this.hold
    if(g.pairing){
      this.stepIn=this.hold=0
      if(g.pairing.p===p&&g.pairing.type==='pursuit'){
        const r=g.pairing.track
        if(!r.sequence&&r.age===4&&r.count&&this.chance(this.rule.link))return this.pick(J,K)
      }
      return 0
    }
    const m=p.move
    if(this.delayCount%5===1)this.remember(v)
    if(this.delayCount>this.expires)this.expected=null
    if(p.down||p.launch||p.cooling||p.stun){
      this.stepIn=0
      this.hold=this.expected?direct(p,true)|(this.expected.kind==='low'?S:0):0
      this.wait=Math.min(6,this.rule.think)
      return this.hold
    }
    if(m){
      if(this.pattern!==p.serial){
        this.finish=this.queued=0
        this.pattern=p.serial
        this.wait=this.rule.rest
        this.hold=0
      }
      if(p.y&&!p.airUsed&&m.leap)return 0
      if(this.queued&&m.age>=this.finish){
        const cmd=this.queued
        this.queued=0
        this.reply=p.serial
        return cmd
      }
      return this.follow(p,m)
    }
    if(p.block){
      const low=v.kind==='low'&&this.chance(this.rule.guard)
      const guard=direct(p,true)|(low||p.low?S:0)
      if(p.block>2)this.blockReply=this.stepIn=0
      if(!this.blockReply&&p.block<=2){
        this.blockReply=1
        this.blocks=g.frame<this.blockUntil?this.blocks+1:1
        this.blockUntil=g.frame+21
        // A blocked light opener or kick can immediately chain again.
        // Commit to guarding the follow-up before challenging it.
        if(this.blocks===1&&(this.expected?this.expected.chain:v.chain&&this.chance(this.rule.link)))
          return this.for(9,direct(p,true)|S)
        if(this.chance(this.expected ? .15+this.rule.punish : this.rule.punish*.67)){
          const gap=Math.abs(p.x-v.x)
          // The pole can push shorter jabs beyond contact. Commit to
          // walking in, then strike. A changed follow-up can interrupt it.
          const short=moves[p.skin].jab.reach<=60
          if(this.expected&&short&&this.expected.name==='rise'&&gap>58){
            this.stepIn=Math.min(15,Math.ceil((gap-57)/p.profile.speed))
            return direct(p)
          }
          this.hold=0
          this.wait=this.rule.rest
          return this.answer(p,gap)
        }
      }
      return guard
    }
    if(p.y>0){
      const dx=Math.abs(v.x-p.x)
      if(!p.airUsed && p.vy<=1 && dx<95 && this.chance(.39+this.rule.link*.55))
        return this.tap(this.pick(J,K))
      return this.hold
    }
    if(this.stepIn){
      this.stepIn--
      if(this.stepIn>0)return this.for(0,direct(p))
      return this.tap(direct(p)|J)
    }
    if(this.wait>0){this.wait--;return this.hold}
    return this.choose(p,v,g.frame-g.lastHit)
  }
}
