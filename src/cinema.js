import { atan2, clamp, sin, cos, PI, hypot } from './geometry'
import { PIER, ICE, POINT, FERRY } from './operation'

const ease = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t
export const pickup = { x: 1.31, z: 56.34 }
export const flare = { x: 2.48, z: 55.87 }
export const shotLength = 6.75
export function insert(s) {
  const p = s.p,
    q = s.intro / 4.5,
    r = ease(q)
  let y = 9.6,
    x = -1.1,
    z = -6,
    yaw = 0.124,
    tilt = -0.354
  if (s.level === PIER) {
    // Track along the wharf just below the cargo gantry.
    y = 0.36
    x = 4.65
    z = -3.75
    yaw = -0.46
    tilt = 0.079
  } else if (s.level === ICE) {
    y = 10.2
    x = -12
    z = -7.75
    yaw = 0.64
    tilt = -0.184
  } else if (s.level === POINT) {
    y = 6.7
    x = -8
    z = -8
    yaw = 0.33
    tilt = -0.18
  } else if (s.level === FERRY) {
    y = 2.57
    x = 6
    z = -6.15
    yaw = -0.295
    tilt = -0.059
  } else if (s.level === 2) {
    y = 12.69
    x = 4.21
    z = -5.5
    yaw = -0.19
    tilt = -0.42
  }
  // All paths end exactly at the spawn pose, also after skipping.
  p.eye = 1.6 + y * r
  p.z = s.map.start[1] + z * r
  p.x = s.map.start[0] + x * r
  p.yaw = yaw * r
  p.pitch = -0.02 + tilt * r
}

export function beginShot(s) {
  if (![PIER, ICE, POINT, FERRY, 4].includes(s.level)) return
  s.coda = { age: s.opt.motion ? 0 : 4.65 }
  s.guide = null
  s.prompt = null
  s.p.flash = s.p.hit = s.p.hurt = 0
  s.tracers.length = s.bursts.length = s.grenades.length = s.particles.length = s.points.length = 0
  s.p.shake = 0
}
export function harness(s) {
  const lift = s.story.ward === 1 ? ease(((s.coda?.age ?? 0) - 0.7) / 4.35) : 0
  return {
    x: pickup.x + lift * 0.37,
    y: 0.093 + 4.93 * lift,
    z: pickup.z,
    yaw: PI - 0.44 + sin(lift * 4) * 0.42,
    lift,
  }
}
export function flight(s) {
  const t = s.time
  // Rescue Seven breaks away before the ferry or hovers to winch Ward aboard.
  if (s.level === POINT && (s.coda || s.awaiting)) {
    const q = s.coda && s.story.ward === 2 ? ease(s.coda.age / shotLength) : 0
    return {
      x: 0.27 - 34 * q,
      y: 7.04 + 0.09 * sin(t * 1.72) + 5 * q,
      z: 56.12 + 17 * q,
      yaw: -2.87 + 1.76 * q,
      pitch: -0.012 - 0.065 * sin(q * PI),
      bank: -0.024 - 0.18 * sin(q * PI),
    }
  }
  if (s.level === FERRY && s.coda) {
    const k = ease(s.coda.age / shotLength)
    return {
      x: 14.3 - 12 * k,
      y: 8.1 - 3.08 * k + 0.12 * sin(t * 1.44),
      z: 68 - 11 * k,
      yaw: -2.25 - 0.86 * k,
      pitch: 0.021,
      bank: 0.17 * (1 - k),
    }
  }
  const a = t * 0.136
  let x = 21 * cos(a),
    y = 10.6 + sin(t * 0.84),
    z = s.map.len * 0.59 + 18 * sin(a),
    yaw = -a
  if (s.intro && s.level !== 2) {
    const k = ease(s.intro / 4.5)
    x = mix(x, 8.46, k)
    y = mix(y, s.level === FERRY ? 5.8 : 6.38, k)
    z = mix(z, 22.3, k)
    yaw = mix(yaw, 1.97, k)
  }
  return { x, y, z, yaw, bank: 0.12, pitch: -0.037 }
}

export function overflight(s, w, h) {
  if (!s.awaiting && !s.coda) return null
  const t = s.coda?.age || 0,
    q = ease(t / shotLength)
  // Put subjects in the clear area beside the mission debrief.
  const wide = w / h > 1.1
  const frame = (x, y, z, tx, ty, tz) => {
    const yaw = atan2(tx - x, tz - z),
      pitch = atan2(ty - y, hypot(tx - x, tz - z))
    return {
      x,
      y,
      z,
      yaw: yaw - (wide ? (s.awaiting ? 0.41 : 0.34) : 0.08),
      pitch: pitch - (wide ? 0.04 : 0.16),
    }
  }
  switch (s.level) {
    case POINT: {
      const b = harness(s)
      return frame(3.15 - 4.2 * q, 1.49 + q * 2.69, 52.55 - 6.76 * q, b.x, b.y + 1.08 + q * 0.57, b.z)
    }
    case FERRY: {
      const b = flight(s)
      return frame(-4.25 + q * 2.86, 3.98 - 2.43 * q, 45.52 + q * 2.8, b.x, b.y - 0.53, b.z)
    }
    case ICE:
      return frame(-6 + 6 * q, 4.7 + q * 2.3, 46 + 1.38 * q, 10, 8.6, 70)
    case PIER:
      return frame(-8 + q * 2.1, 1.55 + q * 0.68, 50 + 2.5 * q, -4, 1.97, 58)
    case 4:
      return frame(5 + q * 3.8, 4.29 + q * 2.1, 11 - 6 * q, s.target.x, 1.24, s.target.z)
  }
}
