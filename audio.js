import { meleeCues, prepareMelee, meleeSound } from './melee-audio.js'
import { loadRecording, playSection, fadeSection } from './battle-score.js'
import { createAnnouncer } from './streak.js'
import { soundscape } from './soundscape.js'
import { score } from './score.js'

let audio, master, musicGain, ambienceGain, sfxGain, renderer, texture, noise, torch
let field, blackout=false
let preparedContext
// One filtered bed plus the shared sub-bass. Higher cutoffs need less gain.
const roomTone = {
  cargo_railway:[218,.24],breakwater_chase:[590,0.23], pier:[1130,0.09],
  duel1:[100,0.23],duel2:[480,0.16],duel3:[913,0.11],
  harbor_breakout: [280,0.21], prison_escape: [155,0.24], jungle_outpost: [1050,0.11],
  neon_harbor: [415,0.17], polar_prison: [575,0.16],
  tidal_tunnel: [119,0.32], storm_bridge: [1380,0.14],
  shipwreck_dunes:[288,0.19],ivy_relay:[776,0.11],cloud_spire:[1560,0.16],
  moonlit_shipyard:[123,0.28],black_tide_bridge:[171,0.17],dawn_lighthouse:[462,0.16]
}
let activeStage = ''
let motor
let frequency = 126
let volume = 0
let silence = false
function option(key,value){
  try {
    const id='soul-fight-web:'+key
    if(value===undefined)return localStorage.getItem(id)
    localStorage.setItem(id,value)
  } catch(error) {
    console.warn('浏览器未能保存音量偏好',error)
    return null
  }
}
let enabled = option('sound')!=='off'
export let musicVolume = Number(option('musicVolume')??55)
const maxMusicGain = 0.24
let announcer
export let streakMode = option('streakMode') || 'all'
export function setStreakMode(value) {
  streakMode = value
  option('streakMode', value)
  if (announcer) announcer.stop()
}

function prepareStreak() {
  if (announcer && enabled && streakMode !== 'off' &&
      (activeStage === 'harbor_breakout' || activeStage === 'prison_escape')) announcer.prepare()
}

export function announceStreak(level) {
  if (!announcer || !enabled || paused || silence || blackout || document.hidden ||
      streakMode === 'off' || (streakMode === 'five' && level < 5)) return
  announcer.call(level)
}
let song = score.menu
let upcoming
let paused = false
let active
let offset = 0
let section = 0
let coda
const loops = new Map()

export function soundOn() {
  return enabled
}

// On a deep link the first key may arrive mid-fight. Open the audio device
// during loading, but wait for a user gesture to connect any sources.
export function prepareAudio() {
  if (enabled && !audio && !preparedContext) preparedContext = new AudioContext()
}

export function unlock() {
  if (!enabled) return
  if (!audio) {
    prepareAudio()
    audio = preparedContext
    preparedContext = null
    master = audio.createGain()
    master.connect(audio.destination)
    musicGain = audio.createGain()
    musicGain.gain.value = (musicVolume / 100) * maxMusicGain * emphasis
    musicGain.connect(master)
    ambienceGain = audio.createGain()
    ambienceGain.gain.value = 0
    ambienceGain.connect(master)
    sfxGain = audio.createGain()
    sfxGain.connect(master)
    announcer = createAnnouncer(audio, sfxGain)
    prepareStreak()
    const rumble = audio.createOscillator()
    const depth = audio.createGain()
    rumble.frequency.value = 47
    depth.gain.value = 0.062
    rumble.connect(depth)
    rumble.start()
    const wobble = audio.createOscillator()
    const pulse = audio.createGain()
    wobble.frequency.value = 0.37
    pulse.gain.value = 0.023
    wobble.connect(pulse).connect(depth.gain)
    wobble.start()
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    texture = noiseVoice('lowpass', 126, 0.16, true)
    field = soundscape(audio,noise,ambienceGain,sfxGain)
    field.reset(activeStage)
    depth.connect(field.room)
    texture.gain.connect(field.room)
    renderer = new Worker('synth.js')
    renderer.onmessage = ({ data: { name, left, right, rate } }) => {
      if (!loops.has(name)) return
      const buffer = audio.createBuffer(2, left.length, rate)
      buffer.copyToChannel(left, 0)
      buffer.copyToChannel(right, 1)
      loops.set(name, {buffer})
      if (name === song?.name) syncMusic()
    }
  }
  prepareMelee(audio,activeStage)
  if (audio.state === 'suspended') audio.resume()
  syncMusic()
  syncAmbience()
}

