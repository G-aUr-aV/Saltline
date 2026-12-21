// Short squad manoeuvres use a private scratch search so a guard never
// invalidates the navigation tree used by the player's route and reticle.
import { abs, approach, atan2, cos, floor, hypot, max, min, range, sin } from './geometry'
import { rules } from './balance'

function point(n, i) {
  return { x: ((i % n.w) + 0.5) * 0.5 - n.w / 4, z: (floor(i / n.w) + 0.5) * 0.5 }
}
function position(s, e, anchor, nearest, visible) {
  const n = s.nav,
    w = n.w,
    p = s.p
  const entry = nearest(s, e.x, e.z).id
  // Try to open a second firing angle relative to the covering guard.
  const angle = atan2(anchor.x - p.x, anchor.z - p.z)
  const lateral = (q) => (q.x - p.x) * cos(angle) - (q.z - p.z) * sin(angle)
  const side = abs(lateral(e)) > 0.8 ? Math.sign(lateral(e)) : e.side
  let initial = range(e, p)
  let best = 1.8,
    index = -1,
    tail = 1
  const { queue, distance, from } = (n.sweep ??= {
    queue: new Int32Array(n.clear.length),
    distance: new Int16Array(n.clear.length),
    from: new Int32Array(n.clear.length),
  })
  distance.fill(-1)
  queue[0] = entry
  distance[entry] = 0
  let steps = [side, -side, w, -w]
  for (let head = 0; head < tail; head++) {
    const i = queue[head],
      j = distance[i]
    if (j < 17)
      for (let step of steps) {
        const k = i + step
        if (!n.clear[k] || distance[k] !== -1) continue
        distance[k] = j + 1
        from[k] = i
        queue[tail++] = k
      }
    // Sample on a one-metre lattice. Reject positions too close to the
    // player and ones that would send both guards down the same lane.
    if (j < 5 || i % 2 || floor(i / w) % 2) continue
    const q = point(n, i)
    const d = range(p, q),
      width = side * (lateral(q) - lateral(e))
    if (d < 4 || d > initial + 1.8 || width < 1.4 || range(anchor, q) < 3.5) continue
    let score = min(6, width) - 0.135 * j + min(initial - d, 4) * 0.52
    if (score + 3.5 < best) continue
    if (visible(s, q, 1.49)) {
      score += 2.3
      if (!visible(s, q, 1.04)) score += 1.2
    }
    if (score > best) {
      index = i
      best = score
    }
  }
  const path = []
  if (index !== -1) {
    for (let i = index; i !== entry; i = from[i]) path.push(point(n, i))
  }
  return path
}

// A sighting alerts nearby partners. One holds the lane while a quicker
// partner changes angle. Never give the first Rookie guard a flanking team.
export function command(s, nearest, visible) {
  if (s.match || (s.map.stealth && !s.story.alert) || (s.survey ?? 0) > s.time) return
  s.survey = s.time + 0.42
  const ready = s.enemies.filter((e) => !e.dead)
  if (ready.length < 2) return
  const anchor = ready.find((e) => e.alert && e.tracking > 0.34 && !e.route?.length)
  if (!anchor) return
  for (const e of ready) if (!e.alert && range(e, anchor) < 16) e.alert = true
  const tier = rules(s)
  if (tier.rookie || s.time < (s.nextPush || 0) || ready.some((e) => e.route?.length)) return
  const candidates = ready.filter(
    (e) => e.alert && e !== anchor && e.kind !== 2 && !e.burst && range(s.p, e) > 6 && range(s.p, e) < 24,
  )
  const e = candidates.find((e) => e.kind === 1) || candidates.find((e) => e.role === 1) || candidates[0]
  if (!e) return
  e.route = position(s, e, anchor, nearest, visible)
  s.nextPush = s.time + (e.route.length ? (tier.guided ? 8 : 4.8) : 1.5)
  if (!e.route.length) return
  e.routeUntil = s.time + (tier.guided ? 3.2 : 2.7)
  anchor.coverUntil = e.routeUntil
  e.duckUntil = 0
  e.seen = max(e.seen, tier.guided ? 2.9 : 0.6)
}

export function maneuver(s, e, dt, visible, d) {
  if (e.route?.length) {
    if (e.routeUntil < s.time || d < 3.9) e.route.length = 0
    while (e.route.length && range(e, e.route.at(-1)) < 0.19) e.route.pop()
  }
  // Hide only when the crate actually interrupts the low shot. Peek back
  // out in time for the windup, without shooting through cover.
  if (e.duckUntil > s.time && (d < 3 || visible(s, e, 1.02))) e.duckUntil = 0
  e.crouch = !!(e.duckUntil > s.time && !e.route?.length)
  e.duck = approach(e.duck || 0, e.crouch ? 1 : 0, dt * 6.5)
  return e.route?.at(-1)
}

export function regroup(s, e, visible, d) {
  if (
    !rules(s).guided &&
    d > 4 &&
    !e.route?.length &&
    e.cool > 1.05 &&
    !visible(s, e, 1.04) &&
    visible(s, e, 1.49)
  )
    e.duckUntil = s.time + min(e.cool - 0.6, 1.3)
}

export function canFire(s, e) {
  if (e.burst) return true
  if ((s.volley || 0) > s.time) return false
  const tier = rules(s)
  s.volley = s.time + (tier.rookie ? 0.81 : tier.guided ? 0.46 : tier.damage > 1 ? 0.11 : 0.21)
  return true
}

export function peek(s, p, dt) {
  let near = false
  if (!p.slide && p.grounded && p.jump < 0.12 && p.crouch > 0.08) {
    const dx = sin(p.yaw),
      dz = cos(p.yaw)
    near = s.blocks.some((b) => {
      if (b.h < 1.02 || b.h > 1.48) return false
      const x = max(0, abs(p.x - b.x) - b.w / 2),
        z = max(0, abs(p.z - b.z) - b.d / 2)
      if (hypot(x, z) > 1.32) return false
      return abs(p.x + dx * 1.37 - b.x) < b.w / 2 + 0.13 && abs(p.z + dz * 1.37 - b.z) < b.d / 2 + 0.13
    })
  }
  p.cover = near
  p.peek = approach(p.peek || 0, near ? p.aim : 0, dt * 7.1)
  p.eye = 1.6 - 0.63 * p.crouch * (1 - p.peek) + p.jump
}
