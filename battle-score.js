// Times refer to the decoded masters. The lead-in is heard once. Subsequent
// loops meet on the same downbeat, including after a visibility change.
export async function loadRecording(context,recording) {
  const response=await fetch('sound/'+recording.file+'.mp3')
  if(!response.ok)throw new Error(recording.file+' HTTP '+response.status)
  const buffer=await context.decodeAudioData(await response.arrayBuffer())
  if(buffer.duration<=recording.coda)throw new Error('战曲结尾不完整 '+recording.file)
  return {buffer,recording}
}

export function playSection(context,output,track,section,offset,tail=false) {
  const {buffer,recording}=track
  const source=context.createBufferSource()
  const gain=context.createGain()
  const now=context.currentTime
  const [start,end]=recording ? recording.loops[section] : [0,buffer.duration]
  // A one-shot pickup may precede the loop, e.g. the answering horn.
  const entry=recording && recording.entries ? recording.entries[section] : section?start:0
  const from=tail?recording.coda:offset || entry
  source.buffer=buffer
  source.loop=!tail
  if(!tail) {
    source.loopStart=start
    source.loopEnd=end
  }
  gain.gain.setValueAtTime(0,now)
  const level=recording ? tail?1.36:1.2 : 1
  gain.gain.setTargetAtTime(level,now,tail ? .006 : recording ? .005 : .012)
  source.connect(gain).connect(output)
  source.start(now,from)
  return {source,gain,started:now-from,recorded:Boolean(recording)}
}

export function fadeSection(context,voice,fade) {
  const {source,gain,started}=voice
  const now=context.currentTime
  const position=now-started
  gain.gain.setTargetAtTime(0,now,fade/5)
  source.stop(now+fade)
  if(!source.loop || position<source.loopEnd)return position
  const length=source.loopEnd-source.loopStart
  return source.loopStart+(position-source.loopStart)%length
}
