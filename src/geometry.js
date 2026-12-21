export const { sin, cos, sqrt, atan2, abs, hypot, PI, min, max, floor, ceil, round } = Math
export const random = () => Math.random()
export const clamp = (t, lo = 0, hi = 1) => min(hi, max(lo, t)),
  approach = (t, d, s) => t + clamp(d - t, -s, s)
export const wrap = (t) => atan2(sin(t), cos(t)),
  range = (a, b) => hypot(a.x - b.x, a.z - b.z)
export function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const tau = PI * 2
export const v = (x, y, z) => [x, y, z]
const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
let mat = identity
export const pt = (x, y, z) => [
  x * mat[0] + y * mat[3] + z * mat[6] + mat[9],
  x * mat[1] + y * mat[4] + z * mat[7] + mat[10],
  x * mat[2] + y * mat[5] + z * mat[8] + mat[11],
]
// Child axes are stored in parent coordinates. Local +Z looks forward and +Y is up.
export function group(x, y, z, yaw, pitch, roll, fn) {
  let old = mat,
    a = sin(yaw),
    b = cos(yaw),
    c = sin(pitch),
    d = cos(pitch),
    e = sin(roll),
    f = cos(roll)
  const local = [
    b * f - a * c * e,
    d * e,
    -a * f - b * c * e,
    -b * e - a * c * f,
    d * f,
    a * e - b * c * f,
    a * d,
    c,
    b * d,
    ...pt(x, y, z),
  ]
  if (old !== identity) {
    for (let i = 0; i < 9; i += 3) {
      let X = local[i],
        Y = local[i + 1],
        Z = local[i + 2]
      for (let j = 0; j < 3; j++) local[i + j] = X * old[j] + Y * old[j + 3] + Z * old[j + 6]
    }
  }
  mat = local
  fn()
  mat = old
}
let tris,
  index = 0
export let end = () => index / 19
export function reset(n) {
  index = n * 19
}
export function attach(buf) {
  tris = buf
}
export let indoor = false,
  weapon = false
export function setLight(i, w) {
  indoor = i
  weapon = w
}
export const white = 0xffffff
// Preserve albedo separately from the software renderer's baked diffuse term.
export const albedo = new Uint32Array(96000),
  exposure = new Float32Array(96000)