export function toggle() {
  enabled = !enabled
  option('sound', enabled ? 'on' : 'off')
  if (enabled) { unlock(); prepareStreak() }
  else {
    if (announcer) announcer.stop()
    stopCoda()
    stopMusic(0.025)
  }
  if (audio) master.gain.setTargetAtTime(enabled ? 1 : 0, audio.currentTime, 0.005)
  play('bonus')
}

// Temporary musical space for a heavy impact. Keep the player's slider
// independent so a mid-attack volume change is never overwritten.
let emphasis=1
export function battleMix(level) {
  emphasis=level
  if(audio)musicGain.gain.setTargetAtTime(musicVolume/100*maxMusicGain*level,audio.currentTime,level===1?.073:.036)
}

export function setMusicVolume(value) {
  musicVolume = value
  option('musicVolume', value)
  if (audio) musicGain.gain.setTargetAtTime((value / 100) * maxMusicGain * emphasis, audio.currentTime, 0.012)
  syncMusic()
}

// A pending entry prevents duplicate renders when pausing or retrying before the worker finishes.
function prepare(track) {
  if (loops.has(track.name)) return
  loops.set(track.name, null)
  if(!track.recording) return renderer.postMessage(track)
  // An offline browser or a partial deployment can lose just the MP3.
  // The original synthesized score remains available for that session.
  loadRecording(audio,track.recording).then(data=>{
    if(!loops.has(track.name))return
    loops.set(track.name,data)
    if(song===track)syncMusic()
  },error=>{
    if(!loops.has(track.name))return
    console.warn('战曲载入失败，改用内置曲目',error)
    renderer.postMessage(track)
  })
}

function stopMusic(fade) {
  if (!active) return
  offset=fadeSection(audio,active,fade)
  active = null
}

function syncMusic() {
  if (!audio || !enabled || paused || document.hidden || !musicVolume) {
    stopMusic(0.035)
    stopCoda()
    return
  }
  if (upcoming) prepare(upcoming)
  if (!song || active) return
  if (activeStage === 'reactor_core') for (const track of [score.core, score.king, score.paperTiger, score.paperTigerRush]) prepare(track)
  prepare(song)
  const track=loops.get(song.name)
  if(track)active=playSection(audio,musicGain,track,track.recording?section:0,offset)
}

function stopCoda() {
  if(!coda)return
  fadeSection(audio,coda,.035)
  coda=null
}

export function battleSection(track,index) {
  if(song!==track || section===index)return
  section=index
  const data=loops.get(track.name)
  if(!data || !data.recording)return
  stopMusic(.13)
  offset=0
  syncMusic()
}

export function finishMusic() {
  const track=song && loops.get(song.name)
  if(!active || !track.recording)return play('clearHorn')
  stopMusic(.11)
  coda=playSection(audio,musicGain,track,section,0,true)
  const tail=coda
  tail.source.onended=()=>{if(coda===tail)coda=null}
}

export function setMusic(next, bossMusic, { reactor = false, immediate = false, opening = 0 } = {}) {
  if (song !== next) {
    if(emphasis!==1)battleMix(1)
    stopMusic(immediate ? 0.003 : reactor ? 0.055 : 0.16)
    if(next)stopCoda()
    section=opening
    offset = 0
    song = next
  }
  // Keep only the menu and this stage's two stereo buffers.
  if (bossMusic) {
    const retained = [score.menu, score.core, score.king, score.paperTiger, score.paperTigerRush]
    for (const name of loops.keys()) {
      if (name !== score.menu.name && name !== next?.name && name !== bossMusic.name &&
        !(reactor && retained.some((track) => track.name === name))) loops.delete(name)
    }
  }
  upcoming = bossMusic
  paused = false
  syncMusic()
  syncAmbience()
}

