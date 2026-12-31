// Drink buzz, swaying gait, stumble fall, and slow 3–4s recovery state machine.
export const drinks = {
  beer: { name: 'Beer', strength: 0.36, color: 0xf4b63c, foam: true, sipSeconds: 1.0 },
  whiskey: { name: 'Whiskey', strength: 0.62, color: 0xc56b1c, foam: false, sipSeconds: 0.9 }
}

export const fallThreshold = 1.15
export const stumbleStepsMetres = 4.2
const fallDuration = 0.65
const downDuration = 1.85
const getUpDuration = 1.45
// Total fall + ground + slow get-up cycle = 3.95s (on-ground/rising ≈ 3.3s).
const decayPerSecond = 0.02

export function createDrunkState() {
  let level = 0
  let beers = 0
  let whiskeys = 0
  let phase = 'standing' // standing | falling | down | getting_up
  let phaseTime = 0
  let stepsWhileHeavy = 0
  let clock = 0
  let fallSide = 1
  let drinking = null // { id, remaining, total }

  function labelFor() {
    if (phase === 'falling') return 'Whoa! Gir rahe ho…'
    if (phase === 'down') return 'Zyada ho gaya…'
    if (phase === 'getting_up') return 'Dhire dhire uth rahe ho…'
    if (drinking) return `Sipping ${drinks[drinking.id].name}…`
    if (level >= fallThreshold) return 'Full jhoom! Sambhal ke chalo'
    if (level >= 0.72) return 'Kafi chad gayi hai!'
    if (level >= 0.25) return 'Tipsy · Thoda jhoom rahe ho'
    return 'Sober'
  }

  function drink(id) {
    const info = drinks[id]
    if (!info || phase !== 'standing' || drinking) return false
    drinking = { id, remaining: info.sipSeconds, total: info.sipSeconds }
    if (id === 'beer') beers++
    else whiskeys++
    level = Math.min(2.4, level + info.strength)
    if (level >= fallThreshold) stepsWhileHeavy = 0
    return true
  }

  function step(dt, travelled = 0) {
    const safeDt = Math.min(0.1, Math.max(0, dt))
    clock += safeDt

    if (drinking) {
      drinking.remaining -= safeDt
      if (drinking.remaining <= 0) drinking = null
    }

    if (phase === 'standing') {
      level = Math.max(0, level - decayPerSecond * safeDt)
      if (level >= fallThreshold && travelled > 0) {
        stepsWhileHeavy += travelled
        if (stepsWhileHeavy >= stumbleStepsMetres) {
          phase = 'falling'
          phaseTime = 0
          stepsWhileHeavy = 0
          fallSide = Math.sin(clock * 7.3) >= 0 ? 1 : -1
        }
      } else if (level < fallThreshold) {
        stepsWhileHeavy = Math.max(0, stepsWhileHeavy - safeDt * 0.5)
      }
    } else if (phase === 'falling') {
      phaseTime += safeDt
      if (phaseTime >= fallDuration) {
        phase = 'down'
        phaseTime = 0
      }
    } else if (phase === 'down') {
      phaseTime += safeDt
      if (phaseTime >= downDuration) {
        phase = 'getting_up'
        phaseTime = 0
      }
    } else if (phase === 'getting_up') {
      phaseTime += safeDt
      if (phaseTime >= getUpDuration) {
        phase = 'standing'
        phaseTime = 0
        // Drop below fallThreshold so player resumes tipsy sway without an instant re-fall loop.
        level = Math.min(level, 0.58)
      }
    }

    return snapshot()
  }

  function snapshot() {
    const intensity = Math.min(1, Math.max(0, (level - 0.18) / 1.25))
    const swayWave = Math.sin(clock * (1.85 + intensity * 1.1))
    const wobble = Math.sin(clock * (3.1 + intensity * 1.4) + 0.8)

    let bodyPitch = 0
    let bodyRoll = 0
    let bodyY = 0
    let cameraRoll = 0
    let cameraHeightOffset = 0
    let fovOffset = 0
    let recovery = 0

    if (phase === 'standing') {
      bodyRoll = swayWave * intensity * 0.24
      bodyPitch = wobble * intensity * 0.12
      cameraRoll = swayWave * intensity * 0.16 + wobble * intensity * 0.05
      cameraHeightOffset = Math.abs(swayWave) * intensity * -0.08
      fovOffset = Math.sin(clock * 1.4) * intensity * 4.2
    } else if (phase === 'falling') {
      const u = Math.min(1, phaseTime / fallDuration)
      const ease = u * u * (3 - 2 * u)
      bodyPitch = ease * -1.48
      bodyRoll = fallSide * ease * 0.42
      bodyY = ease * -0.45
      cameraRoll = fallSide * ease * 0.55
      cameraHeightOffset = ease * -0.95
      fovOffset = ease * 6
      recovery = (phaseTime / (fallDuration + downDuration + getUpDuration))
    } else if (phase === 'down') {
      const dizzy = Math.sin(clock * 2.7) * 0.06
      bodyPitch = -1.48
      bodyRoll = fallSide * 0.42 + dizzy * 0.3
      bodyY = -0.45
      cameraRoll = fallSide * 0.45 + dizzy
      cameraHeightOffset = -0.95
      fovOffset = 4 + Math.sin(clock * 2.1) * 1.8
      recovery = ((fallDuration + phaseTime) / (fallDuration + downDuration + getUpDuration))
    } else if (phase === 'getting_up') {
      const u = Math.min(1, phaseTime / getUpDuration)
      // Slow ease-out push back onto feet
      const stand = u * u * (3 - 2 * u)
      const downAmt = 1 - stand
      bodyPitch = downAmt * -1.48 + Math.sin(u * Math.PI) * 0.22
      bodyRoll = fallSide * downAmt * 0.42 + swayWave * 0.12
      bodyY = downAmt * -0.45
      cameraRoll = fallSide * downAmt * 0.45 + swayWave * 0.08
      cameraHeightOffset = downAmt * -0.95
      fovOffset = downAmt * 4
      recovery = ((fallDuration + downDuration + phaseTime) / (fallDuration + downDuration + getUpDuration))
    }

    return {
      phase,
      blocked: phase !== 'standing',
      level: Number(level.toFixed(3)),
      intensity,
      beers,
      whiskeys,
      drinking: drinking ? { id: drinking.id, name: drinks[drinking.id].name, progress: 1 - drinking.remaining / drinking.total } : null,
      canDrink: phase === 'standing' && !drinking,
      swayAngle: phase === 'standing' ? swayWave * intensity * 0.52 : 0,
      speedScale: phase === 'standing' ? 1 - intensity * 0.22 : 0,
      bodyPitch,
      bodyRoll,
      bodyY,
      cameraRoll,
      cameraHeightOffset,
      fovOffset,
      recovery,
      label: labelFor(),
      stepsLeft: level >= fallThreshold && phase === 'standing'
        ? Math.max(0, Math.ceil(stumbleStepsMetres - stepsWhileHeavy))
        : null
    }
  }

  function reset() {
    level = 0
    beers = 0
    whiskeys = 0
    phase = 'standing'
    phaseTime = 0
    stepsWhileHeavy = 0
    drinking = null
  }

  return { drink, step, snapshot, reset }
}
