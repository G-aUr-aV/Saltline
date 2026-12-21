import { group, plane, box, barrel, strut, sin, cos, white } from './geometry'
import { flight, harness, flare } from './cinema'

const boot = 0x101822,
  coat = 0x253546,
  band = 0xc79444,
  safety = 0xf35a14
function officer(t, b) {
  const a = sin(t * 1.98)
  group(b.x, b.y, b.z, b.yaw, 0, 0, () => {
    for (const i of [-1, 1]) {
      const y = 0.49 - 0.061 * i * b.lift
      strut([i * 0.117, 0.96, 0], [i * 0.148, y, 0.093], 0.101, coat, 0.145)
      strut([i * 0.148, y, 0.093], [i * 0.166, 0.11, 0.066 * i], 0.092, coat, 0.111)
      box(i * 0.166, 0.073, 0.05 + 0.066 * i, 0.171, 0.134, 0.319, boot)
      barrel(i * 0.165, 0.148, 0.066 * i, 0.097, 0.16, boot, 9)
    }
    group(0, 0.87 + a * 0.014, 0, 0, -0.054, 0, () => {
      barrel(0, 0.139, 0, 0.224, 0.474, coat, 10, 0.192, 0.709)
      barrel(0, 0.396, 0, 0.232, 0.343, coat, 10, 0.266, 0.736)
      barrel(0, 0.56, 0, 0.16, 0.177, coat, 10, 0.184, 0.84)
      barrel(0, 0.231, 0, 0.231, 0.045, boot, 10, 0.232, 0.99)
      for (const i of [-1, 1]) {
        box(i * 0.127, 0.416, 0.124, 0.17, 0.46, 0.163, safety)
        box(i * 0.127, 0.488, 0.208, 0.134, 0.063, 0.013, white)
        box(i * 0.116, 0.53, 0.012, 0.16, 0.179, 0.34, safety)
        strut([i * 0.18, 0.33, 0.203], [0, 0.679, 0.217], 0.015, boot)
        let elbow = [i * 0.365, i === 1 ? 0.643 : 0.202, 0.183]
        let end = i > 0 ? [0.26 + 0.118 * a, 1.021, 0.282] : [-0.062, 0.324, 0.273]
        strut([i * 0.222, 0.5, 0.002], elbow, 0.09, coat, 0.116)
        strut(elbow, end, 0.078, coat)
        for (let n = 0; n < 3; n++) {
          const at = (f) => end.map((v, k) => v + (elbow[k] - v) * f)
          strut(at(0.2 + n * 0.064), at(0.23 + n * 0.064), 0.081, band)
        }
        barrel(...end, 0.068, 0.127, boot, 7)
      }
      group(0, 0.772, 0.07, 0.25 * a, 0.23 + 0.085 * a, 0, () => {
        barrel(0, 0, 0, 0.105, 0.233, 0xb87d5b, 11, 0.124, 1.08)
        barrel(0, 0.014, -0.031, 0.108, 0.142, 0x666363, 11)
        for (let i of [-1, 1]) {
          box(0.051 * i, 0.004, 0.118, 0.046, 0.014, 0.014, boot)
          box(0.051 * i, 0.027, 0.118, 0.067, 0.013, 0.015, 0x695447)
        }
        box(0, -0.026, 0.129, 0.036, 0.049, 0.033, 0xbe9166)
        barrel(0, 0.119, 0, 0.12, 0.104, coat, 12, 0.152, 1.06)
        barrel(0, 0.093, 0, 0.136, 0.015, band, 12)
        barrel(0, 0.069, 0.096, 0.125, 0.018, boot, 12)
      })
    })
  })
}
export function stranded(s, ward) {
  const b = harness(s)
  if (!ward) officer(s.time, b)
  if (b.y < 1.41) plane(b.x, 0.093, b.z, 1.34, 1.22, white, 14)
  if (s.coda && s.story.ward === 1) {
    const a = flight(s)
    strut([b.x + 0.063, b.y + 1.51, b.z - 0.198], [a.x + 1.325, a.y - 0.28, a.z], 0.012, boot)
    barrel(b.x + 0.063, b.y + 1.53, b.z - 0.198, 0.044, 0.182, band, 10)
    box(a.x + 1.279, a.y - 0.26, a.z, 0.38, 0.19, 0.25, coat, 16)
  }
  const { x, z } = flare
  barrel(x, 0.184, z, 0.063, 0.23, safety, 10)
  barrel(x, 0.308, z, 0.061, 0.056, 0xffdc9f, 10)
  for (let j = 0; j < 14; j++) {
    const q = (s.time * 1.53 + j * 0.313) % 1
    const r = 0.34 * q
    box(
      x + sin(9 * j) * r + 0.18 * q,
      0.328 + 0.54 * q - 0.27 * q * q,
      z + cos(9 * j) * r,
      0.014,
      0.032,
      0.012,
      0xff9c68,
      15,
      1,
      1,
      15,
      15,
      0,
    )
  }
}
