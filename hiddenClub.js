import * as T from 'three'

// Secret unmarked shutter in Purani Gali (directly opposite the Pawn Shop at 25,-8).
// Deliberately absent from places[], Atlas, Minimap, and floating signs.
export const secretDoor = {
  x: 39.42,
  z: -8,
  approachX: 38.4,
  approachZ: -8,
  exitReturnX: 38.2,
  exitReturnZ: -8,
  radius: 2.35
}

export const clubBounds = { halfW: 20.4, halfD: 16.4 }
export const clubSpawn = { x: 0, z: 13.6, yaw: 0 }

export function nearSecretDoor(x, z) {
  return Math.hypot(x - secretDoor.approachX, z - secretDoor.approachZ) <= secretDoor.radius
}

const barZones = [
  { id: 'west', x: -14.8, z: 0, w: 2.1, d: 16.8 },
  { id: 'east', x: 14.8, z: 0, w: 2.1, d: 9.0 }
]

export function clubWallList() {
  return [
    // Main West Bar & back shelf
    { x: -14.8, z: 0, w: 2.1, d: 16.8 },
    { x: -18.5, z: 0, w: 1.8, d: 16.8 },
    // VIP East Bar & back shelf
    { x: 14.8, z: 0, w: 2.1, d: 9.0 },
    { x: 18.5, z: 0, w: 1.8, d: 9.0 },
    // DJ stage
    { x: 0, z: -13.1, w: 12.6, d: 4.4 },
    // Speaker stacks
    { x: -7.9, z: -13.2, w: 2.1, d: 2.0 },
    { x: 7.9, z: -13.2, w: 2.1, d: 2.0 },
    // Corner lounge tables
    { x: -12.0, z: 12.2, w: 2.8, d: 1.8 },
    { x: 12.0, z: 12.2, w: 2.8, d: 1.8 },
    { x: -12.0, z: -12.2, w: 2.8, d: 1.8 },
    { x: 12.0, z: -12.2, w: 2.8, d: 1.8 }
  ]
}

const clubWalls = clubWallList()

export function canStepClub(x, z) {
  if (Math.abs(x) > clubBounds.halfW || Math.abs(z) > clubBounds.halfD) return false
  return !clubWalls.some(b => Math.abs(x - b.x) < b.w / 2 + 0.42 && Math.abs(z - b.z) < b.d / 2 + 0.42)
}

export function nearClubBar(x, z) {
  for (const b of barZones) {
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2)
    const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2)
    if (Math.hypot(dx, dz) < 3.1) return b.id
  }
  return null
}

export function nearClubExit(x, z) {
  return Math.hypot(x, z - 15.6) < 3.2
}

// Adds a discreet unmarked keyhole & warm floor-crack glint on the Purani Gali shutter.
export function addSecretDoorClue(scene) {
  const g = new T.Group()
  g.name = 'Secret shutter clue'
  const crack = new T.Mesh(
    new T.BoxGeometry(0.05, 0.045, 2.3),
    new T.MeshBasicMaterial({ color: 0xff9b42 })
  )
  crack.position.set(39.46, 0.06, -8)
  const plate = new T.Mesh(
    new T.BoxGeometry(0.06, 0.34, 0.2),
    new T.MeshStandardMaterial({ color: 0xc9963a, roughness: 0.35, metalness: 0.85 })
  )
  plate.position.set(39.46, 1.32, -8)
  const hole = new T.Mesh(
    new T.BoxGeometry(0.07, 0.11, 0.045),
    new T.MeshBasicMaterial({ color: 0x160d14 })
  )
  hole.position.set(39.46, 1.31, -8)
  const glint = new T.PointLight(0xff4da6, 2.6, 4.2, 1.8)
  glint.position.set(39.05, 0.35, -8)
  g.add(crack, plate, hole, glint)
  scene.add(g)
  return {
    animate(now) {
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.004)
      glint.intensity = 1.6 + pulse * 1.4
    },
    dispose() {
      g.traverse(o => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      scene.remove(g)
    }
  }
}

function makeNeonSign(text, sub, width, height, fg = '#ffdf7e', accent = '#ff4fa3') {
  if (!globalThis.document?.createElement) return null
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = Math.round(1024 * (height / width))
  const g = c.getContext('2d')
  if (!g) return null
  g.fillStyle = '#140b24'
  g.beginPath()
  g.roundRect(10, 10, c.width - 20, c.height - 20, 34)
  g.fill()
  g.strokeStyle = accent
  g.lineWidth = 10
  g.shadowColor = accent
  g.shadowBlur = 24
  g.stroke()
  g.textAlign = 'center'
  g.fillStyle = fg
  g.shadowColor = fg
  g.shadowBlur = 20
  g.font = `900 ${sub ? Math.round(c.height * 0.38) : Math.round(c.height * 0.48)}px Georgia, serif`
  g.fillText(text, c.width / 2, sub ? c.height * 0.47 : c.height * 0.65, c.width - 80)
  if (sub) {
    g.shadowColor = '#4ef6ff'
    g.shadowBlur = 14
    g.fillStyle = '#80faff'
    g.font = `800 ${Math.round(c.height * 0.22)}px system-ui, sans-serif`
    g.fillText(sub, c.width / 2, c.height * 0.8, c.width - 80)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, toneMapped: false })
  )
  return mesh
}

