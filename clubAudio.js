// Lightweight procedural Web Audio club beat (120 BPM) + subtle firework pops for the secret New Year lounge.
export function clubAudio() {
  let ctx = null
  let master = null
  let active = false
  let beatTimer = 0
  let stepIndex = 0
  let noiseBuf = null

  const chords = [
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
    [196.0, 246.94, 293.66], // G
    [164.81, 196.0, 246.94]  // Em
  ]

  function ensureContext() {
    if (ctx || typeof globalThis.AudioContext !== 'function' && typeof globalThis.webkitAudioContext !== 'function') return null
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    try {
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.24
      master.connect(ctx.destination)
      const len = Math.floor(ctx.sampleRate * 0.25)
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
      const ch = noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1
    } catch {
      ctx = null
    }
    return ctx
  }

  function kick(t) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.frequency.setValueAtTime(145, t)
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14)
    g.gain.setValueAtTime(0.85, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.23)
  }

  function hat(t, loud = false) {
    if (!noiseBuf) return
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7200
    const g = ctx.createGain()
    g.gain.setValueAtTime(loud ? 0.19 : 0.085, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + (loud ? 0.11 : 0.045))
    src.connect(hp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.12)
  }

  function stab(t, freqList) {
    for (const f of freqList) {
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = f
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(1600, t)
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.34)
      g.gain.setValueAtTime(0.09, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38)
      osc.connect(filter).connect(g).connect(master)
      osc.start(t)
      osc.stop(t + 0.39)
    }
  }

  function bass(t, f) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.value = f * 0.5
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 260
    g.gain.setValueAtTime(0.24, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    osc.connect(lp).connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.21)
  }

  function pop() {
    if (!ctx || !noiseBuf || ctx.state !== 'running') return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1200 + Math.random() * 1400, t)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.08, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24)
    src.connect(bp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.25)
  }

  return {
    update(enabled, dt, muted) {
      if (!enabled || muted) {
        active = false
        if (master && ctx) master.gain.value = 0
        return
      }
      const c = ensureContext()
      if (!c) return
      if (c.state === 'suspended') c.resume().catch(() => {})
      if (c.state !== 'running') return
      master.gain.value = 0.24
      if (!active) {
        active = true
        beatTimer = 0
      }
      beatTimer -= Math.min(0.1, Math.max(0, dt))
      if (beatTimer <= 0) {
        const t = c.currentTime + 0.01
        const barStep = stepIndex % 8
        const chord = chords[Math.floor(stepIndex / 8) % chords.length]
        if (barStep % 2 === 0) kick(t)
        hat(t, barStep % 2 === 1)
        if (barStep === 0 || barStep === 3 || barStep === 6) stab(t, chord)
        if (barStep % 2 === 1) bass(t, chord[0])
        if (stepIndex % 16 === 0 && Math.random() < 0.7) pop()
        stepIndex++
        beatTimer = 0.25 // eighth-note pulse at 120 BPM
      }
    },
    dispose() {
      active = false
      try {
        master?.disconnect()
        ctx?.close()
      } catch {
        // ignore close errors on already-closed contexts
      }
      ctx = null
      master = null
    }
  }
}
