// Brawl kills are grouped once per simulation tick, after all contacts.
// This keeps a multi-target sweep separate from the existing hit counter.
const labels = ['', '', 'DOUBLE KILL!', 'TRIPLE KILL!', 'QUADRA KILL!', 'PENTA KILL!', 'LEGENDARY!']
const colors = ['', '#9be3ff', '#e5f6ff', '#ffda68', '#ff9666', '#ffcb45', '#ffda75']
const windowSeconds = 2

export function tallyStreak(g, kills) {
  const b = g.brawl
  const s = b.streak
  const now = g.time
  if (s && (now - s.at > windowSeconds + 1e-8 || b.injuredAt === now)) {
    if (s.count >= 2) b.lastStreak = { count: s.count, at: now }
    b.streak = null
  }
  if (!kills || g.result) return 0
  const previous = b.streak ? b.streak.count : 0
  const count = previous + kills
  b.lastStreak = null
  b.streak = { count, at: now }
  if (count < 2) return 0
  g.emit('streak', { count, kills })
  // First crossing into legendary always speaks, then every second kill.
  return count < 6 ? count : Math.floor(count / 2) > Math.floor(previous / 2) ? 6 : 0
}

export function drawStreak(c, g, reduced) {
  const b = g.brawl
  const s = b.streak || b.lastStreak
  if (!s || b.sequence || g.result) return
  const age = g.time - s.at
  const recap = !b.streak
  if (recap && age >= .72) return
  const level = Math.min(s.count, 6)
  const accent = colors[level]
  const impact = reduced || recap ? 0 : Math.max(0, 1 - age * 6)
  c.save()
  c.translate(482, 63)
  c.scale(1 + impact * .09, 1 + impact * .09)
  if (recap) c.globalAlpha = Math.min(1, (.72 - age) * 4)
  const grad = c.createLinearGradient(-132,0,0,0)
  grad.addColorStop(0, '#07132400')
  grad.addColorStop(1, level >= 5 ? '#591a15ee' : '#071324ed')
  c.fillStyle = grad
  c.fillRect(-132, -12, 132, 25)
  c.fillStyle = accent
  c.fillRect(-2, -12, 2, 25)
  if (!recap) {
    c.fillStyle = '#07101e'
    c.fillRect(-100, 10, 94, 2)
    c.fillStyle = accent
    c.fillRect(-6, 10, -94 * Math.max(0, 1 - age / windowSeconds), 2)
  }
  c.textAlign = 'right'
  c.font = recap || level === 1 ? 'bold 10px "Microsoft YaHei", sans-serif' : 'italic 900 13px Arial, sans-serif'
  const label = recap ? '本段 ' + s.count + ' 连杀' : level === 1 ? '1 击杀' : labels[level]
  c.lineJoin = 'round'
  c.lineWidth = 2
  c.strokeStyle = '#091422'
  const x = level === 6 && !recap ? -32 : -7
  c.strokeText(label, x, 4)
  c.fillStyle = accent
  c.fillText(label, x, 4)
  if (level === 6 && !recap) {
    c.fillStyle = '#fff6db'
    c.font = 'italic bold 12px Arial'
    c.fillText('×' + s.count, -6, 4)
  }
  if (level >= 5 && impact > 0) {
    c.globalAlpha = impact
    for (let i = 0; i < 10; i++) {
      const spread = 12 + i % 3 * 6
      c.fillRect(-i*12 - (1-impact) * 8, (i%2 ? 1 : -1) * (10 + spread * (1-impact)), 3, 1)
    }
  }
  c.restore()
}

// Two takes of each call in a single track. Offsets refer to the beginning
// of two-second slots. Stop at the reverberation tail, before the next slot.
const lengths = [1.24,1.33,1.38,1.68,1.84,1.18,1.22,1.43,1.64,1.94]
export function createAnnouncer(audio, bus) {
  let buffer, loading, active, queued
  const alternate = new Set()
  function prepare() {
    if (buffer || loading) return
    loading = fetch('sound/streak.mp3')
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status)
        return response.arrayBuffer()
      })
      .then(data => audio.decodeAudioData(data))
      .then(decoded => {
        buffer = decoded
        next()
      })
      .catch(error => {
        queued = null
        loading = null
        console.warn('连杀语音未能载入，保留画面提示', error)
      })
  }

  function next() {
    if (active || !buffer || !queued) return
    const { level, until } = queued
    queued = null
    if (until < audio.currentTime) return
    const slot = level - 2 + (alternate.has(level) ? 5 : 0)
    if (alternate.has(level)) alternate.delete(level)
    else alternate.add(level)
    const voice = audio.createBufferSource()
    voice.buffer = buffer
    const gain = audio.createGain()
    gain.gain.value = .49
    voice.connect(gain).connect(bus)
    active = voice
    voice.onended = () => {
      active = null
      next()
    }
    voice.start(0, 2 * slot, lengths[slot])
  }
  function call(level) {
    queued = {level, until:audio.currentTime + 2}
    next()
  }
  function stop() {
    queued = null
    if (active) {
      active.onended = null
      active.stop()
      active = null
    }
  }
  return {prepare, call, stop}
}
