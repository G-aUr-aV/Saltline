import {
  box,
  face,
  pt,
  barrel,
  group,
  pipe,
  strut,
  PI,
  tau,
  sin,
  cos,
  clamp,
  white,
  atan2,
  hypot,
  range,
} from './geometry'

const steel = 0x7f8990,
  black = 0x111a23,
  plate = 0x343f4b,
  light = 0xb4bfc6
const emission = (x, y, z, w, h, l, c) => box(x, y, z, w, h, l, c, 15, 1, 1, 15, 15, 0)

// Build a single curved UV patch across the whole breastplate or mask.
// Each horizontal ring specifies height, half-width, edge depth and central depth.
function shell(rings, columns, material, tint, gain) {
  const prev = []
  const dy = 1 / (rings.length - 1)
  for (let j = 0; j < rings.length; j++) {
    const [h, w, z, mid] = rings[j]
    let prior, upper
    for (let i = 0; i <= columns; i++) {
      const x = 1 - (2 * i) / columns
      const v = pt(x * w, h, z + (mid - z) * (1 - x * x))
      if (i && j)
        face(upper, prev[i], v, prior, tint, material, 1 / columns, dy, gain, (i - 1) / columns, (j - 1) * dy)
      upper = prev[i]
      prev[i] = prior = v
    }
  }
}
const visor = [
  [0.163, 0.102, 0.018, 0.119],
  [0.088, 0.158, 0.025, 0.185],
  [0.012, 0.153, 0.017, 0.169],
  [-0.068, 0.125, 0.04, 0.185],
  [-0.146, 0.08, 0.055, 0.146],
]
const vest = [
  [0.554, 0.185, 0.078, 0.153],
  [0.45, 0.234, 0.078, 0.21],
  [0.337, 0.223, 0.123, 0.222],
  [0.225, 0.215, 0.138, 0.263],
  [0.104, 0.197, 0.129, 0.232],
]