export function pauseMusic() {
  stopRewind()
  paused = true
  stopCoda()
  if (announcer) announcer.stop()
  stopMusic(0.045)
  setTorch(false)
  syncAmbience()
}

function syncAmbience() {
  if (!audio) return
  const now = audio.currentTime
  const audible = volume > 0 && !blackout && !silence && !paused && !document.hidden
  const fade = blackout || silence || document.hidden ? 0.001 : audible ? 0.16 : 0.01
  ambienceGain.gain.setTargetAtTime(audible ? volume : 0, now, fade)
  sfxGain.gain.setTargetAtTime(silence || document.hidden ? 0 : 1, now, 0.001)
  texture.filter.frequency.setTargetAtTime(frequency, now, 0.25)
}

export function setStageAudio(stageId = '', room = 0, quiet = false, dark = false) {
  blackout = dark
  if (field) field.reset(stageId)
  if (stageId!=='breakwater_chase') chaseMotor(0)
  if (announcer && activeStage !== stageId) announcer.stop()
  activeStage = stageId
  if (enabled) prepareMelee(audio,stageId)
  prepareStreak()
  const core = stageId === 'reactor_core'
  const [cutoff, level] = core ? [95 + room * 12, 0.36 + room * 0.045] : roomTone[stageId] || [126, 0]
  frequency = cutoff
  volume = level
  silence = quiet
  if (quiet || !core) setTorch(false)
  syncAmbience()
}

export function stageAmbience() {
  if (enabled && field && !silence && !blackout && !paused && !document.hidden) field.update()
}

export function mechanicalSound(event,pan=0) {
  if (enabled && field && !silence && !document.hidden) field.mechanical(event,pan)
}

// Share the ambience bus so pausing or hiding the page also mutes the
// engine. Sweep the revs instead of restarting a sampled idle every frame.
export function chaseMotor(speed,airborne=false) {
  if (!audio) return
  const now=audio.currentTime
  if (!speed) {
    if (motor) {
      motor.gain.gain.setTargetAtTime(0,now,.023)
      motor.source.stop(now+.12)
      motor.wind.source.stop(now+.12)
      motor.wind.gain.gain.setTargetAtTime(0,now,.023)
      motor=null
    }
    return
  }
  if (!enabled) return
  if (!motor) {
    const source=audio.createOscillator()
    source.type='sawtooth'
    const filter=audio.createBiquadFilter()
    filter.type='lowpass'
    const gain=audio.createGain()
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(ambienceGain)
    source.start()
    const wind=noiseVoice('bandpass',480,.015,true)
    wind.gain.connect(ambienceGain)
    motor={source,filter,gain,wind}
  }
  const rpm=(speed-90)/130
  motor.source.frequency.setTargetAtTime(41+rpm*61+(airborne?12:0),now,.09)
  motor.filter.frequency.setTargetAtTime(138+250*rpm,now,.08)
  motor.gain.gain.setTargetAtTime(airborne ? .024:.105,now,.06)
  motor.wind.filter.frequency.setTargetAtTime(265+rpm*840,now,.15)
  motor.wind.gain.gain.setTargetAtTime(.04+rpm*.09+(airborne ? .07:0),now,.08)
}

function noiseVoice(type, frequency, volume, loop, delay = 0, length = 0) {
  const source = audio.createBufferSource()
  source.buffer = noise
  source.loop = loop
  const filter = audio.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  const gain = audio.createGain()
  const now = audio.currentTime + delay
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(volume, now + 0.025)
  source.connect(filter).connect(gain)
  source.start(now)
  if (!loop) {
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
    source.stop(now + length)
  }
  return { source, filter, gain }
}

