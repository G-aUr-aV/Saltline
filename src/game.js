import { insert } from './cinema'
import {
  clamp,
  approach,
  wrap,
  sin,
  cos,
  min,
  max,
  abs,
  hypot,
  sqrt,
  PI,
  atan2,
  range,
  random,
  floor,
  round,
} from './geometry'
import { ARENA, RANGE } from './operation'
import { command, maneuver, canFire, regroup, peek } from './tactics'
import { newMatch, beginMatch, advanceMatch, mark, newRange, rangeBullet, rangeTick } from './matches'
import { startChase, updateChase } from './chase'
import { maps } from './world'
import { rules, takeDamage } from './balance'
import { navigate, pointTo, turnToGuide } from './guidance'
import { practiceDeck, newDrill, drillAction, practiceHit, updateDrill, plateOffset } from './training'
import { configureKit, marksman } from './loadout'
import {
  titles,
  objectives,
  extra,
  PIER,
  POINT,
  ICE,
  FERRY,
  checkStory,
  blackout,
  nonCombat,
  objectiveTarget,
  nextChapter,
} from './operation'
export { titles, objectives, nonCombat }
export const coords = (x, z) => ({ x, z })
export const objectiveNode = objectiveTarget
const readouts = [['orders', 'drop', 'look'], ['water', 'guide'], ['beacon']]
export const TRAINING = 5
export const blank = () => ({ kills: 0, heads: 0, hits: 0, shots: 0, score: 0, seconds: 0 })
export function session(level, opt, events, save = null, arcade = false) {
  const training = level === TRAINING ? newDrill() : null
  const match = level === ARENA ? newMatch() : null
  const sessionRange = level === RANGE ? newRange(!!opt.free) : null
  if (match) {
    level = 2
    save = null
    arcade = true
  }
  if (sessionRange) {
    level = 0
    save = null
    arcade = false
  }
  if (training) {
    level = 0
    save = null
    arcade = false
  }
  const weapons = [configureKit(training ? 0 : opt.primary, training ? 0 : opt.mod), marksman]
  const map = training || sessionRange ? practiceDeck : extra[level] || maps[level === 4 ? 2 : level]
  const story = checkStory(save?.story)
  if (map.stealth) weapons[0] = { ...weapons[0], quiet: true }
  const phase = save?.phase || 0
  let [x, z] = phase > 0 && level !== 2 ? [map.nodes[0][0], map.nodes[0][1] - 1.7] : map.start
  if (phase > 0 && extra[level]) {
    x = map.nodes[phase - 1][0]
    z = map.nodes[phase - 1][1] - 1.61
  }
  if (phase > 0 && level === 2) {
    x = 0
    z = 18.8
  }
  if (level === 1 && phase === 2) {
    x = 0
    z = 45.72
  }
  const p = {
    x,
    z,
    eye: 1.6,
    hp: 100,
    gren: 3,
    yaw: 0,
    pitch: -0.02,
    step: 0,
    walk: 0,
    aim: 0,
    sprint: 0,
    crouch: 0,
    slide: 0,
    slideCd: 0,
    jump: 0,
    vy: 0,
    grounded: true,
    mantle: null,
    advancing: false,
    shake: 0,
    flash: 0,
    hit: 0,
    hurt: 0,
    recoil: 0,
    spring: 0,
    roll: 0,
    landing: 0,
    lift: 0,
    sway: 0,
    heat: 0,
    slot: 0,
    ammo: weapons.map((w) => w.max),
    reserve: weapons.map((w) => w.stock),
    reload: 0,
    melee: 0,
    swap: 0,
    fire: 0,
    throw: 0,
    regen: 0,
    streak: 0,
    lastKill: -10,
  }
  const s = {
    level,
    map,
    training,
    match,
    range: sessionRange,
    protection: 0,
    story,
    detection: 0,
    replay: !!save?.replay,
    initial: { ...blank(), ...(save?.phase ? save?.initial || save?.stats : save?.stats) },
    sled:
      level === FERRY ? { x: 0, z: phase === 2 ? 47 : 16, h: 1.22, w: 2.23, d: 2.68, moving: false } : null,
    support: 0,
    sea: level === 4,
    hull: level === 4 && Number.isFinite(save?.hull) ? clamp(save.hull, 1, 100) : 100,
    arcade,
    p,
    opt,
    events,
    phase,
    weapons,
    logs: [...(save?.logs || [])],
    stats: { ...blank(), ...save?.stats },
    time: 0,
    boat: 0,
    wave: 0,
    intermission: 0,
    threat: 0,
    storm: 0,
    thunder: 3.7,
    enemies: [],
    tracers: [],
    brass: [],
    particles: [],
    bursts: [],
    grenades: [],
    holes: [],
    points: [],
    resupply: [],
    killsToGo: 0,
    notice: '',
    noticeTime: 0,
    hitKind: 0,
    foeAngle: 0,
    done: false,
  }
  return s
}
export function saveAt(s, level = s.level, phase = s.phase) {
  if (s.training || s.arcade || s.range) return
  s.events.save({
    level,
    phase,
    logs: s.logs.slice(),
    stats: { ...s.stats },
    initial: { ...(level === s.level ? s.initial : s.stats) },
    story: { ...s.story, alert: level === s.level ? s.story.alert : false },
    difficulty: s.opt.difficulty,
    replay: s.replay,
  })
}
export function begin(s) {
  if (s.range) {
    s.p.z = 6.35
    s.events.radio(s.range.free ? 'rangeFree' : 'rangeReady')
    return
  }
  if (s.training) {
    s.instructor = 'drillStart'
    return
  }
  if (s.sea) {
    if (!s.phase) saveAt(s)
    startChase(s)
    return
  }
  s.nav = makeGrid(s)
  if (collide(s, s.p.x, s.p.z, 0.33)) Object.assign(s.p, nearest(s, s.p.x, s.p.z))
  if (s.match) {
    beginMatch(s, matchTools)
    return
  }
  if (extra[s.level]) {
    if (!s.phase && s.level === PIER) s.story.stealth = false
    if (!s.phase && s.level === POINT) s.story.towers = 0
    if (!s.phase && s.level === ICE) s.story.tuned = false
    if (s.phase === 1 && s.level === ICE) s.misses = 0
    s.events.radio(...stageDialogue(s))
    patrol(s, s.phase)
    if (!s.phase && s.opt.motion) {
      s.intro = 4.5
      insert(s)
    } else for (let e of s.enemies) e.cool += 1.3
    saveAt(s)
    prompt(s)
    return
  }
  if (s.arcade) {
    s.events.radio('hold')
    wave(s)
  } else {
    if (!s.phase) {
      s.events.radio(...readouts[s.level])
      patrol(s, 0)
      saveAt(s)
      if ((s.level === 0 || s.level === 2) && s.opt.motion) {
        s.intro = 4.5
        insert(s)
      } else for (let e of s.enemies) e.cool += 1.4
    } else if (s.level === 1 && s.phase === 2) {
      s.events.radio('door')
    } else if (s.level === 2) {
      if (s.phase === 1) {
        s.events.radio('swarm', 'cover')
        wave(s)
      }
    } else {
      s.events.radio(...(s.level === 0 ? ['taps', 'ghost', 'wall'] : ['ledger', 'mine']))
      patrol(s, 1)
    }
  }
  prompt(s)
}
export function notify(s, v, d = 2.5) {
  s.notice = v
  s.noticeTime = d
  s.events.status(v)
}
function patrol(s, index) {
  const squad = s.map.patrols[index]
  const tier = rules(s)
  const n =
    s.map.counts?.[tier.rookie ? 0 : tier.guided ? 1 : 2][index] ??
    tier.squads?.[s.level]?.[index] ??
    squad.length
  spawn(s, squad.slice(0, n))
}
function spawn(s, batch) {
  const tier = rules(s)
  for (let [x, z, kind, heading = PI] of batch) {
    let e = {
      x,
      z,
      kind,
      hp: [96, 73, 185][kind] * (tier.rookie ? 0.72 : 1) + (s.arcade ? min(45, s.wave * 3) : 0),
      hurt: 0,
      flash: 0,
      dead: 0,
      walk: 0,
      face: heading,
      post: { x, z, heading },
      side: s.enemies.length % 2 ? 1 : -1,
      watch: 0,
      role: s.enemies.length % 3,
      step: random() * 8,
      cool: 1.2 + random() * 2 + tier.grace * (s.arcade ? 0.48 : 1),
      burst: 0,
      strafe: random() > 0.5 ? 1 : -1,
      delay: random() * 2,
      alert: false,
      tracking: 0,
      seen: 0,
      wind: 0,
    }
    if (collide(s, x, z, 0.34)) Object.assign(e, nearest(s, x, z))
    s.enemies.push(e)
  }
}
const posts = [
  [-13, 3],
  [13, 3],
  [-13, 24],
  [13, 21],
  [5, 36],
  [-4, 32],
  [-10, 10],
  [9, 12],
  [14, 35],
  [-11, 37],
  [0, 7],
]
function wave(s) {
  s.wave++
  const tier = rules(s)
  let count = s.arcade ? min(tier.firstWave + s.wave - 1, 11) : tier.waves[s.wave - 1]
  let order = posts.map(([x, z]) => [x, z, Math.random() * 6 + Math.min(17, hypot(s.p.x - x, s.p.z - z))])
  order.sort((a, b) => b[2] - a[2])
  spawn(
    s,
    order
      .slice(0, count)
      .map(([x, z], i) => [x, z, (i + 1) % 4 === 0 && s.wave >= 2 ? 2 : i % 3 === 0 ? 1 : 0]),
  )
  notify(s, s.arcade ? 'Wave ' + String(s.wave).padStart(2, '0') : 'Incoming  /  ' + s.wave + ' of 3')
}
function collide(s, x, z, r, feet = 0) {
  if (abs(x) > s.map.w / 2 - r || z < r || z > s.map.len - r) return true
  for (let a of s.blocks)
    if (feet < a.h && abs(x - a.x) < a.w * 0.5 + r && abs(z - a.z) < a.d * 0.5 + r) return true
  for (let a of s.cans)
    if (!a.dead && feet < 1.07 && (x - a.x) ** 2 + (z - a.z) ** 2 < (0.34 + r) ** 2) return true
  return false
}
function move(s, o, u, v, r, feet = 0) {
  // Substeps keep sprinting and sliding out of thin obstacles.
  const n = 1 + floor(hypot(u, v) / 0.15)
  for (let j = 0; j < n; j++) {
    if (!collide(s, o.x + u / n, o.z, r, feet)) o.x += u / n
    if (!collide(s, o.x, o.z + v / n, r, feet)) o.z += v / n
  }
}
function underfoot(s, p) {
  if (p.jump <= 0) return 0
  let h = 0
  for (const a of s.blocks) {
    if (a.h <= p.jump && a.h > h && abs(p.x - a.x) < a.w / 2 + 0.33 && abs(p.z - a.z) < a.d / 2 + 0.33)
      h = a.h
  }
  if (p.jump >= 1.07 && h < 1.07)
    for (const a of s.cans) if (!a.dead && hypot(a.x - p.x, a.z - p.z) < 0.67) return 1.07
  return h
}
function tryMantle(s, p) {
  if (!p.advancing || p.jump > 0 || p.pitch > 0.78) return false
  const u = sin(p.yaw),
    v = cos(p.yaw)
  // Only pull up onto a clear top directly in front. Tall cover remains solid.
  for (let d = 0.42; d < 1.62; d += 0.08) {
    let x = p.x + u * d,
      z = p.z + v * d
    if (collide(s, x, z, 0.33, 1.26)) return false
    if (s.enemies.some((e) => !e.dead && hypot(e.x - x, e.z - z) < 0.8)) return false
    const a = s.blocks.find(
      (b) => b.h > 0.95 && b.h <= 1.26 && abs(x - b.x) < b.w / 2 - 0.17 && abs(z - b.z) < b.d / 2 - 0.17,
    )
    if (!a) continue
    p.mantle = { x: p.x, z: p.z, dx: u * d, dz: v * d, h: a.h, progress: 0 }
    p.reload = p.slide = p.aim = p.sprint = 0
    p.grounded = false
    s.events.sound('swing', 0.6)
    return true
  }
  return false
}
function pullUp(s, p, dt) {
  const m = p.mantle
  let k = (m.progress = clamp(m.progress + dt / 0.48))
  const vertical = clamp(k / 0.68),
    horizontal = clamp((k - 0.4) / 0.6)
  const smooth = horizontal * horizontal * (3 - 2 * horizontal)
  p.x = m.x + smooth * m.dx
  p.z = m.z + smooth * m.dz
  p.jump = m.h * vertical * vertical * (3 - 2 * vertical) + 0.07 * sin(k * PI)
  if (k === 1) {
    p.mantle = null
    p.grounded = true
    p.jump = m.h
    s.events.sound('foot')
    p.shake = 0.14
  }
}
// One flood from the player supplies a shortest path for every guard in the room.
function makeGrid(s) {
  const w = s.map.w * 2,
    h = s.map.len * 2,
    clear = new Uint8Array(w * h),
    dist = new Uint16Array(w * h),
    next = new Int32Array(w * h),
    q = new Int32Array(w * h)
  for (let i = 0; i < w * h; i++)
    clear[i] = +!collide(s, ((i % w) + 0.5) * 0.5 - w / 4, (floor(i / w) + 0.5) * 0.5, 0.35)
  return { w, h, clear, dist, next, q, refresh: 0 }
}
function nearest(s, x, z) {
  const { w, clear } = s.nav
  let id = 0,
    d = 999
  for (let i = 0; i < clear.length; i++)
    if (clear[i]) {
      let k = ((i % w) + 0.5 - 2 * x - w / 2) ** 2 + (floor(i / w) + 0.5 - 2 * z) ** 2
      if (k < d) {
        d = k
        id = i
        if (k <= 0.5) break
      }
    }
  return { x: ((id % w) + 0.5) * 0.5 - w / 4, z: (floor(id / w) + 0.5) * 0.5, id }
}
// The same obstacle grid serves all combatants. Reuse the traversal buffers
// for bot searches and restore the HUD's player tree before navigation.
function path(s, source = s.p) {
  let { w, h, clear, dist, next, q } = s.nav
  dist.fill(65535)
  let n = 1,
    start = nearest(s, source.x, source.z).id
  dist[start] = 0
  next[start] = start
  q[0] = start
  for (let head = 0; head < n; head++) {
    let i = q[head]
    for (let j of [i + 1, i - 1, i + w, i - w]) {
      if (clear[j] && dist[j] === 65535) {
        dist[j] = dist[i] + 1
        next[j] = i
        q[n++] = j
      }
    }
  }
  s.nav.refresh = 0.29
}
function slab(x, y, z, u, v, w, bx, by, bz, sx, sy, sz) {
  let x0 = (bx - sx - x) / u,
    x1 = (bx + sx - x) / u,
    z0 = (bz - sz - z) / w,
    z1 = (bz + sz - z) / w,
    y0 = (by - sy - y) / v,
    y1 = (by + sy - y) / v
  let near = max(min(x0, x1), min(z0, z1), min(y0, y1), 0)
  return near <= min(max(x0, x1), max(z0, z1), max(y0, y1)) ? near : Infinity
}
function wall(s, x, y, z, u, v, w, limit = 100, drums = true) {
  u = u || 1e-8
  v = v || 1e-8
  w = w || 1e-8
  let d = v < 0 ? min(-y / v, limit) : limit,
    b = null
  if (s.level === 1)
    d = min(
      d,
      (u > 0 ? s.map.w / 2 - x : -s.map.w / 2 - x) / u,
      (w > 0 ? s.map.len - z : -z) / w,
      v > 0 ? (6.5 - y) / v : limit,
    )
  for (let a of s.blocks) {
    let hit = slab(x, y, z, u, v, w, a.x, a.h / 2, a.z, a.w / 2, a.h / 2, a.d / 2)
    if (hit < d) {
      d = hit
      b = a.life || a.jammer !== undefined ? a : null
    }
  }
  if (drums)
    for (let a of s.cans)
      if (!a.dead) {
        let hit = slab(x, y, z, u, v, w, a.x, 0.535, a.z, 0.34, 0.535, 0.34)
        if (hit < d) {
          d = hit
          b = a
        }
      }
  return { d, b }
}
export function visible(s, e, y = 1.47, eye = s.p.eye) {
  let p = s.p
  return wall(s, p.x, eye, p.z, e.x - p.x, y - eye, e.z - p.z, 1).d >= 0.99
}
function sparks(s, x, y, z, count, big = false) {
  for (let i = 0; i < count; i++) {
    let speed = big ? 11 : 4,
      t = 0.15 + random() * (big ? 0.8 : 0.27)
    s.particles.push({
      x,
      y,
      z,
      dx: (random() - 0.5) * speed,
      dy: random() * speed * 0.8,
      dz: (random() - 0.5) * speed,
      t,
      life: t,
      big,
    })
  }
}
function hurt(s, amount, x, z, attacker = 0) {
  let p = s.p
  if (s.done || p.hp <= 0) return
  const tier = rules(s)
  const scale = s.match
    ? tier.rookie
      ? 0.41
      : tier.guided
        ? 0.67
        : tier.damage
    : s.arcade && tier.rookie
      ? min(0.91, 0.4 + s.wave * 0.046)
      : tier.damage
  if (s.training || !takeDamage(s, amount * scale)) return
  p.hurt = tier.rookie ? 0.21 : 0.46
  p.regen = tier.regenDelay
  p.shake = tier.rookie ? 0.28 : 0.75
  s.foeAngle = atan2(x - p.x, z - p.z)
  s.events.sound('hurt')
  if (!p.hp) {
    if (s.match) {
      mark(s, attacker, 0)
      s.guide = s.prompt = null
      return
    }
    s.done = true
    s.events.state('dead')
  }
}
function hit(s, e, damage, head = false, bullet = false) {
  if (e.dead || e.shield > 0 || s.done) return
  e.hp -= damage
  e.hurt = 0.14
  e.alert = true
  if (bullet) s.stats.hits++
  s.p.hit = 0.18
  s.hitKind = head ? 2 : 0
  if (e.hp <= 0) {
    e.dead = 0.001
    e.flash = 0
    e.wind = 0
    let p = s.p
    p.streak = s.time - p.lastKill < 2.6 ? p.streak + 1 : 1
    p.lastKill = s.time
    let score = (e.kind === 2 ? 175 : 100) + (head ? 50 : 0) + min(150, (p.streak - 1) * 25)
    s.stats.kills++
    s.stats.score += score
    if (head) s.stats.heads++
    s.points.push({
      text:
        '+' +
        score +
        (head ? '  HEADSHOT' : e.kind === 2 ? '  HEAVY' : '') +
        (p.streak > 1 ? '  ×' + p.streak : ''),
      t: 1.35,
    })
    s.hitKind = head ? 2 : 1
    s.events.sound('kill')
    if (s.match) mark(s, 0, e.bot)
  } else s.events.sound('hit')
}
function explosion(s, x, y, z) {
  const distance = range(s.p, { x, z })
  s.events.sound(
    'boom',
    clamp(1.27 - distance * 0.026, 0.26, 1),
    sin(atan2(x - s.p.x, z - s.p.z) - s.p.yaw) * min(0.9, distance * 0.14),
  )
  s.bursts.push({ x, y, z, t: 0.79 })
  sparks(s, x, y, z, 36, true)
  let d = hypot(s.p.x - x, s.p.z - z)
  s.p.shake = clamp(1.25 - d * 0.07)
  if (d < 4 && wall(s, x, y, z, s.p.x - x, s.p.eye - y, s.p.z - z, 1, false).d > 0.96)
    hurt(s, 68 * (1 - d / 4), x, z)
  for (let e of s.enemies)
    if (!e.dead) {
      let dist = hypot(e.x - x, e.z - z)
      if (dist < 6 && wall(s, x, y, z, e.x - x, 1.4 - y, e.z - z, 1, false).d > 0.94)
        hit(s, e, 305 * (1 - dist / 6))
    }
  for (let b of s.breakables) if (!b.broken && hypot(b.x - x, b.z - z) < 5.4) shatter(s, b, 108)
  for (let a of s.cans)
    if (!a.dead && hypot(a.x - x, a.z - z) < 3.6) {
      a.dead = true
      explosion(s, a.x, 0.68, a.z)
    }
}
function exposedCore(s) {
  if (s.level !== POINT || s.phase >= 2) return null
  const [x, z] = objectiveNode(s),
    p = s.p
  return wall(s, p.x, p.eye, p.z, x - p.x, 1.53 - p.eye, z - p.z, 1).b?.jammer === s.phase ? { x, z } : null
}
function aimAssist(s, limit) {
  let p = s.p,
    target = null
  if (s.training) {
    const off = plateOffset(s)
    return off?.error < limit ? off : null
  }
  const core = exposedCore(s)
  if (core) {
    const yaw = wrap(atan2(core.x - p.x, core.z - p.z) - p.yaw)
    const pitch = atan2(1.53 - p.eye, range(p, core)) - p.pitch
    const d = hypot(yaw, pitch)
    if (d < min(0.079, limit)) {
      target = { yaw, pitch }
      limit = d
    }
  }
  for (let e of s.enemies)
    if (!e.dead) {
      let yaw = wrap(atan2(e.x - p.x, e.z - p.z) - p.yaw),
        pitch = atan2(1.32 - p.eye, range(e, p)) - p.pitch
      let d = hypot(yaw, pitch)
      if (d < limit && visible(s, e, 1.32)) {
        limit = d
        target = { yaw, pitch }
      }
    }
  return target
}
function shoot(s) {
  let p = s.p,
    w = s.weapons[p.slot]
  if (p.fire > 0 || p.swap > 0 || p.reload > 0 || p.melee > 0 || p.throw > 0) return
  if (!p.ammo[p.slot]) {
    reload(s)
    return
  }
  if (s.range) s.range.started = true
  p.fire = w.gap
  p.ammo[p.slot]--
  s.stats.shots++
  p.flash = 0.056
  // The spring drives the weapon mesh only. View pitch and shot placement
  // continue to use the difficulty and stance dependent kick below.
  const impulse = w.pellets ? 1.35 : w.sound === 'smg' ? 0.76 : p.slot ? 1.28 : 1
  p.recoil = min(1.48, p.recoil * 0.34 + impulse * (w.grip ? 0.76 : 1))
  p.spring = 3.8 * impulse
  p.roll = sin(s.stats.shots * 2.65) * 0.037 * impulse
  if (s.opt.motion) {
    s.brass.push({ start: s.time, kind: w.sound, aim: p.aim, spin: sin(s.stats.shots * 4.74) })
    if (s.brass.length > 6) s.brass.shift()
  }
  p.shake = w.pellets ? 0.39 : p.slot ? 0.24 : 0.16
  let spread = (0.003 + p.heat * 0.011 + p.walk * 0.01) * (1 - p.aim * 0.9) * (1 - p.crouch * 0.32)
  if (w.sound === 'smg') spread *= 1.44
  let a = p.yaw + (random() - 0.5) * spread,
    b = p.pitch + (random() - 0.5) * spread
  const tier = rules(s)
  if (s.opt.assist) {
    let lock = aimAssist(
      s,
      (s.touch || s.keysOnly ? max(tier.aim, 0.112) * (tier.guided ? 1.24 : 1) : tier.aim) *
        (1 - 0.32 * p.aim),
    )
    if (lock) {
      a += lock.yaw * (tier.guided ? 0.97 : 0.88)
      b += lock.pitch * (abs(lock.pitch) < 0.018 ? 0.17 : tier.guided ? 0.92 : 0.74)
    }
  }
  if (w.pellets) {
    // Count one trigger pull for accuracy even when several pellets connect.
    let counted = false
    const rotation = random() * 2 * PI
    for (let i = 0; i < w.pellets; i++) {
      const radius = i === 0 ? 0 : (0.032 + random() * 0.046) * (1 - p.aim * 0.46)
      const angle = rotation + (2 * PI * i) / (w.pellets - 1)
      if (ray(s, w, a + cos(angle) * radius, b + sin(angle) * radius, !counted)) counted = true
    }
  } else ray(s, w, a, b, true)
  const kick = w.kick * tier.recoil * (1 - p.aim * 0.42) * (1 - p.crouch * 0.26)
  const pitch = clamp(p.pitch + kick, -1.18, 1.18)
  if (tier.guided) p.lift += pitch - p.pitch
  p.pitch = pitch
  p.yaw += (random() - 0.5) * w.kick * 0.85 * tier.recoil
  p.heat = min(1, p.heat + 0.27)
  if (s.map.stealth && !w.quiet) alertPier(s)
  s.events.sound(w.quiet ? 'quiet' : w.sound)
  if (!p.ammo[p.slot] && p.reserve[p.slot] > 0) reload(s)
}
function ray(s, w, a, b, count) {
  const p = s.p
  let u = sin(a) * cos(b) || 1e-7,
    v = sin(b) || 1e-7,
    r = cos(a) * cos(b) || 1e-7
  let { d, b: can } = wall(s, p.x, p.eye, p.z, u, v, r)
  if (s.training || s.range) {
    const plate = s.range ? rangeBullet(s, u, v, r, d) : practiceHit(s, u, v, r, d)
    if (plate) {
      sparks(s, plate.x, plate.y, plate.z, 12)
      s.tracers.push({ ...plate, player: true, t: 0.055 })
      return true
    }
  }
  let enemy = null,
    head = false
  for (let e of s.enemies)
    if (!e.dead) {
      const bend = (e.duck || 0) * 0.51
      let body = slab(p.x, p.eye, p.z, u, v, r, e.x, 0.76 - bend / 2, e.z, 0.355, 0.79 - bend / 2, 0.32)
      let helmet = slab(p.x, p.eye, p.z, u, v, r, e.x, 1.638 - bend, e.z, 0.212, 0.178, 0.22)
      if (min(body, helmet) < d) {
        d = min(body, helmet)
        enemy = e
        head = helmet <= body + 0.11
      }
      if (!s.map.stealth && range(p, e) < (w.quiet ? 7 : 32)) e.alert = true
    }
  let x = p.x + u * d,
    y = p.eye + v * d,
    z = p.z + r * d
  if (enemy) {
    let power = w.damage
    if (w.sound === 'smg') power *= clamp(1.31 - d * 0.022, 0.52, 1)
    if (w.pellets) power *= clamp(1.25 - d * 0.031, 0.26, 1)
    if (s.map.stealth && w.quiet && !enemy.alert && head) power *= 3
    hit(s, enemy, power * (head ? (w.pellets ? 1.5 : 3) : 1), head, count)
  } else if (can?.life) {
    shatter(s, can, w.damage)
  } else if (can?.jammer !== undefined) {
    if (can.jammer === s.phase && y >= 0.77 && y < 2.31) {
      jam(s, true)
    } else if (can.jammer !== s.phase && s.noticeTime <= 0) notify(s, 'Break the west jammer first')
  } else if (can) {
    can.dead = true
    explosion(s, can.x, 0.62, can.z)
    s.nav = makeGrid(s)
  } else if (d < 62) {
    if (!w.pellets || s.impactAt !== s.time) {
      s.impactAt = s.time
      s.events.sound('ring', clamp(1 - d / 38, 0.09, 0.55), sin(a - p.yaw))
    }
    s.holes.push({ x: x - u * 0.04, y: y - v * 0.04, z: z - r * 0.04, t: 14 })
    if (s.holes.length > 55) s.holes.shift()
  }
  if (d < 62) sparks(s, x, y, z, w.pellets ? 2 : enemy ? 5 : 8)
  s.tracers.push({ x, y, z, player: true, t: 0.055 })
  return !!enemy
}
function reload(s) {
  let p = s.p,
    i = p.slot
  if (!p.reload && !p.swap && p.reserve[i] > 0 && p.ammo[i] < s.weapons[i].max) {
    p.reload = s.weapons[i].reload
    s.events.sound('reload', 1, 0, p.reload)
  }
}
export function action(s, k) {
  if (s.intro && ['jump', 'use'].includes(k)) s.skip = true
  if (s.done || s.sea || s.intro || s.p.mantle) return
  if (s.match?.slots[0].wait || (s.range && !['reload', 'swap'].includes(k))) return
  if (s.tuner) {
    if (k === 'use') lockRadio(s)
    return
  }
  if (s.training && drillAction(s, k)) return
  if (s.atDoor) {
    if (k === 'use' && !s.atDoor.second) {
      // Buffer a quick double tap so the two impacts always remain distinct.
      s.atDoor.second = max(0.84, s.atDoor.time + 0.19)
      s.prompt = null
    }
    return
  }
  if (s.level === 1 && s.phase === 2 && !['use', 'jump', 'slide'].includes(k)) return
  const p = s.p
  if (k === 'reload') reload(s)
  if (k === 'jump' && p.grounded) {
    if (tryMantle(s, p)) return
    p.grounded = false
    p.vy = 4.35
    p.slide = 0
    s.events.sound('foot')
  }
  if (k === 'slide' && p.sprint > 0.3 && p.slideCd <= 0 && p.grounded) {
    p.slide = 0.67
    p.slideCd = 1.31
    s.events.sound('slide')
  }
  if (k === 'swap' && !p.swap) {
    p.swap = 0.48
    p.reload = 0
    s.events.sound('swap')
  }
  if (k === 'grenade' && p.gren > 0 && !p.throw) {
    p.gren--
    p.throw = 0.62
    s.events.sound('throw')
    let a = p.yaw,
      u = sin(a),
      v = cos(a)
    s.grenades.push({
      x: p.x,
      y: p.eye - 0.06,
      z: p.z,
      dx: u * 13 * cos(p.pitch),
      dy: 3 + 12 * sin(p.pitch),
      dz: v * 13 * cos(p.pitch),
      t: 1.52,
    })
  }
  if (k === 'melee' && !p.melee && !p.swap) {
    p.melee = 0.42
    p.reload = 0
    s.events.sound('swing')
    let e = s.enemies
      .filter(
        (e) =>
          !e.dead &&
          range(p, e) < 2.35 &&
          abs(wrap(atan2(e.x - p.x, e.z - p.z) - p.yaw)) < 0.85 &&
          visible(s, e),
      )
      .sort((a, b) => range(a, p) - range(b, p))[0]
    if (e) hit(s, e, 220)
  }
  if (k === 'use') interact(s)
}
function ai(s, e, dt) {
  let p = s.p
  if (e.dead) {
    e.dead += dt
    return
  }
  e.hurt = max(0, e.hurt - dt)
  e.flash = max(0, e.flash - dt)
  e.seen = max(0, e.seen - dt)
  let dist = range(e, p),
    a = atan2(p.x - e.x, p.z - e.z)
  const waypoint = maneuver(s, e, dt, visible, dist)
  const sight = dist < 34 && visible(s, e, 1.49 - 0.51 * e.duck)
  if (s.map.stealth && !s.story.alert) {
    if (e.alert) alertPier(s)
    else if (quietPatrol(s, e, a, sight, dist, dt)) return
  }
  if (sight || dist < 8 || s.level === 2 || s.time > 32 || s.story.alert) e.alert = true
  if (!e.alert) return
  const tier = rules(s)
  let fast = e.kind === 1,
    heavy = e.kind === 2
  e.face += clamp(wrap(a - e.face), -dt * 5, dt * 5)
  e.delay -= dt
  e.cool -= dt
  if (e.delay <= 0) {
    e.strafe *= -1
    e.delay = 0.65 + random() * 1.5
  }
  let step = 0,
    dir = a
  if (e.crouch || e.duck > 0.3) {
    step = 0
  } else if (waypoint) {
    dir = atan2(waypoint.x - e.x, waypoint.z - e.z)
    step = fast ? 3.44 : 2.95
  } else if (e.coverUntil > s.time && sight && dist > 3.4) {
    step = 0
  } else if (!sight || dist > (fast ? (tier.guided ? 7 : 4) : heavy ? 10 : 14)) {
    step = fast ? 3.7 : heavy ? 1.53 : 2.31
    if (!sight) {
      let { w, next, dist: ds } = s.nav
      let i = floor(e.z * 2) * w + floor((e.x + w * 0.25) * 2)
      if (ds[i] === 65535) i = nearest(s, e.x, e.z).id
      let j = next[i],
        x = ((j % w) + 0.5) * 0.5 - w / 4,
        z = (floor(j / w) + 0.5) * 0.5
      dir = atan2(x - e.x, z - e.z)
    } else dir += 0.18 * e.strafe
  } else if (dist > 2.25 && e.cool > 0.32) {
    dir += e.strafe * PI * 0.48
    step = heavy ? 0.6 : 1.33
  } else if (dist < 1.6) {
    dir += PI
    step = 1.7
  }
  step *= tier.pace
  let dx = sin(dir) * step,
    dz = cos(dir) * step
  for (let other of s.enemies)
    if (!other.dead && other !== e) {
      let d = range(e, other)
      if (d < 1.03) {
        dx += (e.x - other.x) * (1.03 - d) * 6
        dz += (e.z - other.z) * (1.03 - d) * 6
      }
    }
  move(s, e, dx * dt, dz * dt, 0.328)
  e.walk = approach(e.walk, min(1, step * 0.76), dt * 6)
  e.step += dt * step * 3.82
  if (!sight || e.crouch || e.duck > 0.12 || waypoint) {
    e.wind = 0
    e.tracking = 0
    e.burst = 0
    e.cool = max(e.cool, tier.tracking + 0.12)
    return
  }
  e.tracking += dt
  if (e.cool <= 0.47 && e.cool > 0) e.wind = 1 - e.cool / 0.47
  if (e.cool <= 0 && e.tracking > tier.tracking && abs(wrap(e.face - a)) < 0.4 && canFire(s, e)) {
    e.wind = 0
    e.flash = 0.086
    e.seen = 2.2
    if (!e.burst) e.burst = tier.rookie ? 2 : heavy ? 4 : fast ? 2 : 3
    e.burst--
    e.cool = e.burst ? 0.158 : (1.24 + random() * 1.49) * tier.delay
    if (!e.burst) regroup(s, e, visible, dist)
    const chance = clamp(
      (0.65 - dist * 0.016) * (1 - 0.29 * p.walk - 0.35 * (p.slide > 0) - 0.15 * p.crouch) * tier.accuracy,
      0.13,
      0.84,
    )
    let hit = random() < chance
    s.events.sound('foe', clamp(1.2 - dist / 32, 0.21, 1), sin(a - p.yaw + PI))
    s.tracers.push({ x: e.x + sin(a) * 0.82, y: 1.48, z: e.z + cos(a) * 0.82, t: 0.105, hit, side: e.strafe })
    if (hit) hurt(s, heavy ? 13 : 9.6, e.x, e.z)
  }
}
function prompt(s) {
  let p = s.p,
    info = null
  const tier = rules(s)
  const reach = tier.rookie ? 3.35 : tier.guided ? 3.04 : 2.52
  // The extra reach should never work through a high wall.
  const close = (q, r, y) => range(p, q) < r || (tier.guided && range(p, q) < reach && visible(s, q, y))
  if (s.map.intel && !s.arcade && !s.logs.includes(s.level) && close(coords(...s.map.intel), 2.35, 0.99))
    info = ['log', 'Recover ship log']
  if (!info && !s.arcade && !(s.level === 2 && s.phase === 1)) {
    let node = coords(...objectiveNode(s))
    if (close(node, 2.52, 1.65) && !(tier.guided && s.killsToGo > 0 && !nonCombat(s))) {
      if (s.level !== FERRY || s.phase !== 1) info = ['node', objectives[s.level][s.phase]]
    }
  }
  for (let [i, item] of s.map.supplies.entries())
    if (!info && close(coords(...item), 2.17, 0.87)) {
      if ((s.resupply[i] || 0) <= s.time) info = ['supply', 'Resupply', i]
      else info = ['wait', 'Resupply in ' + Math.ceil(s.resupply[i] - s.time) + 's']
    }
  if ((!info || info[0] === 'wait') && rules(s).rookie && s.guide && s.opt.assist && !s.intro) {
    // The same key used at stations can face the indicated route or guard while lost.
    const q = s.guide.point
    const diff = abs(wrap(atan2(q.x - p.x, q.z - p.z) - p.yaw))
    const lift = atan2((s.guide.foe && s.guide.found ? 1.34 : 1.54) - p.eye, max(range(q, p), 1))
    if (s.guide.core) {
      if (diff > 0.054 || abs(p.pitch - lift) > 0.047) info = ['face', 'Face jammer']
    } else if (diff > (s.guide.found ? 0.25 : 0.32) || abs(p.pitch - lift) > (s.guide.found ? 0.24 : 0.48))
      info = ['face', s.guide.found ? 'Face guard' : 'Face route']
  }
  s.prompt = info
}
function interact(s) {
  prompt(s)
  if (!s.prompt) return
  let [kind, , i] = s.prompt
  if (kind === 'wait') return
  if (kind === 'face') {
    if (s.guide) pointTo(s, s.guide.point, s.guide.foe && s.guide.found ? 1.34 : 1.54)
    return
  }
  if (kind === 'node' && extra[s.level]) {
    return station(s)
  }
  if (kind === 'node' && s.level === 1 && s.phase === 2) {
    s.atDoor = { time: 0, second: 0, taps: 0, lift: 0 }
    s.prompt = ['node', 'Knock again']
    s.noticeTime = 0
    return
  }
  if (kind === 'log') {
    s.events.sound('use')
    s.logs.push(s.level)
    notify(s, 'Log recovered   ' + s.logs.length + ' / 3')
    s.events.radio('log' + s.level)
    s.events.collect(s.logs)
  } else if (kind === 'supply') {
    s.events.sound('use')
    for (let i = 0; i < 2; i++) s.p.reserve[i] = s.weapons[i].stock
    s.p.hp = 100
    s.p.gren = max(3, s.p.gren)
    s.resupply[i] = s.time + 24
    notify(s, 'Health and supplies restored')
  } else if (kind === 'node') {
    if (s.enemies.some((e) => !e.dead)) {
      notify(s, 'Secure the deck first   /   ' + s.enemies.filter((e) => !e.dead).length + ' remaining')
      s.reveal = 4
      return
    }
    s.events.sound('use')
    if (s.phase === 0) {
      s.phase = 1
      s.transition = 2.7
      if (s.level < 2) {
        patrol(s, 1)
        s.events.radio(...(s.level === 0 ? ['taps', 'ghost', 'wall'] : ['ledger', 'mine', 'fear', 'truth']))
      } else {
        s.events.radio('swarm', 'cover')
        wave(s)
      }
      saveAt(s)
      if (s.level < 2) notify(s, 'Checkpoint reached')
    } else if (s.level === 1) {
      s.phase = 2
      saveAt(s)
      s.events.radio('door')
      s.events.sound('vent')
      s.p.reload = s.p.swap = s.p.melee = s.p.throw = 0
      s.grenades.length = 0
      notify(s, 'Pressure equalized')
    } else {
      s.done = true
      if (s.level === 0) {
        saveAt(s, PIER, 0)
        s.events.radio('order', 'brake', 'cold')
        s.events.state('cleared')
      } else {
        s.events.radio('choice', 'warn', 'call', 'reply')
        s.events.state('choice')
      }
    }
  }
  prompt(s)
}
function hatch(s, dt) {
  let d = s.atDoor
  d.time += dt
  if ((!d.taps && d.time >= 0.39) || (d.taps === 1 && d.second && d.time >= d.second)) {
    d.taps++
    s.events.sound('knock')
    s.events.status(d.taps === 1 ? 'One knock. Knock again.' : 'Two knocks.')
  }
  if (d.taps < 2) return
  const t = d.time - d.second
  if (t > 0.42 && !d.lift) s.events.sound('vent')
  const k = clamp((t - 0.42) * 0.96)
  d.lift = k * k * (3 - 2 * k)
  if (t > 1.32 && !d.spoke) {
    d.spoke = true
    s.events.radio('porch', 'kept', 'leave', 'board', 'pump')
  }
  if (t >= 2.68) {
    s.done = true
    saveAt(s, 4, 0)
    s.events.state('cleared')
  }
}
function effects(s, dt) {
  for (let g of s.grenades) {
    g.t -= dt
    g.dy -= 14 * dt
    let x = g.x + g.dx * dt,
      z = g.z + g.dz * dt
    if (collide(s, x, g.z, 0.08, g.y)) g.dx *= -0.48
    else g.x = x
    if (collide(s, g.x, z, 0.08, g.y)) g.dz *= -0.48
    else g.z = z
    g.y += g.dy * dt
    if (g.y < 0.09 || collide(s, g.x, g.z, 0.06, g.y)) {
      g.y -= g.dy * dt
      g.dy *= -0.32
      g.dx *= 0.71
      g.dz *= 0.71
    }
    if (g.t <= 0) explosion(s, g.x, g.y + 0.12, g.z)
  }
  s.grenades = s.grenades.filter((g) => g.t > 0)
  for (let key of ['particles', 'bursts', 'tracers', 'holes', 'points']) {
    let n = 0,
      a = s[key]
    for (let q of a) {
      q.t -= dt
      if (q.t <= 0) continue
      if (key === 'particles') {
        q.x += q.dx * dt
        q.y += q.dy * dt
        q.z += q.dz * dt
        q.dy -= 9 * dt
      }
      a[n++] = q
    }
    a.length = n
  }
}
export function update(s, input, dt) {
  let p = s.p
  if (s.done) return
  s.time += dt
  s.protection = max(0, s.protection - dt)
  s.stats.seconds += dt
  if (s.match) {
    advanceMatch(s, dt, matchTools)
    if (s.done) return
    s.enemies = s.enemies.filter((e) => e.dead < 2.28)
    if (s.match.slots[0].wait) {
      effects(s, dt)
      return
    }
    p = s.p
  }
  if (s.atDoor) return hatch(s, dt)
  if (s.tuner) {
    s.tuner.t += dt
    s.tuner.frequency = signalAt(s)
    s.noticeTime -= dt
    return
  }
  s.transition = max(0, (s.transition || 0) - dt)
  if (s.sea) {
    updateChase(s, input, dt)
    effects(s, dt)
    return
  }
  if (s.level === 2) {
    s.thunder -= dt
    if (s.thunder <= 0) {
      s.storm = 0.84
      s.thunder = 12 + 6 * sin(s.time * 0.71)
      s.events.sound('thunder')
    }
    s.storm = max(0, s.storm - dt)
  }
  if (s.intro) {
    let skip = s.skip || input.shooting || input.aim || input.forward || input.side
    s.intro = max(0, s.intro - dt * (skip ? 10 : 1))
    insert(s)
    if (!s.intro) for (let e of s.enemies) e.cool += 0.95
    return
  }
  s.noticeTime -= dt
  s.reveal = max(0, (s.reveal || 0) - dt)
  for (let key of [
    'grenadeCd',
    'slide',
    'slideCd',
    'hurt',
    'hit',
    'fire',
    'flash',
    'regen',
    'throw',
    'melee',
  ])
    p[key] = max(0, (p[key] || 0) - dt)
  p.shake = approach(p.shake, 0, dt * 3.3)
  // Exact underdamped response keeps the same kick at 30, 60 or 120 Hz.
  if (p.recoil || p.spring) {
    const angle = 18 * dt,
      decay = Math.exp(-19 * dt)
    const u = p.recoil,
      v = (p.spring + 19 * u) / 18
    p.recoil = decay * (u * cos(angle) + v * sin(angle))
    p.spring = 18 * decay * (v * cos(angle) - u * sin(angle)) - 19 * p.recoil
    if (Math.abs(p.recoil) + Math.abs(p.spring) < 0.001) p.recoil = p.spring = 0
  }
  p.roll *= Math.exp(-dt * 24)
  p.landing = approach(p.landing, 0, dt * 5)
  while (s.brass.length && s.time - s.brass[0].start > 0.39) s.brass.shift()
  p.heat = approach(p.heat, 0, dt * 1.94)
  p.sway *= Math.exp(-dt * 14)
  const tier = rules(s)
  if (p.regen === 0) p.hp = min(100, p.hp + dt * tier.healing)
  if (p.lift > 0) {
    const fall = min(p.lift, p.lift * dt * 9 + 0.00001)
    p.pitch = max(-1.18, p.pitch - fall)
    p.lift -= fall
  }
  if (s.range || (tier.rookie && !s.arcade)) p.reserve[p.slot] = s.weapons[p.slot].stock
  if (p.swap) {
    let last = p.swap
    p.swap = max(0, p.swap - dt)
    if (last > 0.24 && p.swap <= 0.24) p.slot = 1 - p.slot
  }
  if (p.reload) {
    p.reload = max(0, p.reload - dt)
    if (!p.reload) {
      let i = p.slot,
        n = min(s.weapons[i].max - p.ammo[i], p.reserve[i])
      p.ammo[i] += n
      p.reserve[i] -= n
    }
  }
  let { forward, side, turn, tilt, shooting, aim, crouch, sprint } = input
  p.advancing = forward > 0.26
  if (p.mantle) {
    shooting = sprint = aim = crouch = false
    forward = side = 0
  }
  const len = hypot(forward, side)
  p.yaw = wrap(p.yaw + turn * dt * (p.aim ? 1.04 : 2.22))
  p.pitch = clamp(p.pitch + tilt * dt * (p.aim ? 0.7 : 1.48), -1.18, 1.18)
  turnToGuide(s, dt, input)
  if (s.training) {
    if (s.training.step !== 3) shooting = false
    if (s.training.step >= 4) aim = false
  }
  p.manualAim = max(0, (p.manualAim || 0) - dt)
  if (aim && tier.guided && s.opt.assist && !p.reload && !p.swap && !p.manualAim) {
    const lock = aimAssist(s, tier.rookie ? 0.31 : 0.14)
    if (lock) {
      const pull = min(1, dt * (tier.rookie ? 7 : 3))
      // An intentional adjustment away from center mass (e.g. toward a head)
      // takes precedence over magnetic aim.
      if (!turn || lock.yaw * turn >= 0) p.yaw += lock.yaw * pull
      if (!tilt || lock.pitch * tilt >= 0) p.pitch += lock.pitch * pull
    }
  }
  const holstered = s.level === 1 && s.phase === 2
  p.aim = approach(
    p.aim,
    aim && !holstered && !p.swap && !p.reload && !p.melee ? 1 : 0,
    dt * (s.weapons[p.slot].sound === 'smg' ? 8.8 : 6.5) * (s.weapons[p.slot].grip ? 0.88 : 1),
  )
  p.sprint = approach(
    p.sprint,
    +!!(forward > 0.4 && sprint && !crouch && !shooting && !aim && !p.slide),
    dt * 6,
  )
  p.crouch = approach(p.crouch, crouch || p.slide ? 1 : 0, dt * 7)
  if (p.mantle) pullUp(s, p, dt)
  else {
    const floorY = underfoot(s, p)
    p.vy -= dt * 12.6
    p.jump += dt * p.vy
    if (p.jump <= floorY) {
      if (!p.grounded && p.vy < -3) {
        p.shake = min(0.32, -p.vy * 0.04)
        p.landing = min(1, -p.vy * 0.165)
        s.events.sound('foot')
      }
      p.jump = floorY
      p.grounded = true
      p.vy = 0
    } else p.grounded = false
  }
  peek(s, p, dt)
  let speed = ((4.55 + 2.9 * p.sprint) * (1 - p.aim * 0.45) * (1 - p.crouch * 0.53) * dt) / max(len, 1)
  if (s.weapons[p.slot].sound === 'smg') speed *= 1.075
  if (p.slide) {
    speed = (3 + 10 * p.slide) * dt
    forward = 1
    side *= 0.3
  }
  let dx = (sin(p.yaw) * forward + cos(p.yaw) * side) * speed,
    dz = (cos(p.yaw) * forward - sin(p.yaw) * side) * speed
  for (let e of s.enemies)
    if (!e.dead && range(e, p) < 0.87) {
      let dot = dx * (e.x - p.x) + dz * (e.z - p.z)
      if (dot > 0) {
        dx = 0
        dz = 0
      }
    }
  let x0 = p.x,
    z0 = p.z
  move(s, p, dx, dz, 0.33, min(1.26, p.jump))
  let distance = hypot(p.x - x0, p.z - z0)
  p.walk = approach(p.walk, p.slide || !p.grounded || !distance ? 0 : min(1, len), dt * 8)
  let last = p.step
  p.step += distance * 2.36
  if (floor(last / PI) !== floor(p.step / PI) && p.grounded && !p.slide)
    s.events.sound('foot', 0.64 + p.sprint * 0.25)
  if (shooting && !holstered) shoot(s)
  if (s.training || s.range) {
    if (s.range) rangeTick(s, dt)
    else updateDrill(s, dt)
    effects(s, dt)
    return
  }
  if (s.sled && s.phase === 1) escort(s, dt)
  s.detection = 0
  s.nav.refresh -= dt
  if (s.nav.refresh <= 0) path(s)
  if (!s.match) command(s, nearest, visible)
  if (!s.match)
    for (let e of s.enemies) {
      ai(s, e, dt)
      if (s.done) return
    }
  s.enemies = s.enemies.filter((e) => e.dead < 2.4)
  effects(s, dt)
  if (s.done) return
  let living = s.enemies.filter((e) => !e.dead)
  s.threat = approach(s.threat, living.some((e) => e.alert) ? 1 : 0, dt * 0.64)
  if (!s.match && !living.length && (s.arcade || (s.level === 2 && s.phase === 1))) {
    if (!s.arcade && s.wave === 3) {
      s.phase = 2
      s.events.radio('evac')
      saveAt(s)
      notify(s, 'Beacon ready')
    } else {
      if (!s.intermission) {
        s.intermission = s.arcade ? 5 : 3.2
        if (s.arcade) {
          s.p.hp = 100
          s.p.gren = 3
          s.p.reserve = s.weapons.map((w) => w.stock)
          notify(s, 'Wave clear   /   Resupplied', 3)
        } else if (s.wave === 1) s.events.radio('half')
      }
      s.intermission -= dt
      if (s.intermission <= 0) {
        s.intermission = 0
        wave(s)
      }
    }
  }
  const refresh =
    !s.guide ||
    s.guide.foe?.dead ||
    s.guide.phase !== s.phase ||
    s.time - s.guide.time > 0.21 ||
    s.killsToGo !== living.length
  s.killsToGo = living.length
  if (refresh && s.match) path(s)
  if (refresh) {
    const core = exposedCore(s)
    // Only offer the ranged option when the bullet trace can reach the correct
    // core. Fall back to the walking route if cover obstructs it.
    if (core && rules(s).guided && s.opt.guidance !== false && range(s.p, core) > 3.4)
      s.guide = { point: core, goal: core, core: true, route: [], found: true, phase: s.phase, time: s.time }
    else navigate(s, nonCombat(s) ? [] : living, objectiveNode(s), collide, visible)
  }
  prompt(s)
}