// Tapered cloth sections span the animated joints, with a continuous wrap around each limb.
function cloth(a, b, r1, r2, tint, n = 7, texture = 23) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2],
    l = hypot(x, y, z)
  group(...a, atan2(x, z), atan2(y, hypot(x, z)), 0, () => {
    let last, other
    for (let i = 0; i <= n; i++) {
      const u = cos((tau * i) / n),
        v = sin((tau * i) / n)
      const top = pt(r1 * u, r1 * v, -0.027),
        bot = pt(r2 * u, r2 * v, l + 0.029)
      if (i) face(last, top, bot, other, tint, texture, 2 / n, 1, 1.53, ((i - 1) * 2) / n)
      last = top
      other = bot
    }
  })
}
function head(heavy, fast, trim, close, tint) {
  barrel(0, 0, -0.031, 0.107, 0.274, 0x1b2229, 8, 0.153, 1.04)
  barrel(0, 0.097, -0.012, 0.165, 0.106, tint, 10, 0.143, 1.13, 23, 1.24)
  barrel(0, 0.17, -0.008, 0.146, 0.058, tint, 10, 0.072, 1.12, 23, 1.17)
  shell(visor, close ? 8 : 4, 24, white, -1.42)
  for (let i of [-1, 1]) {
    box(i * 0.147, 0.01, -0.013, 0.049, 0.154, 0.129, 0x838a90, 16)
    if (close) {
      group(i * 0.17, 0.007, -0.01, 0, 0, PI / 2, () => barrel(0, 0, 0, 0.06, 0.023, plate, 9, 0.049))
      box(i * 0.105, 0.114, 0.075, 0.047, 0.03, 0.048, trim, 11)
      pipe(i * 0.079, -0.07, 0.136, 0.027, 0.037, black, 8, 16)
    }
    group(i * 0.067, 0.031, 0.145, -i * 0.58, 0, 0, () => {
      emission(0, 0, 0.011, 0.057, close ? 0.008 : 0.018, 0.007, 0xff4616)
      emission(0.005, 0.002, 0.016, 0.022, 0.005, 0.004, 0xffc365)
    })
  }
  if (heavy) {
    barrel(0, 0.126, -0.004, 0.183, 0.094, 0xffab4f, 10, 0.166, 1.12, 16, 0.76)
    box(0, 0.105, 0.155, 0.298, 0.026, 0.108, 0x705c45, 16)
    box(0, 0.15, 0.171, 0.085, 0.093, 0.047, plate, 16)
    pipe(0, -0.083, 0.177, 0.048, 0.056, 0x3a4650, 8, 16)
  } else if (fast) {
    box(0, 0.105, 0.165, 0.255, 0.025, 0.137, 0x736558, 16)
    barrel(0, 0.152, -0.012, 0.161, 0.042, trim, 10, 0.143, 1.1)
  } else {
    box(0, 0.159, 0.116, 0.063, 0.061, 0.073, black, 16)
    if (close) box(0, 0.154, 0.159, 0.049, 0.033, 0.02, steel, 16)
  }
}
function rifle(heavy, fast, close, flash) {
  const muzzle = fast ? 0.532 : heavy ? 0.753 : 0.653
  box(0, 0, 0.094, 0.088, 0.112, 0.451, plate, 16)
  box(0, 0.064, 0.129, 0.064, 0.019, 0.327, black, 16)
  box(0, -0.128, 0.181, heavy ? 0.149 : 0.061, 0.181, 0.093, plate, 16)
  pipe(0, 0, 0.346, heavy ? 0.067 : 0.046, fast ? 0.209 : 0.294, 0x54585e, 8, 16)
  pipe(0, 0, muzzle - 0.093, 0.023, 0.207, black, 8)
  pipe(0, 0, muzzle - 0.03, heavy ? 0.05 : 0.034, 0.117, 0x52585f, 8, 16)
  pipe(0, 0, muzzle, 0.022, 0.065, black, 7)
  if (close) {
    for (let j = 0; j < 4; j++) pipe(0, 0, 0.324 + j * 0.029, 0.05, 0.009, black, 7)
    pipe(0, 0.097, 0.095, 0.039, 0.108, steel, 8, 16)
    pipe(0, 0.097, 0.15, 0.031, 0.011, 0x282324, 8)
    box(0.053, 0.047, 0.252, 0.037, 0.038, 0.079, black)
    emission(0.054, 0.047, 0.294, 0.013, 0.015, 0.004, 0xff6232)
  }
  if (flash > 0.03) {
    emission(0, 0, muzzle + 0.13, 0.123, 0.138, 0.2, 0xffbf54)
    emission(0, 0, muzzle + 0.16, 0.081, 0.099, 0.21, 0xfff1c3)
  }
}
export function trooper(e, s) {
  const t = s.time,
    heavy = e.kind === 2,
    fast = e.kind === 1
  const tint = heavy ? 0xfbf3de : fast ? 0xffcc99 : 0xc7dcf2
  const trim = heavy ? 0xffae4c : fast ? 0xf5601c : 0xcb3216
  const close = range(e, s.p) < 10
  const limbs = close ? 8 : 5
  const move = e.walk,
    cycle = e.step,
    recoil = e.flash * 0.6
  const fall = clamp(e.dead * 2.1),
    flinch = e.dead ? 0 : e.hurt
  const sway = move * sin(cycle) * 0.024
  const duck = e.duck || 0
  const bob = 0.927 - 0.51 * duck + cos(cycle * 2) * move * 0.023 + 0.008 * sin(3 * t + cycle)
  group(e.x, -clamp((e.dead - 1) * 0.9) * 0.48, e.z, e.face, -fall * 1.51, fall * 0.34, () => {
    for (let a of [-1, 1]) {
      const swing = sin(cycle) * a * move,
        knee = Math.max(0, cos(cycle) * a) * move
      const hip = [a * 0.119 + sway, bob, 0],
        k = [a * 0.139, 0.513 + knee * 0.082 - 0.19 * duck, 0.067 + swing * 0.205 + 0.25 * duck]
      const foot = [a * 0.194, 0.156 + knee * 0.17, swing * 0.355 - a * 0.134]
      cloth(hip, k, heavy ? 0.138 : 0.127, 0.101, tint, limbs)
      cloth(k, foot, 0.096, 0.074, tint, limbs)
      barrel(k[0], k[1], k[2], 0.105, 0.144, plate, 8, 0.107)
      barrel(k[0], k[1], k[2] + 0.069, 0.083, 0.155, 0x545d63, 7, 0.098, 0.74, 16)
      barrel(...foot, 0.089, 0.184, plate, 7, 0.088, 1.1, 16)
      barrel(foot[0], foot[1] - 0.065, foot[2] + 0.045, 0.103, 0.111, 0x282b31, 8, 0.088, 1.61, 16)
      box(foot[0], foot[1] - 0.132, foot[2] + 0.038, 0.173, 0.036, 0.297, black)
      if (close) {
        box(k[0] + a * 0.082, k[1] + 0.217, k[2] - 0.028, 0.11, 0.208, 0.138, 0xb0b5ae, 25)
        box(k[0] + a * 0.092, k[1] + 0.236, k[2] - 0.028, 0.116, 0.034, 0.148, black)
      }
    }
    group(sway, bob, 0, 0.133, -0.067 - move * 0.055 + flinch * 1.6, flinch * 1.05 + sway, () => {
      barrel(0, 0.215, 0, 0.227, 0.591, tint, 9, heavy ? 0.31 : 0.266, 0.626, 23, 1.24)
      barrel(0, 0.009, 0, 0.227, 0.114, black, 9, 0.23, 0.8)
      box(0, 0.011, 0.168, 0.084, 0.066, 0.043, steel, 16)
      box(0, 0.29, -0.205, heavy ? 0.423 : 0.346, 0.447, 0.15, tint, 22)
      shell(vest, close ? 6 : 4, 22, tint, 1.82)
      barrel(0, 0.537, 0, 0.16, 0.151, black, 8, 0.115)
      if (heavy) {
        barrel(0, 0.511, -0.06, 0.319, 0.14, 0x86878b, 8, 0.255, 0.64, 16)
        box(-0.213, 0.6, -0.223, 0.028, 0.51, 0.023, black)
        box(0, 0.066, 0.165, 0.358, 0.17, 0.087, steel, 16)
      }
      for (let a of [-1, 1]) {
        const shoulder = [a * 0.25, 0.438, 0.03]
        const elbow = [a * (heavy ? 0.372 : 0.332), 0.234, 0.218 - a * 0.098]
        const hand = [a > 0 ? 0.108 : 0.027, 0.366, 0.423 - a * 0.142 - recoil]
        cloth(shoulder, elbow, heavy ? 0.133 : 0.111, 0.082, tint, limbs)
        cloth(elbow, hand, 0.09, 0.059, tint, limbs)
        barrel(...elbow, 0.084, 0.137, plate, 7)
        const r = heavy ? 0.154 : fast ? 0.096 : 0.118
        barrel(...shoulder, r, 0.158, heavy ? 0xa49887 : 0x525e6a, 8, r * 0.77, 1.06, 16)
        barrel(a * 0.25, 0.403, 0.035, r + 0.006, heavy ? 0.062 : 0.037, trim, 8, r + 0.003, 1.05)
        if (heavy) {
          box(a * 0.285, 0.483, 0.037, 0.252, 0.111, 0.312, 0x777f83, 16)
          box(a * 0.31, 0.419, 0.19, 0.137, 0.074, 0.043, trim)
        }
        barrel(...hand, 0.075, 0.123, black, 7, 0.067)
        if (close) {
          group(...hand, 0.3 * a, -0.04, 0, () => box(0, 0, 0, 0.114, 0.112, 0.121, white, 25))
          box(0.218 * a, 0.062, 0.022, 0.08, 0.124, 0.135, 0xccd6dd, 22)
        }
      }
      group(-0.022, 0.668, 0.014, -0.133, -flinch * 1.68, 0.026, () => head(heavy, fast, trim, close, tint))
      group(0.123, 0.405, 0.215 - recoil, -0.134, recoil * 0.82 + 0.044 + move * 0.04, 0, () =>
        rifle(heavy, fast, close, e.flash),
      )
    })
  })
}