function tri(a, b, c, ua, va, ub, vb, uc, vc, r, g, bl, t, paint, light) {
  albedo[index / 19] = paint
  exposure[index / 19] = light
  tris[index++] = a[0]
  tris[index++] = a[1]
  tris[index++] = a[2]
  tris[index++] = ua
  tris[index++] = va
  tris[index++] = b[0]
  tris[index++] = b[1]
  tris[index++] = b[2]
  tris[index++] = ub
  tris[index++] = vb
  tris[index++] = c[0]
  tris[index++] = c[1]
  tris[index++] = c[2]
  tris[index++] = uc
  tris[index++] = vc
  tris[index++] = r
  tris[index++] = g
  tris[index++] = bl
  tris[index++] = t
}
export function face(a, b, c, d, col = white, t = 15, u = 1, v = 1, shade = 1, U = 0, V = 0) {
  // Clockwise from outside in the left-handed scene.
  if (weapon && (t === 12 || t === 15) && shade > 0) t = 16
  if (t === 16) shade *= 3.52
  if (t === 17) shade *= 3.94
  if (t === 19) shade *= 1.69
  let R = (col >> 16) / 255,
    G = ((col >> 8) & 255) / 255,
    B = (col & 255) / 255
  if (shade > 0 && t !== 6 && t !== 14) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      i = c[0] - a[0],
      j = c[1] - a[1],
      k = c[2] - a[2]
    const nx = y * k - z * j,
      ny = z * i - x * k,
      nz = x * j - y * i
    const inv = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1)
    const sun = max(0, (-nx * 0.67 + ny * 0.62 + nz * 0.4) * inv),
      up = ny * inv,
      back = max(0, (nx * 0.5 - nz * 0.85) * inv)
    const amb = 0.57 + up * 0.2
    let rim = back * 0.17
    let warm = indoor && !weapon ? 0.32 + 0.27 * sin(a[0] * 0.56 + a[2] * 0.31) : 0.73
    R *= shade * (amb * 0.88 + sun * warm * 1.37 + rim * 0.65)
    G *= shade * (amb * 1.06 + sun * warm * 0.88 + rim * 0.94)
    B *= shade * (amb * 1.23 + sun * warm * 0.6 + rim)
  } else if (shade < 0) {
    R *= -shade
    G *= -shade
    B *= -shade
  }
  tri(a, b, c, U, V, U + u, V, U + u, V + v, R, G, B, t, col, shade)
  if (d) tri(a, c, d, U, V, U + u, V + v, U, V + v, R, G, B, t, col, shade)
}
export function box(x, y, z, w, h, l, col, t = 15, u = 1, v = 1, side = t, top = t, shade = 1) {
  let x0 = x - w / 2,
    x1 = x + w / 2,
    y0 = y - h / 2,
    y1 = y + h / 2,
    z0 = z - l / 2,
    z1 = z + l / 2
  let a = pt(x0, y1, z0),
    b = pt(x1, y1, z0),
    c = pt(x1, y0, z0),
    d = pt(x0, y0, z0),
    e = pt(x0, y1, z1),
    f = pt(x1, y1, z1),
    g = pt(x1, y0, z1),
    h1 = pt(x0, y0, z1)
  face(a, b, c, d, col, t, u, v, shade)
  face(f, e, h1, g, col, t, u, v, shade)
  let u2 = side !== t ? 1 : max(1, round((u * l) / w))
  face(e, a, d, h1, col, side, u2, v, shade)
  face(b, f, g, c, col, side, u2, v, shade)
  face(e, f, b, a, col, top, u, u2, shade)
  face(d, c, g, h1, col, top, u, u2, shade)
}
export function panel(x, y, z, w, h, col, t, u = 1, v = 1, shade = 1) {
  face(
    pt(x - w / 2, y + h / 2, z),
    pt(x + w / 2, y + h / 2, z),
    pt(x + w / 2, y - h / 2, z),
    pt(x - w / 2, y - h / 2, z),
    col,
    t,
    u,
    v,
    shade,
  )
}
// A textured, forward-facing round surface with UVs shared across the triangle fan.
export function disc(x, y, z, r, t, brightness = 1, n = 48) {
  const center = pt(x, y, z)
  let a = pt(x, y + r, z)
  let u = 0.5,
    v = 0
  for (let i = 1; i <= n; i++) {
    const dx = sin((tau * i) / n),
      dy = cos((tau * i) / n)
    const b = pt(x + dx * r, y + dy * r, z)
    const U = 0.5 + dx * 0.5,
      V = 0.5 - dy * 0.5
    tri(center, a, b, 0.5, 0.5, u, v, U, V, brightness, brightness, brightness, t, white, brightness)
    a = b
    u = U
    v = V
  }
}
export function plane(x, y, z, w, l, col, t = 15, u = 1, v = 1, shade = 0) {
  face(
    pt(x - w / 2, y, z + l / 2),
    pt(x + w / 2, y, z + l / 2),
    pt(x + w / 2, y, z - l / 2),
    pt(x - w / 2, y, z - l / 2),
    col,
    t,
    u,
    v,
    shade,
  )
}
// Axis Y. An elliptic cross-section and two radii allow cloth folds, joints and chamfers.
export function barrel(x, y, z, r, h, col, n = 10, topR = r, elong = 1, t = 15, shade = 1, caps = true) {
  let r1 = y + h / 2,
    r2 = y - h / 2,
    a = pt(x, r1, z),
    b = pt(x, r2, z),
    p,
    q
  for (let j = 0; j <= n; j++) {
    let s = sin((tau * (j + 0.5)) / n),
      c = cos((tau * (j + 0.5)) / n) * elong
    let top = pt(x + topR * s, r1, z + topR * c),
      bottom = pt(x + r * s, r2, z + r * c)
    if (j) {
      face(top, p, q, bottom, col, t, 1, 1, shade)
      if (caps) {
        face(a, p, top, null, col, 15, 1, 1, shade)
        face(b, bottom, q, null, col, 15, 1, 1, shade)
      }
    }
    p = top
    q = bottom
  }
}
export function strut(a, b, w, col, d = w, t = 15) {
  let dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2]
  let l = sqrt(dx * dx + dy * dy + dz * dz)
  group(
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    atan2(dx, dz),
    atan2(dy, sqrt(dx * dx + dz * dz)),
    0,
    () => box(0, 0, 0, w, d, l, col, t),
  )
}
export function pipe(x, y, z, r, l, col, n = 10, t = 15) {
  group(x, y, z, 0, PI / 2, 0, () => barrel(0, 0, 0, r, l, col, n, r, 1, t))
}
