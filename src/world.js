import {
  group,
  pt,
  box,
  barrel,
  strut,
  panel,
  pipe,
  plane,
  face,
  white,
  PI,
  sin,
  cos,
  seed,
  disc,
} from './geometry'
import { stranded } from './retrieval'
import { flight } from './cinema'
import { hull } from './chase'
import { extra, POINT, PIER, ICE, FERRY } from './operation'
import { district, movingParts } from './landmarks'
import { stripe, railZ } from './training'

export const maps = [
  {
    len: 54,
    w: 28,
    start: [0, 3],
    nodes: [
      [-7, 24],
      [7, 49],
    ],
    intel: [10.8, 17.8],
    supplies: [
      [6, 12],
      [-8, 34],
      [10, 44],
    ],
    patrols: [
      [
        [1, 17, 0],
        [-8, 14, 1],
        [8, 21, 0],
        [-4, 26, 0],
        [0, 31, 2],
      ],
      [
        [6, 34, 1],
        [-10, 41, 0],
        [4, 44, 0],
        [10, 51, 2],
        [-4, 49, 0],
      ],
    ],
  },
  {
    len: 48,
    w: 26,
    start: [0, 3],
    nodes: [
      [8, 18],
      [-8, 42],
      [0, 47.5],
    ],
    intel: [-10, 24],
    supplies: [
      [-4, 9],
      [7, 30],
      [-4, 39],
    ],
    patrols: [
      [
        [3, 11, 1],
        [-6, 15, 0],
        [6, 21, 0],
        [-2, 24, 2],
        [9, 26, 0],
      ],
      [
        [2, 29, 0],
        [-7, 33, 1],
        [7, 37, 2],
        [-2, 40, 0],
        [3, 44, 0],
        [-10, 45, 1],
      ],
    ],
  },
  {
    len: 38,
    w: 32,
    start: [0, 3],
    nodes: [
      [0, 21],
      [0, 21],
    ],
    intel: [-12, 30],
    supplies: [
      [-9, 12],
      [9, 23],
      [1, 31],
    ],
    patrols: [
      [
        [5, 13, 0],
        [-9, 18, 1],
        [4, 26, 0],
        [11, 30, 0],
        [-5, 34, 2],
      ],
    ],
  },
]
const steel = 0x637585,
  dark = 0x38424a,
  light = 0xc5c9c9,
  black = 0x1a242b,
  amber = 0xff9a26,
  red = 0x91452d
