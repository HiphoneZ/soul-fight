// Ambient ducking is independent of the battle score's scripted dynamics.
const fighting = new Set(['shoot','chaseShot','deckGun','grenade','hit','boom','melee','jab','crossPunch',
  'slash','heavy','volley','hammerHit','barrelBurst','deckSlam','beam','arcShot','backfire','barrageImpact'])
const locations = {
  harbor_breakout:['spray','gull'],neon_harbor:['hull','gull'],tidal_tunnel:['drip','hull'],
  prison_escape:['drip','iron'],polar_prison:['gust','iron'],moonlit_shipyard:['iron','spray'],
  jungle_outpost:['bird','leaves'],ivy_relay:['leaves','bird'],storm_bridge:['spray','gust'],
  shipwreck_dunes:['sand','hull','gust'],cloud_spire:['gust','iron'],breakwater_chase:['gust','spray'],
  black_tide_bridge:['hull','spray'],dawn_lighthouse:['gull','spray'],reactor_core:['vent','iron'],
  cargo_railway:['hull','gust','spray'],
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
  function mechanical(event,pan) {
    const sound=spot(effects,pan)
    function ring(hz,level,at,tail) {
      for(const [mode,amp] of [[1,1],[1.47,.46],[2.09,.29],[3.55,.21],[4.57,.11]]) {
        const pitch=hz*mode
        sound('sine',pitch,pitch*.997,tail/Math.sqrt(mode),level*amp,at,.001)
      }
    }
    if(event==='earth') {
      sound('lowpass',390,124,.91,.46,0,.23)
      sound('sine',97,49,.72,.123,0,.12)
      for(let i=0;i<7;i++)sound('bandpass',2197,172,.32,.168,.13*i,.014)
    }
    if(event==='deckDrill') {
      for(let n=0;n<10;n++){
        sound('bandpass',620+n*64,220,.175,.17,n*.058)
        sound('sawtooth',109+n*5,73,.129,.021,n*.058)
      }
    }
    if(event==='ripHull') {
      sound('lowpass',1050,136,1.16,.46,0,.022)
      sound('sine',152,36,.88,.165)
      sound('bandpass',253,4603,.6,.23,.08,.15)
      for(let j=0;j<4;j++)ring(149+19*j,.039,j*.073,.52)
    }
    if(event==='headwater') {
      sound('bandpass',294,2130,.96,.24,0,.29)
      for(const at of [0,.32])ring(389,.036,at,.33)
    }
    if(event==='sluice') {
      sound('lowpass',228,57,.85,.38,0,.03)
      sound('bandpass',1871,284,1.28,.31,.01,.064)
      for(let i=0;i<5;i++)sound('sine',121+i*26,524+i*103,.09,.025,.19+i*.058)
    }
    if(event==='tension') {
      sound('triangle',97,244,.87,.042,0,.14)
      for(let i=0;i<4;i++)ring(164+61*i,.024,i*.2,.22)
    }
    if(event==='wheel' || event==='tunnel') {
      const tunnel=event==='tunnel'
      for(const d of [0,.078]) {
        sound('lowpass',826,171,.16,.148,d,.002)
        sound('sine',102,43,.159,.052,d,.002)
        sound('bandpass',1542,516,.118,.052,d+.014)
        if(tunnel) {
          sound('bandpass',717,211,.48,.105,d+.142,.024)
          sound('lowpass',340,76,.58,.16,d+.064,.018)
        }
      }
    }
    if(event==='whistle' || event==='pass') {
      const express=event==='pass'
      for(const [i,hz] of [193,244,291].entries()) {
        const amp=express?.023:.041
        for(const partial of [1,2,4])
          sound('sine',hz*partial*1.025,hz*partial*(express?.79:.967),express?1.03:1.7,amp/partial,.011*i,.082)
      }
      sound('bandpass',980,248,1.32,.21,0,.16)
      if(express) {
        sound('lowpass',310,122,1.08,.32,0,.26)
        sound('bandpass',1240,285,.72,.24,.183,.14)
      }
    }
    if(event==='grapple') {
      sound('bandpass',590,3827,.25,.31,0,.002)
      sound('triangle',205,925,.235,.089,.012,.008)
      ring(417,.049,.001,.21)
    }
    if(event==='autocannon') {
      sound('bandpass',3700,592,.086,.4)
      sound('lowpass',1640,103,.32,.47,.007)
      sound('sine',141,43,.245,.176)
      ring(238,.046,.03,.163)
      sound('bandpass',1551,375,.08,.16,.129)
      ring(1113,.018,.364,.14)
    }
    if(event==='winch') {
      for(let j=0;j<7;j++)ring(373+53*j,.023,.081*j,.11)
      sound('bandpass',360,2159,1.1,.24,0,.28)
    }
    if(event==='stop') {
      sound('bandpass',879,362,2.42,.176,0,.43)
      sound('lowpass',281,112,2.42,.31,0,.51)
      sound('sine',134,29,1.99,.11,.03,.35)
      for(const hz of [1061,1448,740])sound('sine',hz,hz*.68,1.79,.016,0,.74)
      for(const at of [0,.152,.4,.74,1.19,1.71]) {
        ring(162,.043,at,.31)
        sound('lowpass',583,180,.193,.168,at)
      }
    }
    if(event==='brake') {
      ring(129,.071,.005,.45)
      sound('sine',88,41,1.65,.17,0,.052)
      sound('bandpass',2453,443,2.25,.26,0,.25)
      sound('highpass',1800,2700,.68,.047,.03,.128)
      for(const hz of [1430,810,701])
        sound('sine',hz,hz*.64,1.31,.022,.07,.127)
    }
    if(event==='seaBreeze') {
      sound('lowpass',372,176,3.1,.066,0,.82)
      sound('bandpass',1310,547,2.81,.095,.18,1.05)
    }
    if(event==='surf') {
      sound('bandpass',1820,615,3.6,.23,0,.8)
      sound('lowpass',1230,558,2.3,.21,.35,.53)
      ring(578,.029,.64,.33)
      ring(429,.021,1.17,.24)
    }
    if(event==='lift'){
      sound('bandpass',180,1470,.56,.25,0,.18)
      sound('lowpass',606,92,.78,.31)
      sound('sine',57,143,.48,.081,0,.17)
      ring(164,.062,.01,.39)
      ring(327,.027,.138,.18)
    }
    if(event==='shear'){
      sound('highpass',2721,1361,.18,.19,0,.002)
      sound('bandpass',614,170,.36,.22)
      for(const [i,delay]of [0,.04,.083,.22,.31,.47].entries())
        ring([814,531,1193][i%3],.065-i*.008,delay,.28)
    }
    if(event==='foot'){
      sound('sine',126,34,.92,.34,0,.002)
      sound('lowpass',1848,108,.64,.53)
      sound('bandpass',680,110,.69,.28,.035)
      sound('lowpass',194,38,.89,.5,.075,.06)
      ring(97,.112,0,.79)
      ring(263,.078,.019,.7)
      ring(413,.044,.043,.44)
      sound('lowpass',1130,118,.38,.28,.146)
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
  return {room,mechanical,reset,fight,update}
}
