import { range, atan2, wrap, cos, sin, clamp, random, min, max, PI, hypot } from './geometry'
import { rules } from './balance'
export const callsigns = ['Rao', 'Lark', 'Keel', 'North', 'Forge', 'Vesper']
const posts = [
  [0, 3],
  [-12, 12],
  [13.4, 18],
  [-11, 32],
  [3, 33],
  [10, 3],
  [4, 21],
  [-5, 14],
  [-2, 31],
  [13, 26],
  [-12, 4],
  [4, 11],
]
const duration = 180
export const newMatch = () => ({
  slots: callsigns.map((name, id) => ({ name, id, kills: 0, deaths: 0, wait: 0 })),
  remain: duration,
  feed: [],
  winner: null,
})
function pad(s, id, collide) {
  let actors = [s.p, ...s.enemies].filter((q) => !q.dead && q.hp > 0)
  const places = posts.filter(([x, z]) => !collide(s, x, z, 0.42))
  if (s.time === 0) return places[id % places.length]
  let best = -Infinity,
    point = places[0]
  for (const [x, z] of places) {
    const gap = min(...actors.map((other) => range(other, { x, z })), 35)
    const value = gap + random() * 3
    if (value > best) {
      point = [x, z]
      best = value
    }
  }
  return point
}
function add(s, i, tools) {
  const [x, z] = pad(s, i, tools.collide)
  if (i === 0) {
    Object.assign(s.p, structuredClone(s.match.origin), { x, z, yaw: atan2(-x, 19 - z) })
    s.protection = 2.2
    s.guide = null
    s.orient = null
  } else {
    tools.spawn(s, [[x, z, i === 1 || i === 4 ? 1 : 0]])
    const e = s.enemies.at(-1)
    Object.assign(e, {
      bot: i,
      hp: rules(s).rookie ? 65 : 92,
      shield: s.time ? 1.25 : 0,
      brain: 0,
      cool: 0.8 + random(),
      tracking: 0,
      alert: true,
      target: null,
      face: atan2(-x, 19 - z),
    })
  }
}
export function beginMatch(s, tools) {
  s.match.origin = structuredClone(s.p)
  s.events.radio('arenaStart')
  for (let i = 1; i < callsigns.length; i++) add(s, i, tools)
  s.protection = 3.6
}
export const board = (s) =>
  [...s.match.slots].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || a.id - b.id)
