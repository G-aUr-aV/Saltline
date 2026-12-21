// In the second half of Whitewater the deck frame stays at the wheel.
// A course distance translates the buoys, structures and wave phase together.
import {
  sin,
  cos,
  max,
  min,
  abs,
  PI,
  clamp,
  approach,
  group,
  box,
  barrel,
  pipe,
  strut,
  plane,
  white,
} from './geometry'
import { rules, takeDamage } from './balance'
import { nextChapter } from './operation'
const amber = 0xff611d,
  iron = 0x455462,
  black = 0x101c28,
  steel = 0x91a4aa,
  paint = 0xffbb32
const light = (x, y, z, w, h, d, hex) => box(x, y, z, w, h, d, hex, 15, 1, 1, 15, 15, 0)
const gates = [-8, 10, -6, 13, 6, -12, 6, -10, 1].map((x, i) => ({ x, z: 70 + 56 * i }))

export function takeWheel(s, restored = false) {
  const p = s.p
  Object.assign(p, {
    yaw: 0,
    pitch: -0.104,
    x: 0,
    z: 0,
    eye: 2.31,
    fire: 0,
    heat: 0,
    hit: 0,
    flash: 0,
    hurt: 0,
    shake: 0,
    aim: 0,
  })
  s.boats.length = s.tracers.length = s.particles.length = s.bursts.length = 0
  s.phase = 1
  s.protection = s.jam = s.clearing = s.intermission = 0
  const tier = rules(s)
  p.hp = restored ? s.hull || 100 : max(p.hp, tier.rookie ? 100 : tier.guided ? 85 : 64)
  s.helm = {
    gates,
    index: 0,
    flags: [],
    safe: 0,
    missed: 0,
    travel: 0,
    time: 0,
    rudder: 0,
    mouse: 0,
    speed: 6.4,
    velocity: 0,
    wheel: 0,
    slow: 0,
    hit: 0,
    width: tier.rookie ? 9 : tier.guided ? 7.5 : tier.damage > 1 ? 5 : 6.2,
  }
  s.events.save({
    level: 4,
    phase: 1,
    logs: [...s.logs],
    initial: { ...s.initial },
    stats: { ...s.stats },
    story: { ...s.story },
    difficulty: s.opt.difficulty,
    hull: p.hp,
    replay: s.replay,
  })
  s.events.radio('helm', 'helmGuide')
  s.events.sound('vent', 0.5)
}