function buildDancer({ dress, trim, skin, hair, hairStyle, accent }) {
  const root = new T.Group()
  const hip = new T.Group()
  hip.position.y = 0.92
  root.add(hip)

  const mat = (c, r = 0.45, m = 0.2, extra = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra })

  const dressMat = mat(dress, 0.32, 0.55, { emissive: dress, emissiveIntensity: 0.22 })
  const trimMat = mat(trim, 0.25, 0.82)
  const skinMat = mat(skin, 0.62, 0.05)
  const hairMat = mat(hair, 0.68, 0.08)
  const shoeMat = mat(accent, 0.35, 0.5)

  // Flared sparkly party skirt + waist belt
  const skirt = new T.Mesh(new T.CylinderGeometry(0.18, 0.42, 0.48, 16), dressMat)
  skirt.position.y = -0.14
  const belt = new T.Mesh(new T.CylinderGeometry(0.185, 0.19, 0.07, 16), trimMat)
  belt.position.y = 0.08
  hip.add(skirt, belt)

  // Torso + neckline shimmer
  const torso = new T.Mesh(new T.CylinderGeometry(0.2, 0.16, 0.42, 14), dressMat)
  torso.position.y = 0.31
  const collar = new T.Mesh(new T.TorusGeometry(0.13, 0.02, 8, 16), trimMat)
  collar.rotation.x = Math.PI / 2
  collar.position.y = 0.5
  hip.add(torso, collar)

  // Head & expressive face
  const head = new T.Group()
  head.position.y = 0.72
  hip.add(head)
  head.add(new T.Mesh(new T.SphereGeometry(0.17, 14, 12), skinMat))
  const crownHair = new T.Mesh(new T.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat)
  crownHair.position.set(0, 0.02, -0.02)
  head.add(crownHair)
  // Flowing long hair or high ponytail
  let hairTail
  if (hairStyle === 'ponytail') {
    hairTail = new T.Mesh(new T.ConeGeometry(0.095, 0.42, 10), hairMat)
    hairTail.position.set(0, -0.06, -0.19)
    hairTail.rotation.x = 2.4
  } else {
    hairTail = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 0.44, 12), hairMat)
    hairTail.position.set(0, -0.16, -0.08)
  }
  head.add(hairTail)
  for (const s of [-1, 1]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.022, 8, 6), new T.MeshBasicMaterial({ color: 0x1a1316 }))
    eye.position.set(s * 0.062, 0.02, 0.148)
    const earring = new T.Mesh(new T.SphereGeometry(0.024, 8, 6), trimMat)
    earring.position.set(s * 0.168, -0.04, 0.01)
    head.add(eye, earring)
  }

  // Articulated arms
  const arms = []
  for (const s of [-1, 1]) {
    const pivot = new T.Group()
    pivot.position.set(s * 0.24, 0.48, 0)
    const arm = new T.Mesh(new T.CylinderGeometry(0.048, 0.042, 0.54, 10), skinMat)
    arm.position.y = -0.25
    const bangle = new T.Mesh(new T.TorusGeometry(0.046, 0.012, 6, 12), trimMat)
    bangle.rotation.x = Math.PI / 2
    bangle.position.y = -0.44
    pivot.add(arm, bangle)
    hip.add(pivot)
    arms.push(pivot)
  }

  // Articulated legs
  const legs = []
  for (const s of [-1, 1]) {
    const pivot = new T.Group()
    pivot.position.set(s * 0.11, 0.72, 0)
    const leg = new T.Mesh(new T.CylinderGeometry(0.06, 0.045, 0.66, 10), skinMat)
    leg.position.y = -0.33
    const boot = new T.Mesh(new T.BoxGeometry(0.11, 0.12, 0.18), shoeMat)
    boot.position.set(0, -0.66, 0.04)
    pivot.add(leg, boot)
    root.add(pivot)
    legs.push(pivot)
  }

  return { root, hip, head, hairTail, arms, legs }
}

function buildDrinkProp(kind) {
  const g = new T.Group()
  if (kind === 'beer') {
    const glass = new T.Mesh(
      new T.CylinderGeometry(0.085, 0.072, 0.24, 16),
      new T.MeshStandardMaterial({ color: 0xf6b83c, emissive: 0xb97100, emissiveIntensity: 0.35, roughness: 0.18, transparent: true, opacity: 0.88 })
    )
    const foam = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.084, 0.065, 16),
      new T.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.8 })
    )
    foam.position.y = 0.125
    const handle = new T.Mesh(
      new T.TorusGeometry(0.055, 0.013, 8, 12, Math.PI),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.65 })
    )
    handle.rotation.z = -Math.PI / 2
    handle.position.set(0.08, 0, 0)
    g.add(glass, foam, handle)
  } else {
    const glass = new T.Mesh(
      new T.CylinderGeometry(0.082, 0.07, 0.15, 16),
      new T.MeshStandardMaterial({ color: 0xd9e8f0, roughness: 0.12, transparent: true, opacity: 0.45 })
    )
    const liquid = new T.Mesh(
      new T.CylinderGeometry(0.074, 0.064, 0.09, 16),
      new T.MeshStandardMaterial({ color: 0xc96c18, emissive: 0x8f3e00, emissiveIntensity: 0.4, roughness: 0.15 })
    )
    liquid.position.y = -0.024
    const ice = new T.Mesh(
      new T.BoxGeometry(0.048, 0.048, 0.048),
      new T.MeshStandardMaterial({ color: 0xe6faff, roughness: 0.1, transparent: true, opacity: 0.8 })
    )
    ice.position.set(0.015, 0.01, 0.01)
    ice.rotation.set(0.4, 0.5, 0.3)
    g.add(glass, liquid, ice)
  }
  return g
}

