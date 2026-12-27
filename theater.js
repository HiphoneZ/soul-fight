import { storyDialogue } from './story-dialogue.js'
import { number } from './campaign.js'
import { readArt } from './solo-art.js'
import { unlock, play, setStageAudio, setMusic, pauseMusic, stageAmbience } from './audio.js'
import { films } from './story-art.js'

const $ = id => document.getElementById(id)
const advanceKeys = ['Space','Enter','KeyJ','KeyK']
const holdTime=.95

// Page time determines the action and its sounds. The continuous clock is
// reserved for weather, background motion and idle poses between lines.
export function startTheater(chapter,done,track,transmit) {
  const {scenes}=chapter
  const film=films[scenes[0][0]]
  const box=$('story'), canvas=$('scene'), c=canvas.getContext('2d',{alpha:false})
  const auto=$('filmAuto'), pause=$('filmPause'), next=$('forward')
  let art, failed=false, finished=false, index=0, t=0, clock=0, queued=false, autoPlay=false, paused=false
  const dialogue=storyDialogue(box,transmit)
  let actionOnly=false
  let wait=0, earliest=0, hold=null, held=0, audio, phrases=[], phrase=0, spokenAt=0
  const active = () => !finished && !paused && !document.hidden
  const release = () => {
    hold=null
    held=0
    box.style.removeProperty('--held')
  }
  function finish() {
    if(finished)return
    finished=true
    release()
    box.onclick=box.onpointerdown=box.onpointerup=box.onpointercancel=null
    box.oncontextmenu=null
    transmit()
    setStageAudio()
    done()
  }
  function sound() {
    const {ambience,music,dark}=audio
    setStageAudio(ambience,0,false,dark)
    setMusic(music)
  }
  function controls() {
    auto.textContent=autoPlay?'自动 ✓':'自动'
    auto.setAttribute('aria-pressed',String(autoPlay))
    pause.textContent=paused?'▶ 继续':'Ⅱ 暂停'
    pause.setAttribute('aria-pressed',String(paused))
    box.classList.toggle('paused',paused)
    next.textContent=paused?'继续 ▶':queued?'稍候…':index+1===scenes.length && phrase+1===phrases.length?'结束 ▶':'继续 ▶'
    next.setAttribute('aria-disabled',String(queued))
  }
  function togglePause() {
    release()
    paused=!paused
    track(!paused)
    if(paused){
      pauseMusic()
      setStageAudio('',0,true)
    }else if(audio)sound()
    controls()
  }
  function caption() {
    if(actionOnly)return
    const words=phrases[phrase]
    dialogue.render(film.subtitle?film.subtitle(index,t,words):words)
  }
  function speak() {
    queued=false
    const action=film.action[index]
    earliest=t+(Array.isArray(action)?action[phrase]:phrase ? .19 : action)
    if(actionOnly) {
      // An establishing shot, catch or blackout has no text to read.
      // Continue to the first spoken line even for a manual reader.
      wait=earliest
      controls()
      return
    }
    const length=phrases.length===1 && film.read && film.read[index]
    wait=length || Math.max(earliest+.55,t+1.06+phrases[phrase].length/5.6)
    dialogue.count(phrase,phrases.length)
    controls()
    caption()
  }
  function draw(low) {
    const scale=Math.min(4,Math.max(1,canvas.clientWidth*devicePixelRatio/512))
    if(canvas.width!==Math.round(512*scale)){
      canvas.width=Math.round(512*scale)
      canvas.height=Math.round(288*scale)
    }
    c.save()
    c.scale(canvas.width/512,canvas.height/288)
    const mark=film.draw(c,art,index,t,clock,low,phrase,t-spokenAt)
    c.restore()
    dialogue.marker(mark)
    return mark
  }
  function page() {
    const [,speaker,words,beats]=scenes[index]
    t=phrase=spokenAt=0
    actionOnly=!speaker
    phrases=actionOnly?[]:beats || [words]
    $('setting').textContent=index===0?chapter.setting:''
    $('page').textContent=number(index+1)+' / '+number(scenes.length)
    const mark=draw(matchMedia('(prefers-reduced-motion: reduce)').matches)
    dialogue.begin(speaker,Boolean(mark))
    speak()
    audio=film.sound(index)
    box.classList.toggle('blackout',actionOnly && Boolean(audio.dark))
    if(!paused)sound()
  }
  function advance() {
    if(failed)return finish()
    if(paused)return togglePause()
    // Tapping during the sound-only escape brings the controls back.
    box.classList.remove('blackout')
    if(!active() || queued)return
    if(!art || t<earliest) {
      queued=true
      controls()
      return
    }
    if(phrase+1<phrases.length){
      phrase++
      spokenAt=t
      draw(matchMedia('(prefers-reduced-motion: reduce)').matches)
      return speak()
    }
    if(++index===scenes.length)return finish()
    page()
  }
  function tick(delta,low) {
    if(finished || document.hidden)return
    if(hold!==null){
      held+=delta
      if(held>=holdTime)return finish()
      if(held>.2)box.style.setProperty('--held',100*(held-.2)/(holdTime-.2)+'%')
    }
    if(paused || !art)return
    const last=t
    clock+=delta
    t+=delta
    if(film.cues)for(const [at,what,pan,beat] of film.cues[index] || []){
      if(beat!==undefined && phrase!==beat)continue
      const due=beat===undefined?at:spokenAt+at
      if(last<due && t>=due){
        if(typeof what==='string')play(what)
        else what(pan)
      }
    }
    stageAmbience()
    draw(low)
    caption()
    if(hold===null && (queued && t>=earliest || (autoPlay || actionOnly) && t>=wait)){
      queued=false
      advance()
    }
  }
  function keyDown(event) {
    const {code,target}=event
    if(!event.repeat)unlock()
    if(code==='Escape' || code==='KeyP'){
      event.preventDefault()
      if(!event.repeat)(code==='Escape'?finish:togglePause)()
    } else if(advanceKeys.includes(code)){
      if((code==='Space' || code==='Enter') && target.closest('header button,.film-tools button'))return
      event.preventDefault()
      if(!event.repeat && hold===null)hold=code
    }
  }
  function keyUp(event) {
    if(hold!==event.code)return
    release()
    advance()
  }

  setMusic(null)
  box.classList.remove('paused','blackout')
  $('chapterTitle').textContent=chapter.title
  $('page').textContent=''
  box.dataset.dialogue='loading'
  box.querySelector('.caption').hidden=false
  $('setting').textContent=''
  box.querySelector('.line-dots').textContent=''
  $('speaker').textContent=''
  $('line').textContent='场景载入中…'
  c.clearRect(0,0,canvas.width,canvas.height)
  controls()
  next.focus({preventScroll:true})
  box.onclick=e=>{
    // Pointer clicks return Enter and Space to the dialogue. A player
    // tabbing to the toolbar keeps keyboard control of the selected button.
    const button=e.target.closest('.film-tools button')
    if(button && e.detail>0)button.blur()
    if(button===$('skip'))finish()
    else if(button===pause)togglePause()
    else if(button===auto){
      autoPlay=!autoPlay
      controls()
    }else advance()
  }
  box.onpointerdown=e=>{
    if(e.isPrimary && e.button===0 && !e.target.closest('.film-tools') && hold===null){
      e.target.setPointerCapture(e.pointerId)
      hold=e.pointerId
    }
  }
  box.onpointercancel=box.onpointerup=e=>{if(e.pointerId===hold)release()}
  box.oncontextmenu=e=>e.preventDefault()
  // The skip button is live while the chapter downloads. Late decodes
  // must never repaint a new chapter or restart music over the next fight.
  const images=Object.entries(film.images).map(async ([key,name])=>[key,await readArt(name)])
  Promise.all([Promise.all(images),film.prepare && film.prepare()]).then(([loaded])=>{
    if(finished)return
    art=Object.fromEntries(loaded)
    const pending=queued
    page()
    if(pending){queued=true;controls()}
  },error=>{
    if(finished)return
    failed=true
    console.error('剧情载入失败',error)
    $('line').textContent='本章场景未能载入，请跳过剧情后从选关页重看。'
    next.textContent='跳过 ▶'
    box.onclick=finish
  })
  return {tick,keyDown,keyUp,release}
}
