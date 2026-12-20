// Render a whole loop off the game thread. The browser's audio clock handles playback.
const rate = 32000
const tau = 2 * Math.PI
const size = 4096

function wave(...partials) {
  const table = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    const phase = (i * tau) / size
    partials.forEach((amplitude, h) => (table[i] += amplitude * Math.sin(phase * (h + 1))))
  }
  return table
}

const sine = wave(1)
const voices = {
  pulse: wave(1, 0, 0.32, 0, 0.16, 0, 0.09, 0, 0.05),
  brass: wave(1, 0.75, 0.5, 0.28, 0.18, 0.12, 0.08),
  mutedBrass: wave(1, 0.33, 0.72, 0.15, 0.37, 0.08, 0.13),
  chime: wave(1, 0.16, 0, 0.24, 0, 0, 0.1),
  bell: wave(1, 0.32, 0, 0.08, 0.26, 0, 0, 0.05),
  reed: wave(1, 0.13, 0.48, 0.07, 0.08, 0, 0.05),
  spark: wave(1, 0.46, 0, -0.27, -0.13, 0, 0.11),
  saw: wave(1, 0.48, 0.32, 0.23, 0.17, 0.14, 0.12, 0.08),
  organ: wave(1, 0.56, 0.12, 0.4, 0, 0.18, 0, 0.15),
  pad: wave(1, 0.28, 0.14, 0.07),
  pluck: wave(1, 0.12, 0.29, 0, 0.12),
  bass: wave(1, 0.34, 0.21, 0.1, 0.08),
  fuzz: wave(1, 0.56, 0.58, 0.17, 0.34, 0.11, 0.24, 0, 0.12)
}

function tone(voice, midi, duration) {
  const table = voices[voice]
  const speed = (size * 440 * 2 ** ((midi - 69) / 12)) / rate
  const pad = voice === 'pad'
  const bass = voice === 'bass' || voice === 'fuzz'
  const pluck = voice === 'pluck' || voice === 'chime' || voice === 'bell'
  const muted = voice === 'mutedBrass'
  const attack = pad ? 0.085 : muted || voice === 'brass' || voice === 'reed' ? 0.013 : 0.003
  const release = pad ? 0.16 : bass ? 0.014 : 0.055
  const decay = voice === 'pluck' ? 17 : muted ? 7 : pluck ? 4.5 : 2
  const sustain = pluck ? 0.13 : pad ? 0.9 : 0.65
  const samples = new Float32Array(Math.ceil((duration + release) * rate))
  let phase = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const gate = Math.min(1, t / attack, (duration + release - t) / release)
    const env = gate * (sustain + (1 - sustain) * Math.exp(-t * decay))
    const vibrato = t > 0.09 && !bass ? 0.004 * sine[Math.floor(t * 5.7 * size) % size] : 0
    phase += speed * (1 + vibrato - (muted ? 0.018 * Math.exp(-t * 85) : 0))
    const a = table[Math.floor(phase) % size]
    const b = table[Math.floor(phase * (pad ? 1.007 : 0.997)) % size]
    samples[i] = env * (bass ? a : 0.68 * a + 0.32 * b)
  }
  return samples
}

function drum(kind, length) {
  const samples = new Float32Array(Math.ceil(rate * length))
  let last = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const noise = Math.random() * 2 - 1
    const high = noise - last
    last = noise
    if (kind === 'k') {
      const phase = 52 * t + 2.6 * (1 - Math.exp(-72 * t))
      samples[i] = Math.sin(tau * phase) * Math.exp(-19 * t) + 0.25 * noise * Math.exp(-400 * t)
    } else if (kind === 's') {
      const snap = Math.sin(tau * (178 * t + 0.9 * (1 - Math.exp(-68 * t))))
      samples[i] = snap * Math.exp(-33 * t) + (noise + 0.4 * high) * Math.exp(-22 * t)
    } else if (kind === 't') {
      samples[i] = Math.sin(tau * (98 * t + 1.6 * (1 - Math.exp(-36 * t)))) * Math.exp(-18 * t)
    } else {
      const metal = Math.sign(Math.sin(3953 * tau * t)) * Math.sign(Math.sin(2519 * tau * t))
      samples[i] = (high + 0.32 * metal) * Math.exp((-6 * t) / length)
    }
  }
  return samples
}

const kit = {
  k: drum('k', 0.32),
  s: drum('s', 0.24),
  t: drum('t', 0.31),
  x: drum('x', 0.072),
  o: drum('o', 0.32),
  crash: drum('crash', 1.1)
}

