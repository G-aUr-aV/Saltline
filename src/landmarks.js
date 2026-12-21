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
  tau,
  clamp,
} from './geometry'
import { PIER, POINT, ICE, FERRY, pierLights, blackout } from './operation'
const hull = 0x344757,
  iron = 0x546570,
  ink = 0x1a2630,
  rust = 0x9c4e30,
  brass = 0xf2a033,
  ivory = 0xd3d7ca,
  ice = 0xaec1ca
const flare = (x, y, z, w, h, l, c) => box(x, y, z, w, h, l, c, 15, 1, 1, 15, 15, 0)

function viaduct(x, z, w, height, paint) {
  for (let v of [-1, 1]) {
    let X = x + v * (w / 2 - 1.15)
    for (let a of [-1, 1]) {
      strut([X + a * 1.65, -3, z + a * 1.9], [X, height, z + a * 0.88], 0.54, paint, 0.55, 19)
      box(X, height * 0.47, z + a * 1.38, 0.74, 0.72, 0.87, ink)
      for (let j = 0; j < 3; j++) box(X + a * 0.42, 3.58 + j * 0.4, z + a * 1.23, 0.83, 0.19, 0.86, ivory)
    }
    for (let i = 0; i < 4; i++)
      strut([X, (i * height) / 4, z - 1.45], [X, ((i + 1) * height) / 4, z + 1.45], 0.16, hull)
    box(X, height - 0.13, z, 1.5, 0.75, 3.96, iron, 16)
  }
  box(x, height + 0.7, z, w + 4, 1.35, 2.25, paint, 19, w / 4, 1, 19, 16, 1.4)
  box(x, height + 1.5, z, w + 4, 0.24, 2.5, iron)
  for (let i = -w / 2; i <= w / 2; i += 1.5) box(x + i, height + 2, z - 1, 0.08, 1.1, 0.08, iron)
  box(x, height + 2.53, z - 1, w + 2, 0.07, 0.07, brass)
  box(x - 1.4, height - 0.45, z, 3.7, 0.86, 2.02, hull, 16)
  for (let a of [-1, 1]) {
    box(x - 1.4 + a * 1.29, height - 2.1, z, 0.04, 3.68, 0.04, ink)
    flare(x - 1.4 + a * 1.86, height - 0.73, z - 0.96, 0.28, 0.22, 0.24, 0xffdf9b)
    flare(x + a * w * 0.48, height + 2.73, z - 1, 0.21, 0.22, 0.22, 0xff401b)
  }
  box(x - 1.4, height - 4, z, 3.4, 0.48, 1.22, brass, 10, 4)
}
function relief(x, z, r, h, snow, rnd) {
  group(x, -3, z, rnd() * 0.5, 0, 0, () => {
    const peaks = []
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      const span = r * (0.57 + 0.57 * rnd()),
        alt = h * (0.77 + 0.33 * rnd())
      peaks.push([
        pt(sin(a) * span, 0, cos(a) * span),
        pt(sin(a) * span * 0.81, alt * 0.65, cos(a) * span * 0.86),
        pt(sin(a) * span * 0.49, alt, cos(a) * span * 0.51),
      ])
    }
    const top = pt(0, h * 1.13, 0)
    peaks.forEach(([a, b, c], i) => {
      const [u, v, w] = peaks[(i + 1) % 8]
      const color = rnd() < 0.6 ? 0x444b52 : 0x3a4044
      face(b, a, u, v, color, 19, 2, 3, 1.3)
      face(c, b, v, w, snow && rnd() > 0.6 ? ice : color, 19, 2, 2, 1.55)
      face(c, w, top, null, snow ? white : iron, 11, 1, 1, 1.2)
    })
  })
}
function beacon(x, z, base) {
  group(x, base, z, 0, 0, 0, () => {
    barrel(0, 5.2, 0, 3.32, 10.4, ivory, 18, 2.07, 1, 19)
    for (let h of [3, 7]) barrel(0, h, 0, 3.46 - h * 0.12, 1.65, 0xcd4f2e, 18, 3.28 - h * 0.12)
    barrel(0, 10.53, 0, 3.03, 0.41, ink, 18)
    barrel(0, 11.9, 0, 1.78, 2.44, 0xffecb4, 16, 1.78, 1, 15, 0)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      box(sin(a) * 1.8, 11.9, cos(a) * 1.8, 0.13, 2.5, 0.13, ink)
      box(sin(a) * 2.86, 11.2, cos(a) * 2.86, 0.07, 1.04, 0.07, ink)
    }
    barrel(0, 13.8, 0, 2.34, 1.59, rust, 18, 0.21)
    barrel(0, 15.2, 0, 0.05, 2, iron, 6)
    flare(0, 16.2, 0, 0.29, 0.24, 0.29, 0xff5534)
  })
}
function dome(x, z, base) {
  group(x, base, z, 0, 0, 0, () => {
    barrel(0, 3.42, 0, 4.2, 6.84, hull, 16, 4.2, 1, 8)
    barrel(0, 6.95, 0, 4.76, 0.56, brass, 16)
    const point = (i, j) =>
      pt(
        5.72 * sin((i * PI) / 10) * cos((j * PI) / 16),
        9.36 + 5.72 * sin((j * PI) / 16),
        5.72 * cos((i * PI) / 10) * cos((j * PI) / 16),
      )
    for (let i = 0; i < 20; i++)
      for (let j = -2; j < 8; j++) {
        let a = point(i, j),
          b = point(i + 1, j),
          c = point(i + 1, j + 1),
          d = point(i, j + 1)
        face(a, b, c, d, (i + j) % 3 ? white : ice, 11)
        if (i % 2 === 0) strut(a, c, 0.029, iron)
        strut(a, b, 0.026, iron)
      }
  })
}
function aerial(x, z) {
  barrel(x, 3.62, z, 0.41, 7.24, iron, 12, 0.27)
  for (let i = 0; i < 8; i++) box(x, 0.32 + 0.59 * i, z - 0.49, 0.57, 0.04, 0.17, brass)
  for (let side of [-1, 1]) strut([x + side * 1.5, 0, z], [x, 4.3, z], 0.055, ink)
}
function trawler(x, z, code) {
  group(x, -1.3, z, -0.12, 0.01, 0.046, () => {
    barrel(0, 0, 0, 2.92, 3.6, rust, 12, 4.12, 4.1, 19)
    barrel(0, 2, 0, 4.12, 0.71, hull, 12, 4.12, 4.1, 16)
    box(0, 4.2, -4.2, 5.52, 4.02, 6.9, ivory, 8, 2, 1)
    box(0, 7, -4.22, 6, 2, 6.44, ivory)
    for (let a of [-1, 1])
      for (let j = 0; j < 6; j++) {
        box(a * 3.05, 7.12, -6.9 + j, 0.12, 1.13, 0.85, ink)
        flare(a * 3.12, 6.7, -6.9 + j, 0.04, 0.09, 0.82, 0xffd7a2)
      }
    box(0, 8.12, -4.22, 6.6, 0.28, 6.96, hull)
    aerial(0, -4)
    box(0, 10, -4, 0.26, 5, 0.29, iron)
    box(0, 11, -4, 4, 0.1, 0.1, hull)
    barrel(0, 5, -9, 1.57, 7.8, code, 12)
    barrel(0, 9, -9, 1.57, 0.88, ink, 12)
    for (let i = 0; i < 3; i++) box(0, 3.25, 1 + i * 4.3, 4.3, 1.67, 3.8, white, 1 + (i % 2))
  })
}
export function district(s, { crate, tank, drum, container, building, tower, crane, shade, glow, rnd }) {
  const id = s.level,
    L = s.map.len
  const fragile = (x, z, width = 2.12) => {
    const crate = { x, z, h: 1.46, d: 0.99, w: width, life: 83 }
    s.breakables.push(crate)
    s.blocks.push(crate)
  }
  if (id === PIER) {
    for (let z of [15, 35, 56]) viaduct(0, z, 36, 12.1, 0xa8542e)
    for (let side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = (20 + rnd() * 4) * side,
          z = 4 + i * 9.26
        box(x, -0.7, z, 9, 1.29, 9.35, hull, 19, 3, 1)
        for (let j = 0; j < 3; j++)
          box(x, 1.48 + 2.88 * j, z, 5.86, 2.83, 7, white, 1 + ((i + j) % 2), 2, 1, (i + j) % 2, 19)
      }
      for (let z of [8, 26, 45]) {
        tower(side * 31, z, 16)
        crane(side * 29, z + 3, side > 0 ? 1.7 : -2)
      }
    }
    container(-6, 7, 0, 0, 2)
    container(9, 7, 1, 1)
    crate(1.2, 10, 4.2, 1.4, 1.22)
    crate(-11, 12)
    container(-3.3, 17, 0, 1)
    tank(11, 20, 1.53, 3.48)
    fragile(3, 21)
    container(-10, 26, 1, 0)
    crate(-2, 25, 3.35)
    container(5, 29, 0, 0, 2)
    crate(-7, 34, 3.7)
    drum(-3, 34)
    container(-1, 37, 1, 1)
    crate(11, 33, 3)
    crate(6, 40)
    fragile(-6, 42)
    container(-4, 48, 0, 0, 2)
    container(8.3, 45.7, 1, 1)
    building(11, 55, 6.3, 5.8)
    crate(0, 53, 2.92)
    crate(-10, 48.4, 2.85)
    for (const [x, z] of pierLights) {
      box(x, 2.12, z, 0.095, 4.24, 0.095, iron)
      box(x, 4.26, z, 1.52, 0.08, 0.39, ink, 16)
      for (const side of [-1, 1]) {
        box(x + side * 0.38, 4.12, z, 0.68, 0.32, 0.29, hull, 16)
        strut([x, 3.61, z], [x + side * 0.69, 4.2, z], 0.043, iron)
      }
      box(x, 4.38, z, 0.21, 0.15, 0.21, ink)
    }
  } else if (id === POINT) {
    for (let side of [-1, 1])
      for (let z = 2; z < 85; z += 9)
        relief(side * (26 + 8 * rnd()), z, 8 + 5 * rnd(), 3 + 8 * rnd(), false, rnd)
    relief(-14, 66, 10, 7, false, rnd)
    beacon(-14, 66, 4.36)
    trawler(29, 9, brass)
    for (let z of [8, 27, 47]) {
      box(0, 0.013, z, 35.9, 0.027, 0.24, brass, 10, 56)
      for (let side of [-1, 1]) {
        let x = side * 16.1
        shade(x, z, 2.3, 3.8, 1.71)
        box(x, 0.855, z, 2.3, 1.71, 3.8, 0xcbd0c6, 19, 2)
        for (let j = 0; j < 6; j++) barrel(x, 1.76, z - 1.46 + j * 0.58, 0.121, 0.22, rust, 7)
      }
    }
    crate(-6, 8, 4.2)
    fragile(5, 8)
    building(11.5, 19, 6.4, 6)
    crate(0, 16, 4.1)
    tank(-3.1, 23, 1.68)
    drum(5.6, 20)
    crate(-13, 30, 4)
    fragile(-3, 31, 3.3)
    crate(12, 27, 2.51)
    building(-11, 41, 6.32, 5.37)
    crate(5.43, 36, 4.12)
    drum(3.6, 41)
    crate(4.33, 47.7, 2.6)
    tank(-5, 51, 1.75)
    crate(12, 51, 3.4)
    box(0, 0.04, 56, 6, 0.067, 6, ink, 16, 3, 3)
    for (let j = 0; j < 24; j++)
      group(0, 0.082, 56, (j * PI) / 12, 0, 0, () => plane(0, 0, 2.61, 0.48, 0.12, brass))
  } else if (id === ICE) {
    for (let side of [-1, 1])
      for (let z = 1; z < 86; z += 8)
        relief(side * (23 + 8 * rnd()), z, 7 + 6 * rnd(), 5 + 7 * rnd(), true, rnd)
    dome(10, 70, 0)
    dome(-19, 54, 5.8)
    tower(-22, 24, 14)
    tower(25, 28, 19)
    for (let [x, z] of [
      [-9, 8],
      [9, 25],
      [-5, 32],
      [8, 47],
      [-9, 54],
    ]) {
      building(x, z, 6, 5)
      box(x, 5.91, z, 6.28, 0.29, 5.24, white, 11)
      box(x, 2.16, z - 2.58, 5.85, 0.41, 0.09, 0xb43f19)
      glow(x, z - 2.62, 4.6, '#dce9fb', 4)
      for (let j = 0; j < 15; j++)
        barrel(x - 2.8 + j * 0.4, 5.6, z - 2.54, 0.027, 0.24 + rnd() * 0.7, ice, 4, 0.07)
    }
    crate(5.3, 9.3, 4)
    crate(0.5, 17.5, 2.82)
    fragile(-9.7, 20)
    tank(-13, 27)
    crate(0, 25, 3.12)
    crate(12, 32.55, 3.56)
    container(3.42, 38, 1, 0)
    crate(-4, 44, 3.72)
    drum(0, 43)
    crate(-3, 51, 2.4)
    fragile(5.38, 54.41)
  } else if (id === FERRY) {
    trawler(-29, 30, brass)
    trawler(35, 56, 0xd27e52)
    for (let z of [11, 29, 49]) viaduct(0, z, 36, 11, ivory)
    for (let side of [-1, 1]) {
      const x = side * 12.1
      for (let z of [6, 26, 40, 58]) {
        building(x, z, 6, 4)
        barrel(x, 8.07, z, 1.6, 4.97, brass, 12, 1.25, 1, 19)
        barrel(x, 10.68, z, 1.26, 0.65, ink, 12)
      }
      for (let z of [14, 33, 48]) crate(side * 5.94, z, 3.2)
      for (let z of [19, 52]) fragile(side * 7.7, z, 1.71)
      for (let z of [23, 44]) drum(side * 11.6, z)
      plane(side * 1.17, 0.042, 31, 0.12, 34, brass, 10, 1, 28)
      plane(side * 0.93, 0.043, 31, 0.18, 34, iron, 16, 1, 23)
      for (let z = 15; z < 47; z += 2.5) flare(side * 1.24, 0.08, z, 0.13, 0.07, 0.35, 0xffb730)
    }
    crate(5, 41, 2.4)
    crate(-5, 25, 2.48)
    fragile(0, 8, 2.85)
  }
}

