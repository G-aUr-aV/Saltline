import { atan2, clamp, hypot, sin, cos, wrap, range, abs, min, max } from './geometry'

// A separate deck shares movement, reloads, sights, hit tests and rendering with the campaign.
export const practiceDeck = {
  w: 16,
  len: 26,
  start: [0, 2.35],
  nodes: [[0, 21]],
  supplies: [],
}
export const stripe = 6.8
export const railZ = 7.78
export const lessons = [
  'Walk to the yellow line',
  'Look at the target',
  'Aim down sights',
  'Hit both targets',
  'Reload your weapon',
  'Switch on the radio',
]
export function newDrill() {
  return {
    step: 0,
    age: 0,
    hits: 0,
    gate: 0,
    ready: 0,
    focus: 0,
    plates: [
      { x: 1.68, y: 1.51, z: 15.6, height: 0 },
      { x: -1.68, y: 1.51, z: 15.6, height: 0 },
    ],
  }
}
export function advance(s, step, clip) {
  let t = s.training
  t.step = step
  t.age = t.focus = 0
  s.events.sound('use', 0.66)
  s.events.status(lessons[step] || 'Training complete')
  s.instructor = clip
}

export function drillCue(s) {
  const t = s.training
  if (t.step === 0) return { x: clamp(s.p.x, -2, 2), y: 0.16, z: stripe }
  if (t.step < 4) return t.plates[t.hits]
  if (t.step === 5) return { x: 0, y: 1.55, z: 21 }
}

export function plateOffset(s) {
  let q = s.training.plates[s.training.hits]
  if (!q || q.height < 0.5) return null
  const p = s.p
  let yaw = wrap(atan2(q.x - p.x, q.z - p.z) - p.yaw),
    pitch = atan2(q.y - p.eye, range(q, p)) - p.pitch
  return { yaw, pitch, error: hypot(yaw, pitch) }
}

export function drillAction(s, key) {
  if (key === 'use' && s.training.step === 5 && range(s.p, { x: 0, z: 21 }) < 3.35) {
    s.done = true
    s.events.sound('use')
    s.events.state('trained')
    return true
  }
  return key !== 'reload' || s.training.step < 3 || s.training.step > 4
}

export function practiceHit(s, u, v, r, wallDistance) {
  const t = s.training
  if (t.step !== 3 || r <= 0.001) return
  const p = s.p,
    q = t.plates[t.hits],
    d = (q.z - p.z) / r
  if (q.height < 0.5 || d <= 0 || d > wallDistance) return
  const x = p.x + u * d,
    y = p.eye + v * d
  if (hypot(x - q.x, y - q.y) > 0.84) return
  t.hits++
  t.age = 0
  s.stats.hits++
  p.hit = 0.23
  s.hitKind = 1
  s.events.sound('hit')
  if (t.hits === 2) advance(s, 4, 'drillLoad')
  else {
    s.instructor = 'drillHit'
    s.events.status('One target down. Find the next one on your left.')
  }
  return { x, y, z: q.z }
}

export function updateDrill(s, dt) {
  let t = s.training,
    p = s.p
  t.age += dt
  for (let [j, q] of t.plates.entries()) {
    let up = t.step >= 1 && t.hits === j
    q.height = clamp(q.height + (up ? 1 : -1) * dt * 4.8)
  }
  // Keep the firing lane clear and the player on the near side until the gate drops.
  if (t.step < 5 || t.gate < 0.83) p.z = min(p.z, railZ - 0.5)
  p.x = clamp(p.x, -2.62, 2.62)
  if (t.step === 0 && p.z >= stripe - 0.56) advance(s, 1)
  if (t.step === 1) {
    const off = plateOffset(s)
    if (off && off.error < 0.125) advance(s, 2, 'drillSight')
  }
  if (t.step === 2 && p.aim >= 0.48) advance(s, 3)
  if (t.step === 4 && !p.reload && p.ammo[0] === s.weapons[0].max) {
    advance(s, 5, 'drillGate')
    s.touchRelease = true
  }
  if (t.step === 5) {
    t.gate = clamp(t.gate + dt * 2.5)
    s.prompt = range(s.p, { x: 0, z: 21 }) < 3.35 ? ['node', 'Switch on radio'] : null
  }
  // The drill can never run out of rounds, even with automatic reloads.
  p.reserve[0] = s.weapons[0].stock
}

