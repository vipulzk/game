import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createDrunkState, fallThreshold, stumbleStepsMetres } from './drunkState.js'
import {
  secretDoor,
  nearSecretDoor,
  clubSpawn,
  canStepClub,
  nearClubBar,
  nearClubExit,
  createHiddenClub,
  addSecretDoorClue
} from './hiddenClub.js'
import { buildTown, canStep, floorAt, places } from './mohalla.js'
import { clear } from './navigation.js'

test('secret lounge stays completely hidden from the map places list', () => {
  for (const [name, desc] of places) {
    assert.ok(!/club|lounge|bar|secret|new year|2027/i.test(name + ' ' + desc), `Unexpected map leak: ${name}`)
  }
  const { walls } = buildTown()
  assert.ok(canStep(walls, secretDoor.approachX, secretDoor.approachZ, floorAt(secretDoor.approachX, secretDoor.approachZ)))
  assert.ok(clear(walls, [34, -8], [secretDoor.approachX, secretDoor.approachZ]))
  assert.equal(nearSecretDoor(secretDoor.approachX, secretDoor.approachZ), true)
  assert.equal(nearSecretDoor(25, -8), false)
  assert.equal(nearSecretDoor(0, 9), false)
})

test('beer & whiskey increase buzz, induce sway, fall after walking a few steps, and slowly stand back up in ~3-4s', () => {
  const drunk = createDrunkState()
  assert.equal(drunk.snapshot().phase, 'standing')
  assert.equal(drunk.snapshot().swayAngle, 0)

  // First beer -> mild tipsy sway, does not fall even after walking far
  assert.equal(drunk.drink('beer'), true)
  assert.equal(drunk.drink('whiskey'), false) // blocked while sipping
  for (let i = 0; i < 12; i++) drunk.step(0.1, 0.5)
  const tipsy = drunk.snapshot()
  assert.equal(tipsy.phase, 'standing')
  assert.ok(tipsy.level > 0.25 && tipsy.level < fallThreshold)
  assert.ok(tipsy.intensity > 0)

  // Two whiskeys push buzz above fall threshold
  assert.equal(drunk.drink('whiskey'), true)
  for (let i = 0; i < 10; i++) drunk.step(0.1, 0)
  assert.equal(drunk.drink('whiskey'), true)
  for (let i = 0; i < 10; i++) drunk.step(0.1, 0)
  assert.ok(drunk.snapshot().level >= fallThreshold)

  // Walk slightly over stumbleStepsMetres to trigger falling
  let s = drunk.step(0.1, stumbleStepsMetres + 0.5)
  assert.equal(s.phase, 'falling')
  assert.equal(s.blocked, true)

  // Advance through falling -> down -> getting_up -> standing (~3.95s total)
  const phases = new Set([s.phase])
  let elapsed = 0
  while (s.phase !== 'standing' && elapsed < 6) {
    s = drunk.step(0.05, 0)
    elapsed += 0.05
    phases.add(s.phase)
  }
  assert.ok(phases.has('falling'))
  assert.ok(phases.has('down'))
  assert.ok(phases.has('getting_up'))
  assert.equal(s.phase, 'standing')
  assert.equal(s.blocked, false)
  assert.ok(elapsed >= 3.0 && elapsed <= 4.3, `Expected 3–4s recovery, got ${elapsed.toFixed(2)}s`)
  assert.ok(s.level < fallThreshold, 'Buzz should reduce below fall threshold after getting up')

  drunk.reset()
  assert.equal(drunk.snapshot().level, 0)
  assert.equal(drunk.snapshot().beers, 0)
  assert.equal(drunk.snapshot().whiskeys, 0)
})

test('hidden club scene builds finite 3D assets, dancers, bars, fireworks, and safe collisions', () => {
  const club = createHiddenClub()
  try {
    let meshCount = 0
    club.scene.traverse(obj => {
      if (!obj.isMesh && !obj.isInstancedMesh) return
      meshCount++
      const pos = obj.geometry?.attributes?.position
      if (pos) assert.ok(pos.array.every(Number.isFinite))
    })
    assert.ok(meshCount > 40)

    // Walkable interior, bars, exit door, and blocked bar counters/walls
    assert.equal(canStepClub(clubSpawn.x, clubSpawn.z), true)
    assert.equal(canStepClub(0, 0), true)
    assert.equal(canStepClub(-14.8, 0), false) // west bar counter
    assert.equal(canStepClub(14.8, 0), false)  // east bar counter
    assert.equal(canStepClub(0, -13.1), false) // DJ stage
    assert.equal(canStepClub(25, 0), false)    // outside terrace

    assert.equal(nearClubBar(-12.8, 0), 'west')
    assert.equal(nearClubBar(12.8, 0), 'east')
    assert.equal(nearClubBar(0, 0), null)
    assert.equal(nearClubExit(0, 15.2), true)
    assert.equal(nearClubExit(0, 0), false)

    const player = new T.Group()
    club.animate(1000, player, { id: 'beer', progress: 0.5 })
    club.animate(2500, player, null)
    club.scene.traverse(obj => {
      if (!obj.isInstancedMesh) return
      assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
    })
  } finally {
    club.dispose()
  }

  // Secret shutter clue in Mohalla also cleans up cleanly
  const townScene = new T.Scene()
  const clue = addSecretDoorClue(townScene)
  clue.animate(500)
  clue.dispose()
  assert.equal(townScene.children.length, 0)
})
