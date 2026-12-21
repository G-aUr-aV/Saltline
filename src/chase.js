// Whitewater uses a helicopter-relative frame. The waves, wakes and spray travel past the door.
import { takeWheel, steer, channel } from './helm'
import {
  sin,
  cos,
  PI,
  tau,
  atan2,
  hypot,
  abs,
  clamp,
  min,
  max,
  seed,
  box,
  barrel,
  pipe,
  panel,
  face,
  pt,
  group,
  strut,
  white,
  plane,
  wrap,
} from './geometry'
import { rules, takeDamage } from './balance'
const navy = 0x202f39,
  steel = 0x455562,
  alum = 0x9baab1,
  amber = 0xe45115,
  glass = 0x132435
const glint = (x, y, z, w, h, l, col) => box(x, y, z, w, h, l, col, 15, 1, 1, 15, 15, 0)
export function startChase(s) {
  const restored = s.phase === 1
  Object.assign(s.p, { eye: 10.8, pitch: -0.234, aim: 0, slot: 0, yaw: 0, x: 0, z: 0, heat: 0 })
  Object.assign(s, {
    boats: [],
    target: { x: 0, z: 25 },
    jam: 0,
    hold: 0,
    rotor: 0,
    phase: 0,
    intermission: 2,
    clearing: 0,
    threat: 0.61,
  })
  if (restored) return takeWheel(s, true)
  s.events.radio('pickup', 'chase', 'boat', 'wake')
}
function pursuit(s) {
  s.wave++
  const tier = rules(s)
  let n = tier.boats[s.wave - 1]
  for (let i = 0; i < n; i++) {
    let lane = [
      [-1, 1],
      [-1, 1, 1],
      [1, -1, -1],
    ][s.wave - 1][i]
    s.boats.push({
      x: lane * (i === 2 ? 31 : 14),
      z: 76 + i * 8,
      seat: i === 2 ? 28 : 12,
      lane,
      time: i * 2,
      hp: tier.boatHealth,
      maxHp: tier.boatHealth,
      cool: 1.3 + i * 0.48,
      flash: 0,
      dead: 0,
      bank: 0,
    })
  }
  if (s.wave === 2) s.events.radio('boats')
}
function wake(s, x, z, t) {
  for (let j = 0; j < 7; j++)
    s.particles.push({
      x: x + (Math.random() - 0.5) * 1.3,
      y: 0.14,
      z,
      dy: 3 + Math.random() * 4,
      dx: Math.random() * 4 - 2,
      dz: 8,
      t,
      life: t,
      big: false,
      water: true,
    })
}
function mount(s, dt) {
  let p = s.p,
    best,
    nearest = 15,
    dx = 0,
    dy = 0
  for (let b of s.boats) {
    if (b.dead) continue
    let distance = hypot(b.x, b.z),
      a = atan2(b.x, b.z) - p.yaw,
      v = atan2(0.91 - p.eye, distance) - p.pitch
    let miss = hypot(a, v * 1.03) * distance
    if (miss < nearest) {
      nearest = miss
      best = b
      dx = a
      dy = v
    }
  }
  let assist = s.opt.assist ? (s.touch || s.keysOnly ? 6.2 : 3.6) * rules(s).boatAim : 1.84
  if (best && nearest < assist && s.opt.assist) {
    p.yaw += dx * dt * 5
    p.pitch += dy * dt * 5
  }
  if (p.fire > 0) return
  p.flash = 0.043
  p.fire = 0.064
  p.shake = 0.18
  s.stats.shots++
  p.heat = clamp(p.heat + 0.0235 * rules(s).heat)
  s.events.sound('gun', 0.78)
  let r = (p.eye - 0.3) / max(0.046, -Math.tan(p.pitch)),
    x = sin(p.yaw) * r,
    z = cos(p.yaw) * r,
    y = 0.15
  if (best && nearest < assist) {
    best.hp -= 12.6
    s.stats.hits++
    p.hit = 0.095
    s.hitKind = 0
    x = best.x + Math.random() * 1.5 - 0.75
    z = best.z
    y = 1.12
    s.events.sound('hit')
    if (best.hp <= 0) {
      best.dead = 0.001
      s.stats.kills++
      s.stats.score += 325
      s.hitKind = 1
      s.bursts.push({ x, y, z, t: 1.13 })
      s.events.sound('boom')
      p.shake = 0.82
      s.points.push({ text: '+325  INTERCEPT', t: 1.25 })
    }
  }
  s.tracers.push({ player: true, x, y, z, t: 0.056 })
  wake(s, x, z, 0.49)
  if (p.heat >= 1) {
    s.jam = 2.4
    if (!s.hot) {
      s.hot = true
      s.events.radio('hot')
    }
  }
}
export function updateChase(s, input, dt) {
  if (s.helm) return steer(s, input, dt)
  const tier = rules(s)
  let p = s.p,
    t = s.time
  p.yaw = clamp(wrap(p.yaw + input.turn * 1.12 * dt), -0.94, 0.94)
  p.pitch = clamp(p.pitch + input.tilt * 0.74 * dt, -0.83, 0.19)
  p.eye = 10.8 + s.opt.motion * (sin(t * 0.93) * 0.48 + 0.126 * cos(t * 2))
  p.aim = clamp(p.aim + (input.aim ? 1 : -1) * dt * 5)
  p.sway *= Math.exp(-dt * 11)
  p.hurt = max(0, p.hurt - dt)
  for (let key of ['fire', 'flash', 'hit', 'shake']) p[key] = max(0, p[key] - dt)
  s.target.x = sin(t * 0.32) * 3.5 - 5
  s.target.z = 25 + sin(t * 0.52) * 1.5
  if (s.intermission) {
    s.intermission = max(0, s.intermission - dt)
    if (!s.intermission) pursuit(s)
  }
  if (s.jam > 0) s.jam = max(0, s.jam - dt)
  if (input.shooting && !s.jam) mount(s, dt)
  else p.heat = max(0, p.heat - dt * (s.jam ? 0.45 : 0.354))
  s.rotor += dt * (input.shooting && !s.jam ? 34 : 3)
  for (let b of s.boats) {
    b.flash = max(0, b.flash - dt)
    if (b.dead) {
      b.dead += dt
      b.z += dt * 11
      continue
    }
    b.time += dt
    let speed = (5.85 + sin(b.time * 0.75) * 2.23) * (tier.rookie ? 0.82 : 1)
    b.z = max(29 + sin(b.time) * 4, b.z - dt * speed)
    let dest = b.lane * (b.seat * 0.76 + 4 * cos(b.time * 0.83) + sin(b.time) * 1.76) + s.target.x * 0.4
    b.bank = (b.x - dest) * 0.092
    b.x += (dest - b.x) * dt * 0.71
    if (b.z < 53) {
      b.cool -= dt
      if (b.cool < 0) {
        b.cool = 1.45 + Math.random() * 1.06
        b.flash = 0.12
        s.tracers.push({ x: b.x, y: 1.72, z: b.z, to: { ...s.target }, t: 0.2 })
        s.events.sound('foe', 0.64, clamp(b.x / 25, -1, 1))
        if (takeDamage(s, tier.hullDamage)) p.hurt = tier.rookie ? 0.12 : 0.29
        wake(s, s.target.x, s.target.z + 1, 0.42)
        if (!p.hp) {
          s.done = true
          s.events.state('dead')
          return
        }
      }
    }
  }
  s.boats = s.boats.filter((b) => b.dead < 2.2)
  if (!s.intermission && !s.boats.some((b) => !b.dead)) {
    if (s.wave < 3) {
      s.intermission = 3.4
      if (tier.guided) p.hp = min(100, p.hp + (tier.rookie ? 40 : 16))
      s.events.sound('use')
    } else {
      s.clearing += dt
      if (s.clearing > 1.54) takeWheel(s)
    }
  }
}
export function hull(x, y, z, t, rescue, angle, dead, moored = false, place) {
  const pitch = moored ? 0 : 0.042 * sin(t * 2.6) + dead * 0.56
  const roll = moored ? 0.012 * sin(t) : 0.087 * sin(t * 1.7) + dead * 0.41
  const height = y - dead * 0.91
  if (place) return place(x, height, z, angle, pitch, roll, rescue)
  let col = rescue ? 0xff6823 : 0x35414d
  group(x, height, z, angle, pitch, roll, () => {
    // Keel, chine, forward flare, rubber fender
    for (let k = 0; k < 3; k++) {
      let levels = [
        [-0.5, 0.93],
        [0.4, 1.37],
        [0.72, 1.44],
        [0.89, 1.42],
      ]
      let [h, a] = levels[k],
        [H, b] = levels[k + 1]
      let f = k === 1 ? navy : col
      for (let side of [-1, 1]) {
        let prev, other
        for (let [w, l, dy] of [
          [0, -4.43, 0.49],
          [0.72, -3.03, 0.19],
          [1, -1.66, 0],
          [1, 2.46, 0],
          [0.88, 3.46, 0],
          [0, 3.46, 0],
        ]) {
          let top = pt(side * w * b, H + dy, l),
            bottom = pt(side * w * a, h + dy, l)
          if (prev) {
            if (side > 0) face(prev, top, bottom, other, f, 19, 1, 1, 1.5)
            else face(top, prev, other, bottom, f, 19, 1, 1, 1.5)
          }
          prev = top
          other = bottom
        }
      }
    }
    box(0, 0.84, 0.55, 2.67, 0.17, 5.35, navy, 16)
    box(0, 0.96, -2.45, 1.93, 0.15, 1.66, col, 19)
    for (let j of [-1, 1]) box(j * 0.8, 0.57, 3.48, 0.61, 1.22, 0.59, steel, 16)
    for (let side of [-1, 1]) {
      const x = side * 1.25
      box(side * 0.8, 0.91, 3.74, 0.57, 0.65, 0.59, navy)
      box(side * 0.8, 1.07, 4.05, 0.53, 0.08, 0.021, col)
      for (let j = -1; j <= 1; j++)
        box(side * 1.42, 0.824, 1.51 * j, 0.09, 0.074, 0.29, rescue ? 0xffedce : 0xf05b30)
      strut([0, 1.88, -4.31], [side * 0.91, 1.7, -3.12], 0.048, alum)
      strut([side * 0.91, 1.7, -3.12], [x, 1.51, -1.8], 0.048, alum)
      strut([side * 0.91, 1.7, -3.12], [side * 0.91, 1.03, -3.12], 0.042, alum)
      box(x, 1.21, -1.8, 0.049, 0.7, 0.046, alum)
      if (rescue) {
        box(x, 1.51, 0.73, 0.052, 0.052, 5.06, alum)
        for (let j = 0; j < 4; j++) box(x, 1.22, -0.87 + j * 1.28, 0.042, 0.59, 0.04, alum)
        box(side * 1.288, 1.48, 0.11, 0.019, 0.071, 4.71, 0xffe4c4)
        glint(side * 0.94, 1.31, -2.34, 0.21, 0.21, 0.07, 0xfff1cb)
      }
    }
    if (rescue) {
      for (let v of [-1.14, 1.49]) {
        group(0, 2.57, v, PI / 2, 0, 0, () => {
          pipe(0, 0, 0, 0.15, 1.53, 0xeee7cb, 8)
          for (let side of [-1, 1]) pipe(0, 0, side * 0.51, 0.164, 0.12, navy, 8)
        })
      }
      box(0, 1.27, 0.1, 2.57, 0.82, 4.82, amber, 19)
      box(0, 1.9, 0.24, 2.42, 0.68, 4.24, glass)
      box(0, 2.31, 0.22, 2.52, 0.26, 4.6, col, 19)
      for (let j of [-1, 1]) {
        for (let k of [-1, 0, 1]) box(j * 1.2, 1.94, 0.26 + k * 2.09, 0.115, 0.77, 0.15, amber)
        box(0.99 * j, 1.78, -1.92, 0.17, 1.09, 0.1, col)
        box(j * 0.61, 1.91, -1.923, 0.075, 0.76, 0.12, col)
        glint(j * 1.22, 1.22, 0, 0.12, 0.21, 4.9, 0xffdbb2)
      }
      panel(0, 1.41, -2.37, 0.71, 0.71, white, 13)
      box(0, 2.9, 0.31, 0.089, 1.14, 0.08, alum)
      box(0, 3.28, 0.28, 1.24, 0.065, 0.09, alum)
      glint(0, 3.54, 0.3, 0.24, 0.23, 0.24, 0x58ffce)
    } else {
      box(0, 1.31, 0.51, 1.9, 0.98, 2.25, steel, 16)
      box(0, 1.95, 0.53, 1.84, 0.42, 1.98, glass)
      box(0, 2.21, 0.51, 2.08, 0.16, 2.43, navy)
      for (let j of [-1, 1]) {
        box(j * 0.87, 1.94, -0.5, 0.08, 0.68, 0.1, alum)
        box(j * 1.28, 1.05, -0.18, 0.16, 0.19, 4.4, 0xba3821)
        glint(j * 0.74, 1.42, -0.65, 0.34, 0.12, 0.1, 0xff3311)
      }
      box(0, 2.74, 0.82, 0.09, 1.48, 0.12, steel)
      glint(0, 3.47, 0.82, 0.17, 0.18, 0.17, 0xff4b27)
      barrel(0, 1.26, -1.86, 0.27, 0.71, navy, 7)
      box(0, 1.73, -1.97, 0.68, 0.57, 1, steel, 16)
      pipe(0, 1.84, -3, 0.084, 1.63, navy, 6)
    }
  })
}
const rnd = seed(72)
const foam = Array.from({ length: 190 }, () => [rnd(), rnd(), rnd()])
function surf(x, z, t, water) {
  for (const [a, b, c] of foam) {
    const q = (a + t * 0.58) % 1,
      side = c > 0.5 ? 1 : -1
    const dz = q * 19 - 2.15,
      trail = abs(c - 0.5)
    const out = 1.22 + q * (2.7 + 2.8 * trail) + (b - 0.44) * (0.36 + q * 2.4)
    const X = x + side * out,
      Z = z + dz
    const Y = water(X, Z) + 0.156 + (0.12 * trail + b * 0.13) * (1 - q)
    const life = 1 - q * q
    plane(X, Y, Z, (0.59 + 0.81 * b) * life, (1.97 + trail * 2.12) * life, white, 21)
    if (trail > 0.36) {
      // A thin fan of spray at the bow and a narrower churn at the propellers.
      const age = (a + t * 1.97) % 1,
        x0 = x + side * (1.04 + age * (0.43 + b)),
        z0 = z - 2 + age * 3.5
      const h = 0.21 + age * (1 - age) * (1.41 + 1.79 * b)
      const y0 = water(x0, z0) + h
      const r = (0.1 + 0.24 * b) * (1 - age * 0.55)
      face(
        pt(x0 - r, y0 + r, z0),
        pt(x0 + r, y0 + r, z0),
        pt(x0 + r, y0 - r, z0),
        pt(x0 - r, y0 - r, z0),
        white,
        21,
        1,
        1,
        0,
      )
      const X2 = x + side * q * 1.2,
        Z2 = z + 3.7 + q * 11
      plane(X2, water(X2, Z2) + 0.21, Z2, 1.71 * life, 2.6 * life, white, 21)
    }
  }
}
export function seaScene(s, place) {
  const t = s.time
  let y = (x, z) => 0.32 * sin(z * 0.37 - t * 4.2) + 0.24 * cos(x * 0.54 + z * 0.27 - t * 3.1)
  let v = (t * 0.41) % 1
  for (let x = -132; x < 132; x += 6) {
    for (let z = -6; z < 155; z += 3) {
      face(
        pt(x, y(x, z + 3), z + 3),
        pt(x + 6, y(x + 6, z + 3), z + 3),
        pt(x + 6, y(x + 6, z), z),
        pt(x, y(x, z), z),
        0xe8ffff,
        20,
        6 / 42,
        3 / 42,
        0,
        x / 42,
        v - (z + 3) / 42,
      )
    }
  }
  if (s.helm && !s.coda) {
    channel(s)
    return
  }
  let b = s.target
  hull(b.x, y(b.x, b.z), b.z, t, true, sin(t * 0.72) * 0.12, 0, false, place)
  surf(b.x, b.z, t, y)
  for (let e of s.boats) {
    hull(e.x, y(e.x, e.z), e.z, e.time, false, e.bank, e.dead, false, place)
    if (!e.dead) surf(e.x, e.z, t, y)
  }
}
export function minigun(s) {
  let p = s.p,
    t = s.time
  group(
    0.185 * (1 - p.aim),
    -0.296 - 0.009 * sin(t * 67) * p.flash * 12,
    0.56,
    -0.065 * (1 - p.aim),
    0.074,
    0,
    () => {
      pipe(0, 0, 0.09, 0.128, 0.42, steel, 14, 16)
      box(0.145, -0.064, 0.02, 0.123, 0.24, 0.32, navy, 16)
      for (let j = 0; j < 10; j++) pipe(0, 0, 0.223 - j * 0.031, 0.131, 0.014, j % 2 ? navy : steel, 14, 16)
      pipe(0, 0, 0.31, 0.116, 0.104, alum, 12, 16)
      group(0, 0, 0.32, 0, 0, s.rotor, () => {
        for (let i = 0; i < 6; i++) {
          let a = (i * tau) / 6
          pipe(sin(a) * 0.071, cos(a) * 0.071, 0.39, 0.021, 0.857, steel, 7, 16)
        }
        for (let z of [0.13, 0.54, 0.74]) pipe(0, 0, z, 0.097, 0.048, navy, 12, 16)
      })
      if (p.flash > 0) glint(0, 0, 1.19, 0.16, 0.21, 0.39, 0xffc975)
      for (let i = 0; i < 13; i++)
        pipe(-0.132 - i * 0.029, -0.051 - i * i * 0.0018, 0.066, 0.017, 0.18, 0xad8346, 7)
      box(0, -0.225, -0.012, 0.22, 0.248, 0.3, navy, 16)
      box(0, 0.129, 0.17, 0.15, 0.056, 0.184, navy, 16)
      for (let j = 0; j < 10; j++)
        glint((j - 4.5) * 0.013, 0.133, 0.074, 0.009, 0.016, 0.015, p.heat > j * 0.1 ? 0xff7038 : 0x49707b)
    },
  )
}