function render(song) {
  const { bpm, scale, root, lead, melody, chords } = song
  const steps = song.hats.replaceAll(' ', '').length
  const bar = 240 / bpm
  const step = bar / steps
  const count = Math.round(melody.length * bar * rate)
  const left = new Float32Array(count)
  const right = new Float32Array(count)
  const cache = new Map()
  const heavy = ['brass', 'saw', 'organ'].includes(lead)

  // Fold release tails and tempo-synced echoes over the seam, including the last bar's fills.
  function mix(samples, start, volume, pan = 0) {
    let pos = Math.round(start * rate) % count
    const l = volume * Math.sqrt(1 - pan)
    const r = volume * Math.sqrt(1 + pan)
    for (const sample of samples) {
      left[pos] += sample * l
      right[pos] += sample * r
      if (++pos === count) pos = 0
    }
  }

  function note(voice, midi, length) {
    const key = voice + ':' + midi + ':' + length
    if (!cache.has(key)) cache.set(key, tone(voice, midi, length * step))
    return cache.get(key)
  }

  function pitch(degree) {
    return root + scale[degree % 7] + 12 * Math.floor(degree / 7)
  }

  for (let i = 0; i < melody.length; i++) {
    const start = i * bar
    const chord = Number(chords[i]) - 1
    const bass = pitch(chord) - 12 * Math.floor((pitch(chord) - 32) / 12)
    const variation = Math.floor(i / 4) % 2
    const lift = i >= melody.length / 2
    const fill = i % 4 === 3
    const pad = heavy ? 'saw' : 'pad'

    function pattern(row, hit) {
      const grid = row.replaceAll(' ', '')
      for (let j = 0; j < steps; j++) {
        const key = grid[j]
        if (key === '.' || key === '-') continue
        let length = 1
        while (grid[j + length] === '-') length++
        hit(key, start + j * step, length, j)
      }
    }

    if (i % 8 === 0) mix(kit.crash, start, 0.17, -0.18)
    pattern(song.drums[i % 2], (drum, t, length, j) => {
      mix(kit[drum], t, drum === 'k' ? 0.84 : drum === 's' ? 0.38 : 0.52)
      if (lead === 'chime' && steps === 16 && j % 4 === 0 && drum === 's') mix(kit.k, t, 0.48)
    })
    pattern(song.hats, (hat, t, length, j) => {
      mix(kit[hat], t, j % 2 ? 0.065 : 0.12, j % 4 ? 0.38 : -0.25)
    })
    if (fill) {
      const hits = i % 8 === 7 ? 'stts' : 't.s'
      for (let j = 0; j < hits.length; j++) {
        if (hits[j] !== '.')
          mix(kit[hits[j]], start + (steps - hits.length + j) * step, 0.24 + 0.03 * j, 0.36 - j * 0.25)
      }
    }
    pattern(song.bass[variation], (key, t, length) => {
      const interval = pitch(chord + Number(key) - 1) - pitch(chord)
      mix(note(heavy ? 'fuzz' : 'bass', bass + interval, length * 0.87), t, heavy ? 0.28 : 0.39)
    })

    for (const degree of [0, 2, 4]) {
      let midi = pitch(chord + degree)
      if (midi > 67) midi -= 12
      const pan = (degree - 2) * 0.32
      if (heavy) {
        mix(note(pad, midi, 2), start, 0.105, pan)
        mix(note(pad, midi, 1.5), start + step * (steps / 2 + 1), 0.09, -pan)
      } else {
        mix(note(pad, midi, steps - 0.4), start, 0.115, pan)
      }
    }

    pattern(song.arp, (key, t, length, j) => {
      const midi = pitch(chord + parseInt(key, 16) - 1)
      mix(note('pluck', midi, 1.25), t, lift ? 0.17 : 0.13, j % 3 ? -0.46 : 0.54)
    })
    pattern(melody[i], (key, t, length, j) => {
      const degree = parseInt(key, 16) - 1
      const midi = pitch(degree)
      const sound = note(lead, midi, length - 0.17)
      const gain = (lead === 'chime' ? 0.4 : heavy ? 0.26 : 0.32) * (j % 4 === 0 ? 1.08 : 1)
      mix(sound, t, gain)
      mix(sound, t + step * 3, gain * 0.2, 0.65)
      mix(sound, t + step * 6, gain * 0.09, -0.65)
      if (heavy) mix(note('pulse', midi - 12, length - 0.2), t, 0.14, -0.2)
      if (lift && length >= 2) mix(note('pad', pitch(degree + 2), length - 0.15), t, 0.115, 0.32)
    })
  }

  // A soft knee keeps stacked drum hits below the effects while preserving transients.
  let energy = 0
  for (let i = 0; i < count; i++) {
    left[i] = Math.tanh(left[i])
    right[i] = Math.tanh(right[i])
    energy += left[i] ** 2 + right[i] ** 2
  }
  const gain = 0.15 / Math.sqrt(energy / (count * 2))
  for (let i = 0; i < count; i++) {
    left[i] *= gain
    right[i] *= gain
  }
  return { left, right, rate }
}

self.onmessage = ({ data: song }) => {
  const loop = render(song)
  self.postMessage({ name: song.name, ...loop }, [loop.left.buffer, loop.right.buffer])
}
