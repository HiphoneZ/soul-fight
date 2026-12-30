import { storyProgress, switchMenu, menuKey, openGallery } from './home.js'
import {readProfile, saveProgress, saveName, saveArchive, exportProfile, importProfile, temporarySession} from './storage.js'
import { startTheater } from './theater.js'
import { ChaseStage } from './chase-stage.js'
import { loadChaseArt } from './chase-art.js'
import { prepareAtlas } from './solo-art.js'
import { prepareComboArt, drawComboArt } from './duo-art.js'
import { chaseId } from './chase-course.js'
import { Game, tickRate, points } from './game.js'
import { chapters, ending, stages, stagesById, pilots, number, secondFormSection, mergeStageProgress, stageGrowth, stageOpen } from './campaign.js'
import { portrait, preloadBossSprite, preloadCombatArt, preloadReactorArt } from './sprites.js'
import { musicVolume, streakMode, setStreakMode, pauseMusic, play, prepareAudio, setMusic, setMusicVolume, setStageAudio, soundOn, stageAmbience, toggle, unlock } from './audio.js'
import { score } from './score.js'
import { createStageOverlay } from './director.js'
import { fitBattleCanvas } from './render.js'
import { loadReactorScene, prepareReactorBackdrop } from './reactor-art.js'
import { loadSoloScene, prepareSoloScene } from './solo-scene.js'
import { chooseSiege } from './prison-watch.js'
import { armoryKey, updateArmory } from './armory.js'
import { playDuration } from './play-stats.js'
import { createArchive } from './archive.js'
import { ACHIEVEMENTS } from './achievements.js'
import { artifacts } from './artifacts.js'
import { createNotices, openArchive, updateBadges } from './achievement-ui.js'
import { challenges, challengeOpen, atEntrance } from './challenges.js'
import { Duel } from './duel.js'
import { prepareDuel, paintDuel } from './duel-art.js'
import { lines } from './duel-lines.js'

const $ = (id) => document.getElementById(id)
const screen = $('game').getContext('2d')
screen.canvas.addEventListener('pointerdown',event=>{
  if(event.isPrimary && mode==='play' && game.showingFinale)press.add('confirm')
})
const reactorOverlay = createStageOverlay($('game'), $('reactorBubbles'), $('reactorRadio'), $('reactorClear'))
const reactorStage = stages.indexOf(stagesById.get('reactor_core')) + 1
const keys = new Set(),
  press = new Set()
let displayedPilot = 'lu'
const defaultPlayerName = (id) => '玩家 ' + String(id).padStart(4, '0')
const playerName = ({ id, name }) => name ?? defaultPlayerName(id)
let profile,
  game,
  mode = 'home',
  previousFocus
const unsaved = new Map()
let progressKey
let saving = false
let duel, duelArt
const notices = createNotices()
const offline = new Set()
const archive = createArchive(saveArchive, (ok) => connected(ok, 'archive'), () => updateBadges(archive), notices.enqueue)
updateBadges(archive)
$('openArchive').onclick = () => openArchive(archive, panel)

portrait($('portrait'), 'lu')
preloadCombatArt().then(() => portrait($('portrait'), displayedPilot)).catch(error => console.error(error))
for (let i = 0; i < 35; i++) {
  const dot = document.createElement('i')
  dot.style.cssText =
    'left:' +
    Math.random() * 95 +
    '%;top:' +
    (40 + Math.random() * 65) +
    '%;animation-delay:-' +
    Math.random() * 6 +
    's;animation-duration:' +
    (4 + Math.random() * 5) +
    's'
  $('embers').append(dot)
}

function connected(ok, service = 'campaign') {
  if (ok) offline.delete(service)
  else offline.add(service)
  ok = !offline.size
  $('status').classList.toggle('online', ok)
  $('status').title = ok ? (temporarySession()?'临时游玩，请在离开前导出存档':'进度保存在本机浏览器') : '本地存档未写入'
  $('sessionLimit').hidden = !temporarySession()
  $('retry').hidden = ok
}

function stageData(stage) {
  const saved = profile.stages.find(row => row.stageId === stages[stage-1].stageId)
  const queued = unsaved.get(stage)
  if (!queued) return saved || { stage, best: 0, checkpoint: 0, bank: 0, section: 0 }
  const current = mergeStageProgress(saved && { ...saved, score:saved.best }, queued)
  return { ...current, best:current.score }
}
function checkpointLabel({ stageId, checkpointId }) {
  const marker = stagesById.get(stageId).checkpoints.find((cp) => cp.checkpointId === checkpointId)
  return marker.name + '检查点'
}
function campaignGrowth() {
  if (!profile) return 0
  return stages.filter((info, i) => info.grantsGrowth && stageData(i+1).cleared).length
}
function cleared() {
  let count = 0
  while (count < stages.length && stageData(count+1).cleared) count++
  return count
}
function completedCount() {
  return stages.filter((info,i)=>stageData(i+1).cleared).length
}
function canPlay(stage) {
  const id=stages[stage-1].stageId
  return stageOpen(id, profile.stages.some(row=>row.stageId===id),
    prev=>stageData(stages.indexOf(stagesById.get(prev))+1).cleared)
}
let bestScore
function showProgress() {
  const done = cleared()
  bestScore = points(stages.reduce((sum, info, i) => sum + stageData(i+1).best, 0))
  storyProgress(done, stageData(1).checkpoint)
}
function updateProfile(data) {
  profile = data
  const displayName = playerName(profile)
  $('name').textContent = displayName
  $('rename').title = '修改昵称 · ' + displayName
  $('rename').setAttribute('aria-label', $('rename').title)
  $('rename').disabled = mode !== 'home'
  $('start').disabled = false
  $('select').disabled = false
  $('localSaves').disabled = false
  showProgress()
}

// Retain pending writes in the current tab until IndexedDB commits.
function cacheProgress() {
  try {
    if (unsaved.size) sessionStorage.setItem(progressKey, JSON.stringify([...unsaved.values()]))
    else sessionStorage.removeItem(progressKey)
  } catch (error) {
    console.warn('无法缓存关卡进度，将在本页重试', error)
  }
}
function restoreProgress(id) {
  progressKey = 'soul-fight-web:progress:' + id
  try {
    const pending = sessionStorage.getItem(progressKey)
    if (!pending) return
    for (const row of JSON.parse(pending)) {
      const info = stagesById.get(row.stageId)
      if (!info) continue
      const marker = info.checkpoints.find(cp => cp.checkpointId === row.checkpointId)
      if (!marker) continue
      const stage = stages.indexOf(info) + 1
      unsaved.set(stage, { ...row, stage, checkpoint:marker.checkpoint, section:marker.section })
    }
  } catch (error) {
    console.warn('无法读取待写入的关卡进度', error)
  }
}

async function load() {
  const previous = profile
  try {
    const data = await readProfile()
    // A read started before a save or rename may return an older profile.
    if (profile === previous) {
      if (!previous) restoreProgress(data.id)
      archive.load(data)
      updateProfile(data)
      if (unsaved.size) flush()
    }
    connected(true)
  } catch (error) {
    console.error(error)
    connected(false)
  }
}

// Retry in stage order, keeping the best score and farthest checkpoint per stage.
async function flush() {
  if (saving) return
  saving = true
  try {
    while (unsaved.size) {
      const stage = Math.min(...unsaved.keys())
      const value = unsaved.get(stage)
      const { stageId, checkpointId, bank, score, cleared, snapshot } = value
      const data = await saveProgress({stageId,checkpointId,bank,score,cleared,snapshot})
      if (unsaved.get(stage) === value) {
        unsaved.delete(stage)
        cacheProgress()
      }
      updateProfile({ ...profile, stages: data.stages })
      archive.confirmProgress(data.stages)
      if (data.earned) archive.accept(data)
      if (data.newRecord && game && game.stage === data.newRecord && game.result === 'win') {
        game.newRecord = true
        $('newRecord').hidden = false
      }
      connected(true)
    }
  } catch (error) {
    console.error(error)
    connected(false)
  } finally {
    saving = false
  }
}
function save(value) {
  unsaved.set(value.stage, mergeStageProgress(unsaved.get(value.stage), value))
  cacheProgress()
  showProgress()
  flush()
}
function reconnect() {
  if (!profile) return load()
  archive.flush()
  if (unsaved.size) flush()
  else load()
}
$('retry').onclick = reconnect
window.addEventListener('pageshow',event=>{if(event.persisted && mode==='home')reconnect()})
load()

