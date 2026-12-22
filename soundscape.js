// Only the ambience bus ducks. Radio cues, UI, music and foley keep their level.
const fighting = new Set(['shoot','chaseShot','deckGun','grenade','hit','boom','jab','crossPunch',
  'slash','heavy','volley','hammerHit','barrelBurst','deckSlam','beam','arcShot','backfire','barrageImpact'])
const locations = {
  harbor_breakout:['spray','gull'],neon_harbor:['hull','gull'],tidal_tunnel:['drip','hull'],
  prison_escape:['drip','iron'],polar_prison:['gust','iron'],moonlit_shipyard:['iron','spray'],
  jungle_outpost:['bird','leaves'],ivy_relay:['leaves','bird'],storm_bridge:['spray','gust'],
  shipwreck_dunes:['sand','hull','gust'],cloud_spire:['gust','iron'],breakwater_chase:['gust','spray'],
  black_tide_bridge:['hull','spray'],dawn_lighthouse:['gull','spray'],reactor_core:['vent','iron'],
  duel1:['vent','iron'],duel2:['leaves','bird'],duel3:['gull','spray'],pier:['gull','spray']
}
export function soundscape(ctx,noise,bed,effects) {
  const room=ctx.createGain()
  room.connect(bed)
  let next=0,until=0,stage=''
  // A short transient followed by a natural decay. All nodes stop on their
  // own; the clock is the audio context's, not a wall clock timer.
  function spot(bus,pan) {
    const out=ctx.createStereoPanner()
    out.pan.value=pan
    out.connect(bus)
    return (kind,start,finish,length,peak,delay=0,attack=.006)=>{
      const at=ctx.currentTime+delay, end=at+length
      const gain=ctx.createGain()
      gain.gain.setValueAtTime(0,at)
      gain.gain.linearRampToValueAtTime(peak,at+attack)
      gain.gain.exponentialRampToValueAtTime(.00005,end)
      gain.connect(out)
      const filtered=kind.endsWith('pass')
      const src=filtered ? ctx.createBufferSource() : ctx.createOscillator()
      const voice=filtered ? ctx.createBiquadFilter() : src
      if (filtered) {
        src.buffer=noise
        src.loop=true
        src.connect(voice)
      }
      voice.type=kind
      voice.frequency.setValueAtTime(start,at)
      voice.frequency.exponentialRampToValueAtTime(finish,end)
      voice.connect(gain)
      if (filtered) src.start(at,Math.random()*1.5)
      else src.start(at)
      src.stop(end)
    }
  }
  function cell(event,pan) {
    const sound=spot(effects,pan)
    function ring(hz,level,at,tail) {
      for(const [mode,amp] of [[1,1],[1.47,.46],[2.09,.29],[3.55,.21],[4.57,.11]]) {
        const pitch=hz*mode
        sound('sine',pitch,pitch*.997,tail/Math.sqrt(mode),level*amp,at,.001)
      }
    }
    if (event==='whip') sound('bandpass',490,6800,.21,.36,0,.154)
    if (event==='snap') {
      sound('highpass',4200,900,.081,.43,0,.001)
      sound('triangle',380,61,.143,.22)
      sound('bandpass',2500,810,.34,.09,.068)
    }
    if (event==='out') {
      sound('sawtooth',562,39,.32,.078)
      sound('bandpass',1650,100,.39,.26)
    }
    if (event==='fall') {
      sound('bandpass',140,2800,.73,.42,0,.65)
      sound('triangle',830,96,.66,.075,0,.24)
    }
    if (event==='crash') {
      sound('sine',110,32,1.32,.42)
      sound('lowpass',4500,90,1.02,.51)
      sound('lowpass',394,55,1.4,.55,.045,.063)
      ring(115,.112,.005,1.17)
      ring(317,.066,.023,1.06)
      for(const [delay,level] of [[.133,.31],[.272,.22],[.38,.17],[.508,.1],[.57,.08]]) {
        sound('bandpass',1280,240,.32,level,delay)
        ring(593,.12*level,delay,.29)
      }
    }
    if (event==='cuff') {
      sound('highpass',3640,2060,.073,.21,0,.001)
      sound('bandpass',1650,3200,.082,.15,.021,.035)
      sound('lowpass',3120,720,.116,.38,.068,.002)
      ring(863,.065,.001,.156)
      ring(1243,.058,.069,.22)
    }
    if (event==='chain') {
      const hits=[0,.03,.047,.066,.094,.128,.151,.176,.236,.30,.389]
      for(const [i,at] of hits.entries()) {
        const k=1-i*.062
        sound('highpass',4900,2040,.086,.125*k,at,.001)
        sound('bandpass',1130,3110,.088,.12*k,at)
        ring([1717,1360,1073,1531,2484][i%5],.057*k,at,.26)
      }
      sound('lowpass',1815,650,.22,.36,.15)
    }
    if(event==='boot') {
      const k=1-.19*Math.abs(pan)
      const heel=Math.round(pan*6)%2===0
      sound('lowpass',heel?1210:1010,156,.231,.51*k)
      sound('sine',heel?139:111,55,.247,.104*k)
      sound('bandpass',2050,480,.18,.16*k,heel?.051:.072)
      sound('lowpass',1354,620,.13,.19*k,.059)
      ring(heel?282:263,.025*k,.011,.31)
      sound('bandpass',1178,397,.29,.10,.103)
    }
  }
  function reset(id) {
    if(stage===id) return
    stage=id
    next=ctx.currentTime+3+Math.random()*4
    until=0
    room.gain.setTargetAtTime(1,ctx.currentTime,.065)
  }
  function fight(cue) {
    if(!fighting.has(cue)) return
    const now=ctx.currentTime
    if(!until) room.gain.setTargetAtTime(.32,now,.046)
    until=now+1.22
  }
  function update() {
    const now=ctx.currentTime
    if(until && now>=until) {
      room.gain.setTargetAtTime(1,now,.38)
      until=0
    }
    const pool=locations[stage]
    if(!pool || now<next) return
    next=now+5+Math.random()*6
    const cue=pool[Math.floor(Math.random()*pool.length)]
    const play=spot(room,Math.random()*1.6-.8)
    if (cue==='iron' || cue==='hull') {
      const base=cue==='iron'?357:139
      play('triangle',base,base*.76,1.76,.115,0,.21)
      play('sine',base*2.32,base*2.2,1.32,.072,.21,.16)
      play('bandpass',740,220,.92,.23,.08,.18)
    } else if(cue==='bird'||cue==='gull') {
      const hz=(cue==='bird'?1820:820)+Math.random()*120
      for (let i=0;i<2;i++) {
        play('sine',hz,hz*1.28,.136,.108,i*.36,.091)
        play('sine',hz*1.27,hz*.76,.32,.107,i*.36+.094)
      }
    } else if(cue==='drip') {
      play('sine',650,1650,.13,.126)
      play('sine',850,1800,.26,.045,.143)
    } else {
      const filter={leaves:2800,vent:1800,gust:597,spray:1110,sand:2230}[cue]
      play('bandpass',filter,filter*.51,2.35,.36,0,.94)
      play('lowpass',713,166,2.62,.17,.24,.75)
    }
  }
  return {room,cell,reset,fight,update}
}
