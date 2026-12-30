// [offset, length in source seconds, level, timbre, rate, low-pass cutoff]
// Cloth and footwork use the bank's air-only slices, never a contact transient.
export const meleeCues={
  fist:     [.05,.16,.49,'body'],
  hook:     [.30,.17,.45,'body'],
  punch:    [.55,.21,.47,'body'],
  kick:     [.85,.26,.39,'body'],
  heel:     [1.2,.31,.38,'body'],
  boot:     [1.6,.35,.41,'body'],
  grip:     [.05,.105,.22,'body',.87,1650],
  slam:     [1.6,.35,.47,'body',.78,2600],
  landing:  [.30,.16,.21,'body',.74,890],
  swish:    [3.20,.13,.17,'air',.87,4100],
  lunge:    [2.05,.17,.23,'air',.76,3200],
  takeoff:  [3.20,.13,.19,'air',.68,2850],
  daoAir:   [2.05,.17,.24,'air'],
  dao:      [2.30,.362,.43,'edge'],
  cleave:   [2.75,.353,.45,'edge'],
  twinAir:  [3.20,.135,.21,'air'],
  twin:     [3.4,.206,.42,'edge'],
  backhand: [3.7,.194,.46,'edge'],
  scissor:  [4,.242,.45,'edge'],
  clash:    [4.32,1.081,.44,'steel'],
  parry:    [5.50,.71,.38,'steel'],
  saber:    [6.30,.455,.45,'air'],
  chop:     [6.85,.535,.45,'edge'],
  // Alternate feet on the five short impacts. The closing blow uses boot.
  flurry1:  [.85,.14,.31,'body',1.13],
  flurry2:  [1.2,.15,.30,'body',1.16],
  flurry3:  [.85,.16,.34,'body',1.04],
  flurry4:  [1.2,.16,.29,'body',1.10],
  flurry5:  [.85,.18,.35,'body',1.08]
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

// A hit can precede the download or arrive while offline. Shape the game's
// noise buffer into a short impact instead of falling back to a pitched beep.
const dry={
  body: ['lowpass',430,4,.14,3.2],
  edge: ['bandpass',1760,1,.16,1.6],
  steel:['bandpass',3340,9,.34,1.9],
  air:  ['bandpass',1260,1,.19,1.3]
}
function dryStrike(ctx,noise,out,when,kind,len,rate){
  const [type,hz,q,tail,level]=dry[kind]
  const voice=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  voice.buffer=noise
  filter.type=type
  filter.frequency.value=hz*rate
  filter.Q.value=q
  voice.connect(filter).connect(gain).connect(out)
  const end=when+Math.min(len/rate,tail)
  gain.gain.setValueAtTime(0,when)
  gain.gain.linearRampToValueAtTime(level,when+(kind==='air' ? .047 : .003))
  gain.gain.exponentialRampToValueAtTime(.001,end)
  voice.start(when,0,end-when)
}

export function meleeSound(ctx,out,cue,delay,guarded,noise){
  const [at,len,level,kind,rate=1,cutoff]=meleeCues[cue]
  const when=ctx.currentTime+delay
  // Several enemies may share one sweep in a single simulation step.
  if(recent.has(cue) && when-recent.get(cue)<.034)return
  recent.set(cue,when)
  const gain=ctx.createGain()
  let input=gain
  if(guarded || cutoff){
    const pad=ctx.createBiquadFilter()
    pad.type='lowpass'
    pad.frequency.value=guarded?1950:cutoff
    pad.Q.value=-3
    pad.connect(gain)
    input=pad
  }
  gain.connect(out)
  const volume=guarded ? level*.91 : level
  const end=when+len/rate
  gain.gain.setValueAtTime(volume,when)
  gain.gain.setValueAtTime(volume,end-.026)
  gain.gain.linearRampToValueAtTime(0,end)
  if(!bank)return dryStrike(ctx,noise,input,when,kind,len,rate)
  const voice=ctx.createBufferSource()
  voice.buffer=bank
  voice.playbackRate.value=rate
  voice.connect(input)
  voice.start(when,at,len)
}