function icon(id, name, label) {
  const button = $(id)
  button.querySelector('use').setAttribute('href', '#' + name)
  button.setAttribute('aria-label', label)
  button.title = label
}
function soundIcon() {
  icon('sound', soundOn() ? 'sound-on' : 'sound-off', soundOn() ? '静音' : '开启声音')
}
soundIcon()
// A menu interaction unlocks playback without trying to autoplay on page load.
document.addEventListener('click', unlock)
$('sound').onclick = () => {
  toggle()
  soundIcon()
}
function fullscreenIcon() {
  const active = Boolean(document.fullscreenElement)
  for (const id of ['fullscreen','pauseDisplay']) {
    icon(id, active ? 'shrink' : 'expand', active ? '退出全屏' : '全屏')
  }
}
let displayTimer
async function toggleFullscreen() {
  const leaving = Boolean(document.fullscreenElement)
  clearTimeout(displayTimer)
  $('displayNotice').hidden = true
  try {
    if (leaving) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (error) {
    console.warn('切换全屏失败', error)
    $('displayNotice').textContent = leaving ? '无法退出全屏，请按 Esc' : '浏览器未允许全屏，仍可在窗口中继续游戏'
    $('displayNotice').hidden = false
    displayTimer = setTimeout(() => { $('displayNotice').hidden = true }, 3200)
  }
}
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = $('pauseDisplay').onclick = toggleFullscreen
document.addEventListener('fullscreenchange', fullscreenIcon)
fullscreenIcon()

function show(next) {
  keys.clear()
  press.clear()
  mode = next
  archive.playStats.enable((next === 'story' ||
    next === 'play' && !game.result && !game.practice ||
    next === 'arena' && !duel.practice && !duel.result))
  if (next !== 'play') {
    reactorOverlay.hide()
    $('artifactHold').hidden = true
    $('skillCutIn').hidden = $('rescue').hidden = true
  }
  if (next === 'play') {
    if (!game.result) game.stageMusic()
  }
  else if (next === 'arena') {
    setStageAudio(duel.info.id)
    setMusic(score[duel.info.id],score[duel.info.id])
    duelPilot()
  }
  else if (next === 'pause') pauseMusic()
  else if (next === 'story') setStageAudio()
  else if (next === 'home' || next === 'loading') {
    setStageAudio()
    setMusic(next === 'home' ? score.menu : null)
  }
  const playing=next==='play' || next==='arena'
  const versus=next==='versus'
  const dialog=!playing && !versus && next!=='home' && next!=='story'
  $('versus').hidden=!versus
  $('openArchive').disabled = next !== 'home'
  document.querySelector('header').inert = dialog
  if (next !== 'archive' && $('awardPreview')) $('awardPreview').remove()
  $('rename').disabled = next !== 'home' || !profile
  $('home').hidden = Boolean(game || duel) || versus || next === 'story'
  $('game').hidden = !game && !duel || next === 'story'
  $('story').hidden = next !== 'story'
  $('pause').hidden = $('touch').hidden = !playing
  $('pause').toggleAttribute('data-duo',next==='play' && Boolean(game.teammate))
  $('pause').toggleAttribute('data-chase',next==='play' && game.info.mode==='chase')
  if (playing || next==='home' || versus) {
    $('moveKeys').innerHTML='<kbd>A</kbd><kbd>D</kbd>移动'
    $('dashTouch').dataset.key='l'
    $('skill').hidden=false
    $('weaponKeys').innerHTML='<kbd>Q</kbd>切枪'
    $('skill').dataset.key='i'
    $('aimKeys').hidden=$('fireKeys').hidden=$('jumpKeys').hidden=$('dashKeys').hidden=false
    const fight = versus || next==='arena' || next==='play' && game.brawl
    $('aimKeys').innerHTML = fight ? '<kbd>W</kbd>跳跃 <kbd>S</kbd>蹲' : '<kbd>W</kbd><kbd>S</kbd>瞄准'
    $('fireKeys').innerHTML = versus ? '<kbd>J</kbd>主攻' : duel ? '<kbd>J</kbd>拳' : fight ? '<kbd>J</kbd>拳 / 刃' : '<kbd>J</kbd>射击'
    $('jumpKeys').innerHTML = fight ? '<kbd>K</kbd>腿' : '<kbd>K</kbd>跳跃'
    $('dashKeys').innerHTML = fight ? '<kbd>L</kbd>闪避' : '<kbd>L</kbd>冲刺'
    $('skillHint').textContent = duel||versus?'必杀':fight?'大招':next==='home'?'技能':pilots[game.p.pilot].skill
    $('weaponKeys').hidden = next !== 'play' || !game.p.captured
    $('skill').textContent=versus?'必杀':'技能'
    for (const [key,label] of Object.entries(fight?{j:versus?'主攻':'拳',k:'腿',l:'闪避'}:{j:'射击',k:'跳跃',l:'冲刺'}))
      document.querySelector(`#touch [data-key="${key}"]`).textContent=label
  }
  $('skillKeys').hidden = !duel && Boolean(game && !game.hasSkill && !game.brawl)
  $('grenadeKeys').hidden = Boolean(duel) || !game || !game.hasGrenades
  $('chaseShield').hidden=true
  if (next==='play' && game.info.mode==='chase') chaseControls()
  $('pauseDisplay').hidden = next !== 'pause' || !document.fullscreenEnabled
  $('overlay').hidden = !dialog
  $('home').inert = dialog
  document.querySelector('footer').inert = next !== 'home' && !playing && !versus
  if (playing) fitViewport()
  if (!dialog && previousFocus) {
    if (next === 'home') previousFocus.focus({ preventScroll: true })
    previousFocus = null
  }
}
function panel(next, title, html) {
  if ($('overlay').hidden) previousFocus = document.activeElement
  show(next)
  $('panel').dataset.mode = next
  $('heading').textContent = title
  $('content').innerHTML = html
  $('close').hidden = ['win','lost','duelResult','loading','armory','siege','chaseResult'].includes(next)
  const button = $('content').querySelector('button:enabled') || $('close')
  button.focus({ preventScroll: true })
}
function home() {
  const leaving = $('home').hidden
  duel=duelArt=null
  game = null
  $('skillHint').textContent = '技能'
  portrait($('portrait'), 'lu')
  displayedPilot = 'lu'
  show('home')
  if (leaving) switchMenu(false)
  if (!unsaved.size) load()
}
function closePanel() {
  if ($('close').disabled) return
  if (mode === 'gallery' && !$('viewPrint').hidden) return $('viewPrint').click()
  if (mode === 'archive' && document.querySelector('#artifactCard.enlarged')) {
    $('zoomArtifact').click()
    $('zoomArtifact').focus()
    return
  }
  if (duel && mode==='duelResult') return leaveArena()
  if (duel && mode==='archive') return arenaPanel()
  if (mode === 'pause') show(duel?'arena':'play')
  else if (mode === 'archive' && game && game.result === 'win') {
    if (game.info.mode==='chase') return chaseResult()
    show('play')
    reactorOverlay.draw(game)
    $('clearArchive').focus({preventScroll:true})
  }
  else if ((mode === 'help' || mode === 'archive') && game) {
    const archiveOpen = mode === 'archive'
    pause()
    if (archiveOpen) $('pauseArchive').focus({ preventScroll: true })
  }
  else if (mode !== 'loading') home()
}
$('close').onclick = closePanel

$('rename').onclick = () => {
  panel(
    'rename',
    '修改昵称',
    `<form id="renameForm">
      <label for="nickname">玩家昵称</label>
      <input id="nickname" name="nickname" type="text" maxlength="20" autocomplete="off"
        aria-describedby="renameHint renameError">
      <small id="renameHint">最多 20 字，留空恢复默认名称。昵称仅保存在本机和导出的存档中。</small>
      <small id="renameError" role="status"></small>
      <button class="primary" type="submit">保存昵称</button>
    </form>`
  )
  const form = $('renameForm')
  const input = $('nickname')
  const submit = form.querySelector('button')
  input.value = profile.name ?? ''
  input.placeholder = defaultPlayerName(profile.id)
  input.focus({ preventScroll: true })
  input.select()
  input.oninput = () => {
    $('renameError').textContent = ''
    input.removeAttribute('aria-invalid')
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (submit.disabled) return
    $('renameError').textContent = ''
    input.removeAttribute('aria-invalid')
    submit.disabled = $('close').disabled = input.readOnly = true
    submit.textContent = '正在保存…'
    try {
      const data = await saveName(input.value)
      updateProfile({ ...profile, name: data.name })
      if (data.earned) archive.accept(data)
    } catch (error) {
      console.error(error)
      if (error.status === 400) {
        $('renameError').textContent = '昵称最多 20 字，且不能包含控制字符。'
        input.setAttribute('aria-invalid', 'true')
      } else if (error.status === 409) {
        $('renameError').textContent = '这是系统保留名称，请换一个。'
        input.setAttribute('aria-invalid', 'true')
      } else if (error.status === 404) {
        $('renameError').textContent = '找不到当前玩家档案，请刷新页面后重试。'
      } else {
        $('renameError').textContent = '保存失败，请稍后重试。'
      }
      input.focus({ preventScroll: true })
      return
    } finally {
      submit.disabled = $('close').disabled = input.readOnly = false
      submit.textContent = '保存昵称'
    }
    home()
  }
}

let theater
function story(chapter, done) {
  show('story')
  theater=startTheater(chapter,()=>{
    theater=null
    done()
  },active=>archive.playStats.enable(active),reactorOverlay.transmit)
}

function showPilot(pilot) {
  displayedPilot = pilot
  portrait($('portrait'), pilot)
  $('skill').textContent = $('skillHint').textContent = pilots[pilot].skill
  $('skill').style.setProperty('--skill', pilots[pilot].color)
}

function canVisit(info) {
  return profile && challengeOpen(info, id=>profile.stages.some(row=>row.stageId===id && row.cleared),archive.artifacts)
}

function duelPilot() {
  const id=duel.p.skin
  if (displayedPilot!==id) showPilot(id)
  const skill=$('skill')
  if (skill.textContent!=='必杀') {
    skill.textContent=$('skillHint').textContent='必杀'
    skill.classList.remove('active')
  }
  skill.classList.toggle('ready',duel.p.charge===100)
}

// Let the browser finish composing the first battlefield behind the loading
// panel. AI, telegraphs and the combat clock only start after it is visible.
function prepareFirstFrame(paint) {
  $('home').hidden = true
  $('game').hidden = false
  fitViewport()
  paint()
  // Keep the first submitted frame out of play until the compositor has
  // presented it. The initial GPU upload can span more than one refresh.
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

async function startRound(info,practice,round=1,retry=false) {
  duel=new Duel(info,{round,retry,sound:play,onEvent(kind,detail) {
    if (practice) return
    if (kind==='flurryLanded') archive.duelTechnique(info,'flurry_kick')
    if (kind==='airKO') archive.duelTechnique(info,'air_ko')
    if (kind==='chainPunchLanded') archive.duelTechnique(info,'chain_punch',detail)
    if (kind==='swallowLanded') archive.duelTechnique(info,'swallow_drop',detail)
    if (kind==='throwLanded') archive.duelTechnique(info,'back_throw')
    if (kind==='sweep') archive.tracker.count('sweepBreak',info.stage)
    if (kind==='back') archive.tracker.count('backCounter',info.stage)
  }})
  duel.practice=practice
  acc=0
  const paint = () => paintDuel(screen,duel,duelArt,motionPreference.matches)
  if (retry) paint()
  else await prepareFirstFrame(paint)
  show('arena')
}

async function enterArena(info,practice=false) {
  panel('loading',info.venue,'擂台准备中…')
  if (practice && !navigator.userActivation.isActive) prepareAudio()
  else unlock()
  try {
    duelArt=await prepareDuel(info)
    await startRound(info,practice)
  } catch (error) {
    console.error(error)
    panel('error','载入失败','<button id="back">离开擂台</button>')
    $('back').onclick=leaveArena
  }
}

function leaveArena() {
  // A KO can end a frame between two fixed steps. The remaining duel
  // time must not advance the frozen campaign room on return.
  acc=0
  duel=duelArt=null
  if (game) {
    showPilot(game.p.pilot)
    show('play')
    game.draw(screen,0,motionPreference.matches)
  } else {
    setStageAudio()
    setMusic(score.menu)
    portrait($('portrait'),'lu')
    displayedPilot='lu'
    home()
  }
}

function arenaPanel() {
  const {info,round,result,stats,practice,p}=duel
  const won=result==='win'
  const retry=won?1:round
  const title=won?'挑战成功':'挑战失败'
  const prize=artifacts[info.artifact]
  panel('duelResult',title,`
    <div class="bout-result">
      <img src="art/${won?'artifact-'+info.artifact.toLowerCase():'p4-'+info.art}.webp" alt="">
      <div><b>${info.code}　${info.name}</b>
      <p>${won?prize.name:'第 '+round+' 局　·　'+pilots[p.skin].name}</p>
      <small>${practice?'试演 · 本场不写入存档':won?'战地档案 · 已收录':'可从本局再战'}</small></div>
    </div>
    <p>最高 ${stats.chain} 连击　·　格挡 ${stats.guard} 次　·　闪避 ${stats.evades} 次</p>
    <p>本场 ${points(duel.score)} 分　·　不计入战役排行</p>
    ${won?'':`<p class="afterword">${info.tip}</p>`}
    <button id="boutRetry" class="primary">${won?'再来一场':round===2?'再战 · 第 2 局':'再战'}</button>
    ${won && !practice?'<button id="boutArchive">战地档案</button>':''}
    <button id="boutExit">${game?'返回 '+game.room.name:'其他试玩'}</button>`)
  $('boutRetry').onclick=()=>startRound(info,practice,retry,true)
  $('boutExit').onclick=leaveArena
  if (won && !practice) $('boutArchive').onclick=()=>openArchive(archive,panel,'beastTab',info.id)
}

function arenaFrame(delta) {
  if (viewportDirty || displayRatio!==devicePixelRatio) fitViewport()
  acc+=delta
  while (acc>=1/tickRate && !duel.result) {
    const fighter = duel.p
    const alive = fighter.hp > 0
    duel.tick(keys,press)
    if (alive && fighter.hp === 0) archive.playStats.down()
    press.clear()
    acc-=1/tickRate
  }
  duelPilot()
  paintDuel(screen,duel,duelArt,motionPreference.matches)
  if (duel.radioCall) reactorOverlay.transmit('lin',duel.line[1])
  else if (!$('reactorRadio').hidden) reactorOverlay.transmit('','')
  if (duel.result) {
    if (!duel.practice) {
      if (duel.stats.breakUlt) archive.tracker.unlock('guard_break_ult',duel.info.stage)
      archive.settleDuel(duel)
    }
    pauseMusic()
    arenaPanel()
  }
}

function arenaPause() {
  panel('pause','擂台暂停',`<p>${duel.info.venue}　·　第 ${duel.round} 局</p>
    <p>拉后格挡，S + 拉后防下段。站防怕 S + K，蹲防怕空中 K。</p>
    <p>J 连拳，K 连腿。按住方向再出招，前后随朝向互换。<br>
    前 + J 突进　前 + K 飞膝　后 + J 回身重击　后 + K 转身挑踢<br>
    W + J 下砸　W + K 跳踢　S + J 对空　S + K 扫腿<br>
    近身按前 + W + J，陆骁连打六拳，林汐连出六掌。换成 K 连踢六脚。<br>
    后 + K 挑空后，W + J / K 可混合追击三次。带前方向自动追打六次，与地面六连共用 15 秒冷却。<br>
    橙光重击、红光投技用 L 躲，满气按 I 必杀。</p>
    <label class="volume">♫ ${score[duel.info.id].name}
      <input type="range" id="volume" aria-label="背景音乐音量" min="0" max="100" value="${musicVolume}">
      <output for="volume" id="percent">${musicVolume}%</output>
    </label>
    <button class="primary" id="resume">继续对决</button><button id="boutExit">离开擂台</button>`)
  volumeControl()
  $('resume').onclick=()=>show('arena')
  $('boutExit').onclick=leaveArena
}

function chaseControls() {
  const scene=game.scene
  const driver=game.run.driver
  const crossing=game.phase==='crossing'
  $('skill').hidden=crossing || scene && !game.canAdvanceLine
  $('skillKeys').hidden=$('chaseShield').hidden=driver || scene || crossing
  if (!driver && !scene && !crossing) $('skillHint').textContent='光盾'
  for (const [key,text] of [['j','射击'],['k','跳跃']]) {
    document.querySelector('#touch [data-key="'+key+'"]').textContent=crossing?key.toUpperCase():text
  }
  if (crossing) {
    $('moveKeys').innerHTML='<kbd>J</kbd><kbd>K</kbd><kbd>L</kbd>按提示接藤'
    for (const id of ['aimKeys','fireKeys','jumpKeys','weaponKeys','dashKeys']) $(id).hidden=true
    $('dashTouch').dataset.key='l'
    $('dashTouch').textContent='L'
    return
  }
  $('moveKeys').innerHTML=scene?(game.canAdvanceLine?'<kbd>Enter</kbd>下一句 · 长按跳过对白':''):
    driver?'<kbd>W</kbd><kbd>S</kbd>换道':'<kbd>A</kbd><kbd>D</kbd>走台'
  $('aimKeys').innerHTML='<kbd>W</kbd>上 <kbd>A</kbd>+<kbd>W</kbd>左上 <kbd>S</kbd>蹲防'
  $('dashKeys').innerHTML='<kbd>Tab</kbd>切人'
  $('aimKeys').hidden=$('fireKeys').hidden=$('jumpKeys').hidden=$('weaponKeys').hidden=driver || scene
  $('dashKeys').hidden=scene
  $('weaponKeys').innerHTML='<kbd>E</kbd>枪架'
  $('dashTouch').dataset.key='e'
  $('dashTouch').textContent='枪架'
  $('skill').dataset.key=scene?'confirm':'tab'
  $('skill').textContent=scene?'继续':'切人'
  $('skill').classList.remove('active','ready')
}

function chaseResult() {
  const { totals }=game.run
  const trial=false
  panel('chaseResult','逐浪长堤　·　抵达渡口',`
    <dl class="chase-totals">
      <dt>林汐 · 补给</dt><dd>${points(totals.lin)}</dd>
      <dt>陆骁 · 击破</dt><dd>${points(totals.lu)}</dd>
      <dt>本关合计</dt><dd>${points(game.score)}</dd>
    </dl>
    <small>${trial?'试玩不推进战役。':''}只计算亲手完成的补给和击破。</small>
    <button class="primary" id="chaseEnding">观看终章</button>
    <button id="chaseReplay">再跑一次</button>
    <div class="pause-links"><button id="chaseLog">战地档案</button><button id="chaseHome">返回主菜单</button></div>`)
  $('chaseEnding').onclick=()=>story(ending,trial?home:finalPhoto)
  $('chaseReplay').onclick=()=>begin(game.stage,cleanStart,'lin')
  $('chaseHome').onclick=home
  $('chaseLog').onclick=()=>openArchive(archive,panel,'beastTab','blackFalcon')
}

function chaseDown() {
  const m=Math.floor(game.regroup.m)
  const start=m?m+' 米处':'登车后'
  panel('lost','陆骁倒下了',`
    <p>从${start}重试。陆骁恢复 10 滴血，分数和弹药回到该段起点。</p>
    <p>枪架旁按住 S 能挡正面来弹。背后或头顶有威胁时按 I 开光盾，或离架走位。</p>
    <button class="primary" id="retryDeck">继续操控陆骁</button>
    <button id="retryWheel">换林汐驾驶</button>
    <button id="chaseHome">返回主菜单</button>`)
  function resume(driver) {
    game.retryRoad(driver)
    acc=0
    showPilot(game.p.pilot)
    show('play')
  }
  $('retryDeck').onclick=()=>resume(false)
  $('retryWheel').onclick=()=>resume(true)
  $('chaseHome').onclick=home
}

function chaseFrame(delta) {
  if (viewportDirty || displayRatio!==devicePixelRatio) fitViewport()
  const previous=game.phase,dialogue=game.canAdvanceLine
  acc+=delta
  while (acc>=1/tickRate && !game.result) {
    game.tick(keys,press)
    if (game.result === 'lost') archive.playStats.down()
    press.clear()
    acc-=1/tickRate
    if (game.phase!==previous) {
      keys.clear()
      acc=0
      break
    }
  }
  if (game.result) {
    pauseMusic()
    if (game.result==='lost') {
      game.draw(screen,motionPreference.matches)
      return chaseDown()
    }
    if (game.replay) {
      home()
      choose(chapters.length-1)
    } else chaseResult()
    return
  }
  if (game.p.pilot!==displayedPilot || previous!==game.phase || dialogue!==game.canAdvanceLine) {
    showPilot(game.p.pilot)
    chaseControls()
  }
  if (game.phase==='drive' && !game.run.driver) {
    $('chaseShield').disabled=Boolean(game.run.shieldWait || game.run.shield)
  }
  showPersonalSkill(game.run,game.phase==='drive' && !game.run.driver,true)
  if(game.radioCall)reactorOverlay.transmit(game.beat[3],game.beat[4])
  else if(!$('reactorRadio').hidden)reactorOverlay.transmit('','')
  game.draw(screen,motionPreference.matches)
}

async function beginChase(stage,progress,{demoRoom,replay}) {
  try {
    const entry=demoRoom===2?{checkpoint:1}:progress
    const [art]=await Promise.all([loadChaseArt(entry.checkpoint===1),loadSkillPortraits('lu')])
    game=new ChaseStage(stage,entry,art,save,archive,replay)
    game.practice=demoRoom>0
    acc=0
    showPilot('lin')
    await prepareFirstFrame(()=>game.draw(screen,motionPreference.matches))
    show('play')
  } catch (error) {
    console.error(error)
    panel('error','南堤载入失败','<button id="back">返回主菜单</button>')
    $('back').onclick=home
  }
}

async function begin(stage, progress, pilot, { retry = false, demoRoom = 0, autoplay = false, replay = false } = {}) {
  const { checkpoint, bank, section, snapshot }=progress
  panel('loading', '准备出击', '载入场景中…')
  if (autoplay) prepareAudio()
  else unlock()
  if (stages[stage-1].stageId===chaseId) return beginChase(stage,progress,{demoRoom,replay})
  play('bonus')
  try {
    const info = stages[stage - 1]
    // A retry starts a fresh simulation against the same immutable scene layers.
    const practice = demoRoom > 0 || retry && game.practice
    const keepScene = retry
    const image = keepScene ? game.image : new Image()
    if (!keepScene) image.src = 'art/' + info.art + '.webp'
    $('newRecord').hidden = true
    if (!retry && info.artifactId) $('artifactHold').querySelector('img').src = artifacts[info.artifactId].image
    const scene = keepScene ? null : stage === reactorStage ? loadReactorScene() : loadSoloScene(info)
    const [scenery] = await Promise.all([scene, !keepScene && image.decode(),
      preloadCombatArt(true), info.bossSprite && preloadBossSprite(info), (stage === reactorStage || info.duo) && preloadReactorArt(),
      prepareAtlas('signature'), ...(info.mode==='brawl'?[]:['line','fire','tube'].map(prepareAtlas)),
      info.secondForm && info.secondForm.bossSprite && preloadBossSprite(info.secondForm),
      info.reinforcementBossArt && preloadBossSprite(stagesById.get(info.reinforcementBossArt)),
      info.duo && prepareComboArt(), !info.skillLocked && loadSkillPortraits(info.duo?'both':pilot)])
    const growth=campaignGrowth()
    const firstClear=!stageData(stage).cleared
    game = new Game(stage, checkpoint, bank, image, save, end, pilot, section, growth,
      { snapshot, demoRoom, retry, doubleLearned: Boolean(archive.state.unlocked.double_kill), hooks: archive.hooks, artifacts: archive.artifacts, firstClear })
    acc = 0
    game.practice = practice
    game.sideRoute=challenges.find(c=>c.stage===info.stageId && canVisit(c))
    if (scenery) game.image = game.isReactor ? prepareReactorBackdrop(image, scenery, game.rooms) :
      prepareSoloScene(game, image, scenery)
    showPilot(pilot)
    await prepareFirstFrame(() => game.draw(screen, 0, motionPreference.matches))
    show('play')
  } catch (error) {
    console.error(error)
    panel('error', '载入失败', '<button id="back">返回主菜单</button>')
    $('back').onclick = home
  }
}

const cleanStart = { checkpoint: 0, bank: 0, section: 0 }
$('reactorBack').onclick = home
$('clearArchive').onclick = () => openArchive(archive, panel, game.brawl ? 'weaponTab' : 'beastTab')
$('reactorNext').onclick = () => launch(game.stage + 1)

function launch(stage, progress = { checkpoint: 0, bank: 0, section: 0 }) {
  const info = stages[stage - 1]
  const { pilot, chapter, name, opening, duo } = info
  const { checkpoint } = progress
  const form = checkpoint === 3 && progress.section === secondFormSection ? 2 : 1
  const duration = 3 + stageGrowth(info, form, campaignGrowth())
  function deploy() {
    if (pilot !== 'both') return begin(stage, progress, pilot)
    panel(
      'pilot',
      duo ? '选择首控角色' : '选择出战角色',
      `
      <p>${number(stage)}　${name}${checkpoint ? '　' + checkpointLabel(progress) : ''}</p>
      <div class="pilots">
        <button data-pilot="lu"><b>陆骁</b><span>光盾 · 免伤 ${duration} 秒</span></button>
        <button data-pilot="lin"><b>林汐</b><span>隐身 · 免伤 ${duration} 秒</span></button>
      </div>
      <small>${duo ? '两人同屏出战 · Tab 切换 · 共用榴弹与血包' : '每关都可以重新选择出战角色'}</small>`
    )
    for (const button of document.querySelectorAll('[data-pilot]')) {
      button.onclick = () => begin(stage, progress, button.dataset.pilot)
    }
  }
  if (!checkpoint && opening) story(chapter, deploy)
  else deploy()
}
$('chooseStory').onclick = () => switchMenu(true)
$('backToModes').onclick = () => switchMenu(false)
$('gallery').onclick = () => openGallery(panel)
$('start').onclick = () => {
  if (cleared() === stages.length) return launch(1)
  const row = stageData(cleared() + 1)
  launch(row.stage, row)
}

function choose(index) {
  const paging=document.activeElement.id
  const chapter = chapters[index]
  const first = stages.findIndex((s) => s.chapter === chapter) + 1
  const finished = completedCount()
  const chaseDone = stageData(stages.length).cleared
  const endingUnlocked=chaseDone || Boolean(archive.artifacts.C18)
  const showMeeting=chaseDone && index===chapters.length-1
  const rows = chapter.stages
    .map(({ name, art, duo, mode }, i) => {
      const stage = first + i
      const row = stageData(stage)
      const { best, checkpoint } = row
      const locked = !canPlay(stage)
      const label = locked
        ? '尚未解锁'
        : row.cleared
          ? '已通关'
          : checkpoint
            ? checkpointLabel(row)
            : '从头开始'
      return `<button class="stage" data-stage="${stage}" ${locked ? 'disabled' : ''}>
      <img alt="" src="art/${art}.webp"><b>${number(stage)}　${name}${mode==='chase' ? ' · 追逐' : duo ? ' · 双人' : ''}</b>
      <span>${label}　${points(best)}</span></button>`
    })
    .join('')
  const role = chapter.pilot === 'both' ? '双人并肩' : pilots[chapter.pilot].name + '出战'
  const clues=challenges.filter(c=>canVisit(c) && chapter.stages.some(s=>s.stageId===c.stage))
  panel(
    'choose',
    '关卡选择',
    `
    <nav class="chapters">
      <button id="prev" aria-label="上一章" ${index === 0 ? 'disabled' : ''}>◀</button>
      <span>第 ${number(index + 1)} 章 · ${chapter.name}　${role}</span>
      <button id="nextChapter" aria-label="下一章" ${index + 1 === chapters.length ? 'disabled' : ''}>▶</button>
    </nav>
    <div class="chapter-list">
      <div class="stage-list">${rows}</div>
      ${clues.length ? `<aside class="chapter-clues">
        ${clues.map(c=>`<small class="side-clue">${c.clue}</small>`).join('')}
        <small class="clue-key">靠近亮灯处按 <b>W + E</b></small>
      </aside>` : ''}
    </div>
    <div class="replays">
      <button id="review" ${!canPlay(first) ? 'disabled' : ''}>回看${index === 0 ? '序章' : '本章剧情'}</button>
      ${showMeeting ? '<button id="meeting">南堤会面</button>' : ''}
      ${endingUnlocked ? '<button id="finale">回看终章</button>' : ''}
      <small>最高分 ${bestScore}　已通关 ${finished} / ${stages.length}</small>
    </div>`
  )
  if ((paging==='prev' || paging==='nextChapter') && !$(paging).disabled)
    $(paging).focus({preventScroll:true})
  $('prev').onclick = () => choose(index - 1)
  $('nextChapter').onclick = () => choose(index + 1)
  const replay = (part) => {
    archive.tracker.unlock('replay_cutscene', 'menu')
    story(part, () => {
      if (part===ending) return finalPhoto()
      setMusic(score.menu)
      choose(index)
    })
  }
  $('review').onclick = () => replay(chapter)
  if (endingUnlocked) $('finale').onclick = () => replay(ending)
  if (showMeeting) $('meeting').onclick=()=>{
    archive.tracker.unlock('replay_cutscene','menu')
    const stage=stages.length
    begin(stage,stageData(stage),'lin',{replay:true})
  }
  for (const button of document.querySelectorAll('.stage')) {
    button.onclick = () => {
      const stage = Number(button.dataset.stage)
      const row = stageData(stage)
      if (!row.checkpoint || row.cleared) return launch(stage)
      panel(
        'choose',
        stages[stage - 1].name,
        `
        <button class="primary" id="resume">从${checkpointLabel(row)}继续</button>
        <button id="restart">从头开始</button>
        <small>重新挑战会保留最高分和最远检查点</small>`
      )
      $('resume').onclick = () => launch(stage, row)
      $('restart').onclick = () => launch(stage)
    }
  }
}
$('select').onclick = () => choose(chapters.indexOf(stages[Math.min(cleared(), stages.length - 1)].chapter))

$('localSaves').onclick = () => {
  const pending = () => offline.size || unsaved.size || saving || archive.pending
  const warning = temporarySession()
  panel('backups','本地存档',`
    <div class="save-panel">
      <div class="save-profile"><canvas id="savePortrait" width="24" height="24"></canvas>
        <div><b id="playerLabel" dir="auto"></b>
        <small id="savePosition"></small></div>
        <span class="save-state" data-warn="${warning}">${warning?'临时游玩':'本机自动保存'}</span>
      </div>
      <div class="save-totals">
        <div>战役通关<strong id="campaignCount"></strong></div>
        <div>个人最高分<strong id="localScore"></strong></div>
        <div>战地成就<strong id="localAwards"></strong></div>
        <div>累计死亡<strong id="localDeaths"></strong></div>
        <div>游玩时间<strong id="localTime"></strong></div>
      </div>
      <p>${warning?'浏览器阻止了本地存储。关闭页面前请先导出存档。':'进度保存在当前浏览器。更换设备、清理网站数据或退出隐私模式前，请先导出存档。'}</p>
      <div class="save-actions">
        <button class="primary" id="exportSave">导出存档</button><button id="importSave">导入存档</button>
        <input type="file" accept=".json,application/json" id="readSave" hidden>
      </div>
      <small id="saveResult" role="status">导入会合并两份进度，保留更远的检查点、最高分和收藏。死亡次数与游玩时间分别取较大值。</small>
    </div>`)
  portrait($('savePortrait'),'lu')
  const result=$('saveResult'),input=$('readSave'),saveBtn=$('exportSave'),loadBtn=$('importSave')
  function refresh() {
    const count=cleared()
    const next=stageData(Math.min(count+1,stages.length))
    const place=next.checkpoint?checkpointLabel(next):'起点'
    $('playerLabel').textContent=playerName(profile)
    $('savePosition').textContent=count===stages.length?'主线已通关':number(count+1)+'  '+stages[count].name+' · '+place
    const { deaths, ms } = archive.playStats.totals
    $('localDeaths').textContent=deaths+' 次'
    $('localTime').textContent=playDuration(ms)
    $('campaignCount').textContent=completedCount()+' / '+stages.length
    $('localScore').textContent=bestScore
    $('localAwards').textContent=Object.keys(archive.state.unlocked).length+' / '+ACHIEVEMENTS.length
  }
  refresh()
  async function run(operation) {
    if (pending()) {
      result.textContent='还有进度待写入，请稍后重试。'
      reconnect()
      return
    }
    saveBtn.disabled=loadBtn.disabled=$('close').disabled=true
    try {
      result.textContent=await operation()
    } catch(error) {
      console.warn('存档操作未完成',error)
      result.textContent=error.name==='Error'?error.message:'无法处理文件，请检查浏览器存储和下载权限。'
    } finally {
      saveBtn.disabled=loadBtn.disabled=$('close').disabled=false
      input.value=''
    }
  }
  saveBtn.onclick=()=>run(async()=>{
    const blob=new Blob([await exportProfile()],{type:'application/json'})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download='SoulFight-'+new Date().toISOString().slice(0,19).replace(/[-:]/g,'')+'.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    return '已生成备份，请查看浏览器下载记录。'
  })
  loadBtn.onclick=()=>input.click()
  input.onchange=()=>{
    const file=input.files[0]
    if(!file)return
    run(async()=>{
      const merged=await importProfile(file)
      archive.load(merged)
      updateProfile(merged)
      refresh()
      return '存档已合并。返回主菜单即可开始游戏。'
    })
  }
}

let exhibition
$('versusEntry').onclick=async()=>{
  unlock()
  panel('loading','独立格斗','选手入场中…')
  try{
    if(!exhibition){
      const {Versus}=await import('./versus.js')
      exhibition=new Versus($('versus'),()=>{
        show('home')
        $('versusEntry').focus({preventScroll:true})
      },active=>{
        $('pause').hidden=$('touch').hidden=!active
      },()=>archive.tracker.unlock('read_versus_plan','menu'))
    }
    await exhibition.prepare()
    show('versus')
    exhibition.open()
  }catch(error){
    console.error(error)
    panel('error','格斗资源载入失败','<button id="versusBack">返回主菜单</button>')
    $('versusBack').onclick=home
  }
}

function help() {
  if(mode==='versus')return exhibition.help()
  if (mode==='arena') return arenaPause()
  if (mode === 'play' && game.result) return
  if (mode === 'play') pause()
  if (game && game.info.mode==='chase') {
    panel('help','逐浪长堤',`<p><strong>Tab</strong> 切人，同伴自动接手。只计自己的得分。</p>
      <p><strong>林汐</strong>　W / S 逐道变线，驶上斜坡自动腾空。黄色油罐补油，蓝色机芯恢复动力，钢板修车壳。</p>
      <p><strong>陆骁</strong>　随车缴获近卫冲锋枪，弹药不限。按住 J 前射，W + J 朝上，A + W + J 朝左上。在枪架旁按 E 使用车载高射机枪，再按 E 离架。架枪时锁定脚步，弹尽自动换回冲锋枪。A / D 移动，K 跳，走到后方弹箱补弹后走回枪架。</p>
      <p><strong>车顶防守</strong>　陆骁有 10 滴血。站在前挡板后，打到板面的子弹每发扣 1 格耐久。按住 S 蹲下躲过高弹，松开还击。挡板有 6 格，打坏后秦望用 9 秒修好。留意背后和头顶。I 光盾免伤 8 秒，再等 20 秒可用。倒下从本段重试。</p>
      <p><strong>留弹防空</strong>　机枪开局 30 发。三架黑隼各出场后补一箱，每箱 20 发，最多装 30 发。</p>
      <p><strong>护卫车队</strong>　三辆双层运兵车各载 60 名近卫，清完两层再打机芯。近卫需 2 发机枪或 6 发冲锋枪，护卫机 3 发或 9 发，黑隼 15 发或 45 发。</p>
      <p><strong>飞越山谷</strong>　倒计时内按提示点按 J、K 或 L。按错可以改按。错过时陆骁会抓住下方的藤。</p>
      <p>南堤对话按回车逐句继续，长按一秒跳过连续对白。动作演出自动播完。</p>`)
    return
  }
  panel(
    'help',
    '操作说明',
    `<p>失联 01–04 陆骁　·　破冰 05–08 林汐　·　09–15 双人　·　16 追逐</p>
    <p><strong>06 极夜冰牢</strong>　开场在校准台按 I 隐身，三秒内穿过火网。到探照监舍可隐身贴近交班哨兵，按 E 后跟随提示。07 潜水员工具箱解锁 H 榴弹。</p>
    <p><strong>01 / 05　体术序幕</strong>　A / D 移动，拉后格挡，W 或空格跳，S 蹲。<br>
    <strong>J</strong> 拳或刃　<strong>K</strong> 腿法　<strong>前 + J / K</strong> 突进 / 飞膝　<strong>后 + J / K</strong> 回身重击 / 转身挑踢<br>
    <strong>W + J / K</strong> 下砸 / 跳踢破蹲防　<strong>S + J / K</strong> 对空 / 扫腿破站防<br>
    <strong>L</strong> 红光命中前闪避处决，看到圆环再点 J 追杀附近一人。<br>
    <strong>I</strong> 满气大招，受击时也能用。陆骁向前冲撞，持刀时旋进，可用 A / D 折返一次。林汐借力连踢，持双刃后穿阵破隐，收刀时同时斩中多人。<br>
    近身按 <strong>前 + W + J</strong> 连打六拳或六掌，换 K 连踢六脚。<strong>后 + K</strong> 挑空后，W + J / K 可混合追击三次。<br>
    挑空后按前 + W + J，空手追六拳或六掌，持刃追三斩。前 + W + K 追六脚。自动连段共用 15 秒冷却。<br>
    击败关底精英，靠近箱子重新按 J 开箱，方向键选枪，J 确认。</p>
    <p><strong>持枪关</strong>　A / D 移动，W / S 瞄准，J 连射，K 或空格二段跳。<br>
    <strong>S + K</strong> 跳下平台　<strong>L</strong> 冲刺　<strong>H</strong> 追踪榴弹　<strong>I</strong> 光盾 / 隐身<br>
    主枪贴脸 J 近战。空槽自动拾枪，<strong>Q</strong> 切换，<strong>J</strong> 使用，<strong>E</strong> 换异种枪。<br>
    命中 10 次充能，冷却 10 秒。S 散射，R 速射，G 补榴弹，+ 回血。</p>
    <p>双人关 <strong>Tab</strong> 切人，各背一枪，第 09 关末学会 <strong>U</strong> 双灯回响。<br>
    <strong>Esc / P</strong> 暂停。档案匣特写按 J / K 收起。</p>
    <small>16 关用 Tab 切换驾驶与射击。本机自动存档，从最近的检查点续玩。</small>`
  )
}
$('guide').onclick = help

function volumeControl() {
  $('volume').oninput = (event) => {
    setMusicVolume(event.target.valueAsNumber)
    $('percent').value = musicVolume + '%'
  }
}
function pause() {
  if(mode==='versus')return exhibition.pause()
  if (duel) return arenaPause()
  if (game.result) return
  game.save()
  panel(
    'pause',
    '游戏暂停',
    `<p>${number(game.stage)}　${game.info.name}　${pilots[game.p.pilot].name}</p>
     <label class="volume">♫  ${game.music.name}
       <input type="range" aria-label="背景音乐音量" id="volume" min="0" max="100" value="${musicVolume}">
       <output for="volume" id="percent">${musicVolume}%</output>
     </label>
     ${game.brawl ? `<label class="volume">连杀播报
       <select id="streakMode">
         <option value="all">全部播报</option><option value="five">仅五杀及以上</option><option value="off">关闭</option>
       </select>
     </label>` : ''}
     <button class="primary" id="resume">继续游戏</button>
     <div class="pause-links"><button id="tips">操作说明</button><button id="pauseArchive">战地档案</button></div>
     <button id="leave">返回主菜单</button>
     <small>${game.info.mode==='chase' ? game.replay?'仅回看，不改动战役进度':game.checkpoint?'已停靠渡口，续玩从会面开始':'离开后从南堤起步重新追车' : '返回后从本关最近的检查点续玩'}</small>`
  )
  volumeControl()
  if (game.brawl) {
    $('streakMode').value = streakMode
    $('streakMode').onchange = event => setStreakMode(event.target.value)
  }
  $('resume').onclick = () => show('play')
  $('tips').onclick = help
  $('pauseArchive').onclick = () => openArchive(archive, panel, 'beastTab')
  updateBadges(archive)
  $('leave').onclick = home
}
$('pause').onclick = pause

function finalPhoto() {
  archive.completeEnding()
  const photo=artifacts.C18
  const reef=challenges.find(c=>c.ending)
  panel('win','灯还亮着',`<div class="final-photo">
    <img src="${photo.image}" alt="${photo.name}"><p>${photo.name}</p><small>${photo.note}</small>
    </div><button class="primary" id="endHome">返回主菜单</button>
    <details class="side-clue"><summary>${reef.clue}</summary>
    ${lines[reef.id].signal.map(([name,line])=>`<p><b>${name}</b>　${line}</p>`).join('')}
    </details>`)
  $('endHome').onclick=home
}

function siegePrompt() {
  acc=0
  const waves=game.gate.waves
  const total=waves.reduce((sum,wave)=>sum+wave.length,0)
  panel('siege','监舍全面警报',`
    <div class="siege-count">第 06 关　 /　 探照监舍　 ·　 剩余生命 ${game.p.hp} / ${game.p.maxHp}</div>
    <p>援军已封锁出口。接下来的战斗极其残酷。<br>你要独自迎战 <strong>${waves.length} 波共 ${total} 名敌人</strong>，确定继续吗？</p>
    <div class="siege-options">
      <button id="rewindWatch">时光倒流</button>
      <button id="standWatch">死战不退</button>
    </div>
    <small>倒流将恢复监舍入口的状态，不计死亡。　← → 选择　回车确认</small>`)
  const decide=stand=>{
    chooseSiege(game,stand)
    show('play')
  }
  $('rewindWatch').onclick=()=>decide(false)
  $('standWatch').onclick=()=>decide(true)
}

function end() {
  const { stage, checkpoint, section, bank, score, info, p, snapshot } = game
  const routeTip = game.brawl ? '拉后挡住普通拳脚，红光临近时按 L，看到圆环再点 J。满气按 I 放大招。' : game.hasSkill ? '按住射击积攒能量。每命中 10 次，就能攒满一次' + pilots[p.pilot].skill + '。'
    : game.hasGrenades ? '按 H 用榴弹追击。沿途的 G 补给箱可以恢复榴弹库存。'
      : '利用平台、掩体和冲刺避开敌弹。'
  const tip=game.room.kind==='boss' || game.room.kind==='elite' && info.mode==='elite' ? game.bossInfo.tip : routeTip
  panel('lost','挑战失败',`<p>${info.name}　${info.duo ? '陆骁 · 林汐' : pilots[p.pilot].name}　得分 <strong>${points(score)}</strong></p>
    <p class="afterword">${tip}</p>
    <button class="primary" id="next">重新挑战</button><button id="back">返回主菜单</button>`)
  $('next').onclick=()=>begin(stage,{checkpoint,section,bank,snapshot},p.pilot,{retry:true})
  $('back').onclick=home
}

const codes = {
  ArrowLeft: 'a',
  ArrowRight: 'd',
  ArrowUp: 'w',
  ArrowDown: 's',
  Tab: 'tab',
  Space: 'k',
  KeyA: 'a',
  KeyD: 'd',
  KeyW: 'w',
  KeyS: 's',
  KeyH: 'h',
  KeyE: 'e',
  KeyQ: 'q',
  KeyI: 'i',
  KeyJ: 'j',
  KeyK: 'k',
  KeyL: 'l',
  KeyU: 'u'
}
function push(key) {
  if (!keys.has(key)) press.add(key)
  keys.add(key)
}
window.addEventListener('keydown', (event) => {
  if(mode==='versus')return exhibition.key(event)
  const { code } = event
  if (event.ctrlKey || event.metaKey || event.altKey || (event.target.id === 'streakMode' && code !== 'Tab')) return
  if (mode === 'home') return menuKey(event)
  if (code === 'Tab' && !$('overlay').hidden) {
    const controls = [...$('panel').querySelectorAll('button:enabled, input:enabled, select:enabled')]
      .filter((node) => node.tabIndex >= 0 && node.getClientRects().length)
    const first = controls[0]
    const last = controls.at(-1)
    if (!first || !controls.includes(document.activeElement) ||
      document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault()
      if (first) (event.shiftKey ? last : first).focus()
    }
    return
  }
  if (mode==='siege') {
    event.preventDefault()
    if (event.repeat || event.isComposing) return
    if (code==='ArrowLeft' || code==='KeyA') $('rewindWatch').focus()
    if (code==='ArrowRight' || code==='KeyD') $('standWatch').focus()
    if (code==='Enter' || code==='KeyJ' || code==='Space') {
      if (document.activeElement===$('standWatch')) $('standWatch').click()
      else $('rewindWatch').click()
    }
    return
  }
  if (mode==='chaseResult' && event.repeat) {
    event.preventDefault()
    return
  }
  if (mode === 'rename' && (event.isComposing || event.keyCode === 229 || code !== 'Escape')) return
  if (mode === 'armory') return armoryKey(event, pause)
  if (mode==='arena') {
    if (!event.repeat) unlock()
    if (code==='Escape' || code==='KeyP') {
      if (!event.repeat) arenaPause()
      return
    }
    const key=code==='Space'?'w':code==='Enter'?'confirm':codes[code]
    if (['a','d','w','s','j','k','i','l','confirm'].includes(key)) {
      event.preventDefault()
      if (!event.repeat) push(key)
    }
    return
  }
  if (mode === 'play') {
    if (!event.repeat) unlock()
    if (game.info.mode==='chase' && code==='Enter' && !event.isComposing) {
      event.preventDefault()
      if (!event.repeat) push('confirm')
      return
    }
    if (game.artifactHold && !game.artifactHold.flying && (codes[code] || code === 'Enter')) {
      event.preventDefault()
      if (!event.repeat) press.add(code === 'Enter' ? 'confirm' : codes[code])
      return
    }
    if (game.result === 'win') {
      if (game.showingFinale) {
        if (['Enter','Space','KeyJ','KeyK'].includes(code)) {
          event.preventDefault()
          if (!event.repeat) press.add('confirm')
        }
        return
      }
      if (['Enter', 'Space'].includes(code) && !event.target.closest('button') && !event.isComposing) {
        event.preventDefault()
        if (event.repeat) return
        if (code === 'Enter' && game.director.skipCount && !$('reactorNext').parentElement.hidden)
          $('reactorNext').click()
        else game.director.skipCount = true
      }
      return
    }
    if (game.entering && code === 'Enter' && !event.target.closest('button') && !event.isComposing) {
      event.preventDefault()
      if (!event.repeat) press.add('confirm')
      return
    }
  }
  if (mode === 'story') return theater.keyDown(event)
  if (code === 'Escape' || code === 'KeyP') {
    if (!event.repeat && mode !== 'home') {
      if (mode === 'play') pause()
      else closePanel()
    }
    return
  }
  if (mode !== 'play') return
  if ((code === 'Tab' || code === 'KeyU') && (!game.info.duo && game.info.mode!=='chase' || game.result || event.shiftKey)) return
  if (game.brawl && code === 'Space') {
    event.preventDefault()
    if (!event.repeat) push('w')
    return
  }
  if (game.brawl && (code === 'KeyE' || code === 'KeyQ')) return
  if (codes[code]) {
    event.preventDefault()
    if (!event.repeat) push(codes[code])
  }
})
window.addEventListener('keyup', (event) => {
  if(mode==='versus')return exhibition.key(event)
  if (mode === 'story') return theater.keyUp(event)
  if (event.code==='Enter') keys.delete('confirm')
  else if (event.code==='Space' && (duel || game && game.brawl)) keys.delete('w')
  else if (event.code !== 'Space' || !game || !game.brawl) keys.delete(codes[event.code])
})
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = (event) => {
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    if(mode==='versus')return exhibition.button(event.pointerId,button.dataset.key,true)
    if (!duel && button.dataset.key==='i' && game.watch?.target) press.add('e')
    else if (!duel && button.dataset.key==='i' && game.battlePrompt?.key==='U') press.add('u')
    else push(button.dataset.key)
  }
  button.onlostpointercapture = event => {
    if(mode==='versus')exhibition.button(event.pointerId,button.dataset.key,false)
    else keys.delete(button.dataset.key)
  }
  button.oncontextmenu = (event) => event.preventDefault()
}
window.addEventListener('blur', () => {
  if (mode==='story') theater.release()
  if (mode === 'play' || mode==='arena' || mode==='versus') pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (mode === 'play' || mode==='arena' || mode==='versus')) pause()
})
window.addEventListener('pagehide', () => {
  if (mode === 'play') game.save()
})

