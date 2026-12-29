// One decoded mono bank. Whooshes play on the wind-up. Contacts start just
// ahead of their transient so a blocked or missed swing never sounds like a hit.
// [offset, length, level, fallback, playback rate]
export const meleeCues={
  fist:     [.05,.16,.49,'jab'],
  hook:     [.30,.17,.45,'jab'],
  punch:    [.55,.21,.47,'hammerHit'],
  kick:     [.85,.26,.39,'heavy'],
  heel:     [1.2,.31,.38,'heavy'],
  boot:     [1.6,.35,.41,'hammerHit'],
  daoAir:   [2.05,.17,.24,'slash'],
  dao:      [2.30,.362,.43,'blade'],
  cleave:   [2.75,.353,.45,'blade'],
  twinAir:  [3.20,.135,.21,'slash'],
  twin:     [3.4,.206,.42,'slash'],
  backhand: [3.7,.194,.46,'slash'],
  scissor:  [4,.242,.45,'blade'],
  clash:    [4.32,1.081,.44,'armorPing'],
  parry:    [5.50,.71,.38,'armorPing'],
  saber:    [6.30,.455,.45,'slash'],
  chop:     [6.85,.535,.45,'blade'],
  // Alternating feet fit the six actual impact frames, including hit stop.
  flurry1:  [.85,.14,.31,'heavy',1.13],
  flurry2:  [1.2,.15,.30,'heavy',1.16],
  flurry3:  [.85,.16,.34,'heavy',1.04],
  flurry4:  [1.2,.16,.29,'heavy',1.10],
  flurry5:  [.85,.18,.35,'heavy',1.08]
}

let bank,loading
const recent=new Map()

export function prepareMelee(ctx,stage){
  if(!ctx || bank || loading || !['harbor_breakout','prison_escape','black_tide_bridge','duel1','duel2','duel3'].includes(stage))return
  loading=fetch('sound/melee.mp3').then(r=>{
    if(!r.ok)throw Error('melee.mp3 '+r.status)
    return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{bank=buffer})
    .catch(err=>console.warn('Using built-in strike effects',err))
    .finally(()=>{loading=null})
}

export function meleeSound(ctx,out,cue,delay,guarded){
  if(!bank)return false
  const [at,len,level,,rate=1]=meleeCues[cue]
  const when=ctx.currentTime+delay
  // Several enemies may share one sweep in a single simulation step.
  if(recent.has(cue) && when-recent.get(cue)<.034)return true
  recent.set(cue,when)
  const voice=ctx.createBufferSource(),gain=ctx.createGain()
  voice.buffer=bank
  voice.playbackRate.value=rate
  // Blocking absorbs the edge of the same blow, including its closing hit.
  if(guarded){
    const pad=ctx.createBiquadFilter()
    pad.type='lowpass'
    pad.frequency.value=1950
    pad.Q.value=-3
    voice.connect(pad).connect(gain)
  }else voice.connect(gain)
  gain.connect(out)
  const volume=guarded?level*.91:level
  const end=when+len/rate
  gain.gain.setValueAtTime(volume,when)
  gain.gain.setValueAtTime(volume,end-.026)
  gain.gain.linearRampToValueAtTime(0,end)
  voice.start(when,at,len)
  return true
}
