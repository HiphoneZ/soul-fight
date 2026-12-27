import { stages } from './campaign.js'
import { chaseMotor, setMusic, setStageAudio, play } from './audio.js'
import { score } from './score.js'
import { chaseTotals, regroupAt } from './chase-course.js'
import { Chase, stepRate, luHearts, deckX } from './chase.js'
import { Crossing, paintCrossing } from './chase-gorge.js'
import { intro, approach, intercept, meeting, pierDialogue } from './chase-story.js'
import { paintChase } from './chase-art.js'
import { paintScene } from './chase-scenes.js'

const sequences={intro,approach,intercept,meeting}

export class ChaseStage {
  constructor(stage,progress,art,save,archive,replay=false) {
    this.stage=stage
    this.info=stages[stage-1]
    this.stageId=this.info.stageId
    this.art=art
    this.persist=save
    this.replay=replay
    this.p={pilot:'lin'}
    this.music=score.chase
    const recorded=new Set()
    this.hooks={
      sound:play,
      unlock:id=>archive.tracker.unlock(id,this.stageId),
      record:(kind,target,id)=>{
        // The score rolls back at a retry. The field guide was already
        // updated, so a second kill of that same passenger stays local.
        if (kind!=='seen') {
          const key=kind==='kill'?id:target
          if (recorded.has(key)) return
          recorded.add(key)
        }
        archive.chaseEvent(this,kind,target)
      }
    }
    this.run=new Chase(this.hooks)
    this.nextRegroup=0
    this.checkpoint=progress.checkpoint
    if (this.checkpoint && progress.snapshot) {
      const { events,armor,patches,vest }=progress.snapshot
      Object.assign(this.run,{ events,armor,patches,vest,totals:chaseTotals(events) })
      this.run.hits=[0,100-armor,0]
    }
    this.poseTime=0
    this.trackingFrame=0
    this.hold=0
    this.change(this.checkpoint?'meeting':'intro',false)
  }

  get score() { return this.run.score }
  get trackingTime() { return this.run.time+this.trackingFrame/stepRate }
  get scene() { return this.phase!=='drive' && this.phase!=='crossing' }
  get beat() { return sequences[this.phase][this.index] }
  get fraction() { return this.age/(this.beat[0]*stepRate) }
  get canAdvanceLine() {
    return !this.result && this.phase==='meeting' && pierDialogue.has(this.beat[2])
  }
  get radioCall() {
    // Once the hatch shuts, Lu is out of view. Switch back to the nearby
    // character as soon as the shot cuts to Qin at the tower.
    return this.phase==='intro' && this.beat[2]==='fall'
  }

  stageMusic() {
    const quiet=this.phase==='meeting'
    setStageAudio(quiet?'pier':this.stageId)
    setMusic(quiet?null:this.phase==='intro'?score.beacon:score.chase,score.chase)
  }

  change(phase,music=true) {
    this.phase=phase
    if (phase==='approach') this.crossing=new Crossing(play)
    this.age=this.index=this.hold=this.poseTime=0
    this.skipLatch=true
    if (phase!=='drive') chaseMotor(0)
    if (music) this.stageMusic()
  }

  save() {
    if (this.replay) return
    const { events, armor, patches, vest }=this.run
    const cp=this.info.checkpoints[this.checkpoint]
    const score=this.checkpoint?this.score:0
    this.persist({stage:this.stage,stageId:this.stageId,...cp,score,bank:score,
      snapshot:this.checkpoint?{events,armor,patches,vest}:{},cleared:this.result==='win'})
  }

  markRoad() {
    // Preserve object identity across shots, their target and the two decks.
    // This lives only while the current level is open.
    const {record,unlock,sound,...state}=this.run
    this.regroup=structuredClone(state)
  }

  retryRoad(driver) {
    if (this.result!=='lost') return
    const r=this.run=Object.assign(new Chase(this.hooks),structuredClone(this.regroup))
    r.hp=luHearts
    r.safeDeck=stepRate*3
    r.lastHit=-1000
    r.shield=r.shieldWait=r.jump=r.reload=0
    r.skillCutIn=null
    r.deflectAt=-1
    r.driver=driver
    r.mounted=r.ducking=r.atCrate=false
    r.luX=deckX
    r.blocked.clear()
    r.queuedLane=0
    r.switchFrame=r.frame
    this.p.pilot=r.pilot
    this.result=null
  }

  advance() {
    if (this.phase==='intro') {
      // Lu takes the spare SMG in the boarding shot.
      this.run.record('picked','guardSmg')
      this.change('drive')
      this.p.pilot=this.run.pilot
      this.markRoad()
      this.save()
    } else if (this.phase==='approach') {
      this.p.pilot='lu'
      this.change('crossing')
    } else if (this.phase==='intercept') {
      this.checkpoint=1
      this.change('meeting')
      this.save()
    } else {
      this.result='win'
      this.save()
    }
  }

  tick(keys,press) {
    if (this.result) return
    this.poseTime++
    if (this.phase==='approach' || this.phase==='crossing' || this.phase==='intercept') this.trackingFrame++
    if (this.phase==='crossing') {
      this.crossing.tick(press)
      if (this.crossing.done) this.change('intercept')
      return
    }
    if (this.phase==='drive') {
      this.run.tick(keys,press)
      if (this.run.frame%12===1) chaseMotor(this.run.speed,this.run.flight>0)
      this.p.pilot=this.run.pilot
      if (!this.run.hp) {
        this.result='lost'
        chaseMotor(0)
        play('lost')
      } else if (this.run.done) {
        this.change('approach')
      } else if (this.nextRegroup<regroupAt.length && this.run.m>=regroupAt[this.nextRegroup]) {
        this.nextRegroup++
        this.markRoad()
      }
      return
    }
    if (this.age===0 && this.beat[5]) play(this.beat[5])
    if (this.phase==='meeting' && this.poseTime%424===0) play('wave')
    const dialogue=this.canAdvanceLine
    if (!dialogue || !keys.has('confirm')) {
      this.skipLatch=keys.has('confirm')
      this.hold=0
    }
    const advance=dialogue && !this.skipLatch
    const skipLines=advance && keys.has('confirm') && ++this.hold>=stepRate
    if (++this.age>=Math.round(this.beat[0]*stepRate) || advance && press.has('confirm') || skipLines) {
      this.age=0
      const end=sequences[this.phase].length
      do {
        if (++this.index===end) return this.advance()
      } while(skipLines && this.canAdvanceLine)
      if(!this.canAdvanceLine)this.hold=0
    }
  }

  draw(c,lowMotion) {
    c.save()
    c.imageSmoothingEnabled=true
    // Prepare the crew, cockpit and driving HUD under the loading panel.
    // No road tick runs until control actually passes to Lin.
    if (this.phase==='intro' && this.poseTime===0) {
      c.save()
      paintChase(c,this.run,this.art,lowMotion)
      c.restore()
      c.clearRect(0,0,512,288)
    }
    if (this.scene) paintScene(c,this,lowMotion)
    else if (this.phase==='crossing') paintCrossing(c,this.art,this.crossing,lowMotion,this.trackingTime)
    else paintChase(c,this.run,this.art,lowMotion)
    c.restore()
  }
}