export function steer(s, input, dt) {
  const h = s.helm,
    p = s.p,
    tier = rules(s)
  const gate = gates[h.index]
  h.time += dt
  h.hit = max(0, h.hit - dt)
  h.clean = max(0, (h.clean || 0) - dt)
  h.slow = max(0, h.slow - dt)
  p.hurt = max(0, p.hurt - dt)
  p.shake = max(0, p.shake - 2 * dt)
  const throttle = clamp(input.forward + input.tilt, -1, 1)
  const port = clamp(input.side + input.turn + h.mouse, -1, 1)
  h.mouse *= Math.exp(-dt * 3.7)
  const speed = h.slow ? 5.6 : 10.9 + 4.6 * throttle
  h.speed = approach(h.speed, speed, dt * 7)
  h.travel += dt * h.speed
  h.width = tier.rookie ? 9 : tier.guided ? 7.5 : tier.damage > 1 ? 5 : 6.2
  let turn = port
  if (gate && s.opt.assist && tier.guided) {
    const demand = (gate.x - p.x - h.velocity * 0.31) / max(4, (gate.z - h.travel) * 0.52)
    const help = tier.rookie ? 0.98 : 0.43
    turn = clamp(turn + help * (1 - abs(turn)) * clamp(demand, -1, 1), -1, 1)
  }
  h.rudder = approach(h.rudder, turn, dt * 5.63)
  h.velocity += (h.rudder * 9.82 - h.velocity) * (1 - Math.exp(-dt * 4.52))
  h.wheel += (h.rudder - h.wheel) * (1 - Math.exp(-dt * 8.2))
  p.x = clamp(p.x + dt * h.velocity, -24, 24)
  p.yaw = h.velocity * 0.0172
  p.eye = 2.39 + s.opt.motion * (0.145 * sin(2.9 * h.time) + 0.077 * cos(4.17 * h.time))
  p.pitch = -0.076 + s.opt.motion * (0.026 * sin(2.9 * h.time + 0.76) + h.hit * 0.043)
  s.threat = 0.52 + 0.27 * sin(0.021 * h.travel)
  if (!gate) {
    if (!s.clearing) s.events.radio('lost', 'back')
    s.clearing += dt
    if (s.clearing >= 2.63) {
      s.events.save({
        level: nextChapter(s.level),
        story: { ...s.story, alert: false },
        replay: s.replay,
        initial: { ...s.stats },
        phase: 0,
        logs: [...s.logs],
        stats: { ...s.stats },
        difficulty: s.opt.difficulty,
      })
      Object.assign(s.target, { x: p.x, z: 25 })
      s.done = true
      s.events.state('cleared')
    }
    return
  }
  if (h.index === 4 && !h.broke && gate.z - h.travel < 31) {
    h.broke = true
    p.shake = 0.76
    s.events.sound('boom', 0.98, -0.57)
    s.events.sound('snap', 0.68)
  }
  if (h.travel < gate.z - 2.93) return
  if (abs(gate.x - p.x) <= h.width) {
    h.safe++
    h.hit = 0
    s.stats.score += 150
    s.events.sound('use', 0.56)
    h.clean = 1.06
  } else {
    h.clean = 0
    h.missed++
    s.events.sound('boom', 0.79, p.x < gate.x ? -0.78 : 0.78)
    s.events.sound('hurt', 0.44)
    p.shake = 0.87
    p.hurt = 0.61
    h.slow = 1.35
    h.hit = 0.94
    h.velocity = 6 * Math.sign(gate.x - p.x)
    takeDamage(s, tier.rookie ? 12 : tier.guided ? 17 : tier.damage > 1 ? 37 : 27)
    if (!p.hp) {
      s.done = true
      s.events.state('dead')
      return
    }
  }
  h.flags.push(!h.hit)
  h.index++
  if (h.index === 1) s.events.radio('helmCall', 'helmReply')
  if (h.index === 4) s.events.radio('helmTurn')
  if (h.index === 6) s.events.radio('helmHome', 'helmHold')
}

