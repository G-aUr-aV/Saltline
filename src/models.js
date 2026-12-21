import { trooper } from './guards'
import { box, barrel, pipe, group, face, panel, pt, strut, PI, sin, cos, clamp, white } from './geometry'
const dark = 0x222932,
  black = 0x111820,
  gun = 0x525e64,
  grey = 0x7b878b,
  orange = 0xff6924,
  cream = 0xe1e0ca,
  scarlet = 0xe83716
const bright = (x, y, z, w, h, l, c) => box(x, y, z, w, h, l, c, 15, 1, 1, 15, 15, 0)
function optic(z, long) {
  let r = long ? 0.061 : 0.052
  box(0, -r - 0.014, z, 0.089, 0.03, 0.117, black, 12)
  for (let i = 0; i < 2; i++) box(0, -r - 0.004, z - 0.038 + i * 0.076, 0.115, 0.014, 0.015, grey)
  let n = long ? 20 : 12
  for (let i = 0; i < n; i++) {
    let a = (2 * PI * i) / n
    group(0, 0, z, 0, 0, a, () => {
      let w = 2 * (r + 0.006) * Math.tan(PI / n)
      box(0, r, 0, w, 0.012, long ? 0.172 : 0.048, dark, 12)
      box(0, r, -(long ? 0.087 : 0.025), w, 0.008, 0.003, grey)
      box(0, r + 0.005, long ? 0.046 : 0.016, w, 0.005, 0.009, gun)
      if (i % 3 === 0) box(0, r + 0.004, long ? -0.064 : -0.014, w * 0.7, 0.007, 0.006, black)
    })
  }
  box(r + 0.015, 0, z, 0.026, 0.038, 0.041, gun, 12)
  group(r + 0.027, 0, z, 0, 0, PI / 2, () => barrel(0, 0, 0, 0.02, 0.02, black, 12))
  if (long) {
    barrel(0, r + 0.013, z, 0.023, 0.021, gun, 12)
    barrel(0, r + 0.023, z, 0.021, 0.009, black, 12)
  } else {
    box(0, -0.047, z - 0.037, 0.078, 0.033, 0.038, dark)
    for (let a of [-1, 1])
      bright(a * 0.019, -0.045, z - 0.057, 0.013, 0.003, 0.003, a > 0 ? 0xf35125 : 0x82c6bd)
    bright(-0.019, -0.045, z - 0.057, 0.003, 0.013, 0.003, 0x82c6bd)
  }
}
function forearm(x, y, z, b, ang, shift = 0) {
  group(x, y, z, ang, b, 0, () => {
    pipe(0, 0, -0.225, 0.078, 0.33, 0xc44717, 10, 11)
    for (let i = 0; i < 5; i++)
      pipe(0, 0, -0.169 - i * 0.041, 0.083 + i * 0.003, 0.026, i === 3 ? cream : 0xa83216, 10)
    pipe(0, 0, -0.112, 0.077, 0.115, dark, 10, 11)
    pipe(0, 0, -0.093, 0.08, 0.033, black, 10)
    box(-0.02, 0.066, -0.09, 0.076, 0.026, 0.077, black)
    box(-0.02, 0.082, -0.09, 0.069, 0.005, 0.065, grey)
    box(-0.02, 0.086, -0.09, 0.06, 0.004, 0.055, 0x183032)
    bright(-0.02, 0.089, -0.09, 0.041, 0.001, 0.006, 0x79ffc9)
    pipe(0, 0, -0.014, 0.065, 0.115, 0x343537, 10, 11)
    box(-0.024, 0.029, 0.006, 0.083, 0.046, 0.065, 0x4b5050, 11)
    for (let i = 0; i < 4; i++) {
      let f = (i - 1.5) * 0.023
      group(0.027, -0.009, 0.008 + f, 0, 0.1, -0.12 + i * 0.11, () => {
        box(0.018, -0.01, 0.014, 0.056, 0.049, 0.023, 0x343840, 11)
        box(0.048, 0.01, 0.014, 0.028, 0.045, 0.023, 0x292e34, 11)
        box(0.051, 0.042, 0.014, 0.023, 0.027, 0.021, gun)
      })
    }
    group(0.014, 0.059, 0.015, 0.48, 0.09, 0.23, () => {
      box(0.006, 0, 0, 0.036, 0.033, 0.092, 0x35373a, 11)
      box(0.006, 0.003, 0.045, 0.032, 0.02, 0.031, 0x48494a)
    })
  })
}
export function knockingHand(s) {
  const d = s.atDoor
  let k = Math.abs(d.time - 0.39)
  if (d.second) k = Math.min(k, Math.abs(d.time - d.second))
  const reach = clamp(1 - k / 0.21)
  const raise = clamp(Math.min(d.time * 4.4, d.second ? (d.second + 0.49 - d.time) * 3.5 : 1))
  if (!raise) return
  const r = s.opt.motion ? reach : 0
  // Bent wrist and four curled fingers, separate from the two weapon grips.
  group(
    0.095 - r * 0.038,
    -0.134 + 0.106 * r - (1 - raise) * 0.35,
    0.425 + 0.174 * r,
    -0.42,
    0.71 - r * 0.35,
    0.42,
    () => {
      pipe(0, 0, -0.235, 0.071, 0.356, 0xc4491a, 12, 11)
      pipe(0, 0, -0.18, 0.076, 0.029, cream, 12)
      pipe(0, 0, -0.112, 0.078, 0.051, orange, 12, 11)
      pipe(0, 0, -0.079, 0.066, 0.064, black, 12, 11)
      pipe(0, 0, -0.03, 0.059, 0.12, 0x353a3d, 10, 11)
      box(0.009, 0.038, 0.008, 0.101, 0.039, 0.092, white, 25)
      for (let j = 0; j < 4; j++) {
        let x = (j - 1.5) * 0.026,
          z = 0.063 - 0.003 * j
        group(x, 0.002, z, 0, 0.04 * j, 0, () => {
          box(0, 0.016, 0, 0.026, 0.064, 0.045, 0x44474b, 11)
          box(0, 0.043, -0.01, 0.023, 0.019, 0.034, 0x242a30)
          box(0, -0.023, -0.014, 0.024, 0.039, 0.049, 0x313439, 11)
        })
      }
      group(-0.04, -0.028, 0.022, 0.45, -0.16, 0.21, () => box(0, 0, 0, 0.035, 0.044, 0.084, 0x444952, 11))
    },
  )
}
export function weaponPose(s) {
  const p = s.p,
    t = s.time,
    w = p.slot,
    m = s.opt.motion
  let aim = p.aim,
    bob = p.walk * m * (1 - aim * 0.86),
    sway = m * (1 - aim),
    r = p.recoil
  let q = p.reload > 0 ? 1 - p.reload / s.weapons[w].reload : 0
  let load = sin(q * PI),
    lift = clamp(1 - Math.abs(0.48 - q) * 3.4),
    drop =
      (p.swap > 0 ? sin((p.swap / 0.48) * PI) : 0) +
      0.74 * sin((PI * (p.throw || 0)) / 0.62) +
      (p.mantle ? 0.66 * sin(p.mantle.progress * PI) : 0)
  let sprint = p.sprint,
    melee = p.melee > 0 ? sin((PI * p.melee) / 0.42) : 0
  let X =
    0.174 * (1 - aim) +
    sin(p.step) * 0.014 * bob +
    sin(t * 1.44) * 0.002 * sway -
    load * 0.055 -
    sprint * 0.05 -
    0.1 * melee
  let Y =
    -0.141 * (1 - aim) -
    0.002 +
    cos(p.step * 2) * 0.01 * bob -
    sprint * 0.069 +
    sin(t * 1.9) * 0.003 * sway -
    load * 0.018 -
    drop * 0.35 +
    0.05 * melee
  let Z = 0.514 - 0.117 * aim - r * 0.036 + melee * 0.19
  let a = -0.151 * (1 - aim) - sprint * 0.62 - load * 0.23 - melee * 0.2 - clamp(p.sway, -0.055, 0.055) * sway
  let b = 0.071 * (1 - aim) + load * 0.48 + r * (0.082 - 0.054 * aim) + melee * 0.21 - sprint * 0.18
  let c = -0.046 * (1 - aim) + sin(p.step) * 0.023 * bob - load * 0.92 - sprint * 0.33 + melee * 0.6
  Y -= p.landing * 0.031 * sway
  b -= p.landing * 0.053 * sway
  c += p.roll * m * (1 - 0.72 * aim)
  const kind = s.weapons[w].sound
  return { X, Y, Z, a, b, c, kind, load, lift, r, q }
}
export function casings(s) {
  // Local ballistic arcs. Start just beyond the ejection port and rotate
  // around two axes as gravity takes over. Shells have a separate red hull.
  if (!s.opt.motion) return
  for (const item of s.brass) {
    const t = s.time - item.start
    const shell = item.kind === 'shell',
      short = item.kind === 'smg'
    const x = 0.212 - 0.146 * item.aim + t * (1.48 + item.spin * 0.29)
    const y = -0.223 + 0.13 * item.aim + t * (1.53 + 0.35 * item.spin) - 5.23 * t * t
    const z = 0.401 - 0.071 * item.aim + t * 0.29
    const r = shell ? 0.012 : 0.0075,
      l = shell ? 0.063 : short ? 0.026 : 0.042
    group(x, y, z, t * (31 + item.spin * 9), 0.2 + 17 * t, item.spin + 22 * t, () => {
      pipe(0, 0, 0, r, l, shell ? 0xb7331d : 0xeab760, 7)
      pipe(0, 0, -l * 0.48, r * 1.09, l * 0.17, 0xffd783, 7)
      pipe(0, 0, l * 0.508, r * 0.77, 0.001, 0x5b3917, 7)
    })
  }
}
export function viewModel(s) {
  const p = s.p,
    t = s.time,
    d = !!p.slot
  const { X, Y, Z, a, b, c, kind, load, lift, r } = weaponPose(s)
  group(X, Y, Z, a, b, c, () => {
    receiver(kind, lift, r, false, s.weapons[p.slot].mod, s.weapons[p.slot].quiet)
    let mag = clamp(load * 1.8)
    forearm(
      -0.068 + mag * 0.027,
      -0.179 - mag * (0.063 + lift * 0.26),
      (kind === 'smg' ? 0.206 : 0.291) * (1 - mag) + 0.056 * mag,
      0.52 + mag * 0.3,
      0.31 + mag * 0.22,
    )
    forearm(0.047, -0.216, -0.084, 0.04, -0.54)
    if (p.flash > 0.015 && !s.weapons[p.slot].quiet) {
      for (let i = 0; i < 4; i++)
        group(
          0,
          -0.119,
          d ? 0.86 : kind === 'smg' ? 0.507 : kind === 'shell' ? 0.786 : 0.695,
          0,
          0,
          i * 0.78,
          () => {
            bright(0, 0, 0, 0.04, 0.094 + 0.08 * sin(i + t * 317), 0.14, 0xffb22e)
            bright(0, 0, 0, 0.05, 0.07, 0.199, 0xfff7c5)
          },
        )
    }
  })
}
export function drawActors(s, camera, rigged = false) {
  const { X, Y, Z, co, si, cp, sp, F, w, h } = camera
  const tx = w / (2 * F),
    ty = h / (2 * F)
  const rx = Math.sqrt(1 + tx * tx),
    ry = Math.sqrt(1 + ty * ty)
  // Reject only whole bounding spheres. A falling guard can extend along the deck.
  for (let e of s.enemies) {
    if (rigged || e.dead >= 2) continue
    const x = e.x - X,
      y = 0.98 - Y,
      z = e.z - Z,
      r = e.dead ? 2.57 : 1.41
    const across = x * co - z * si,
      forward = x * si + z * co
    const deep = forward * cp + y * sp,
      up = y * cp - forward * sp
    if (deep < -r || Math.abs(across) > deep * tx + r * rx || Math.abs(up) > deep * ty + r * ry) continue
    trooper(e, s)
  }
  for (let g of s.grenades) {
    barrel(g.x, g.y, g.z, 0.08, 0.18, 0x56603a, 6)
    bright(g.x, g.y + 0.094, g.z, 0.052, 0.022, 0.052, 0xfb6448)
  }
}