// A non-musical tape wind: moving noise band, reversed roller clicks and
// a pair of accelerating, then braking, motor harmonics. Cache one envelope.
let rewindBuffer, reel
function makeReel(context) {
  const rate=context.sampleRate
  const buffer=context.createBuffer(1,Math.round(rate*2.4),rate)
  const out=buffer.getChannelData(0)
  let rotor=0, tooth=0, low=0, high=0
  for(let i=0;i<out.length;i++){
    const u=i/out.length
    const speed=(1-Math.exp(-u*13))*(1-Math.pow(u,5))
    const envelope=Math.min(1,u*38,(1-u)*22)
    rotor+=2*Math.PI*(67+440*speed+12*Math.sin(31*u))/rate
    tooth=(tooth+(6+22*speed)/rate)%1
    const hiss=Math.random()*2-1
    low+=(hiss-low)*.045
    high+=(hiss-high)*(.1+.4*speed)
    const pull=Math.pow(tooth,5)
    out[i]=envelope*((high-low)*(.092+.16*pull)+.048*Math.sin(rotor)+
      .024*Math.sin(2.018*rotor)+.048*pull*Math.sin(170*tooth))
  }
  return buffer
}

export function rewindSound(elapsed,duration) {
  if(reel || !enabled || !audio || paused || document.hidden)return
  if(!rewindBuffer)rewindBuffer=makeReel(audio)
  const src=audio.createBufferSource()
  src.buffer=rewindBuffer
  src.playbackRate.value=rewindBuffer.duration/duration
  // The stage bus is silent during the standoff. Master still obeys mute.
  src.connect(master)
  src.start(0,rewindBuffer.duration*elapsed/duration)
  reel=src
}
export function stopRewind() {
  if(!reel)return
  reel.stop()
  reel.disconnect()
  reel=null
}

export function setTorch(active) {
  if (!audio) return
  if (active && enabled && !silence && !torch) {
    torch = noiseVoice('lowpass', 1160, 0.14, true)
    torch.filter.frequency.setTargetAtTime(490, audio.currentTime, 0.16)
    torch.gain.connect(sfxGain)
  } else if (!active && torch) {
    torch.gain.gain.setTargetAtTime(0, audio.currentTime, 0.014)
    torch.source.stop(audio.currentTime + 0.06)
    torch = null
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopRewind()
  if (document.hidden && announcer) announcer.stop()
  syncMusic()
  syncAmbience()
})