function lightBox(x, y, z, w, h, l, c) {
  box(x, y, z, w, h, l, c, 15, 1, 1, 15, 15, 0)
}
function rail(x, z, len, angle) {
  group(x, 0, z, angle, 0, 0, () => {
    for (let j = -len / 2; j <= len / 2; j += 2) {
      box(j, 0.58, 0, 0.084, 1.16, 0.084, amber)
      box(j, 0.12, 0, 0.17, 0.24, 0.16, dark)
    }
    for (let h of [0.13, 0.61, 1.13]) box(0, h, 0, len, 0.063, 0.055, h < 0.2 ? dark : amber)
  })
}
function tower(x, z, h, scale = 1) {
  group(x, 0, z, 0, 0, 0, () => {
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        box(a * scale, h / 2, b * scale, 0.15, h, 0.15, light)
        for (let k = 1; k < h; k += 3) {
          strut([a * scale, k, b * scale], [-a * scale, k + 3, b * scale], 0.09, k % 2 ? red : light)
          if (a === 1) strut([b * scale, k, a * scale], [b * scale, k + 3, -a * scale], 0.09, dark)
        }
      }
    for (let k = 1; k < h; k += 6) box(0, k, 0, scale * 2.45, 0.13, scale * 2.45, dark)
    box(0, h + 1, 0, 0.09, 4, 0.09, light)
    lightBox(0, h + 3, 0, 0.22, 0.3, 0.22, 0xff4720)
  })
}
function crane(x, z, heading) {
  group(x, 0, z, heading, 0, 0, () => {
    barrel(0, 5, 0, 1.02, 12, 0xc8751f, 10, 0.88)
    box(0, 11, 0, 3, 2.2, 4, amber, 19)
    box(0, 11.3, 0, 3.1, 0.92, 4.1, 0x2d4b59)
    box(0, 12.2, -1, 4, 0.4, 7, dark)
    for (let x of [-0.76, 0.76]) {
      strut([x, 12, 0], [x, 17, 12], 0.16, amber)
      strut([x, 13.6, 0], [x, 18.6, 12], 0.16, amber)
      strut([x, 12, -4], [x, 17, 1], 0.18, amber)
      strut([x, 17, 1], [x, 18.6, 12], 0.04, dark)
      for (let i = 0; i < 12; i++)
        strut(
          [x, 12 + (5 * i) / 12 + 1.6 * (i % 2), i],
          [x, 12 + (5 * (i + 1)) / 12 + 1.6 * ((i + 1) % 2), i + 1],
          0.13,
          amber,
        )
    }
    box(0, 17.5, 12, 2, 0.35, 0.4, dark)
    box(0, 12, 12, 0.05, 11, 0.05, black)
    box(0, 6.8, 12, 0.48, 0.72, 0.3, white, 10)
    box(0, 6.2, 12, 0.085, 0.65, 0.12, dark)
  })
}
function cabin(x, z, w, l, angle) {
  group(x, 0, z, angle, 0, 0, () => {
    box(0, 2.75, 0, w, 5.5, l, white, 3, Math.round(w / 3), 2, 3, 19, 1.18)
    box(0, 5.6, 0, w + 0.5, 0.24, l + 0.6, steel)
    box(0, 4.3, 0, w + 0.09, 1, l + 0.1, 0x274250)
    for (let i = -w / 2; i <= w / 2; i += 1.25) box(i, 4.3, -l / 2 - 0.09, 0.11, 1.08, 0.15, light)
    panel(-w * 0.2, 1.42, -l / 2 - 0.011, 2.05, 2.84, white, 4)
    panel(w * 0.24, 1.75, -l / 2 - 0.02, 1.86, 1.86, white, 9, 1, 1, -0.91)
    group(0, 5.7, 0, 0, 0, 0, () => rail(0, -l / 2, w, 0))
    barrel(0, 6.44, 0, 0.75, 1.6, light, 10, 0.75, 1, 12)
    barrel(0, 7.4, 0, 0.94, 0.4, dark, 10)
    for (let a of [-1, 1]) {
      box(a * w * 0.39, 6.85, 0, 0.07, 3, 0.07, steel)
      lightBox(a * w * 0.39, 8.4, 0, 0.1, 0.25, 0.1, 0xff6c49)
    }
  })
}
function mast(x, z, y) {
  box(x, y + 1, z, 0.12, 2, 0.12, steel)
  box(x, y + 2, z, 0.8, 0.31, 0.22, black)
  lightBox(x, y + 2, z - 0.12, 0.73, 0.2, 0.035, 0xffedd0)
}
export function buildWorld(s, g) {
  const { len: L, w: W } = s.map,
    A = W / 2,
    room = s.level === 1,
    rnd = seed(9456 + s.level)
  s.blocks = []
  s.lamps = []
  s.cans = []
  s.breakables = []
  g.fillStyle = room ? '#5f8090' : '#abb8bd'
  g.fillRect(-32, 0, 64, 64)
  function shade(x, z, w, d, h) {
    s.blocks.push({ x, z, w, d, h })
    g.save()
    g.shadowColor = 'rgba(1,13,22,.92)'
    g.shadowBlur = 10
    g.fillStyle = 'rgba(9,25,35,.77)'
    g.fillRect(x - w / 2 - 0.14, z - d / 2 - 0.14, w + 0.28, d + 0.28)
    g.restore()
    if (!room) {
      g.fillStyle = 'rgba(17,36,51,.52)'
      g.beginPath()
      g.moveTo(x - w / 2, z - d / 2)
      g.lineTo(x - w / 2 + h, z - d / 2 - h * 0.62)
      g.lineTo(x + w / 2 + h, z - d / 2 - h * 0.62)
      g.lineTo(x + w / 2 + h, z + d / 2 - h * 0.62)
      g.lineTo(x + w / 2, z + d / 2)
      g.lineTo(x - w / 2, z + d / 2)
      g.fill()
    }
  }
  function glow(x, z, y, color, r = 3) {
    s.lamps.push({ x, y, z, color })
    let grad = g.createRadialGradient(x, z, 0, x, z, r)
    grad.addColorStop(0, color + 'e0')
    grad.addColorStop(1, color + '00')
    g.fillStyle = grad
    g.fillRect(x - r, z - r, r * 2, r * 2)
  }
  function container(x, z, turn = 0, type = 0, stack = 1) {
    shade(x, z, turn ? 7 : 2.85, turn ? 2.85 : 7, 2.84 * stack)
    group(x, 0, z, (turn * PI) / 2, 0, 0, () => {
      for (let i = 0; i < stack; i++) {
        let y = i * 2.84 + 1.42,
          t = (type + i) % 2
        box(0, y, 0, 2.85, 2.84, 7, white, t ? 1 : 2, 1, 1, t, 19, 1.36)
        for (let a of [-1, 1])
          for (let b of [-1, 1]) {
            box(a * 1.38, y, b * 3.47, 0.115, 2.86, 0.12, t ? steel : red)
            box(0, y + a * 1.35, b * 3.5, 2.86, 0.13, 0.07, t ? steel : red)
          }
      }
    })
  }
  function crate(x, z, w = 1.55, d = 1.45, h = 1.22) {
    shade(x, z, w, d, h)
    box(x, h / 2, z, w, h, d, white, 5, Math.max(1, Math.round(w / 1.6)), 1, 5, 18, 1.27)
    for (let a of [-1, 1]) box(x, h - 0.07, z + (a * d) / 2, w + 0.03, 0.09, 0.06, steel)
  }
  function drum(x, z) {
    let obj = { x, z, dead: false, hp: 24 }
    s.cans.push(obj)
  }
  function tank(x, z, r = 1.8, h = 4.5) {
    shade(x, z, r * 1.78, r * 1.78, h)
    barrel(x, h / 2, z, r, h, 0xb3bfc1, 14, r, 1, 19)
    for (let y of [0.2, 1.08, h * 0.7, h - 0.23]) barrel(x, y, z, r + 0.055, 0.14, dark, 14)
    barrel(x, h * 0.58, z, r + 0.02, 0.46, red, 14)
    barrel(x, h + 0.19, z, r, 0.38, light, 14, r * 0.4)
    barrel(x, h + 0.4, z, 0.42, 0.14, dark, 10)
    for (let i of [-1, 1]) pipe(x + i * r * 0.55, h + 0.12, z, 0.12, 3, red)
    panel(x, 2, z - r - 0.06, 1.16, 1.16, white, 9)
  }
  function building(x, z, w, d, ang = 0) {
    shade(x, z, ang ? d : w, ang ? w : d, 5.65)
    cabin(x, z, w, d, ang)
  }
  const expanded = !!extra[s.level]
  const outdoor = !room && !expanded
  s.stations =
    s.map.nodes
      ?.map((node, i) => ({ node, i }))
      .filter(({ i }) =>
        s.level === 2
          ? i === 0
          : s.level === POINT
            ? i === 2
            : s.level === FERRY
              ? i !== 1
              : expanded || i < 2,
      ) || []
  // edge stripes and drainage channels
  for (let a of [-1, 1]) {
    plane(a * (A - 1), 0.006, L / 2, 0.14, L, 0xe9aa54)
    plane(a * 2.1, 0.007, L / 2, 0.075, L, 0xd8dbca)
    for (let i = 2; i < L; i += 4) plane(a * 2.28, 0.009, i, 0.08, 1, 0xe6b45f)
  }
  for (let i = 2; i < L; i += 6) {
    plane(0, 0.005, i, W, 0.16, 0x39454d)
    plane(0, 0.009, i + 0.12, W, 0.05, 0x859095)
  }
  if (!room) {
    // The deck has a physical edge visible through the railing and during insertion.
    box(0, -0.68, L / 2, W + 0.025, 1.32, L + 0.025, 0x8695a1, 19, 8, 1, 19, 19)
    for (let a of [-1, 1]) {
      rail(a * A, L / 2, L, PI / 2)
      rail(0, a < 0 ? 0 : L, W, 0)
      for (let z = 3; z < L; z += 11) {
        mast(a * (A - 0.18), z, 1.4)
        glow(a * (A - 0.18), z - 0.18, 3.4, '#ffd198', 4)
      }
      if (!outdoor) continue
      crane(a * (A + 3), a === 1 ? L * 0.56 : L * 0.9, a === 1 ? -0.74 : -2.34)
      tower(a * (A + 7), a === 1 ? L - 2 : 8, 17, 1.1)
      for (let i = -1; i < 2; i++) {
        let z = 12 + (i + 1) * 14,
          x = a * (A + 15)
        box(x, -4, z, 9, 5, 11, dark, 8, 3, 2)
        for (let b of [-1, 1]) {
          const X = x + b * 2,
            h = 4 + rnd() * 5
          barrel(X, 0.3, z, 1.7, h, 0x99a7b3, 14, 1.7, 1, 19)
          for (let elevation of [0.1, h * 0.5 - 0.32, h * 0.5 + 0.21])
            barrel(X, elevation, z, 1.739, 0.15, dark, 14)
          barrel(X, h * 0.31, z, 1.718, 0.38, b === 1 ? amber : red, 14)
          barrel(X, h * 0.5 + 0.5, z, 1.71, 0.4, steel, 14, 0.44)
          for (let v of [-1, 1]) barrel(X - a * 1.74, 0.31, z + v * 0.24, 0.045, h, steel, 5)
          for (let y = 0; y < h * 0.5; y += 0.39) pipe(X - a * 1.74, y, z, 0.029, 0.59, light, 4)
        }
        for (let j = 0; j < 4; j++) pipe(x - a * 5 + 0.55 * j, -1, z, 0.22, 15, j % 2 ? dark : red)
      }
    }
    for (let i = 0; i < 60; i++) {
      let x = rnd() * (W - 2) - A + 1,
        z = 1 + rnd() * (L - 2)
      plane(x, 0.004, z, 0.04 + rnd() * 0.21, 0.05 + rnd() * 0.36, i % 3 === 0 ? 0x986944 : 0x45545a)
    }
  }
  if (s.training || s.range) {
    // A clear lane leads from the yellow stripe to the practice radio.
    for (const side of [-1, 1]) {
      rail(side * 3, 13, 26, PI / 2)
      container(side * 5.6, 5, 0, side > 0 ? 1 : 0)
      crate(side * 4.6, 11, 2.3, 2.5)
      tank(side * 6, 15, 1.5, 4.5)
      container(side * 5.4, 22, 0, side > 0 ? 0 : 1, 2)
      for (const z of [3, railZ, 13, 18, 23]) {
        const x = side * 2.91
        box(x, 0.76, z, 0.18, 1.53, 0.26, dark, 16)
        lightBox(x, 1.45, z, 0.22, 0.12, 0.28, 0x96f2eb)
        glow(x, z, 1.45, '#6fffea', 1.6)
      }
      for (let z = 9; z < 21; z += 1.5) {
        plane(side * 0.88, 0.021, z, 0.11, 0.78, 0x163333)
      }
    }
    plane(0, 0.026, stripe, 5.85, 0.36, 0xffcc18)
    plane(0, 0.027, stripe - 0.33, 5.85, 0.09, 0xffcc18)
    for (const q of (s.training || s.range).plates) {
      box(q.x, 0.03, q.z, 1.98, 0.058, 0.47, black, 16)
      for (const side of [-1, 1]) box(q.x + 0.92 * side, 0.08, q.z, 0.09, 0.17, 0.45, steel, 10)
    }
    building(0, 24.5, 7.4, 2.95, 0)
    panel(0, 3.9, 22.89, 1.6, 1.6, white, 9)
    for (const side of [-1, 1]) box(side * 2.49, 1.18, 23, 1.75, 2.36, 0.18, white, 18)
  } else if (expanded) {
    district(s, { crate, tank, drum, container, building, tower, crane, shade, glow, rnd })
    if (s.level === POINT)
      for (let i = s.phase; i < 2; i++) {
        const [x, z] = s.map.nodes[i]
        s.blocks.push({ x, z, w: 1.55, d: 1.03, h: 2.47, jammer: i })
      }
    if (s.sled) s.blocks.push(s.sled)
  } else if (s.level === 0) {
    container(-6.2, 7, 0, 0, 2)
    container(9, 6, 1, 1, 1)
    crate(3.8, 9.6, 3.15)
    crate(-2.1, 12)
    container(7.1, 16, 0, 1, 2)
    container(-9.7, 18.8, 1, 1)
    crate(1.1, 21, 3.1, 1.4, 1.12)
    crate(-4.2, 17.5)
    drum(3.5, 21)
    drum(-6.2, 14.3)
    building(10.5, 27.5, 8, 5, PI / 2)
    tank(-11, 27)
    crate(-2, 28, 3.1)
    container(-5.1, 34, 0, 0)
    container(7.9, 31.8, 1, 0)
    crate(2.6, 37.4, 3.1)
    drum(4.9, 37)
    drum(-9, 39)
    building(-8.4, 46, 8, 5)
    tower(-9.6, 46, 15, 0.85)
    crate(-1.5, 43)
    container(10.9, 40, 0, 1)
    crate(2.6, 49, 1.5, 3.2)
    crate(-9, 51, 3.2)
    // Lifeboat and twin davits, just beyond the stern
    for (let x of [3.9, 9.8]) {
      strut([x, 0, 53.7], [x, 7, 55.8], 0.38, amber)
      box(x, 7, 55.8, 0.4, 0.5, 4, amber)
      pipe(x, 6.85, 56.8, 0.23, 0.52, steel, 10, 16)
      box(x, 4.4, 54.99, 0.397, 0.48, 0.415, white, 10)
      lightBox(x, 7.31, 57.56, 0.23, 0.15, 0.15, 0xff5a21)
    }
  } else if (room) {
    box(0, 6.7, L / 2, W, 0.4, L, 0xc0c8d0, 8, 7, 1, 8, 8)
    for (let a of [-1, 1]) {
      box(a * (A + 0.2), 3.26, L / 2, 0.5, 6.55, L, white, 3, 1, 2, 3, 3)
      box(0, 3.26, a < 0 ? -0.2 : L + 0.2, W, 6.55, 0.5, white, 3, 8, 2)
      for (let i = 0; i < 4; i++) pipe(a * (5 + i * 1.02), 5.88, L / 2, 0.36, L, i % 2 ? red : steel, 8, 12)
      for (let z = 3; z < L; z += 6) {
        box(a * (A - 0.11), 3.22, z, 0.4, 6.44, 0.37, steel)
        box(a * (A - 0.11), 3.22, z, 0.43, 0.43, 0.41, amber)
        box(a * 3, 5.79, z, 0.48, 0.24, 3, dark)
        lightBox(a * 3, 5.65, z, 0.32, 0.05, 2.9, 0xb4f6ff)
        glow(a * 3, z, 5.55, '#c6f9ff', 5)
        box(0, 6.16, z, W, 0.43, 0.22, dark)
        box(a * 12.6, 2.4, z - 0.32, 0.28, 0.52, 0.16, red)
        lightBox(a * 12.55, 2.5, z - 0.43, 0.17, 0.21, 0.12, 0xff5627)
        glow(a * 12.5, z - 0.5, 2.5, '#ff662a', 4)
      }
    }
    // The inspection glass and shutter sit in front of the pressure door.
    panel(0, 1.7, L - 0.1, 2.8, 3.4, white, 4)
    box(0, 1.54, L - 0.15, 2.08, 2.98, 0.13, 0xa7b5b7, 16)
    for (let a of [-1, 1]) {
      box(1.09 * a, 1.53, 47.75, 0.15, 3.04, 0.21, 0x6b8088, 16)
      box(1.09 * a, 1.53, 47.635, 0.1, 2.98, 0.035, white, 10, 1, 6)
      for (let h of [0.28, 1.35, 2.62]) {
        barrel(0.95 * a, h, 47.69, 0.086, 0.29, steel, 10, 0.086, 1, 16)
        box(0.85 * a, h, 47.7, 0.27, 0.132, 0.12, steel, 16)
      }
    }
    pipe(0, 1.62, 47.74, 0.48, 0.068, black, 36)
    // Slot 13 is the lifeboat number outside and the glass here.
    disc(0, 1.62, 47.7, 0.426, 13, 1.14)
    for (let i = 0; i < 36; i++) {
      group(0, 1.62, 47.65, 0, 0, (i * PI) / 18, () => {
        box(0, 0.462, 0, 0.091, 0.128, 0.077, 0x69777e, 16)
        box(0, 0.409, -0.026, 0.077, 0.038, 0.088, black)
        box(0, 0.434, -0.045, 0.08, 0.012, 0.027, 0xdde6d6)
        box(0, 0.51, -0.018, 0.092, 0.022, 0.054, 0x465354)
        if (i % 3 === 0) {
          pipe(0, 0.473, -0.045, 0.021, 0.016, black, 8)
          pipe(0, 0.473, -0.058, 0.016, 0.016, light, 6, 16)
        }
      })
    }
    box(0, 2.35, 47.74, 0.61, 0.15, 0.1, black, 16)
    for (let a of [-1, 1]) box(a * 0.55, 1.72, 47.72, 0.08, 2.21, 0.08, dark, 16)
    shade(0, 47.8, 2.26, 0.59, 3.12)
    glow(0, 46.5, 3.52, '#ffd286', 3.8)
    panel(0, 4.56, L - 0.13, 2, 2, white, 9)
    for (let [x, z] of [
      [-8, 8],
      [7, 9],
      [-3, 17],
      [3, 20],
      [-7, 28],
      [8, 34],
      [0, 36],
    ]) {
      tank(x, z, 1.84, 4.8)
      for (let b of [-1, 1]) barrel(x + b * 1.33, 2.6, z - 0.95, 0.16, 5.2, red, 8)
    }
    crate(0.1, 13.6, 2.8)
    drum(2.35, 13.6)
    crate(-10, 19, 3)
    crate(9, 23, 3.1)
    crate(0, 27, 4.15, 1.3, 1.25)
    drum(-3, 27)
    crate(-7.6, 36, 3.2)
    crate(6, 42, 3.2)
    drum(9, 41)
    for (let x of [-11, 11])
      for (let z of [12, 30, 45]) {
        shade(x, z, 1.1, 3, 2.8)
        box(x, 1.4, z, 1.1, 2.8, 3, white, 8)
      }
  } else {
    container(-8.3, 6, 1, 0)
    container(9, 7, 1, 1)
    crate(-2.6, 10, 3.13)
    crate(7.3, 16.3, 3.1)
    drum(9.7, 16.4)
    tank(-13, 14)
    crate(-6.7, 20, 1.7, 3.2)
    crate(2.9, 24, 3.12)
    crate(-4.8, 27, 3.12)
    drum(-7.1, 27.1)
    crate(11.6, 27.1, 1.55, 3.2)
    building(11.1, 34.7, 7, 4)
    tower(12, 34, 12, 0.74)
    container(-9.1, 34, 1, 1)
    crate(0, 35.6, 3.1)
    for (let i = 0; i < 48; i++)
      group(0, 0.012, 20, (i * PI) / 24, 0, 0, () => plane(0, 0, 9, 0.99, 0.17, 0xf8dfb8))
    plane(0, 0.012, 20, 3.5, 0.55, 0xeed9b3)
    for (let a of [-1, 1]) plane(a * 2, 0.013, 20, 0.61, 5.6, 0xeed9b3)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        let x = a * 6.4,
          z = 20 + b * 6.4
        barrel(x, 0.1, z, 0.25, 0.2, black, 8)
        lightBox(x, 0.22, z, 0.24, 0.11, 0.24, 0x69fdff)
        glow(x, z, 0.29, '#8affe9', 2)
      }
  }
  if (!s.arcade) {
    for (let {
      node: [x, z],
    } of s.stations) {
      shade(x, z, 1.25, 0.74, 1.36)
      box(x, 0.59, z, 1.25, 1.18, 0.74, white, 8, 1, 1, 16, 16)
      box(x, 1.28, z, 1.19, 0.23, 0.74, amber, 10)
      box(x, 1.65, z, 0.84, 0.58, 0.16, black)
      for (let i = 0; i < 2; i++) {
        box(x + 0.5, 2.1, z, 0.035, 1.8 + i, 0.035, steel)
      }
      glow(x, z - 0.4, 1.7, '#ffac44', 2.5)
    }
  }
  for (let [x, z] of s.map.supplies) {
    shade(x, z, 1.13, 0.7, 0.57)
    box(x, 0.28, z, 1.13, 0.56, 0.7, white, 5)
    box(x, 0.59, z, 1.15, 0.085, 0.71, 0x1a7f77)
    lightBox(x, 0.61, z - 0.365, 0.44, 0.044, 0.018, 0x63ffec)
    lightBox(x, 0.3, z - 0.365, 0.42, 0.08, 0.02, 0x80f6e5)
    lightBox(x, 0.3, z - 0.375, 0.084, 0.36, 0.02, 0x80f6e5)
  }
}
function rangeEquipment(s) {
  const t = s.training || s.range
  if (t.gate < 1) {
    let h = 0.89 - t.gate * 1.1
    box(0, h, railZ, 5.8, 0.22, 0.17, white, 10, 4)
    box(0, h - 0.27, railZ, 5.8, 0.09, 0.15, steel, 16)
    for (const side of [-1, 1]) box(side * 2.42, h - 0.48, railZ, 0.12, 0.91, 0.14, dark, 16)
  }
  for (const q of t.plates)
    if (q.height > 0) {
      const up = s.opt.motion ? q.height : 1
      group(q.x, 0.04, q.z, 0, -(1 - up) * PI * 0.5, 0, () => {
        box(0, 0.5, 0, 0.15, 1.06, 0.08, steel, 16)
        box(0, 0.58, 0, 0.54, 0.13, 0.11, amber, 10)
        disc(0, q.y - 0.04, -0.07, 0.85, 13, 1.09)
      })
    }
  if (t.step === 5)
    for (let z = 9; z < 21; z += 1.5)
      for (let side of [-1, 1]) {
        let lit = !s.opt.motion || (z + 12 - s.time * 4) % 4 < 2.4
        lightBox(side * 0.88, 0.033, z, 0.08, 0.02, 0.68, lit ? 0xffcf54 : 0xf2932a)
      }
}
// Chevron paint follows the same collision-checked path the HUD recommends.
// Draw it in world space so crates hide the route beyond them.
function trail(s) {
  let q = s.guide
  if (!q?.route.length || s.prompt?.[0] === 'node') return
  const color = q.foe ? 0xff8960 : 0xffcf67
  let a = s.p,
    distance = 0
  for (const b of q.route) {
    const dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz)
    const angle = Math.atan2(dx, dz)
    for (let d = 0.74; d < len; d += 1.64) {
      if (distance + d > 17) return
      if (distance + d < 1.7) continue
      group(a.x + (dx * d) / len, 0.034, a.z + (dz * d) / len, angle, 0, 0, () => {
        for (const side of [-1, 1])
          group(side * 0.174, 0, 0, side * 0.53, 0, 0, () => {
            plane(0, 0, 0, 0.42, 0.093, color, 15, 1, 1, 0)
          })
      })
    }
    distance += len
    a = b
  }
}
export function drawWorld(s, rescue = false, ward = false, place) {
  if (s.level === POINT && s.phase === 2) stranded(s, ward)
  if (s.guide && !s.awaiting) trail(s)
  if (s.training || s.range) rangeEquipment(s)
  else if (s.level === 0) {
    const y = 2.66 - s.boat * 5.15
    hull(7, y, 56.8, s.time, true, -PI / 2, 0, true, place)
    for (const x of [3.9, 9.8]) {
      const h = 6.84 - y - 1.84
      box(x, 6.84 - h / 2, 56.8, 0.036, h, 0.036, black)
      barrel(x, y + 1.84, 56.8, 0.106, 0.28, dark, 8)
      for (const a of [-1, 1]) strut([x, y + 1.84, 56.8], [x, y + 0.76, 56.8 + a * 0.91], 0.039, black)
    }
  }
  if (!s.arcade) {
    for (let {
      node: [x, z],
      i: j,
    } of s.stations) {
      let col = s.phase > j ? 0x6bffdc : 0xffab39
      lightBox(x, 1.65, z, 0.72, 0.45, 0.17, col)
      for (let i = 0; i < 4; i++)
        lightBox(x - 0.2, 1.76 - 0.07 * i, z - 0.086, 0.2 + 0.2 * sin(s.time * 6 + i), 0.03, 0.005, 0x162933)
    }
    if (s.map.intel && !s.training && !s.logs.includes(s.level)) {
      let [x, z] = s.map.intel
      box(x, 0.38, z, 0.85, 0.76, 0.6, white, 5)
      group(x, 0.96 + sin(s.time * 3) * 0.05, z, s.time * 1.1, 0, 0, () => {
        box(0, 0, 0, 0.36, 0.28, 0.06, amber)
        lightBox(0, 0, 0, 0.32, 0.18, 0.07, 0xffea9c)
      })
    }
  }
  for (let { x, z, dead } of s.cans)
    if (!dead) {
      barrel(x, 0.535, z, 0.34, 1.07, 0xe94320, 12, 0.34, 1, 19, 1.25)
      for (let h of [0.08, 0.54, 1.025]) barrel(x, h, z, 0.36, 0.074, h === 0.54 ? 0xf2da94 : black, 12)
    }
  if (extra[s.level] || s.breakables.length) movingParts(s)
  if (s.level === 1) {
    const door = s.atDoor
    const lift = door?.lift || 0
    const n = door?.taps || 0
    for (let i = 0; i < 2; i++)
      lightBox(
        i * 0.28 - 0.14,
        2.35,
        47.68,
        0.22,
        0.075,
        0.04,
        n > i ? 0x6bffdc : s.phase === 2 ? 0xffb330 : 0xba3314,
      )
    group(0, 1.62 + lift * 1.062, 47.548, 0, 0, 0, () => {
      box(0, 0, 0, 1.03, 0.99, 0.067, 0x536672, 16)
      for (let i of [-1, 1]) {
        box(0, 0.44 * i, -0.046, 1.02, 0.081, 0.033, white, 10, 3)
        box(i * 0.472, 0, -0.049, 0.024, 0.77, 0.04, 0x899796)
      }
      panel(0, 0, -0.036, 0.55, 0.55, white, 9, 1, 1, -0.87)
    })
    group(0, 0.696, 47.542, 0, 0, lift * PI * 1.69, () => {
      pipe(0, 0, 0.085, 0.098, 0.29, steel, 10, 16)
      for (let i = 0; i < 24; i++)
        group(0, 0, 0, 0, 0, (i * PI) / 12, () => {
          box(0, 0.278, 0, 0.082, 0.038, 0.043, 0xe95a28, 16)
          if (i % 6 === 0) box(0, 0.169, 0, 0.036, 0.205, 0.032, red, 16)
        })
    })
    return
  }
  if (rescue || s.level === PIER || s.level === ICE) return
  // Approaching rescue helicopter with independently articulated rotors.
  const t = s.time,
    ship = flight(s)
  group(ship.x, ship.y, ship.z, ship.yaw, ship.pitch, -ship.bank, () => {
    barrel(0, 0, 0, 1.12, 1.45, 0x425565, 10, 1.29, 2.2)
    barrel(0, 0.76, 0, 1.29, 0.84, 0x293e4d, 10, 0.76, 1.95)
    barrel(0, 1.14, 0, 0.84, 0.26, dark, 8)
    box(0, 1.55, 0, 0.16, 0.83, 0.16, black)
    strut([0, 0.1, -2], [0, 0.72, -6.3], 0.41, dark)
    strut([0, 0.52, -6.36], [0, 2, -6.82], 0.17, dark, 0.69)
    lightBox(0, 2.02, -6.82, 0.18, 0.13, 0.19, 0xff6434)
    for (let a of [-1, 1]) {
      pipe(a * 0.9, -1.15, 0, 0.07, 4, black, 6)
      strut([a * 0.9, -1.15, 0], [a * 0.66, -0.6, 0], 0.11, steel)
      box(a * 1.19, 0, 0, 0.17, 0.46, 1.68, amber)
    }
    group(0, 1.99, 0, t * 21, 0, 0, () => {
      box(0, 0, 0, 12, 0.04, 0.18, dark)
      box(0, 0, 0, 0.18, 0.04, 12, dark)
    })
    group(0.22, 0.89, -6.45, 0, t * 30, 0, () => box(0, 0, 0, 0.13, 1.77, 0.1, black))
    lightBox(0, -0.53, 2.12, 0.38, 0.28, 0.2, 0xffffdf)
  })
}
// The lower sea meets the horizon image beyond the rig. Only draw visible spans after the deck.
export function ocean(s) {
  const t = s.time
  const swell = (x, z) => -2.54 + 0.19 * cos(0.3 * x + z * 0.21 + t * 1.74) + 0.14 * sin(z * 0.51 - t * 2.16)
  const scroll = (0.035 * t) % 1
  for (let x = -132; x < 132; x += 12) {
    for (let z = -110; z < 172; z += 6) {
      if (x >= -12 && x < 12 && z > 1 && z < s.map.len - 7) continue
      face(
        pt(x, swell(x, z + 6), z + 6),
        pt(x + 12, swell(x + 12, z + 6), z + 6),
        pt(x + 12, swell(x + 12, z), z),
        pt(x, swell(x, z), z),
        s.level === 2 ? 0x829ebd : 0xcbecff,
        20,
        12 / 32,
        6 / 32,
        0,
        x / 32,
        scroll - (z + 6) / 32,
      )
    }
  }
}
