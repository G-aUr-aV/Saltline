// Deterministic campaign tests use production map geometry, pathfinding, hit tests and game transitions.
// An in-process player steers the same inputs used by the keyboard, with deliberately good reaction times.
const assert = require('node:assert/strict'),
  { buildSync } = require('esbuild'),
  fs = require('fs')
const output = buildSync({
  stdin: {
    contents: `
import * as game from './src/game.js'
import * as kit from './src/loadout.js'
import * as progress from './src/career.js'
import * as story from './src/operation.js'
import * as balance from './src/balance.js'
import {buildWorld} from './src/world.js'
import {attach, reset, seed} from './src/geometry.js'
attach(new Float32Array(96000*19))
export {game,buildWorld,reset,seed,story,balance,kit,progress}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'cjs',
  write: false,
  platform: 'node',
  plugins: [],
}).outputFiles[0].text
let moduleData = {}
new Function('exports', 'module', output)(moduleData, moduleData)
let { game: g, reset, buildWorld, seed, story, balance, kit, progress } = moduleData.exports
const brush = {
  save() {},
  restore() {},
  fillRect() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  fill() {},
  createRadialGradient() {
    return { addColorStop() {} }
  },
}
let opt = { motion: 1, difficulty: 1, assist: true },
  save = null,
  state = '',
  history = []
const events = {
  collect(a) {
    save.logs = [...a]
  },
  save(d) {
    save = structuredClone(d)
  },
  status() {},
  state(s) {
    state = s
  },
  radio(...keys) {
    history.push(...keys)
  },
  sound() {},
}
function level(id, checkpoint = null, arcade = false) {
  let s = g.session(id, opt, events, checkpoint, arcade)
  state = ''
  reset(0)
  if (!s.sea) buildWorld(s, brush)
  g.begin(s)
  return s
}
let empty = () => ({
  turn: 0,
  tilt: 0,
  forward: 0,
  side: 0,
  aim: false,
  shooting: false,
  crouch: false,
  sprint: false,
})
function run(s, steps = 1, i = empty()) {
  for (let n = 0; n < steps; n++) g.update(s, i, 1 / 60)
}
function controls(s) {
  let p = s.p,
    i = empty()
  if (s.intro) return i
  if (s.helm) {
    const h = s.helm,
      target = h.gates[h.index]
    if (target) i.side = Math.max(-1, Math.min(1, (target.x - p.x - h.velocity * 0.36) * 0.41))
    return i
  }
  if (s.tuner) {
    if (Math.abs(s.tuner.frequency - 0.5) < 0.09) g.action(s, 'use')
    return i
  }
  if (s.sled && s.phase === 1 && s.sled.moving && !s.enemies.some((e) => !e.dead)) return i
  if (!s.sea && s.prompt && ['log', 'node'].includes(s.prompt[0]) && !s.enemies.some((e) => !e.dead)) {
    if (s.prompt[0] === 'log' || !s.map.intel || s.logs.includes(s.level)) {
      g.action(s, 'use')
      return i
    }
  }
  let live = (s.sea ? s.boats : s.enemies).filter((b) => !b.dead)
  const dist = (b) => Math.hypot(b.x - p.x, b.z - p.z)
  let target = live.filter((b) => s.sea || g.visible(s, b, 1.615)).sort((a, b) => dist(a) - dist(b))[0]
  if (target) {
    let d = dist(target)
    let yaw = Math.atan2(target.x - p.x, target.z - p.z),
      pitch = Math.atan2((s.sea ? 0.9 : 1.62) - p.eye, d)
    let a = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)),
      v = pitch - p.pitch
    i.turn = Math.sign(a) * Math.min(1, Math.abs(a) * 19)
    i.tilt = Math.sign(v) * Math.min(1, Math.abs(v) * 26)
    i.aim = !s.sea && d > 4 && Math.abs(a) < 0.178
    i.shooting = Math.abs(a) < (s.sea ? 0.032 : 0.019) && Math.abs(v) < (s.sea ? 0.044 : 0.022)
    if (d < 2 && !s.sea && Math.abs(a) < 0.62) g.action(s, 'melee')
    if (s.sea && p.heat > 0.84) i.shooting = false
    return i
  }
  if (s.sea) return i
  if (p.ammo[p.slot] < 12) g.action(s, 'reload')
  let pos = !s.map.intel || s.logs.includes(s.level) ? g.objectiveNode(s) : s.map.intel
  if (s.arcade || (s.level === 2 && s.phase === 1 && !live.length)) return i
  if (s.sled && s.phase === 1) {
    const follow = story.escortPoint(s)
    pos = [follow.x, follow.z]
  }
  if (live.length) pos = [live[0].x, live[0].z]
  const nav = s.nav,
    w = nav.w
  let best = 1e5,
    id = -1
  for (let j = 0; j < nav.dist.length; j++) {
    let value =
      (((j % w) + 0.5) * 0.5 - w / 4 - pos[0]) ** 2 + ((Math.floor(j / w) + 0.5) * 0.5 - pos[1]) ** 2
    if (nav.dist[j] < 65535 && value < best) {
      id = j
      best = value
    }
  }
  if (id < 0) return i
  while (nav.dist[id] > 1) id = nav.next[id]
  let tx = ((id % w) + 0.5) * 0.5 - w / 4,
    tz = (Math.floor(id / w) + 0.5) * 0.5
  let yaw = Math.atan2(tx - p.x, tz - p.z) - p.yaw
  let sp = Math.min(1, Math.hypot(tx - p.x, tz - p.z) * 4)
  i.forward = Math.cos(yaw) * sp
  i.side = Math.sin(yaw) * sp
  return i
}
function campaign(trial, primary = 0, difficulty = trial % 2) {
  Math.random = seed(124 + trial)
  opt.difficulty = difficulty
  opt.primary = primary
  history = []
  save = null
  let results = []
  for (let id of story.sequence) {
    if (save) assert.equal(save.level, id)
    let s = level(id, save)
    let guard = 0,
      retries = 0
    for (; guard < 60 * 150; guard++) {
      run(s, 1, controls(s))
      if (state === 'dead' && retries < 5) {
        retries++
        s = level(id, save)
      }
      if (state === 'rescue') g.decide(s, (trial % 2) + 1)
      if (state) break
    }
    results.push([id, +(guard / 60).toFixed(1), retries, s.stats.kills, s.logs.length, state])
    if (state !== (id === 2 ? 'choice' : 'cleared'))
      console.log({
        trial,
        results,
        p: s.p,
        enemy: s.enemies.map((e) => [e.x, e.z]),
        phase: s.phase,
        nav: s.nav?.dist[0],
        prompt: s.prompt,
      })
    assert.equal(state, id === 2 ? 'choice' : 'cleared')
    assert.ok(s.stats.hits <= s.stats.shots)
    if (id === 2) {
      assert.deepEqual(s.logs, [0, 1, 2])
      assert.equal(s.story.ward, (trial % 2) + 1)
      assert.equal(s.story.tuned, true)
    }
    if (id === story.POINT) assert.equal(save.story.ward, (trial % 2) + 1)
  }
  assert.ok(
    ['orders', 'ghost', 'water', 'door', 'porch', 'kept', 'pump', 'pickup', 'back', 'beacon', 'reply'].every(
      (k) => history.includes(k),
    ),
  )
  console.log('Trial', trial, 'kit', primary, JSON.stringify(results))
}
if (!process.argv.includes('--focus')) {
  for (let j = 0; j < 4; j++) campaign(j)
  for (let primary of [1, 2]) {
    campaign(2 + 2 * primary, primary)
    campaign(3 + 2 * primary, primary)
  }
  for (let primary of [0, 1, 2]) campaign(8 + primary, primary, 3)
  opt.primary = 0
  opt.difficulty = 1
  let checkpoint = structuredClone(save)
  let s = level(2, save)
  assert.equal(s.phase, 2)
  g.action(s, 'use')
  assert.equal(state, 'choice')
  s = level(2, null, true)
  assert.equal(s.wave, 1)
  for (let j = 0; j < 60 * 90 && s.wave < 3 && !s.done; j++) run(s, 1, controls(s))
  assert.equal(s.wave, 3)
  assert.deepEqual(save, checkpoint)
  for (const delay of [0, 8, 40, 150]) {
    s = level(1, { level: 1, phase: 2, logs: [0, 1], stats: g.blank() })
    run(s, 10, { ...empty(), shooting: true })
    assert.equal(s.p.ammo[0], 30)
    g.action(s, 'use')
    run(s, delay)
    assert.ok(s.atDoor.taps <= 1)
    assert.equal(state, '')
    g.action(s, 'use')
    run(s, 232)
    assert.equal(s.atDoor.taps, 2)
    assert.equal(s.atDoor.lift, 1)
    assert.equal(state, 'cleared')
    assert.equal(save.level, 4)
  }
  s = level(4)
  run(s, 201, { ...empty(), shooting: true })
  assert.ok(s.jam > 0)
  run(s, 150)
  assert.equal(s.jam, 0)
  run(s, 60 * 158)
  assert.equal(state, 'dead')
  s = level(0)
  run(s, 300)
  assert.equal(s.p.ammo[0], 30)
  run(s, 1, { ...empty(), shooting: true })
  assert.equal(s.p.ammo[0], 29)
  g.action(s, 'reload')
  run(s, 96)
  assert.equal(s.p.ammo[0], 30)
  g.action(s, 'swap')
  run(s, 30)
  assert.equal(s.p.slot, 1)
  g.action(s, 'grenade')
  assert.equal(s.p.gren, 2)
  run(s, 24, { ...empty(), forward: 1, sprint: true })
  g.action(s, 'slide')
  assert.ok(s.p.slide > 0)
  g.action(s, 'jump')
  run(s, 6)
  assert.ok(s.p.jump > 0)
  // Face the first low crate, climb from a run, stand, and step off its far edge.
  s = level(0)
  s.intro = 0
  Object.assign(s.p, { x: 3.8, z: 8.39 })
  run(s, 2, { ...empty(), forward: 1 })
  g.action(s, 'jump')
  assert.ok(s.p.mantle)
  run(s, 43)
  assert.equal(s.p.jump, 1.22)
  assert.ok(s.p.grounded)
  assert.ok(s.p.eye > 2.81 && s.p.eye < 2.83)
  run(s, 66, { ...empty(), forward: 1 })
  assert.equal(s.p.jump, 0)
  assert.ok(s.p.grounded && s.p.z > 11)
  // The stacked container cannot be climbed.
  Object.assign(s.p, { x: -6.2, z: 3.1 })
  run(s, 3, { ...empty(), forward: 1 })
  g.action(s, 'jump')
  assert.equal(s.p.mantle, null)
  run(s, 51, { ...empty(), forward: 1 })
  assert.ok(s.p.z < 3.18)
  assert.equal(s.p.jump, 0)
  for (let [primary, rounds] of [
    [0, 30],
    [1, 40],
    [2, 8],
  ]) {
    opt.primary = primary
    s = level(0)
    s.intro = 0
    assert.equal(s.p.ammo[0], rounds)
    assert.equal(s.p.ammo[1], 12)
    Object.assign(s.enemies[0], { x: 0, z: 5.5, hp: 1e6 })
    s.p.pitch = -0.13
    run(s, 1, { ...empty(), shooting: true })
    assert.equal(s.stats.hits, 1)
    assert.equal(s.stats.shots, 1)
    assert.equal(s.p.ammo[0], rounds - 1)
    g.action(s, 'reload')
    run(s, 125)
    assert.equal(s.p.ammo[0], rounds)
    assert.equal(s.p.reserve[0], s.weapons[0].stock - 1)
  }
}

// Focused exercises also run independently of the long-form campaign.
Math.random = seed(273)
opt = { primary: 0, difficulty: 3, motion: 0, assist: true, guidance: true }
let s = level(0),
  checkpoint = structuredClone(save)
const c = progress.career()
// A first-attempt tune followed by a reload used to show 27s in the
// debrief and 28s in Mission select. Check the elapsed time from a checkpoint too.
{
  const record = progress.career()
  const run = {
    level: story.ICE,
    stats: { ...g.blank(), seconds: 147.85 },
    initial: { ...g.blank(), seconds: 120 },
    story: { tuned: true },
    logs: [],
  }
  progress.settle(record, run, 'cleared')
  const saved = progress.career(JSON.parse(JSON.stringify(record)))
  assert.equal(saved.best[story.ICE], 27)
  assert.equal(saved.seconds, 27)
  assert.equal(saved.best[story.ICE], progress.summary(run).seconds)
  assert.ok(saved.challenges.includes(story.ICE))
  run.stats.seconds = 180.02
  progress.settle(saved, run, 'cleared')
  assert.equal(saved.best[story.ICE], 27)
  assert.equal(saved.seconds, 87)
  console.log('Debrief, career and saved mission time agree')
}
s = level(g.TRAINING)
g.action(s, 'use')
run(s, 86, { ...empty(), forward: 1, shooting: true })
assert.equal(s.training.step, 1)
assert.equal(s.stats.shots, 0)
s.p.yaw = 0.2
run(s, 15, { ...empty(), aim: true })
assert.equal(s.training.step, 3)
run(s, 19, { ...empty(), shooting: true })
assert.equal(s.training.hits, 1)
s.p.yaw = -0.2
run(s, 16, { ...empty(), shooting: true })
assert.equal(s.training.step, 4)
g.action(s, 'reload')
run(s, 112)
assert.equal(s.training.step, 5)
s.p.yaw = 0
run(s, 156, { ...empty(), forward: 1 })
g.action(s, 'use')
assert.equal(state, 'trained')
progress.settle(c, s, state)
assert.deepEqual(c.badges, [0])
assert.equal(c.shots, 0)
assert.deepEqual(save, checkpoint)
console.log('Six drills and isolated training record passed')

s = level(story.RANGE)
run(s, 61 * 60)
assert.equal(s.range.remaining, 45)
assert.equal(s.range.started, false)
for (let j = 0; j < 46 * 60 && !s.done; j++) {
  const target = s.range.plates[s.range.hits % 3]
  s.p.yaw = Math.atan2(target.x, target.z - s.p.z)
  s.p.pitch = Math.atan2(target.y - s.p.eye, Math.hypot(target.x, target.z - s.p.z))
  run(s, 1, { ...empty(), shooting: target.height > 0.92 && !s.range.wait })
}
assert.equal(state, 'rangeScore')
assert.ok(s.range.hits > 40)
assert.equal(s.stats.hits, s.range.hits)
progress.settle(c, s, state)
assert.ok(c.badges.includes(6))
assert.deepEqual(save, checkpoint)
opt.free = true
s = level(story.RANGE)
run(s, 63 * 60, { ...empty(), shooting: true })
assert.ok(s.range.started && !s.done)
assert.deepEqual(save, checkpoint)
opt.free = false
console.log('Timed and free practice passed')

s = level(story.ARENA)
run(s, 182 * 60)
assert.equal(state, 'board')
assert.equal(s.match.slots.length, 6)
assert.ok(s.match.slots[0].deaths >= 1)
assert.ok(s.match.slots.some((b) => b.kills >= 10))
assert.equal(
  s.match.slots.reduce((count, v) => count + v.kills - v.deaths, 0),
  0,
)
assert.deepEqual(save, checkpoint)
progress.settle(c, s, state)
s = level(story.ARENA)
for (let j = 0; j < 181 * 60 && !s.done; j++) {
  // Turn to the closest visible unshielded bot and fire a controlled burst.
  const p = s.p
  const dist = (e) => Math.hypot(e.x - p.x, e.z - p.z)
  const enemy = s.enemies
    .filter((e) => !e.dead && !e.shield && g.visible(s, e))
    .sort((a, b) => dist(a) - dist(b))[0]
  if (enemy) {
    p.yaw = Math.atan2(enemy.x - p.x, enemy.z - p.z)
    p.pitch = Math.atan2(1.62 - p.eye, dist(enemy))
  }
  run(s, 1, {
    ...empty(),
    shooting: !!enemy,
    forward: enemy ? 0 : 0.74,
    side: enemy ? 0.31 : 0,
    aim: !!enemy,
  })
}
assert.equal(s.match.winner, 0)
assert.equal(s.match.slots[0].kills, 10)
progress.settle(c, s, state)
assert.equal(c.wins, 1)
assert.equal(c.matches, 2)
assert.ok(c.badges.includes(5))
assert.deepEqual(save, checkpoint)
console.log('Crossfire scoring, AI competition, respawns and victory passed')

// A moving half-meter grid must not send a follower across the tow path.
for (let z = 16; z < 47; z += 0.031) {
  const sled = { x: 0, z }
  const behind = story.escortPoint({ sled, p: { x: -0.2, z: z - 6.2 } })
  assert.ok(behind.x === 0 && behind.z <= z - 2)
  for (const side of [-1, 1]) {
    const flank = story.escortPoint({ sled, p: { x: side * 6.3, z: z + 0.2 } })
    assert.ok(side * flank.x >= 2 && flank.z === z)
  }
}
// A final quarter step can leave the stopped sled blocking a cell that
// used to be passable on the next row. Reproduce the approach on both sides.
for (const side of [-1, 1]) {
  const q = level(story.FERRY, { level: story.FERRY, phase: 1, stats: g.blank() })
  q.enemies.length = 0
  Object.assign(q.p, { x: side * 1.52, z: 48.25 })
  q.sled.z = 46.525
  run(q, 18)
  assert.equal(q.phase, 2)
  assert.equal(q.sled.z, 47)
  const { w, clear, dist } = q.nav
  const cell = (x, z) => Math.floor(2 * z) * w + Math.floor(w / 2 + 2 * x)
  assert.equal(clear[cell(side * 1.25, 48.25)], 0, 'route cuts through the stopped sled')
  assert.equal(clear[cell(side * 1.75, 48.25)], 1)
  assert.ok(dist[cell(0, 55.25)] < 65535)
  assert.equal(clear[cell(0, 45.25)], 1)
}
console.log('Both routes past the stopped ferry sled passed')
for (const ward of [1, 2]) {
  s = level(story.FERRY, { level: story.FERRY, phase: 1, stats: g.blank(), story: { ward } })
  assert.equal(s.story.ward, ward)
  if (ward === 1) {
    assert.equal(s.p.gren, 5)
    assert.equal(s.reveal, 18)
  } else assert.equal(s.support, 3.6)
}
s = level(0)
assert.equal(balance.takeDamage(s, 125), false)
assert.ok(s.protection && s.p.hp >= 50)
const last = s.p.hp
assert.equal(balance.takeDamage(s, 12), false)
assert.equal(s.p.hp, last)
s = level(2, null, true)
assert.equal(balance.takeDamage(s, 101), true)
assert.equal(s.p.hp, 0)
s = level(0)
Object.assign(s.p, { x: 3.8, z: 8.39 })
const foe = { x: 3.8, z: 14 }
run(s, 20, { ...empty(), crouch: true })
assert.ok(s.p.cover && !g.visible(s, foe))
run(s, 25, { ...empty(), crouch: true, aim: true })
assert.ok(s.p.cover && g.visible(s, foe))
run(s, 25, { ...empty(), crouch: true })
assert.ok(!g.visible(s, foe))
assert.equal(kit.configureKit(0, 3).max, 40)
assert.equal(kit.configureKit(1, 2).kick, kit.primaries[1].kick * 0.65)
assert.equal(kit.configureKit(0, 1).quiet, true)
assert.equal(kit.primaries[0].max, 30)
assert.ok(progress.rank(c).index >= 1)
console.log('Attachments, ranks, ferry support, Rookie protection and physical cover passed')

s = level(story.ICE, { level: story.ICE, phase: 1, stats: g.blank() })
Object.assign(s.p, { x: -11, z: 36.6 })
g.action(s, 'use')
assert.ok(s.tuner)
run(s, 15)
g.action(s, 'use')
assert.equal(s.tuner.attempt, 1)
const narrow = g.signalWidth(s)
g.action(s, 'use')
assert.ok(g.signalWidth(s) > narrow)
run(s, 43)
g.action(s, 'use')
assert.equal(s.phase, 2)
assert.equal(s.story.tuned, false)
assert.equal(save.phase, 2)

s = level(story.POINT)
run(s, 8)
assert.ok(s.guide.core && s.prompt?.[1] === 'Face jammer')
g.action(s, 'use')
run(s, 41)
run(s, 2, { ...empty(), shooting: true })
assert.equal(s.phase, 1)
assert.equal(s.story.towers, 1)
s = level(story.POINT)
for (let i = 0; i < 2; i++) {
  const [x, z] = s.map.nodes[i]
  Object.assign(s.p, { x, z: z - 5.3, pitch: 0, yaw: 0 })
  run(s, 23, { ...empty(), shooting: true })
  run(s, 6)
  assert.equal(s.phase, i + 1)
  assert.ok(s.bursts.length)
}
assert.equal(s.story.towers, 3)
assert.equal(save.story.towers, 3)
s = level(story.POINT, save)
assert.ok(!s.blocks.some((b) => b.jammer !== undefined))
console.log('Signal timing, ranged jammer destruction and reload passed')

opt.difficulty = 1
s = level(0)
let push = false
for (let i = 0; i < 800 && !s.done; i++) {
  run(s)
  if (s.enemies.some((e) => e.route?.length) && s.enemies.some((e) => e.coverUntil > s.time)) push = true
}
assert.ok(push, 'No covering team for the flank')
s = level(story.PIER)
run(s, 33)
assert.equal(s.story.alert, false)
assert.equal(story.blackout(s), false)
assert.equal(story.beaconPower(s), 0)
g.action(s, 'swap')
run(s, 44)
run(s, 1, { ...empty(), shooting: true })
assert.ok(s.story.alert && s.enemies.every((e) => e.alert))
assert.ok(story.beaconPower(s) > 0)
const litRange = s.enemies[0].radius
s = level(story.PIER, { level: story.PIER, phase: 1, story: {}, stats: g.blank() })
run(s, 1)
assert.ok(story.blackout(s))
assert.ok(s.enemies[0].radius < litRange)
assert.equal(story.beaconPower(s), 0)
console.log('Flanking and stealth alarm passed')

// A beginner with just the suggested prompts, forward movement and fire.
// No aim offsets, direct transforms, map knowledge or optional log hunting.
opt = { primary: 0, difficulty: balance.ROOKIE, motion: 0, assist: true, guidance: true }
for (const id of [0, story.PIER, 1, story.POINT, story.ICE, story.FERRY, 2]) {
  Math.random = seed(311)
  const s = level(id)
  for (let tick = 0; tick < 60 * 115 && !state && !s.done; tick++) {
    const i = empty(),
      q = s.guide
    if (tick % 30 === 0 && s.prompt && s.prompt[0] !== 'wait') g.action(s, 'use')
    if (s.tuner) {
      if (tick % 27 === 0) g.action(s, 'use')
    } else if (q && (!s.orient || s.orient.time < 0.3)) {
      const a = Math.atan2(q.point.x - s.p.x, q.point.z - s.p.z) - s.p.yaw
      if (q.found) {
        i.aim = true
        i.shooting = Math.cos(a) > 0.92
      } else if (Math.cos(a) > 0.72 && !(s.sled?.moving && s.phase === 1)) {
        i.forward = 1
        i.crouch = !!s.map.stealth
      }
    }
    run(s, 1, i)
  }
  assert.equal(
    state,
    id === 2 ? 'choice' : id === story.POINT ? 'rescue' : 'cleared',
    'Follow Rookie instructions on ' + story.titles[id],
  )
  if (id === story.PIER) {
    assert.equal(s.stats.shots, 0)
    assert.equal(s.story.stealth, true)
    assert.equal(s.story.alert, false)
    progress.settle(c, s, state)
    assert.ok(c.badges.includes(1))
  }
}
console.log('All Rookie prompt routes and no-shot Ghost ship passed')

for (const id of [3, 0, 1, 2]) {
  opt.difficulty = id
  const q = level(4, { level: 4, phase: 1, hull: 91, stats: g.blank(), story: { stealth: true } })
  assert.equal(q.helm.index, 0)
  assert.equal(q.p.hp, 91)
  assert.equal(save.phase, 1)
  assert.equal(save.hull, 91)
  for (let i = 0; i < 60 * 69 && !q.done; i++) {
    const input = controls(q)
    input.forward = 1
    run(q, 1, input)
  }
  assert.ok(q.helm.broke)
  assert.equal(q.helm.safe, 9)
  assert.equal(q.helm.missed, 0)
  assert.equal(state, 'cleared')
  assert.equal(save.level, story.POINT)
  assert.equal(save.story.stealth, true)
}
s = level(4, { level: 4, phase: 1, hull: 83, stats: g.blank() })
run(s, 60 * 70, { ...empty(), side: 1 })
assert.equal(state, 'dead')
assert.equal(save.phase, 1)
s = level(4, save)
assert.equal(s.p.hp, 83)
assert.equal(s.helm.index, 0)
console.log('Helm, gate scoring and checkpoint recovery passed')
console.log('All simulations passed')