function receiver(kind, lift, r, display, mod, quiet) {
  const d = kind === 'dmr',
    short = kind === 'smg',
    shell = kind === 'shell'
  const body = d ? 0xb3ac93 : short ? 0xcad0c4 : shell ? 0x834325 : 0x505b62
  const accent = short ? 0x35cdb9 : d ? cream : orange
  const plateColor = 0x3a4145
  if (quiet || mod === 1) {
    const end = short ? 0.55 : shell ? 0.823 : 0.733
    pipe(0, -0.119, end, 0.048, 0.196, dark, 14, 16)
    for (let i = 0; i < 4; i++) pipe(0, -0.119, end - 0.038 + i * 0.03, 0.049, 0.009, black, 12)
  }
  if (mod === 2) {
    box(0, -0.212, 0.212, 0.064, 0.12, 0.079, black, 16)
    for (let j = 0; j < 6; j++) box(0, -0.202 - j * 0.012, 0.212, 0.072, 0.006, 0.084, gun, 16)
  }
  // Upper and lower receiver, reciprocating bolt, stock and release latches
  box(0, -0.126, -0.044, 0.087, 0.096, 0.319, body, 12)
  pipe(0, -0.115, -0.027, 0.048, 0.315, gun, 10, 12)
  box(0, -0.161, -0.139, 0.078, 0.078, 0.193, dark, 11)
  box(0, -0.162, -0.093, 0.082, 0.074, 0.028, body)
  box(0, -0.116, -0.149, 0.125, 0.028, 0.039, dark)
  box(0, -0.106, -0.158, 0.132, 0.011, 0.026, grey)
  for (let i = 0; i < 6; i++) box(0, -0.139, -0.157 - i * 0.012, 0.083, 0.004, 0.005, i % 2 ? dark : gun)
  for (let a of [-1, 1]) {
    box(a * 0.043, -0.121, -0.029, 0.008, 0.038, 0.103, black)
    box(a * 0.047, -0.121, -0.028 - r * 0.049, 0.005, 0.033, 0.086, grey, 12)
    box(a * 0.051, -0.117, -0.04 - r * 0.049, 0.013, 0.009, 0.018, dark)
    box(a * 0.045, -0.149, -0.089, 0.011, 0.013, 0.045, black)
    box(a * 0.051, -0.146, -0.097, 0.014, 0.007, 0.012, scarlet)
    for (let j = 0; j < 4; j++) box(a * 0.043, -0.159, -0.05 + j * 0.022, 0.009, 0.012, 0.01, grey)
  }
  group(0, -0.223 - lift * 0.27, 0.049, -lift * 0.3, -0.14, lift * 0.24, () => {
    if (mod === 3) box(0, short ? -0.188 : -0.091, 0, 0.089, 0.112, 0.143, black, 16)
    box(0, 0, 0, 0.062, 0.179, 0.106, dark, 11)
    if (short) {
      box(0, -0.105, 0.01, 0.057, 0.122, 0.085, black, 16)
      box(0, -0.168, 0.01, 0.064, 0.023, 0.097, accent, 11)
    }
    if (shell) {
      box(0, 0, 0, 0.087, 0.195, 0.146, gun, 16)
      for (let k = 0; k < 5; k++) box(0, -0.068 + k * 0.031, 0, 0.093, 0.01, 0.119, black)
    }
    for (let i = 0; i < 3; i++) box(0, 0, (i - 1) * 0.025, 0.066, 0.163, 0.008, gun)
    box(0, -0.051, 0, 0.069, 0.026, 0.108, accent, 11)
    box(0, -0.087, 0, 0.072, 0.018, 0.112, black)
  })

  if (short || shell) {
    const l = short ? 0.196 : 0.433
    const muzzle = short ? 0.437 : 0.688
    const end = 0.111 + l
    pipe(0, -0.119, muzzle - 0.092, shell ? 0.049 : 0.038, 0.265, black, 12, 16)
    pipe(0, -0.119, muzzle, shell ? 0.056 : 0.046, short ? 0.079 : 0.141, gun, 14, 16)
    pipe(0, -0.119, muzzle + (short ? 0.041 : 0.074), 0.034, 0.012, black, 12)
    for (let i = 0; i < 4; i++)
      pipe(0, -0.119, muzzle + (short ? 0.018 : 0.049) - i * 0.013, shell ? 0.057 : 0.047, 0.008, black, 12)
    pipe(0, -0.116, 0.111 + l / 2, shell ? 0.068 : 0.06, l, body, 10, 12)
    box(0, -0.07, (end - 0.174) / 2, 0.058, 0.018, end + 0.174, black)
    for (let i = -0.174; i < end; i += 0.016) box(0, -0.059, i, 0.065, 0.008, 0.01, gun)
    if (shell) {
      pipe(0, -0.191, 0.369, 0.032, 0.522, gun, 10, 16)
      pipe(0, -0.191, 0.348, 0.054, 0.269, black, 10, 11)
      for (let i = 0; i < 10; i++) pipe(0, -0.191, 0.204 + 0.029 * i, 0.055, 0.012, 0x353942, 10)
      for (let side of [-1, 1]) {
        box(side * 0.065, -0.107, 0.318, 0.014, 0.056, 0.411, 0x9c3e15, 11)
        for (let k = 0; k < 9; k++) box(side * 0.073, -0.103, 0.156 + k * 0.04, 0.01, 0.012, 0.024, black)
      }
      for (let i = 0; i < 4; i++) {
        barrel(-0.061, -0.121, -0.135 + 0.04 * i, 0.018, 0.09, 0xc9351c, 7)
        barrel(-0.061, -0.071, -0.135 + 0.04 * i, 0.018, 0.017, 0xffbb56, 7)
      }
    } else {
      box(0, -0.185, 0.244, 0.049, 0.11, 0.083, black, 11)
      box(0, -0.249, 0.243, 0.053, 0.018, 0.093, accent)
      for (let a of [-1, 1]) {
        box(a * 0.051, -0.115, 0.205, 0.021, 0.066, 0.185, body, 16)
        for (let i = 0; i < 6; i++) box(a * 0.063, -0.116, 0.142 + 0.026 * i, 0.009, 0.032, 0.012, black)
      }
    }
    pipe(0, -0.116, end, 0.066, 0.017, accent, 10)
    // Distinct open reflex sight with chamfered hood.
    box(0, -0.055, 0, 0.127, 0.025, 0.104, black, 12)
    box(0, -0.042, 0, 0.108, 0.01, 0.061, body, 12)
    for (let i of [-1, 1]) {
      box(0.054 * i, -0.01, 0.024, 0.012, 0.08, 0.036, gun, 16)
      group(i * 0.044, 0.04, 0.024, 0, 0, i * 0.69, () => box(0, 0, 0, 0.012, 0.034, 0.036, gun, 16))
      bright(0.026 * i, -0.048, -0.053, 0.015, 0.003, 0.004, accent)
    }
    box(0, 0.052, 0.024, 0.076, 0.011, 0.036, gun, 16)
    box(0, -0.081, 0.128, 0.095, 0.007, 0.027, accent)
    bright(0, -0.034, end - 0.02, 0.007, 0.019, 0.009, accent)
  } else {
    // Barrel and handguard
    pipe(0, -0.119, 0.367, 0.023, d ? 0.65 : 0.47, black, 12)
    pipe(0, -0.119, d ? 0.704 : 0.594, 0.034, d ? 0.23 : 0.107, gun, 12, 12)
    for (let i = 0; i < 4; i++) pipe(0, -0.119, (d ? 0.77 : 0.618) - 0.015 * i, 0.035, 0.006, black, 12)
    pipe(0, -0.119, 0.298, 0.057, 0.37, body, 8, 12)
    box(0, -0.175, 0.304, 0.047, 0.018, 0.346, black)
    for (let a of [-1, 1]) {
      box(a * 0.053, -0.125, 0.295, 0.013, 0.042, 0.338, body, 11)
      for (let i = 0; i < 10; i++) box(a * 0.06, -0.124, 0.146 + i * 0.033, 0.002, 0.016, 0.022, black)
      for (let i = 0; i < 7; i++) box(a * 0.041, -0.078, 0.14 + i * 0.045, 0.009, 0.019, 0.026, dark)
    }
    for (let z of [0.119, 0.127, 0.448]) pipe(0, -0.119, z, 0.059, 0.006, d ? grey : orange, 8)
    box(0, -0.073, 0.126, 0.055, 0.016, 0.624, dark)
    for (let i = 0; i < 42; i++) box(0, -0.065, -0.183 + 0.015 * i, 0.06, 0.008, 0.01, i % 7 ? gun : grey)
    if (!d) {
      box(0.066, -0.089, 0.32, 0.053, 0.059, 0.115, 0x746e58, 11)
      pipe(0.066, -0.088, 0.392, 0.022, 0.065, black)
      bright(0.066, -0.088, 0.257, 0.021, 0.008, 0.006, 0xef5a2d)
      box(0, -0.05, 0.45, 0.024, 0.042, 0.02, black)
      box(0, -0.024, 0.451, 0.007, 0.025, 0.009, gun)
      bright(0, -0.012, 0.451, 0.005, 0.005, 0.012, 0xff7849)
    }

    optic(0.012, d)
  }
  if (!display) return
  // Stock, trigger guard and sling loops normally obscured by the player's shoulder.
  group(0, -0.233, -0.125, 0, 0.28, 0, () => {
    box(0, 0, 0, 0.061, 0.161, 0.073, plateColor, 16)
    box(0, -0.08, 0, 0.068, 0.014, 0.083, black)
    for (let i = 0; i < 5; i++) box(0, -0.055 + i * 0.022, 0.031, 0.063, 0.012, 0.019, black)
  })
  box(0, -0.217, -0.048, 0.026, 0.012, 0.11, black)
  box(0, -0.192, -0.002, 0.026, 0.053, 0.009, black)
  strut([0, -0.161, -0.047], [0, -0.205, -0.06], 0.01, gun)
  for (let i of [-1, 1]) {
    box(i * 0.043, -0.128, -0.202, 0.016, 0.117, 0.032, body)
    for (let k = 0; k < 3; k++)
      group(i * 0.052, -0.15, -0.113 + k * 0.062, 0, 0, PI / 2, () => barrel(0, 0, 0, 0.009, 0.01, grey, 7))
  }
  if (short) {
    for (let j of [-1, 1]) {
      strut([j * 0.034, -0.114, -0.188], [j * 0.034, -0.145, -0.428], 0.024, gun, 0.034, 16)
      strut([j * 0.034, -0.147, -0.225], [j * 0.034, -0.229, -0.425], 0.019, gun, 0.027)
    }
    box(0, -0.182, -0.433, 0.086, 0.167, 0.038, black, 16)
    box(0, -0.208, -0.436, 0.091, 0.035, 0.043, accent)
  } else {
    pipe(0, -0.125, -0.36, 0.035, 0.298, gun, 12)
    pipe(0, -0.125, -0.262, 0.042, 0.022, black, 12)
    box(0, -0.132, -0.427, 0.078, 0.076, 0.196, body, 16)
    box(0, -0.087, -0.444, 0.084, 0.017, 0.145, plateColor, 11)
    for (let i of [-1, 1]) {
      strut([i * 0.027, -0.157, -0.302], [i * 0.027, -0.242, -0.502], 0.025, body, 0.039, 16)
      box(i * 0.039, -0.15, -0.435, 0.01, 0.02, 0.12, black)
    }
    box(0, -0.181, -0.518, 0.082, 0.193, 0.05, body, 16)
    box(0, -0.185, -0.551, 0.086, 0.191, 0.023, black, 11)
    box(0, -0.225, -0.518, 0.088, 0.024, 0.042, accent)
  }
  for (let i of [-1, 1]) {
    box(i * 0.041, -0.151, 0.04, 0.01, 0.052, 0.117, body, 12)
    box(i * 0.05, -0.137, 0.04, 0.009, 0.01, 0.072, accent)
  }
}
export function inspectWeapon(kind, yaw, pitch, mod) {
  group(0, 0, 2.4, yaw, 0, pitch, () => {
    group(
      0,
      kind === 'smg' ? 0.177 : 0.146,
      kind === 'shell' ? -0.091 : kind === 'smg' ? -0.016 : -0.051,
      0,
      0,
      0,
      () => {
        receiver(kind, 0, 0, true, mod)
      },
    )
  })
}