function beacon(x, z, t, lit) {
  let y = sin(t * 2.75 + z * 0.39) * 0.18
  group(x, y, z, 0, 0, 0.105 * sin(t * 1.37 + x), () => {
    barrel(0, 0.03, 0, 0.83, 0.97, amber, 10, 0.56)
    barrel(0, 0.53, 0, 0.571, 0.13, black, 10)
    barrel(0, 0.78, 0, 0.32, 0.41, steel, 10, 0.235)
    barrel(0, 1.71, 0, 0.163, 1.78, iron, 10)
    for (let i of [-1, 1]) strut([i * 0.52, 0.61, 0], [i * 0.21, 2.39, 0], 0.057, paint)
    box(0, 2.51, 0, 0.76, 0.25, 0.76, black)
    light(0, 2.97, 0, 0.64, 0.71, 0.64, lit ? 0x6fffd1 : 0xb2c8b8)
    box(0, 3.4, 0, 0.77, 0.156, 0.77, iron, 16)
  })
}
function gantry(x, z, k) {
  group(x, 0, z, 0, 0, -k, () => {
    for (const side of [-1, 1]) box(side * 1.66, 9, 0, 0.51, 22, 0.54, paint, 10)
    for (let j = 0; j < 5; j++) strut([-1.61, 4 * j, 0], [1.61, 4 * j + 4, 0], 0.21, iron, 0.19)
    box(0, 17, 0, 4.8, 4.4, 4.8, paint, 10)
    box(0, 17.7, 0, 5.05, 1.63, 4.94, 0x283540)
    box(0, 19.48, 0, 5.38, 0.51, 5.41, iron, 19)
    for (let side of [-1, 1]) box(3, 21, side * 0.94, 23, 0.61, 0.53, paint, 10, 7)
    strut([-6, 21, 0], [0, 27, 0], 0.16, black)
    strut([0, 27, 0], [13, 21, 0], 0.16, black)
    box(0, 23, 0, 0.42, 7, 0.39, paint)
    light(0, 27, 0, 0.4, 0.41, 0.41, 0xff4433)
  })
}
export function channel(s) {
  const h = s.helm,
    t = s.time
  for (let [id, b] of gates.entries()) {
    const z = b.z - h.travel
    if (z < -21 || z > 169) continue
    for (let side of [-1, 1]) {
      const x = b.x + side * (h.width + 1.08)
      beacon(x, z, t, id === h.index)
      // Wreckage outside the channel. Leave the whole lit lane clear.
      for (let i = 0; i < 3; i++) {
        const n = id + side * 3 + i * 5
        group(
          x + side * (4.9 + 9.4 * i),
          0.33 + sin(n + t * 1.54) * 0.45,
          z + sin(n) * 0.88,
          0.2 * cos(n),
          0.16 * sin(n * 6),
          0.19 * cos(n * 2),
          () => box(0, -0.05, 0, 9.03, 3.42, 3.9, white, 1 + (n & 1), 2, 1, 1 + (n & 1), 19, 1.49),
        )
      }
    }
    if (id === 4) {
      const k = clamp((82 - z) / 52)
      gantry(b.x - 37, z, 1.43 * k * k)
    } else if (id % 2 === 0) gantry(b.x - 37, z, 0.075)
    if (id % 3 === 0) gantry(b.x + 39, z + 10, -0.12)
    if (z > 3 && id === h.index) {
      for (let i = 0; i < 8; i++) {
        const q = (i / 8 + t * 0.57) % 1
        const Z = z * (1 - q) + 2.5 * q
        for (let a of [-1, 1])
          plane(b.x * (1 - q) + s.p.x * q + a * 1.89, 0.47, Z, 0.124, 1.41, 0x7de8db, 15, 1, 1, 0)
      }
    }
  }
}

export function cockpit(s) {
  const h = s.helm
  // Near-field cockpit drawn with the weapon lens so the wheel keeps its
  // apparent size through a turn, even at portrait aspect ratios.
  group(0, -0.408, 0.839, 0, 0, s.opt.motion * h.wheel * -0.047, () => {
    box(0, -0.23, 0, 3, 0.48, 0.75, amber, 19, 7)
    box(0, 0.026, 0, 2.5, 0.096, 0.36, iron, 16, 6)
    box(0, 0.082, 0.47, 2.7, 0.19, 0.171, amber, 10, 6)
    box(0, 0.18, 0.47, 2.8, 0.015, 0.034, steel)
    for (let side of [-1, 1]) {
      strut([side * 0.72, 0, 0.31], [side * 0.79, 0.91, 0.24], 0.098, iron, 0.068, 16)
      strut([side * 0.72, 0, 0.2], [side * 0.79, 0.91, 0.13], 0.034, amber)
      box(side * 0.47, 0.112, -0.014, 0.35, 0.191, 0.074, black, 16)
      for (let j = 0; j < 12; j++) {
        const x = side * 0.47 + (j - 5.5) * 0.022
        light(x, 0.143, -0.054, 0.016, 0.012 + j * 0.005, 0.002, j < 9 ? 0x70eec9 : 0xff5931)
      }
      for (let j = 0; j < 5; j++)
        box(side * 0.47 + (j - 2) * 0.065, 0.067, -0.067, 0.038, 0.024, 0.032, j < 4 ? iron : amber)
    }
    group(0, 0.078, -0.139, 0, 0, -h.wheel * 1.32, () => {
      for (let j = 0; j < 28; j++) {
        const angle = (PI * j) / 14
        group(0, 0, 0, 0, 0, angle, () => {
          box(0, 0.183, 0, 0.047, 0.023, 0.028, j === 0 ? amber : black, 16)
          if (j % 7 === 0) box(0, 0.09, 0, 0.025, 0.185, 0.021, steel)
        })
      }
      pipe(0, 0, 0, 0.057, 0.083, iron, 12, 16)
      pipe(0, 0, -0.044, 0.019, 0.014, paint, 8)
    })
  })
}