function dish(x, z, t, y = 5.2) {
  group(x, y, z, t, 0.22, 0, () => {
    strut([0, -0.41, 0], [0, 0.35, -1.56], 0.17, ink)
    const ring = (r, i) => pt(r * sin((i * PI) / 9), r * cos((i * PI) / 9), -r * r * 0.26)
    for (let j = 0; j < 18; j++) {
      const a = ring(1.23, j),
        b = ring(1.23, j + 1),
        c = ring(2.2, j),
        d = ring(2.2, j + 1)
      face(pt(0, 0, 0), a, b, null, ivory, 12)
      face(pt(0, 0, 0), b, a, null, ice, 12)
      face(a, c, d, b, ivory, 12)
      face(a, b, d, c, ice, 12)
      strut(c, d, 0.076, iron)
      if (j % 3 === 0) strut(c, pt(0, 0, -2.56), 0.045, iron)
    }
    pipe(0, 0, -2.52, 0.16, 0.35, ink, 8)
    flare(0, 0, -2.71, 0.15, 0.15, 0.12, 0xff4f18)
  })
}
export function movingParts(s) {
  if (s.level === PIER) {
    for (const [x, z] of pierLights) {
      if (!blackout(s)) {
        for (const side of [-1, 1]) flare(x + side * 0.38, 4.09, z, 0.58, 0.225, 0.31, 0xffe2a3)
      }
      if (s.story.alert) flare(x, 4.51, z, 0.17, 0.18, 0.17, 0xff3515)
    }
  }
  for (const b of s.breakables) {
    if (!b.broken) {
      const { x, z, w, h } = b
      for (let k = 0; k < 5; k++) {
        if (k === 3 && b.life < 57) continue
        const y = ((k + 0.5) * h) / 5
        box(x, y, z, w, h / 5 - 0.019, b.d, 0xc48448, 19, 1, 0.25, 19, 19, 1.17)
      }
      for (let side of [-1, 1]) {
        box(x + side * w * 0.39, h / 2, z, 0.13, h + 0.012, b.d + 0.06, hull, 16)
        if (b.life > 29)
          strut(
            [x - w * 0.34, 0.16, z + side * 0.541],
            [x + w * 0.34, h - 0.12, z + side * 0.541],
            0.13,
            brass,
            0.052,
            10,
          )
      }
    } else if (s.time - b.broken < 16) {
      for (let k = 0; k < 9; k++) {
        const a = k * 3.883,
          q = s.time - b.broken,
          d = Math.min(q * 4, 1.14 + (k % 3) * 0.49)
        const h = Math.max(0, 0.17 + (4.91 + (k % 4) * 0.85) * q - 6 * q * q)
        group(b.x + cos(a) * d, 0.047 + h, b.z + sin(a) * d, a + 1.16 * d, h * 1.45, h * 1.76, () => {
          box(0, 0, 0, 0.22, 0.073, b.w * (0.14 + 0.035 * k), k % 2 ? 0xa37246 : 0xc8a06d, 19)
        })
      }
    }
  }
  if (s.level === POINT) {
    for (let j = 0; j < 2; j++) {
      const [x, z] = s.map.nodes[j]
      if (s.phase > j) {
        box(x, 0.42, z, 1.54, 0.74, 0.92, ink, 16)
        group(x, 0.73, z, 0.64, 0, 1.33, () => box(0, 0, 0, 0.18, 3.3, 0.18, hull, 16))
      } else {
        aerial(x, z)
        dish(x, z, s.time * (j ? 1 : -1) * 0.9)
        box(x, 1.51, z, 1.53, 1.57, 0.94, ink, 16)
        for (let k = 0; k < 4; k++) {
          const y = 1.01 + 0.31 * k
          flare(x, y, z, 1.18, 0.24, 1.03, s.phase === j ? 0xffb52a : 0x884e12)
          flare(x, y, z, 1.59, 0.24, 0.61, s.phase === j ? 0xffa015 : 0x995622)
        }
        box(x, 2.4, z, 1.69, 0.16, 1.2, brass, 10, 3, 1)
      }
    }
  }
  if (s.level === ICE) {
    for (const [x, z] of [
      [-9, 8],
      [8, 47],
      [-5, 32],
    ])
      dish(x, z, s.time * 0.57 + z, 8.37)
    const [x, z] = s.map.nodes[1]
    aerial(x, z)
    dish(x, z, s.phase < 2 ? s.time * 1.74 : 0.96)
  }
  if (s.level === FERRY) {
    let z = s.sled?.z ?? (s.phase === 2 ? 47 : 16)
    box(0, 0.23, z, 2.25, 0.35, 2.7, iron, 16)
    box(0, 0.74, z, 1.83, 0.92, 1.8, 0xff7720, 19, 1, 1, 19, 19, 1.89)
    box(0, 1.2, z, 1.98, 0.089, 1.92, ink, 10, 4)
    for (let side of [-1, 1]) {
      box(0.69 * side, 0.79, z, 0.085, 0.98, 1.86, hull, 16)
      flare(0, 0.84, z + 0.923 * side, 0.88, 0.157, 0.04, s.phase ? 0x60ffcb : 0xffdd76)
      for (let x of [-0.75, 0.75]) barrel(x, 1.37, z + side * 0.58, 0.09, 0.22, iron, 8)
    }
    if (s.phase === 1) {
      for (let k = 0; k < 36; k++)
        group(0, 0.068, z, (k * PI) / 18, 0, 0, () =>
          plane(0, 0, 6.2, 0.8, 0.084, s.sled.moving ? 0x63ffda : 0xffbd55),
        )
    }
  }
}