function clearBlock(s, b) {
  s.blocks = s.blocks.filter((v) => v !== b)
  s.nav = makeGrid(s)
  s.guide = null
}
function shatter(s, b, power) {
  if (b.broken) return
  b.life -= power
  if (b.life > 0) return
  b.broken = s.time || 0.0001
  clearBlock(s, b)
  s.events.sound('snap')
  sparks(s, b.x, 0.86, b.z, 16)
}
function alertPier(s) {
  if (s.story.alert || !s.map.stealth) return
  s.story.alert = true
  for (let e of s.enemies)
    if (!e.dead) {
      e.alert = true
      e.cool = max(1.2, e.cool)
    }
  s.events.sound('radio')
  notify(s, 'Alarm raised   /   Continue to the objective', 3)
  if (s.level === PIER) s.events.radio('caught')
}
function quietPatrol(s, e, a, sight, d, dt) {
  const p = s.p,
    tier = rules(s),
    post = e.post
  const scan = s.time * 0.89 + post.x * 0.19
  const lateral = sin(s.time * 0.56 + post.z * 0.7) * 2.1
  const dx = post.x - e.x + lateral * cos(post.heading),
    dz = post.z - e.z - lateral * sin(post.heading)
  const speed = hypot(dx, dz)
  const stride = min(1, speed)
  move(s, e, dx * dt, dz * dt, 0.328)
  e.walk = approach(e.walk, stride, dt * 3)
  e.step += dt * stride * 3.8
  const facing = post.heading + sin(scan) * 0.62
  const vision = abs(wrap(a - e.face)) < 0.66
  const dim = blackout(s)
  e.radius = (dim ? 12 : 19) * (tier.rookie ? 0.79 : 1) * (p.crouch > 0.55 ? 0.68 : 1)
  const detected =
    d < 1.42 || (sight && ((vision && d < e.radius) || (d < (p.sprint > 0.25 ? 9 : 3.2) && p.crouch < 0.45)))
  e.watch = clamp(
    e.watch + (detected ? dt * (p.crouch > 0.5 ? 0.64 : 1.18) * (tier.rookie ? 0.54 : 1) : -dt * 0.58),
  )
  e.face = wrap(e.face + clamp(wrap((e.watch > 0.15 ? a : facing) - e.face), -dt * 2.12, dt * 2.12))
  s.detection = max(s.detection, e.watch)
  if (e.watch < 1) return true
  alertPier(s)
  return false
}
function nextStage(s) {
  s.phase++
  s.transition = 2.13
  s.guide = null
  s.orient = null
  s.prompt = null
  s.events.sound(blackout(s) && s.phase === 1 ? 'breaker' : 'use')
  s.events.radio(...stageDialogue(s))
  patrol(s, s.phase)
  s.killsToGo = s.enemies.filter((e) => !e.dead).length
  saveAt(s)
}
// Apply support for both an in-person winch start and a checkpoint restore.
function stageDialogue(s) {
  const lines = [...s.map.radio[s.phase]]
  if (s.level === FERRY && s.phase === 1) {
    if (s.story.ward === 1) {
      lines.push('onboard')
      s.reveal = 18
      s.p.gren = 5
    } else if (s.story.ward === 2) {
      lines.push('wing')
      s.support = 3.6
    }
  }
  return lines
}
function finishDistrict(s) {
  s.done = true
  if (s.level === PIER) s.story.stealth = !s.story.alert
  if (s.map.exit.length) s.events.radio(...s.map.exit)
  saveAt(s, nextChapter(s.level), 0)
  s.events.state('cleared')
}
export function decide(s, ward) {
  if (s.level !== POINT || s.phase !== 2 || !s.awaiting || ![1, 2].includes(ward)) return
  s.awaiting = false
  s.story.ward = ward
  s.events.radio(...(ward === 1 ? ['spared', 'aboard'] : ['decoy', 'abandon']))
  finishDistrict(s)
}
function jam(s, ranged = false) {
  const [x, z] = objectiveNode(s)
  const block = s.blocks.find((b) => b.jammer === s.phase)
  if (!block) return
  if (ranged && hypot(s.p.x - x, s.p.z - z) > 3.4) s.story.towers |= 1 << s.phase
  clearBlock(s, block)
  sparks(s, x, 1.53, z, 32, true)
  s.bursts.push({ x, y: 1.7, z, t: 0.81 })
  s.events.sound('boom')
  s.p.shake = 0.37
  nextStage(s)
}
function station(s) {
  if (!nonCombat(s) && s.enemies.some((e) => !e.dead)) {
    notify(s, 'Clear the remaining guards')
    s.reveal = 4
    return
  }
  if (s.level === POINT) {
    if (s.phase < 2) return jam(s)
    s.awaiting = true
    s.events.state('rescue')
    return
  }
  if (s.level === ICE && s.phase === 1) {
    s.tuner = { t: 0, frequency: 0, attempt: 0 }
    s.prompt = ['node', 'Lock signal']
    s.p.aim = s.p.sprint = 0
    s.guide = null
    s.events.sound('radio')
    return
  }
  if (s.level === FERRY && s.phase === 1) return
  if (s.phase === 2) finishDistrict(s)
  else nextStage(s)
}
export function signalAt(s) {
  const t = s.tuner
  return 0.5 - 0.5 * cos(t.t * 1.61)
}
export function signalWidth(s) {
  return min(0.52, (rules(s).rookie ? 0.23 : 0.136) + 0.091 * s.tuner.attempt)
}
function lockRadio(s) {
  const b = s.tuner
  if (b.t < 0.2) return
  if (abs(signalAt(s) - 0.5) > signalWidth(s)) {
    b.attempt++
    s.events.sound('empty')
    return
  }
  s.story.tuned = !b.attempt
  s.tuner = null
  nextStage(s)
}
function escort(s, dt) {
  const b = s.sled
  if (s.support > 0) {
    s.support -= dt
    if (s.support <= 0) {
      const enemy = s.enemies.filter((e) => !e.dead && range(e, s.p) > 6).sort((a, b) => b.z - a.z)[0]
      if (enemy) {
        explosion(s, enemy.x, 1.26, enemy.z)
        notify(s, 'Briggs   /   Air support')
      }
    }
  }
  b.moving = range(s.p, b) <= 6.2
  if (!b.moving) return
  const dz = dt * 1.83
  // Stop before pushing a player who has run ahead into a solid prop.
  if (abs(s.p.x) < 1.47 && s.p.z > b.z && s.p.z - b.z < 1.72 + dz) {
    move(s, s.p, 0, dz, 0.33)
    if (s.p.z - b.z < 1.66 + dz) {
      b.moving = false
      return
    }
  }
  // A cell center is z = 0.25 + row / 2. Invalidate as either edge
  // crosses a center, including the final partial step at the bow.
  const last = b.z,
    margin = b.d / 2 + 0.35
  b.z = min(47, last + dz)
  if (
    floor(2 * (last - margin) - 0.5) !== floor(2 * (b.z - margin) - 0.5) ||
    Math.ceil(2 * (last + margin) - 0.5) !== Math.ceil(2 * (b.z + margin) - 0.5)
  )
    s.nav = makeGrid(s)
  if (b.z >= 47) {
    b.moving = false
    nextStage(s)
  }
}

const matchTools = {
  collide,
  move,
  hurt,
  spawn,
  direct(s, e, b) {
    return wall(s, e.x, 1.49, e.z, b.x - e.x, (b.eye || 1.49) - 1.49, b.z - e.z, 1).d > 0.995
  },
  toward(s, e, b) {
    path(s, b)
    const nav = s.nav
    let index = nearest(s, e.x, e.z).id
    if (nav.dist[index] === 65535 || nav.dist[index] < 1) return null
    index = nav.next[index]
    return { x: ((index % nav.w) + 0.5) * 0.5 - nav.w / 4, z: (floor(index / nav.w) + 0.5) * 0.5 }
  },
}