let last = 0,
  acc = 0
const skillCutIn = $('skillCutIn')
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
let viewportDirty = false
let displayRatio = devicePixelRatio
function fitViewport() {
  viewportDirty = false
  displayRatio = devicePixelRatio
  fitBattleCanvas(screen, true, displayRatio)
}
// Fullscreen also changes the space taken by the header and controls.
new ResizeObserver(() => { viewportDirty = true }).observe(screen.canvas)
let promptKey = ''
let shownSkill
function loadSkillPortraits(pilot) {
  const portraits=skillCutIn.querySelectorAll(pilot==='both'?'img':'[data-pilot-art="'+pilot+'"]')
  return Promise.all(Array.from(portraits,art=>{
    if (!art.hasAttribute('src')) art.src=art.dataset.src
    return art.decode()
  }))
}
function showPersonalSkill(actor,visible,onRoof=false) {
  const cue=actor.skillCutIn
  if (!visible || !cue || actor.time-cue.at>=1.05) {
    skillCutIn.hidden=true
    return
  }
  if (shownSkill===cue && !skillCutIn.hidden) return
  skillCutIn.classList.add('reactor')
  skillCutIn.toggleAttribute('data-roof',onRoof)
  skillCutIn.dataset.pilot=cue.pilot
  skillCutIn.querySelector('strong').textContent=pilots[cue.pilot].skill
  skillCutIn.style.setProperty('--combo-offset',(cue.at-actor.time)+'s')
  skillCutIn.hidden=false
  shownSkill=cue
}
const homePosters = [...$('homeArt').children]
let posterIndex = 0, posterTime = 0
const posterButtons = [...document.querySelectorAll('.posters button')]
function selectPoster(index) {
  homePosters[posterIndex].classList.remove('current')
  posterButtons[posterIndex].setAttribute('aria-pressed','false')
  homePosters[index].classList.add('current')
  posterButtons[index].setAttribute('aria-pressed','true')
  posterIndex = index
  posterTime = 0
}
posterButtons.forEach((button, index) => {
  button.onclick = () => selectPoster(index)
})
function rotateHomeArt(delta) {
  const current = homePosters[posterIndex]
  posterTime += delta
  if (posterTime < 8 && (!current.complete || current.naturalWidth)) return
  for (let offset = 1; offset < homePosters.length; offset++) {
    const index = (posterIndex + offset) % homePosters.length
    const next = homePosters[index]
    if (!next.complete || !next.naturalWidth) continue
    selectPoster(index)
    return
  }
}
function loop(now) {
  const delta = Math.min((now - last) / 1000, 0.1)
  last = now
  if (mode === 'home' && !document.hidden && !motionPreference.matches) rotateHomeArt(delta)
  if (mode==='play' || mode==='arena') stageAmbience()
  else if (mode==='story') theater.tick(delta,motionPreference.matches)
  if (mode==='arena') arenaFrame(delta)
  else if(mode==='versus')exhibition.frame(delta,motionPreference.matches)
  else if (mode==='play' && game.info.mode==='chase') chaseFrame(delta)
  else if (mode === 'play') {
    // Moving between displays can change the pixel ratio without firing resize.
    if (viewportDirty || displayRatio !== devicePixelRatio) fitViewport()
    acc += delta
    while (acc >= 1 / tickRate && mode === 'play') {
      if (keys.has('w') && press.has('e') && atEntrance(game)) {
        acc=0
        enterArena(game.sideRoute)
        return requestAnimationFrame(loop)
      }
      game.tick(1 / tickRate, keys, press)
      if (game.watch?.awaiting) break
      press.clear()
      acc -= 1 / tickRate
    }
    const p = game.p
    if (p.pilot !== displayedPilot) showPilot(p.pilot)
    const skill = $('skill')
    const skillLabel = game.watch?.target ? '处决' : game.battlePrompt?.key === 'U' ? '组合技' : pilots[p.pilot].skill
    if (skill.textContent !== skillLabel) skill.textContent = skillLabel
    skill.classList.toggle('ready', p.ready)
    skill.classList.toggle('active', p.protected)
    const prompt = mode === 'play' ? game.battlePrompt : null
    if (prompt && (promptKey !== prompt.key || $('rescue').hidden)) {
      $('rescue').toggleAttribute('data-lesson', Boolean(prompt.kind))
      $('rescue').dataset.speaker=prompt.portrait
      $('rescueSpeaker').textContent = prompt.speaker
      $('rescueLine').textContent = prompt.line
      $('rescueKey').textContent = prompt.key
      $('rescueTitle').textContent = prompt.title
      promptKey = prompt.key
    }
    $('rescue').hidden = !prompt
    $('skillKeys').hidden = !game.hasSkill && !game.brawl
    $('weaponKeys').hidden = !p.captured
    $('grenadeKeys').hidden = !game.hasGrenades
    const comboAge = game.time - game.comboStartedAt
    const showCombo = mode === 'play' && comboAge < 1.1
    showPersonalSkill(game,mode==='play' && !showCombo)
    game.draw(screen, 0, motionPreference.matches)
    if(showCombo)drawComboArt(screen,comboAge,game.comboOrigin.onRight,motionPreference.matches,game.comboOrigin.below)
    if (game.watch?.awaiting) siegePrompt()
    if (mode === 'play') {
      if (game.result === 'win') {
        $('pause').hidden = $('touch').hidden = true
        const label = game.info.finalBattle ? '追上赫岚' : '下一关'
        if ($('reactorNext').textContent !== label) $('reactorNext').textContent = label
      }
      reactorOverlay.draw(game)
      if (game.brawl && game.brawl.sequence?.kind === 'armory') {
        updateArmory(game, panel, () => show('play'))
      }
    }
  }
  notices.update(mode==='versus' && exhibition.phase==='pick' ? 'versusMenu' : mode, game, delta)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