const cues = {
  broadside:[112,27,.94,'triangle',.32],
  pailClang:[1630,734,.24,'triangle',.085],
  pailPour:[596,184,.6,'sine',.03],
  tubeCrack:[390,46,.51,'sawtooth',.13],
  gateTear:[940,91,.71,'sawtooth',.047],
  craneStrain:[230,78,.63,'sawtooth',.042],
  spinUp:[41,282,1,'sawtooth',.051],
  chainRattle:[1652,319,.12,'triangle',.072],
  vineCatch:[273,84,.18,'triangle',.08],
  gorgeWind:[140,43,.54,'sine',.036],
  chaseShot:[540,67,.26,'sawtooth',.084],
  tireBurst:[132,29,.34,'triangle',.15],
  tireSkid:[873,245,1.55,'triangle',.06],
  engineStart:[46,159,0.85,'sawtooth',0.058],
  duneRev:[78,233,.55,'sawtooth',.064],
  duneBrake:[165,44,.56,'triangle',.13],
  lampDot:[658,658,.14,'sine',.096],
  diesel:[48,64,0.32,'triangle',0.07],
  axle:[82,38,0.105,'triangle',0.12],
  chopper:[90,50,0.13,'sine',0.15],
  deckGun:[138,35,0.078,'sawtooth',0.048],
  latch:[1930,502,0.075,'triangle',0.09],
  rivet:[1120,790,0.135,'sine',0.07],
  beaconTone:[658,658,0.38,'sine',0.1],
  wave:[75,40,1.6,'sine',0.026],
  horn:[185,182,1.25,'triangle',0.083],
  cable:[357,160,0.26,'triangle',0.042],
  discovery: [784, 784, 0.34, 'sine', 0.12],
  discoveryTop: [1175, 1175, 0.51, 'sine', 0.1],
  medalLow: [523, 523, 0.44, 'triangle', 0.1],
  medalMid: [659, 659, 0.48, 'triangle', 0.09],
  medalHigh: [784, 784, 0.6, 'sine', 0.1],
  medalBell: [1568, 1568, 0.95, 'sine', 0.065],
  medalRing: [3152, 3140, 0.62, 'sine', 0.034],
  shoot: [320, 75, 0.075, 'sawtooth', 0.035],
  grenade: [395, 118, 0.22, 'triangle', 0.14],
  jump: [210, 660, 0.17, 'square', 0.045],
  dash: [680, 130, 0.15, 'triangle', 0.09],
  crossPunch: [176,51,0.105,'triangle',0.21],
  jab: [215,48,0.092,'triangle',0.22],
  swing: [364,102,0.077,'sine',0.076],
  redWarn: [545,1112,0.19,'sawtooth',0.068],
  slash: [982,175,0.114,'triangle',0.083],
  hit: [110, 32, 0.22, 'sawtooth', 0.13],
  boom: [150, 20, 0.26, 'square', 0.07],
  bonus: [540, 1050, 0.14, 'square', 0.055],
  ready: [880, 1320, 0.17, 'sine', 0.09],
  shield: [115, 760, 0.41, 'triangle', 0.16],
  cloak: [1380, 110, 0.4, 'sine', 0.12],
  resonance: [188, 748, 0.63, 'triangle', 0.19],
  barrageImpact: [142, 33, 0.42, 'sawtooth', 0.16],
  heavy: [162, 37, 0.21, 'square', 0.055],
  rush: [74, 590, 0.35, 'sawtooth', 0.055],
  volley: [655, 177, 0.14, 'square', 0.04],
  stomp: [88, 20, 0.33, 'sawtooth', 0.13],
  vent: [108, 318, 0.24, 'sawtooth', 0.055],
  ice: [1786, 521, 0.37, 'triangle', 0.10],
  bubble: [219, 821, 0.18, 'sine', 0.14],
  spark: [1080, 193, 0.26, 'sawtooth', 0.055],
  hatch: [125, 473, 0.21, 'triangle', 0.13],
  beam: [656, 121, 0.65, 'sawtooth', 0.054],
  blade: [1520, 86, 0.32, 'sawtooth', 0.066],
  crawl: [315, 78, 0.16, 'sawtooth', 0.04],
  repair: [426, 842, 0.12, 'sine', 0.075],
  lob: [190, 69, 0.16, 'triangle', 0.11],
  arrival: [96, 32, 0.7, 'sawtooth', 0.13],
  ping: [784, 988, 0.12, 'sine', 0.08],
  torchWarn: [154, 275, 0.32, 'sawtooth', 0.048],
  barrelBurst: [98, 24, 0.52, 'triangle', 0.24],
  hammerWind: [91, 310, 0.56, 'triangle', 0.09],
  hammerHit: [114, 31, 0.39, 'triangle', 0.2],
  deckSlam: [152, 27, 0.47, 'triangle', 0.24],
  boil: [220, 371, 0.62, 'sine', 0.075],
  steamRelease: [372, 170, 0.48, 'sine', 0.025],
  armorPing: [2310, 1725, 0.19, 'sine', 0.11],
  shortCircuit: [1233, 132, 0.26, 'triangle', 0.08],
  arcShot: [981, 168, 0.21, 'sawtooth', 0.055],
  doorAlarm: [1074, 995, 0.12, 'square', 0.046],
  metalDoor: [125, 76, 0.36, 'triangle', 0.105],
  intake: [56, 211, 1.13, 'triangle', 0.075],
  backfire: [153, 29, 0.71, 'triangle', 0.28],
  clearTick: [1412, 1760, 0.1, 'sine', 0.074],
  clearHorn: [392, 392, 0.19, 'triangle', 0.14],
  clearHornTop: [523, 523, 0.53, 'triangle', 0.14],
  synchronize: [523, 523, 0.42, 'sine', 0.09],
  syncThird: [659, 659, 0.46, 'sine', 0.08],
  syncFifth: [784, 784, 0.58, 'triangle', 0.075],
  win: [440, 1760, 0.62, 'triangle', 0.19],
  lost: [235, 40, 0.65, 'triangle', 0.2]
}
const textures = {
  broadside:['lowpass',1060,.48,1.32],
  pailClang:['highpass',2700,.07,.14],
  pailPour:['bandpass',1760,.27,.65],
  tubeCrack:['bandpass',850,.4,.47],
  gateTear:['bandpass',1370,.19,.68],
  craneStrain:['bandpass',690,.11,.78],
  spinUp:['bandpass',1240,.092,1],
  chainRattle:['highpass',3200,.074,.13],
  vineCatch:['bandpass',1070,.084,.24],
  gorgeWind:['highpass',1460,.091,.48],
  chaseShot:['bandpass',1430,.25,.27],
  tireBurst:['highpass',1820,.22,.59],
  tireSkid:['bandpass',2300,.14,1.47],
  engineStart:['lowpass',350,0.24,1.2],
  duneRev:['bandpass',238,.14,.53],
  duneBrake:['highpass',1440,.13,.57],
  diesel:['bandpass',154,0.08,0.35],
  axle:['bandpass',371,0.095,0.12],
  chopper:['lowpass',290,0.12,0.12],
  deckGun:['bandpass',1390,0.14,0.09],
  latch:['highpass',3400,0.075,0.08],
  rivet:['bandpass',2100,0.072,0.12],
  wave:['lowpass',1080,0.085,2.4],
  cable:['bandpass',820,0.044,0.32],
  crossPunch: ['bandpass',1170,0.135,0.075],
  jab: ['bandpass',830,0.15,0.09],
  swing: ['bandpass',1220,0.035,0.095],
  slash: ['highpass',1890,0.11,0.125],
  barrelBurst: ['lowpass', 520, 0.27, 0.52],
  hammerHit: ['lowpass', 400, 0.28, 0.35],
  deckSlam: ['lowpass', 650, 0.33, 0.34],
  boil: ['bandpass', 770, 0.075, 0.65],
  steamRelease: ['bandpass', 2040, 0.25, 0.54],
  shortCircuit: ['highpass', 1950, 0.13, 0.25],
  metalDoor: ['bandpass', 510, 0.13, 0.36],
  intake: ['bandpass', 290, 0.1, 1.13],
  backfire: ['lowpass', 680, 0.31, 0.69]
}
export function play(cue, delay = 0, guarded = false) {
  if (!enabled || !audio || silence || document.hidden) return
  // The recorded opening accent doubles as the boss entrance cue.
  if(cue==='arrival' && active && active.recorded && musicVolume>=25)return
  const strike=meleeCues[cue]
  if (strike) {
    if (paused) return
    field.fight(strike[3])
    if (meleeSound(audio,sfxGain,cue,delay,guarded)) return
    cue=strike[3]
  } else field.fight(cue)
  const [a, b, duration, type, volume] = cues[cue]
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const t = audio.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(a, t)
  osc.frequency.exponentialRampToValueAtTime(b, t + duration)
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(sfxGain)
  osc.start(t)
  osc.stop(t + duration)
  if (textures[cue]) {
    const [type, frequency, level, length] = textures[cue]
    noiseVoice(type, frequency, level, false, delay, length).gain.connect(sfxGain)
  }
  if (cue === 'clearHorn') play('clearHornTop', delay + 0.16)
  if (cue === 'discovery') play('discoveryTop', delay + 0.09)
  if (cue === 'synchronize') {
    play('syncThird',delay+0.065)
    play('syncFifth',delay+0.13)
  }
}

export function playMedal(tier) {
  play('medalLow')
  if (tier !== '铜') play('medalMid', 0.08)
  play('medalHigh', tier === '铜' ? 0.09 : 0.16)
  if (tier === '金' || tier === '双灯传说') {
    play('medalBell', 0.18)
    play('medalRing', 0.18)
  }
}