export function hint(s) {
  const t = s.training
  let q = drillCue(s)
  if (!q || s.prompt || t.step === 2) return ''
  let p = s.p,
    a = wrap(atan2(q.x - p.x, q.z - p.z) - p.yaw)
  let aiming = t.step === 1 || t.step === 3
  let b = atan2((aiming ? q.y : 1.35) - p.eye, max(range(q, p), 1)) - p.pitch
  let threshold = aiming ? 0.093 : 0.29
  if (abs(a) > threshold && (abs(a) > abs(b) || abs(a) > 1.2)) return a > 0 ? 'Turn right' : 'Turn left'
  if (abs(b) > (aiming ? 0.095 : 0.42)) return b > 0 ? 'Look up' : 'Look down'
  return ''
}

// Input-specific instruction. The HUD highlights the same action on the touch pad.
export function teaching(s, fallback) {
  const t = s.training,
    key = s.controller ? 'pad' : s.touch ? 'touch' : fallback ? 'drag' : s.keysOnly ? 'keys' : 'mouse'
  const guide = hint(s)
  const movement = ['W A S D', 'Walk forward']
  const look = ['Mouse', 'Move to look around']
  const touchLook = ['Drag', 'Slide on the right to look']
  const choices = [
    {
      mouse: movement,
      touch: ['Left stick', 'Push up to walk'],
      pad: ['Left stick', 'Push forward to walk'],
    },
    {
      mouse: look,
      drag: ['Drag', 'Drag to look around'],
      touch: touchLook,
      keys: ['Arrows', 'Turn and look'],
      pad: ['Right stick', 'Turn and look'],
    },
    {
      mouse: ['Right click', 'Hold to zoom in'],
      keys: ['Z', 'Hold to zoom in'],
      drag: ['Z', 'Hold to zoom in'],
      touch: ['Aim', 'Tap the crosshair button'],
      pad: ['LT', 'Hold to zoom in'],
    },
    {
      mouse: ['Left click', 'Fire at the orange circle'],
      keys: ['F', 'Fire at the orange circle'],
      drag: ['F', 'Fire at the orange circle'],
      touch: ['Fire', 'Tap the bullet button'],
      pad: ['RT', 'Fire at the orange circle'],
    },
    {
      mouse: ['R', 'Load a fresh magazine'],
      touch: ['Reload', 'Tap the circular arrow'],
      pad: ['X', 'Load a fresh magazine'],
    },
    s.prompt
      ? {
          mouse: ['E', 'Use the console'],
          touch: ['Tap', 'Press the use prompt'],
          pad: ['RB', 'Use the console'],
        }
      : {
          mouse: ['W A S D', 'Follow the lights'],
          touch: ['Left stick', 'Follow the lights'],
          pad: ['Left stick', 'Follow the lights'],
        },
  ][t.step]
  let [btn, detail] = choices[key] || choices.mouse
  if (t.step === 4 && s.p.reload) detail = 'Reloading…'
  if (guide && t.age > 0.7) {
    let steering =
      key === 'touch'
        ? 'Drag'
        : key === 'pad'
          ? 'Right stick'
          : key === 'keys'
            ? 'Arrows'
            : key === 'drag'
              ? 'Drag'
              : 'Mouse'
    if (t.step !== 1) btn = steering
    detail = guide + (t.step === 3 || t.step === 1 ? ' to the target' : ' to face the marker')
  }
  let action = ['stick', 'look', 'aim', 'shoot', 'reload', s.prompt ? 'use' : 'stick'][t.step]
  if (guide && t.age > 0.7) action = 'look'
  const title = t.step === 3 ? (t.hits ? 'Hit the second target' : 'Hit the first target') : lessons[t.step]
  return { step: t.step, title, btn, detail, action, key }
}
