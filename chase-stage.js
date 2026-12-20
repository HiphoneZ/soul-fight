import { stages } from './campaign.js'
import { chaseMotor, setMusic, setStageAudio, play } from './audio.js'
import { score } from './score.js'
import { chaseTotals } from './chase-course.js'
import { Chase, stepRate } from './chase.js'
import { Crossing, paintCrossing } from './chase-gorge.js'
import { intro, approach, intercept, meeting } from './chase-story.js'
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
    this.run=new Chase({
      sound:play,
      unlock:id=>archive.tracker.unlock(id,this.stageId),
      record:(kind,target)=>archive.chaseEvent(this,kind,target)
    })
    this.checkpoint=progress.checkpoint
    if (this.checkpoint && progress.snapshot) {
      const { events,armor,patches,vest }=progress.snapshot
      Object.assign(this.run,{ events,armor,patches,vest,totals:chaseTotals(events) })
      this.run.hits=[0,100-armor,0]
    }
    this.poseTime=0
    this.hold=0
    this.change(this.checkpoint?'meeting':'intro',false)
  }

  get score() { return this.run.score }
  get scene() { return this.phase!=='drive' && this.phase!=='crossing' }
  get beat() { return sequences[this.phase][this.index] }
  get fraction() { return this.age/(this.beat[0]*stepRate) }

  stageMusic() {
    const quiet=this.phase==='meeting'
    setStageAudio(quiet?'pier':this.stageId)
    setMusic(quiet?null:this.phase==='intro'?score.beacon:score.chase,score.chase)
  }

  change(phase,music=true) {
    this.phase=phase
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

  advance() {
    if (this.phase==='intro') {
      // Both watching and skipping the boarding sequence take the spare SMG.
      this.run.record('picked','guardSmg')
      this.change('drive')
      this.save()
    } else if (this.phase==='approach') {
      this.crossing=new Crossing(play)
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
    if (this.phase==='crossing') {
      this.crossing.tick(press)
      if (this.crossing.done) this.change('intercept')
      return
    }
    if (this.phase==='drive') {
      this.run.tick(keys,press)
      if (this.run.frame%12===1) chaseMotor(this.run.speed,this.run.flight>0)
      this.p.pilot=this.run.pilot
      if (this.run.done) this.change('approach')
      return
    }
    if (this.age===0 && this.beat[5]) play(this.beat[5])
    if (this.phase==='meeting' && this.poseTime%424===0) play('wave')
    if (!keys.has('confirm')) {
      this.skipLatch=false
      this.hold=0
    }
    if (!this.skipLatch && keys.has('confirm') && ++this.hold>=stepRate) {
      this.advance()
      return
    }
    if (++this.age>=Math.round(this.beat[0]*stepRate) || !this.skipLatch && press.has('confirm')) {
      this.age=0
      if (++this.index===sequences[this.phase].length) this.advance()
    }
  }

  draw(c,lowMotion) {
    c.save()
    c.imageSmoothingEnabled=true
    if (this.scene) paintScene(c,this,lowMotion)
    else if (this.phase==='crossing') paintCrossing(c,this.art,this.crossing,lowMotion)
    else paintChase(c,this.run,this.art,lowMotion)
    c.restore()
  }
}