export function createHiddenClub() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x09051a)
  scene.fog = new T.FogExp2(0x120829, 0.013)

  const hemi = new T.HemisphereLight(0xb288ff, 0x2b1236, 1.35)
  const moonLight = new T.DirectionalLight(0xd9d4ff, 1.2)
  moonLight.position.set(-18, 32, 16)
  scene.add(hemi, moonLight)

  // Starfield sky dome
  const starGeo = new T.BufferGeometry()
  const starPos = new Float32Array(420 * 3)
  let seed = 2027
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 420; i++) {
    const theta = rand() * Math.PI * 2
    const phi = rand() * Math.PI * 0.46
    const r = 75 + rand() * 25
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r
    starPos[i * 3 + 1] = Math.sin(phi) * r + 6
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r
  }
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  scene.add(new T.Points(starGeo, new T.PointsMaterial({ color: 0xfff3cb, size: 0.75, sizeAttenuation: true })))

  // Glowing golden moon
  const moon = new T.Mesh(
    new T.SphereGeometry(3.4, 20, 16),
    new T.MeshBasicMaterial({ color: 0xfff0b8 })
  )
  moon.position.set(28, 34, -56)
  scene.add(moon)

  // Distant glittering skyline around the grand rooftop terrace
  const skyline = new T.Group()
  const towerMat = new T.MeshStandardMaterial({ color: 0x130d2e, roughness: 0.85 })
  const winMat = new T.MeshBasicMaterial({ color: 0xffd27a })
  const winCyan = new T.MeshBasicMaterial({ color: 0x62f5ff })
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2
    const dist = 36 + rand() * 14
    const h = 10 + rand() * 22
    const w = 4 + rand() * 4.5
    const d = 4 + rand() * 4
    const x = Math.cos(a) * dist
    const z = Math.sin(a) * dist
    const tower = new T.Mesh(new T.BoxGeometry(w, h, d), towerMat)
    tower.position.set(x, h / 2 - 12, z)
    tower.lookAt(0, h / 2 - 12, 0)
    skyline.add(tower)
    for (let j = 0; j < 4; j++) {
      const strip = new T.Mesh(new T.BoxGeometry(w * 0.6, 0.25, 0.12), j % 2 ? winMat : winCyan)
      strip.position.set(0, -h * 0.15 + j * (h * 0.18), d / 2 + 0.06)
      tower.add(strip)
    }
  }
  scene.add(skyline)

  // Main grand terrace floor (44m × 36m)
  const floor = new T.Mesh(
    new T.BoxGeometry(44, 0.4, 36),
    new T.MeshStandardMaterial({ color: 0x1a122e, roughness: 0.42, metalness: 0.28 })
  )
  floor.position.y = -0.2
  floor.receiveShadow = true
  scene.add(floor)

  // Perimeter brass & glowing glass rooftop railing
  const railMat = new T.MeshStandardMaterial({ color: 0xdca747, roughness: 0.3, metalness: 0.85 })
  const glassRailMat = new T.MeshStandardMaterial({ color: 0x3b2c68, roughness: 0.15, transparent: true, opacity: 0.4 })
  for (const s of [-1, 1]) {
    const rNS = new T.Mesh(new T.BoxGeometry(44, 0.1, 0.16), railMat)
    rNS.position.set(0, 1.25, s * 17.7)
    const gNS = new T.Mesh(new T.BoxGeometry(43.6, 1.15, 0.08), glassRailMat)
    gNS.position.set(0, 0.6, s * 17.7)
    const rEW = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 35.6), railMat)
    rEW.position.set(s * 21.7, 1.25, 0)
    const gEW = new T.Mesh(new T.BoxGeometry(0.08, 1.15, 35.2), glassRailMat)
    gEW.position.set(s * 21.7, 0.6, 0)
    scene.add(rNS, gNS, rEW, gEW)
  }

  // Subtle corner glowing pillars & overhead fairy string lights
  const pillarMat = new T.MeshStandardMaterial({ color: 0x261a44, roughness: 0.5, metalness: 0.4 })
  const bulbGeo = new T.SphereGeometry(0.12, 8, 6)
  const bulbMat = new T.MeshBasicMaterial({ color: 0xffd97a })
  const bulbCount = 84
  const bulbs = new T.InstancedMesh(bulbGeo, bulbMat, bulbCount)
  const dummy = new T.Object3D()
  let bIdx = 0
  for (const sx of [-19.5, 19.5]) for (const sz of [-16, 16]) {
    const p = new T.Mesh(new T.CylinderGeometry(0.32, 0.42, 9.2, 12), pillarMat)
    p.position.set(sx, 4.6, sz)
    const cap = new T.Mesh(new T.TorusGeometry(0.45, 0.07, 8, 16), railMat)
    cap.rotation.x = Math.PI / 2
    cap.position.set(sx, 8.9, sz)
    scene.add(p, cap)
  }
  const stringPairs = [
    [[-19.5, 8.6, -16], [19.5, 8.6, -16]],
    [[-19.5, 8.6, 16], [19.5, 8.6, 16]],
    [[-19.5, 8.6, -16], [19.5, 8.6, 16]],
    [[-19.5, 8.6, 16], [19.5, 8.6, -16]]
  ]
  for (const [a, b] of stringPairs) {
    for (let i = 0; i < 21 && bIdx < bulbCount; i++) {
      const u = i / 20
      const sag = Math.sin(u * Math.PI) * 1.45
      dummy.position.set(a[0] + (b[0] - a[0]) * u, a[1] - sag, a[2] + (b[2] - a[2]) * u)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      bulbs.setMatrixAt(bIdx++, dummy.matrix)
    }
  }
  bulbs.count = bIdx
  scene.add(bulbs)

  // Glowing LED Dance Floor (16m × 14m, 8 × 7 tiles)
  const tileGeo = new T.BoxGeometry(1.9, 0.08, 1.9)
  const tileMat = new T.MeshBasicMaterial({ color: 0xffffff })
  const tileCount = 56
  const tiles = new T.InstancedMesh(tileGeo, tileMat, tileCount)
  const tileCoords = []
  for (let gx = 0; gx < 8; gx++) {
    for (let gz = 0; gz < 7; gz++) {
      const x = (gx - 3.5) * 2
      const z = (gz - 3) * 2
      dummy.position.set(x, 0.02, z)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      tiles.setMatrixAt(tileCoords.length, dummy.matrix)
      tiles.setColorAt(tileCoords.length, new T.Color(0x5b2be8))
      tileCoords.push([gx, gz])
    }
  }
  scene.add(tiles)
  // Brass border trim around dance floor
  for (const s of [-1, 1]) {
    const tNS = new T.Mesh(new T.BoxGeometry(16.4, 0.1, 0.25), railMat)
    tNS.position.set(0, 0.05, s * 7.1)
    const tEW = new T.Mesh(new T.BoxGeometry(0.25, 0.1, 14.4), railMat)
    tEW.position.set(s * 8.1, 0.05, 0)
    scene.add(tNS, tEW)
  }

  // Disco ball & sweeping light beams
  const discoBall = new T.Mesh(
    new T.IcosahedronGeometry(1.15, 2),
    new T.MeshStandardMaterial({ color: 0xeef4ff, roughness: 0.08, metalness: 0.96, flatShading: true })
  )
  discoBall.position.set(0, 8.2, 0)
  scene.add(discoBall)

  const spotColors = [0xff4fa3, 0x3ef0ff, 0xffd15c, 0x9f63ff]
  const beams = spotColors.map((color, i) => {
    const cone = new T.Mesh(
      new T.ConeGeometry(3.2, 11.5, 18, 1, true),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })
    )
    cone.position.set(Math.cos(i * Math.PI / 2) * 3.5, 5.2, Math.sin(i * Math.PI / 2) * 3.5)
    scene.add(cone)
    return cone
  })
  const floorLights = [
    new T.PointLight(0xff4fa3, 28, 28, 1.4),
    new T.PointLight(0x38efff, 26, 28, 1.4),
    new T.PointLight(0xffcb5c, 22, 26, 1.4)
  ]
  floorLights[0].position.set(-5, 6.2, -3)
  floorLights[1].position.set(5, 6.2, 3)
  floorLights[2].position.set(0, 7.5, -10)
  scene.add(...floorLights)

  // DJ Stage + Equalizer + Happy New Year 2027 Banner (North end)
  const stage = new T.Group()
  stage.position.set(0, 0, -13.1)
  scene.add(stage)
  const deck = new T.Mesh(new T.BoxGeometry(12.6, 0.72, 4.4), new T.MeshStandardMaterial({ color: 0x1e1336, roughness: 0.4, metalness: 0.45 }))
  deck.position.y = 0.36
  stage.add(deck)
  const djBooth = new T.Mesh(new T.BoxGeometry(4.6, 1.15, 1.1), new T.MeshStandardMaterial({ color: 0x120922, roughness: 0.3, metalness: 0.6 }))
  djBooth.position.set(0, 1.28, 0.9)
  stage.add(djBooth)
  const boothGlow = new T.Mesh(new T.BoxGeometry(4.7, 0.14, 1.14), new T.MeshBasicMaterial({ color: 0x48f5ff }))
  boothGlow.position.set(0, 1.88, 0.9)
  stage.add(boothGlow)

  // Twin speaker stacks
  for (const s of [-1, 1]) {
    const stack = new T.Mesh(new T.BoxGeometry(2.0, 3.8, 1.8), new T.MeshStandardMaterial({ color: 0x12121a, roughness: 0.65 }))
    stack.position.set(s * 7.9, 1.9, -0.1)
    for (const y of [1.0, 2.1, 3.1]) {
      const cone = new T.Mesh(new T.TorusGeometry(0.46, 0.08, 8, 18), new T.MeshBasicMaterial({ color: s > 0 ? 0xff4fa3 : 0x40f2ff }))
      cone.position.set(s * 7.9, y, 0.84)
      stage.add(cone)
    }
    stage.add(stack)
  }

  // Bouncing LED equalizer bars behind DJ
  const eqBars = []
  for (let i = 0; i < 11; i++) {
    const color = i % 3 === 0 ? 0xff4fa3 : i % 3 === 1 ? 0x3ef0ff : 0xffcf5c
    const bar = new T.Mesh(new T.BoxGeometry(0.62, 1, 0.25), new T.MeshBasicMaterial({ color }))
    bar.position.set((i - 5) * 0.92, 1.5, -1.65)
    stage.add(bar)
    eqBars.push(bar)
  }

  // DJ figure behind booth
  const dj = buildDancer({ dress: 0x1d8a99, trim: 0xffd15c, skin: 0xb9784e, hair: 0x1c141a, hairStyle: 'ponytail', accent: 0xff4fa3 })
  dj.root.position.set(0, 0.72, -0.25)
  stage.add(dj.root)

  const banner = makeNeonSign('HAPPY NEW YEAR 2027', '★ SECRET ROOFTOP LOUNGE ★', 11.4, 2.9, '#ffe285', '#ff4fa3')
  if (banner) {
    banner.position.set(0, 5.45, -1.65)
    stage.add(banner)
  }

  // Build illuminated bars (West main bar + East VIP bar) with glowing bottle shelves & bartenders
  function buildBar(x, length, sideSign, labelText) {
    const g = new T.Group()
    g.position.set(x, 0, 0)
    const wood = new T.MeshStandardMaterial({ color: 0x3d1c2e, roughness: 0.42, metalness: 0.25 })
    const top = new T.MeshStandardMaterial({ color: 0x191224, roughness: 0.18, metalness: 0.65 })
    const counter = new T.Mesh(new T.BoxGeometry(2.0, 1.05, length), wood)
    counter.position.y = 0.525
    const counterTop = new T.Mesh(new T.BoxGeometry(2.22, 0.08, length + 0.2), top)
    counterTop.position.y = 1.08
    const ledStrip = new T.Mesh(new T.BoxGeometry(0.08, 0.12, length), new T.MeshBasicMaterial({ color: sideSign > 0 ? 0xffcb5c : 0x45f5ff }))
    ledStrip.position.set(sideSign * 1.04, 0.96, 0)
    g.add(counter, counterTop, ledStrip)

    // Backlit shelf wall behind bartender
    const back = new T.Mesh(new T.BoxGeometry(1.4, 3.3, length), new T.MeshStandardMaterial({ color: 0x1b0f26, roughness: 0.55 }))
    back.position.set(-sideSign * 3.7, 1.65, 0)
    g.add(back)

    const beerMat = new T.MeshStandardMaterial({ color: 0x3cb35a, emissive: 0x1b5c2b, emissiveIntensity: 0.45, roughness: 0.2 })
    const whiskeyMat = new T.MeshStandardMaterial({ color: 0xd97a1f, emissive: 0x7d3a08, emissiveIntensity: 0.45, roughness: 0.2 })
    const bottleGeo = new T.CylinderGeometry(0.09, 0.11, 0.52, 8)
    const count = Math.floor(length * 1.5) * 2
    const bottles = new T.InstancedMesh(bottleGeo, new T.MeshBasicMaterial({ color: 0xffffff }), count)
    let idx = 0
    for (const rowY of [1.55, 2.35]) {
      const n = Math.floor(length * 1.5)
      for (let i = 0; i < n; i++) {
        dummy.position.set(-sideSign * 2.95, rowY, -length / 2 + 0.8 + (i / n) * (length - 1.6))
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        bottles.setMatrixAt(idx, dummy.matrix)
        bottles.setColorAt(idx, (i + Math.round(rowY)) % 2 === 0 ? whiskeyMat.color : beerMat.color)
        idx++
      }
    }
    bottles.count = idx
    g.add(bottles)

    // Sample beer & whiskey glasses right on the bar top
    const samplePositions = length > 12 ? [-5.5, -2.5, 0, 2.8, 5.5] : [-2.6, 0, 2.6]
    samplePositions.forEach((zPos, i) => {
      const prop = buildDrinkProp(i % 2 === 0 ? 'beer' : 'whiskey')
      prop.position.set(sideSign * 0.4, 1.24, zPos)
      prop.scale.setScalar(1.35)
      g.add(prop)
    })

    // Bar stools along the guest side
    const stoolTopMat = new T.MeshStandardMaterial({ color: 0x8e2442, roughness: 0.65 })
    for (let z = -length / 2 + 1.2; z <= length / 2 - 1.2; z += 2.2) {
      const stem = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 0.72, 10), railMat)
      stem.position.set(sideSign * 1.78, 0.36, z)
      const seat = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.1, 14), stoolTopMat)
      seat.position.set(sideSign * 1.78, 0.74, z)
      g.add(stem, seat)
    }

    const barSign = makeNeonSign(labelText, 'DRINKS & CHILL', Math.min(length * 0.72, 7.6), 1.65, '#ffda78', sideSign > 0 ? '#ff4fa3' : '#40f2ff')
    if (barSign) {
      barSign.position.set(-sideSign * 2.88, 3.85, 0)
      barSign.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2
      g.add(barSign)
    }

    const barLight = new T.PointLight(sideSign > 0 ? 0xffbb55 : 0x55f0ff, 18, 16, 1.4)
    barLight.position.set(sideSign * 0.6, 3.2, 0)
    g.add(barLight)

    // Bartender behind the counter
    const tender = buildDancer({
      dress: sideSign > 0 ? 0x2a1f4a : 0x4a1f32,
      trim: 0xffd15c,
      skin: 0xb5764c,
      hair: 0x1a1316,
      hairStyle: 'ponytail',
      accent: 0x23232e
    })
    tender.root.position.set(-sideSign * 1.65, 0, 0)
    tender.root.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2
    g.add(tender.root)

    scene.add(g)
    return tender
  }

  const westTender = buildBar(-14.8, 16.8, 1, 'MAIN BAR · BEER & WHISKEY')
  const eastTender = buildBar(14.8, 9.0, -1, 'VIP BAR · SHOTS & CHEERS')

  // Corner VIP lounge sofas & glowing tables
  for (const [tx, tz] of [[-12, 12.2], [12, 12.2], [-12, -12.2], [12, -12.2]]) {
    const sofaMat = new T.MeshStandardMaterial({ color: 0x5e1938, roughness: 0.8 })
    const sofa = new T.Mesh(new T.BoxGeometry(2.6, 0.58, 1.0), sofaMat)
    sofa.position.set(tx, 0.29, tz + (tz > 0 ? 0.55 : -0.55))
    const back = new T.Mesh(new T.BoxGeometry(2.6, 0.95, 0.28), sofaMat)
    back.position.set(tx, 0.65, tz + (tz > 0 ? 0.95 : -0.95))
    const table = new T.Mesh(new T.CylinderGeometry(0.68, 0.52, 0.62, 16), railMat)
    table.position.set(tx, 0.31, tz - (tz > 0 ? 0.3 : -0.3))
    const lamp = new T.Mesh(new T.SphereGeometry(0.14, 10, 8), new T.MeshBasicMaterial({ color: 0xffd985 }))
    lamp.position.set(tx, 0.76, tz - (tz > 0 ? 0.3 : -0.3))
    scene.add(sofa, back, table, lamp)
  }

  // South exit portal arch back to Apna Mohalla
  const exitArch = new T.Group()
  exitArch.position.set(0, 0, 17.2)
  for (const s of [-1, 1]) {
    const col = new T.Mesh(new T.BoxGeometry(0.55, 3.6, 0.55), railMat)
    col.position.set(s * 2.1, 1.8, 0)
    exitArch.add(col)
  }
  const exitSign = makeNeonSign('EXIT TO MOHALLA', null, 4.4, 1.0, '#fff0c8', '#3ef0ff')
  if (exitSign) {
    exitSign.position.set(0, 3.45, -0.32)
    exitSign.rotation.y = Math.PI
    exitArch.add(exitSign)
  }
  scene.add(exitArch)

  // Floating gold & rose-gold New Year balloon clusters
  const balloons = []
  const balloonColors = [0xffcf54, 0xff5ca8, 0x54f0ff, 0xfff0c8]
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const r = i % 2 === 0 ? 9.8 : 16.2
    const mesh = new T.Mesh(
      new T.SphereGeometry(0.45 + (i % 3) * 0.08, 12, 10),
      new T.MeshStandardMaterial({ color: balloonColors[i % 4], roughness: 0.2, metalness: 0.65 })
    )
    mesh.scale.set(1, 1.18, 1)
    const bx = Math.cos(a) * r
    const bz = Math.sin(a) * (r * 0.72)
    const by = 4.2 + (i % 4) * 0.65
    mesh.position.set(bx, by, bz)
    scene.add(mesh)
    balloons.push({ mesh, baseY: by, phase: i * 0.9 })
  }

  // 8 stylized party dancers on the illuminated floor & side podiums
  const dancerConfigs = [
    { x: -3.2, z: -2.0, y: 0.05, dress: 0xff3d8b, trim: 0xffd766, skin: 0xc98b60, hair: 0x1e1318, hairStyle: 'long', accent: 0x201524, phase: 0 },
    { x: 3.1, z: -2.2, y: 0.05, dress: 0x24d3c8, trim: 0xfff1a8, skin: 0xb7764f, hair: 0x2e1b14, hairStyle: 'ponytail', accent: 0xffd15c, phase: 0.8 },
    { x: -0.4, z: -4.2, y: 0.05, dress: 0xffb830, trim: 0xfff5d4, skin: 0xd0966c, hair: 0x18121a, hairStyle: 'long', accent: 0x5c1a28, phase: 1.6 },
    { x: -5.4, z: 2.2, y: 0.05, dress: 0x9b4dff, trim: 0xffcf70, skin: 0xbc7c55, hair: 0x1a141c, hairStyle: 'ponytail', accent: 0x23f0ff, phase: 2.3 },
    { x: 5.2, z: 1.9, y: 0.05, dress: 0xe63946, trim: 0xffd166, skin: 0xd49c73, hair: 0x2a1612, hairStyle: 'long', accent: 0x1c1320, phase: 3.1 },
    { x: 0.6, z: 2.8, y: 0.05, dress: 0x3ef0a5, trim: 0xffffff, skin: 0xc2835a, hair: 0x171216, hairStyle: 'ponytail', accent: 0x8b2fc9, phase: 3.9 },
    // Two elevated side podium dancers
    { x: -6.8, z: -5.2, y: 0.55, dress: 0xff7043, trim: 0xffe082, skin: 0xc98a61, hair: 0x1f1419, hairStyle: 'long', accent: 0xffd15c, phase: 4.5, podium: true },
    { x: 6.8, z: -5.2, y: 0.55, dress: 0xec4899, trim: 0x80faff, skin: 0xb97b53, hair: 0x25171d, hairStyle: 'ponytail', accent: 0xfff1a8, phase: 5.2, podium: true }
  ]

  const dancers = dancerConfigs.map(cfg => {
    if (cfg.podium) {
      const pod = new T.Mesh(
        new T.CylinderGeometry(1.15, 1.32, 0.5, 20),
        new T.MeshStandardMaterial({ color: 0x23153c, roughness: 0.35, metalness: 0.6 })
      )
      pod.position.set(cfg.x, 0.25, cfg.z)
      const ring = new T.Mesh(new T.TorusGeometry(1.18, 0.06, 8, 24), new T.MeshBasicMaterial({ color: cfg.trim }))
      ring.rotation.x = Math.PI / 2
      ring.position.set(cfg.x, 0.5, cfg.z)
      scene.add(pod, ring)
    }
    const d = buildDancer(cfg)
    d.root.position.set(cfg.x, cfg.y, cfg.z)
    scene.add(d.root)
    return { ...d, cfg }
  })

  // Falling metallic confetti over the dancefloor
  const confettiCount = 200
  const confetti = new T.InstancedMesh(
    new T.BoxGeometry(0.14, 0.02, 0.22),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    confettiCount
  )
  const confettiData = Array.from({ length: confettiCount }, (_, i) => ({
    x: (rand() - 0.5) * 26,
    y: rand() * 12,
    z: (rand() - 0.5) * 22,
    speed: 0.8 + rand() * 1.1,
    spin: (rand() - 0.5) * 4,
    phase: rand() * Math.PI * 2
  }))
  const confColors = [0xffd75e, 0xff4fa3, 0x45f5ff, 0xffffff, 0xb878ff]
  for (let i = 0; i < confettiCount; i++) confetti.setColorAt(i, new T.Color(confColors[i % confColors.length]))
  scene.add(confetti)

  // Sky fireworks bursts (5 pooled bursts)
  const sparksPerBurst = 28
  const burstCount = 5
  const fireworks = new T.InstancedMesh(
    new T.SphereGeometry(0.22, 6, 5),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    sparksPerBurst * burstCount
  )
  const burstDirs = Array.from({ length: sparksPerBurst }, (_, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / sparksPerBurst)
    const theta = Math.PI * (1 + Math.sqrt(5)) * i
    return new T.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta))
  })
  const bursts = [
    { x: -16, y: 18, z: -28, color: 0xffd15c, offset: 0.0, period: 3.6 },
    { x: 0, y: 23, z: -32, color: 0xff4fa3, offset: 1.1, period: 4.1 },
    { x: 18, y: 19, z: -26, color: 0x45f5ff, offset: 2.0, period: 3.8 },
    { x: -10, y: 24, z: -36, color: 0x6dffb3, offset: 2.9, period: 4.4 },
    { x: 11, y: 22, z: -35, color: 0xb77dff, offset: 0.6, period: 3.9 }
  ]
  for (let b = 0; b < burstCount; b++) {
    const col = new T.Color(bursts[b].color)
    for (let s = 0; s < sparksPerBurst; s++) fireworks.setColorAt(b * sparksPerBurst + s, col)
  }
  scene.add(fireworks)

  // Held drink props for local player inside the club
  const drinkProps = {
    beer: buildDrinkProp('beer'),
    whiskey: buildDrinkProp('whiskey')
  }
  drinkProps.beer.visible = false
  drinkProps.whiskey.visible = false
  scene.add(drinkProps.beer, drinkProps.whiskey)

  const tilePalette = [0xff3b9a, 0x26e8ff, 0xffc845, 0x9b51ff, 0x2bf0a3]

  function animate(now, playerObj, drinking) {
    const t = now * 0.001
    const beat = t * 2 * Math.PI * 2 // 120 BPM bounce
    discoBall.rotation.y = t * 0.85

    // Pulsing floor tiles
    for (let i = 0; i < tileCount; i++) {
      const [gx, gz] = tileCoords[i]
      const wave = (Math.floor(t * 2) + gx + gz) % tilePalette.length
      tiles.setColorAt(i, new T.Color(tilePalette[wave]))
    }
    tiles.instanceColor.needsUpdate = true

    // Sweeping spotlights
    beams.forEach((b, i) => {
      b.rotation.x = Math.sin(t * 0.9 + i * 1.4) * 0.42
      b.rotation.z = Math.cos(t * 0.75 + i * 1.1) * 0.48
    })
    floorLights[0].intensity = 22 + Math.sin(beat) * 10
    floorLights[1].intensity = 20 + Math.cos(beat) * 10
    floorLights[2].intensity = 18 + Math.sin(beat * 0.5) * 6

    // Equalizer bars
    eqBars.forEach((bar, i) => {
      const h = 0.8 + Math.abs(Math.sin(t * 5.2 + i * 0.7)) * 2.5
      bar.scale.y = h
      bar.position.y = 0.72 + h / 2
    })

    // Dancers + DJ + bartenders choreography
    const moveDancer = (d, ph, lively = 1) => {
      const b = Math.abs(Math.sin(beat * 0.5 + ph))
      const sway = Math.sin(t * 3.1 + ph)
      d.hip.position.y = 0.92 + b * 0.1 * lively
      d.hip.rotation.z = sway * 0.14 * lively
      d.hip.rotation.y = Math.sin(t * 1.8 + ph) * 0.35 * lively
      d.root.rotation.y += 0
      d.head.rotation.z = -sway * 0.12 * lively
      d.hairTail.rotation.z = sway * 0.25 * lively
      d.arms[0].rotation.z = 2.45 + Math.sin(t * 5.0 + ph) * 0.42 * lively
      d.arms[1].rotation.z = -2.45 + Math.cos(t * 5.0 + ph) * 0.42 * lively
      d.arms[0].rotation.x = Math.sin(t * 2.6 + ph) * 0.35 * lively
      d.arms[1].rotation.x = -Math.sin(t * 2.6 + ph) * 0.35 * lively
      d.legs[0].rotation.x = Math.sin(t * 3.4 + ph) * 0.24 * lively
      d.legs[1].rotation.x = -Math.sin(t * 3.4 + ph) * 0.24 * lively
    }
    for (const d of dancers) {
      moveDancer(d, d.cfg.phase, 1)
      d.root.rotation.y = Math.sin(t * 0.65 + d.cfg.phase) * 1.15
    }
    moveDancer(dj, 0.4, 0.65)
    moveDancer(westTender, 1.2, 0.35)
    moveDancer(eastTender, 2.5, 0.35)

    // Floating balloons
    for (const b of balloons) {
      b.mesh.position.y = b.baseY + Math.sin(t * 1.25 + b.phase) * 0.38
    }

    // Falling confetti
    for (let i = 0; i < confettiCount; i++) {
      const c = confettiData[i]
      const y = ((c.y - t * c.speed) % 12 + 12) % 12
      dummy.position.set(c.x + Math.sin(t * 1.2 + c.phase) * 0.65, y, c.z + Math.cos(t * 0.9 + c.phase) * 0.5)
      dummy.rotation.set(t * c.spin, t * c.spin * 0.7, c.phase)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      confetti.setMatrixAt(i, dummy.matrix)
    }
    confetti.instanceMatrix.needsUpdate = true

    // Bursting sky fireworks
    let fIdx = 0
    for (const b of bursts) {
      const age = (t + b.offset) % b.period
      const expand = age / b.period
      const visible = expand < 0.72
      const u = Math.min(1, expand / 0.72)
      const spread = visible ? (1 - (1 - u) ** 2.4) * 8.5 : 0
      const drop = visible ? u * u * 3.8 : 0
      const sz = visible ? (1 - u * 0.85) * 1.25 : 0
      for (const dir of burstDirs) {
        dummy.position.set(b.x + dir.x * spread, b.y + dir.y * spread - drop, b.z + dir.z * spread)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(sz)
        dummy.updateMatrix()
        fireworks.setMatrixAt(fIdx++, dummy.matrix)
      }
    }
    fireworks.instanceMatrix.needsUpdate = true

    // Position sipping drink prop near local player
    for (const id of ['beer', 'whiskey']) {
      const show = drinking?.id === id && !!playerObj
      drinkProps[id].visible = show
      if (show) {
        const yaw = playerObj.rotation.y
        const lift = 1.18 + Math.sin(drinking.progress * Math.PI) * 0.34
        drinkProps[id].position.set(
          playerObj.position.x + Math.sin(yaw) * 0.32 - Math.cos(yaw) * 0.24,
          playerObj.position.y + lift,
          playerObj.position.z + Math.cos(yaw) * 0.32 + Math.sin(yaw) * 0.24
        )
        drinkProps[id].rotation.y = yaw
      }
    }
  }

  function dispose() {
    const seen = new Set()
    const drop = r => {
      if (!r || seen.has(r)) return
      seen.add(r)
      r.dispose?.()
    }
    scene.traverse(obj => {
      drop(obj.geometry)
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
      for (const m of mats) {
        drop(m.map)
        drop(m)
      }
      if (obj.isInstancedMesh) obj.dispose?.()
    })
  }

  return { scene, animate, dispose }
}
