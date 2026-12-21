import { floor, hypot, atan2, abs, wrap, range } from './geometry'
import { rules } from './balance'
import { escortPoint } from './operation'

// Reuse the guards' collision grid. The predecessor chain leads back to the player.
// Pick a reachable cell beside the console, then skip bends only if the player fits.
export function routeTo(s, target, blocked) {
  const { w, dist, next } = s.nav
  let best = Infinity,
    id = -1
  const cell = (i) => ({ x: ((i % w) + 0.5) * 0.5 - w / 4, z: (floor(i / w) + 0.5) * 0.5 })
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] === 65535) continue
    let x = ((i % w) + 0.5) * 0.5 - w / 4 - target.x,
      z = (floor(i / w) + 0.5) * 0.5 - target.z
    let cost = x * x + z * z + dist[i] * 0.027
    if (cost < best) {
      best = cost
      id = i
    }
  }
  if (id < 0) return []
  let path = []
  while (dist[id] > 0) {
    path.push(cell(id))
    id = next[id]
  }
  const route = []
  let point = s.p
  function accessible(b) {
    let x = b.x - point.x,
      z = b.z - point.z
    let n = Math.ceil(hypot(x, z) * 8)
    for (let j = 1; j <= n; j++)
      if (blocked(s, point.x + (x * j) / n, point.z + (z * j) / n, 0.34)) return false
    return true
  }
  while (path.length) {
    let i = 0
    while (i + 1 < path.length && !accessible(path[i])) i++
    point = path[i]
    if (range(point, s.p) > 0.22) route.push(point)
    path.length = i
  }
  return route
}

export function navigate(s, living, node, blocked, visible) {
  if (!rules(s).guided || s.opt.guidance === false || s.training) {
    s.guide = null
    return
  }
  const p = s.p
  let target,
    cost = Infinity,
    found = false
  for (const e of living) {
    const projected = visible(s, e, 1.48)
    const angle = abs(wrap(atan2(e.x - p.x, e.z - p.z) - p.yaw))
    const value = range(p, e) + 5 * angle + (projected ? 0 : 80) - (e === s.guide?.foe ? 5 : 0)
    if (value < cost) {
      cost = value
      target = e
      found = projected
    }
  }
  if (!target && (s.arcade || (s.level === 2 && s.phase === 1))) {
    s.guide = null
    return
  }
  let goal = target || { x: node[0], z: node[1] }
  const escorting = s.sled && s.phase === 1
  const route =
    found || (escorting && s.sled.moving) ? [] : routeTo(s, escorting ? escortPoint(s) : goal, blocked)
  const point = route[0] || goal
  s.guide = { route, goal, foe: target, found, point, phase: s.phase, time: s.time }
}

// Optional orientation aid on Rookie. Turning or looking manually cancels it.
export function pointTo(s, point, y) {
  const p = s.p
  s.orient = {
    yaw: atan2(point.x - p.x, point.z - p.z),
    pitch: atan2(y - p.eye, Math.max(range(point, p), 1)),
    time: 0.55,
  }
}
export function turnToGuide(s, dt, input) {
  if (!s.orient) return
  const p = s.p,
    goal = s.orient
  if (input.turn || input.tilt) {
    s.orient = null
    return
  }
  const k = Math.min(1, dt * (s.opt.motion ? 10 : 18))
  p.yaw = wrap(p.yaw + wrap(goal.yaw - p.yaw) * k)
  p.pitch += (goal.pitch - p.pitch) * k
  goal.time -= dt
  if (goal.time <= 0) s.orient = null
}