function end(s) {
  if (s.done) return
  const first = board(s)[0],
    second = board(s)[1]
  s.match.winner = first.kills === second.kills && first.deaths === second.deaths ? -1 : first.id
  s.done = true
  s.events.radio(s.match.winner === 0 && first.kills >= 10 ? 'arenaWin' : 'arenaEnd')
  s.events.state('board')
}
export function mark(s, hunter, prey) {
  if (s.done) return
  const m = s.match
  const a = m.slots[hunter],
    b = m.slots[prey]
  b.deaths++
  b.wait = prey ? 2.45 : 1.78
  if (hunter !== prey) a.kills++
  m.feed.unshift({
    text: hunter === prey ? b.name + ' fell' : a.name + '   ›   ' + b.name,
    t: 3.1,
    player: !hunter,
  })
  m.feed.length = min(m.feed.length, 3)
  if (a.kills >= 10) end(s)
}
function pick(s, e, tools) {
  let chosen = null,
    weight = -Infinity
  for (let other of [s.p, ...s.enemies]) {
    if (other === e || other.hp <= 0 || other.dead || other.shield > 0) continue
    const d = range(e, other),
      human = other === s.p
    if (human && s.protection > 0) continue
    const seen = tools.direct(s, e, other)
    const value = (seen ? 44 : 0) - d + (e.target === other ? 3 : 0) + (human && rules(s).guided ? -6 : 0)
    if (value > weight) {
      weight = value
      chosen = other
    }
  }
  if (chosen !== e.target) e.tracking = 0
  e.target = chosen
  e.brain = 0.21 + random() * 0.18
}
function bot(s, e, dt, tools) {
  if (e.dead) {
    e.dead += dt
    return
  }
  for (let key of ['shield', 'cool', 'delay', 'hurt', 'seen', 'flash', 'brain']) e[key] = max(0, e[key] - dt)
  if (e.brain <= 0 || !e.target || e.target.hp <= 0) pick(s, e, tools)
  const q = e.target
  if (!q) return
  const p = s.p,
    human = q === p,
    d = range(e, q),
    a = atan2(q.x - e.x, q.z - e.z)
  const sight = tools.direct(s, e, q)
  const tier = rules(s)
  const skill = tier.rookie ? 0.6 : tier.guided ? 0.78 : tier.damage > 1 ? 1.25 : 1
  e.face = wrap(e.face + clamp(wrap(a - e.face), -dt * 4.1, dt * 4.1))
  if (!e.delay) {
    e.strafe *= -1
    e.delay = 0.88 + random() * 1.55
  }
  let dir = a
  if (!sight) {
    e.tracking = 0
    e.wind = 0
    // Follow a grid path around cover toward the bot's own target.
    if (!e.route || s.time > e.routeUntil) {
      e.route = tools.toward(s, e, q)
      e.routeUntil = s.time + 0.23
    }
    if (e.route) dir = atan2(e.route.z - e.z, e.route.x - e.x)
  } else {
    e.tracking += dt
    dir += d < 2.4 ? PI : d < 13 ? e.strafe * 1.37 : e.strafe * 0.22
    if (!e.shield && e.tracking > 0.38 / skill && Math.abs(wrap(e.face - a)) < 0.31) {
      e.wind = clamp(1 - e.cool * 2.35)
      if (!e.cool) {
        e.seen = 1.2
        e.flash = 0.084
        e.wind = 0
        e.cool = 0.26 + (random() * 0.44) / skill
        const hit = random() < clamp((0.94 - d * 0.021) * skill, 0.22, 0.94)
        s.events.sound(
          'foe',
          clamp(1 - range(e, p) / 43, 0.17, 0.79),
          sin(atan2(e.x - p.x, e.z - p.z) - p.yaw),
        )
        s.tracers.push({
          x: e.x + 0.78 * sin(a),
          y: 1.51,
          z: e.z + 0.78 * cos(a),
          t: 0.097,
          to: human ? null : q,
          hit,
          side: e.strafe,
        })
        if (hit) {
          if (human) tools.hurt(s, 22, e.x, e.z, e.bot)
          else if (!q.shield && !q.dead) {
            q.hurt = 0.13
            q.hp -= 20 + random() * 12
            if (q.hp <= 0) {
              q.dead = 0.001
              q.flash = q.wind = 0
              mark(s, e.bot, q.bot)
            }
          }
        }
      }
    }
  }
  if (s.done) return
  const step = (sight && d < 13 ? 1.59 : 3.62) * skill
  const ox = e.x,
    oz = e.z
  tools.move(s, e, step * dt * sin(dir), step * dt * cos(dir), 0.328)
  const travel = hypot(e.x - ox, e.z - oz)
  e.walk = clamp((travel * 0.68) / dt)
  e.step += travel * 3.6
}
export function advanceMatch(s, dt, tools) {
  const m = s.match
  m.remain = max(0, m.remain - dt)
  if (!m.remain) return end(s)
  for (const line of m.feed) line.t -= dt
  m.feed = m.feed.filter((line) => line.t > 0)
  for (const row of m.slots)
    if (row.wait > 0) {
      row.wait -= dt
      if (row.wait <= 0) {
        row.wait = 0
        add(s, row.id, tools)
      }
    }
  for (const e of s.enemies) {
    bot(s, e, dt, tools)
    if (s.done) return
  }
  s.threat = 0.88
}
export const newRange = (free) => ({
  free,
  hits: 0,
  started: false,
  wait: 0,
  remaining: 45,
  gate: 0,
  plates: [
    { x: 0, z: 15, y: 1.55, height: 1 },
    { x: 0, z: 18, y: 1.45, height: 0 },
    { x: 0, z: 21, y: 1.55, height: 0 },
  ],
})
export function rangeTick(s, dt) {
  const r = s.range
  s.p.z = min(7.1, s.p.z)
  s.p.x = clamp(s.p.x, -2.59, 2.59)
  if (r.started && !r.free) {
    r.remaining = max(0, r.remaining - dt)
    if (!r.remaining) {
      s.done = true
      s.events.radio('rangeEnd')
      s.events.state('rangeScore')
      return
    }
  }
  r.wait = max(0, r.wait - dt)
  r.plates.forEach((q, i) => {
    const active = i === r.hits % 3
    q.height = clamp(q.height + (active && !r.wait ? 1 : -1) * dt * 7)
    q.x = sin(s.time * (0.85 + i * 0.39) + i * 2.3) * (1.98 - i * 0.14)
    q.y = 1.55 + cos(s.time * 0.85 + i) * 0.22
  })
}
export function rangeBullet(s, u, v, w, d) {
  const r = s.range
  if (r.wait || w <= 0.001) return null
  const q = r.plates[r.hits % 3],
    p = s.p
  const depth = (q.z - p.z) / w
  if (q.height < 0.79 || depth > d) return null
  if (hypot(p.x + u * depth - q.x, p.eye + v * depth - q.y) > 0.86) return null
  r.hits++
  s.stats.hits++
  s.stats.score += 100
  s.p.hit = 0.25
  s.hitKind = 1
  r.wait = 0.22
  s.events.sound('hit')
  s.points.push({ text: '+100    ' + r.hits + ' HIT' + (r.hits !== 1 ? 'S' : ''), t: 1.1 })
  return q
}
