// Fresh-save browser playthrough. An observer in a temporary QA copy exposes read-only state.
// The player only dispatches mouse and keyboard events. No test hooks are in dist/index.html.
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict')
const { chromium } = require('playwright-core'),
  { buildSync } = require('esbuild')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'saltline-qa-'))
const html = fs.readFileSync('dist/index.html', 'utf8')
const src =
  fs.readFileSync('src/main.js', 'utf8') +
  '\nwindow.readGame=()=>({mode,s,locked,visible:game.visible,radio});'
const code = buildSync({
  stdin: { contents: src, resolveDir: path.resolve('src') },
  bundle: true,
  format: 'iife',
  target: 'es2021',
  write: false,
  minify: true,
}).outputFiles[0].text
const file = path.join(dir, 'qa.html')
let index = html.indexOf('};\n', html.indexOf('window.saltAssets=')) + 3
assert.ok(index > 1000000)
fs.writeFileSync(file, html.slice(0, index) + code + html.slice(html.indexOf('</script>', index)))
function player() {
  let buttons = {},
    wait = 0,
    last = 0,
    look = 0,
    lastMode,
    level = -1,
    history = []
  let key = (code, down) => {
    if (!!buttons[code] !== !!down)
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
    buttons[code] = down
  }
  function reset() {
    for (let k in buttons) key(k, false)
  }
  let stats = [],
    lastKnown = '',
    timer = 0
  const reduce = (n, x) => Math.max(-x, Math.min(n, x))
  const tick = (now) => {
    let { s, mode, visible, locked, radio } = readGame()
    const dt = Math.max(0.001, Math.min(0.06, (now - last) / 1000))
    last = now
    if (mode !== lastMode) {
      reset()
      timer = 0
      lastMode = mode
      wait = 0
    }
    if (mode !== 'play' || s.done || s.intro) {
      requestAnimationFrame(tick)
      return
    }
    if (s.level !== level) {
      stats = []
      level = s.level
    }
    timer += dt
    if (timer > 1 && s.fps) {
      timer = 0
      stats.push([Math.round(s.fps), Math.round(s.ms)])
    }
    let p = s.p,
      { x, z } = p,
      nav = s.nav
    let desc = [s.level, s.phase, s.wave, s.stats.kills, s.logs.length]
    if (desc.join() != lastKnown) {
      history.push([s.time.toFixed(2), ...desc])
      lastKnown = desc.join()
    }
    window.report = { desc, history, stats, locked, time: s.time.toFixed(2), hp: p.hp, x, z, radio }
    if (!locked) {
      requestAnimationFrame(tick)
      return
    }
    if (s.helm) {
      const h = s.helm,
        gate = h.gates[h.index]
      const diff = gate ? gate.x - p.x - h.velocity * 0.37 : 0
      key('KeyF', false)
      key('KeyA', diff < -0.67)
      key('KeyD', diff > 0.67)
      key('KeyW', true)
      requestAnimationFrame(tick)
      return
    }
    let distance = (t) => Math.hypot(t.x - x, t.z - z)
    let live = (s.sea ? s.boats : s.enemies).filter((t) => !t.dead)
    let target = live.filter((t) => s.sea || visible(s, t, 1.58)).sort((a, b) => distance(a) - distance(b))[0]
    let yaw = p.yaw,
      pitch = -0.06,
      shoot = false,
      aim = false,
      forward = false,
      use = false
    if (
      s.prompt &&
      !live.length &&
      (s.prompt[0] === 'log' || (s.prompt[0] === 'node' && (!s.map.intel || s.logs.includes(s.level))))
    ) {
      if (!wait) {
        wait = 0.26
        key('KeyE', true)
      }
      key('KeyE', false)
    }
    wait = Math.max(0, wait - dt)
    if (s.tuner) {
      if (Math.abs(s.tuner.frequency - 0.5) < 0.11) {
        key('KeyE', true)
        key('KeyE', false)
      }
      reset()
      requestAnimationFrame(tick)
      return
    }
    if (target) {
      const d = distance(target)
      yaw = Math.atan2(target.x - x, target.z - z)
      pitch = Math.atan2((s.sea ? 0.8 : 1.59) - p.eye, d)
      let error = Math.hypot(Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)), pitch - p.pitch)
      aim = !s.sea && error < 0.28 && d > 4
      shoot = error < (s.sea ? 0.035 : 0.019)
      if (s.sea && p.heat > 0.81) shoot = false
      if (d < 1.83 && error < 0.4) {
        key('KeyV', true)
        key('KeyV', false)
      }
    } else if (s.sea) {
      yaw = 0
      pitch = -0.218
    } else if (!(s.level === 2 && s.phase === 1 && !live.length)) {
      if (p.ammo[0] < 11) {
        key('KeyR', true)
        key('KeyR', false)
      }
      // Follow the navigation grid back from the current target to our next step.
      let pos =
        !s.map.intel || s.logs.includes(s.level)
          ? s.map.nodes[Math.min(s.map.nodes.length - 1, s.phase)]
          : s.map.intel
      if (s.sled && s.phase === 1) pos = s.sled.moving ? [x, z] : [0, s.sled.z - 2]
      if (live.length) pos = [live[0].x, live[0].z]
      let w = nav.w,
        id = -1,
        best = 1e8
      for (let i = 0; i < nav.dist.length; i++) {
        let cost =
          (((i % w) + 0.5) * 0.5 - w / 4 - pos[0]) ** 2 + ((Math.floor(i / w) + 0.5) * 0.5 - pos[1]) ** 2
        if (nav.dist[i] < 65535 && cost < best) {
          best = cost
          id = i
        }
      }
      if (id >= 0 && !(s.sled?.moving && s.phase === 1 && !live.length)) {
        while (nav.dist[id] > 1) id = nav.next[id]
        let dx = ((id % w) + 0.5) * 0.5 - w / 4 - x,
          dz = (Math.floor(id / w) + 0.5) * 0.5 - z
        if (Math.hypot(dx, dz) > 0.09) {
          yaw = Math.atan2(dx, dz)
          forward = Math.cos(yaw - p.yaw) > 0.95
        }
      }
    }
    let a = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)),
      v = pitch - p.pitch
    let speed = s.opt.sensitivity * 0.000032 * (1 - p.aim * (p.slot ? 0.54 : 0.36))
    document.dispatchEvent(
      new MouseEvent('mousemove', {
        movementX: Math.round(reduce(a, dt * 5.8) / speed),
        movementY: -Math.round(reduce(v, dt * 2.55) / speed),
      }),
    )
    key('KeyW', forward)
    key('KeyZ', aim)
    key('KeyF', shoot)
    if (s.time > 150) throw Error('timeout ' + JSON.stringify(report))
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
    p.setDefaultTimeout(5000)
    p.on('pageerror', (e) => {
      errors.push(e)
      console.log(String(e))
    })
    const act = (a) => p.locator('[data-do="' + a + '"]').click()
    await p.goto('file://' + file)
    await p.evaluate(player)
    await act('campaign')
    const mode = process.argv[2] || 'rookie'
    const difficulty = { rookie: 3, story: 0, regular: 1, veteran: 2 }[mode]
    assert.notEqual(difficulty, undefined, 'Use rookie, story, regular or veteran')
    await act('diff' + difficulty)
    for (let l of [0, 6, 1, 4, 7, 8, 9, 2]) {
      await act('deploy')
      let done = l === 2 ? 'choice' : 'cleared'
      let tries = 0
      for (;;) {
        await p.waitForTimeout(4000)
        let { m, d } = await p.evaluate(() => ({ m: readGame().mode, d: window.report }))
        console.log(
          m,
          d?.time,
          d?.desc,
          d?.stats.at(-1),
          Math.round(d?.hp),
          Math.round(d?.x),
          Math.round(d?.z),
        )
        assert.equal(errors.length, 0)
        if (m === 'dead' && tries++ < 3) {
          await act('retry')
          continue
        }
        if (m === 'cleared' && l === 0) {
          await p.waitForTimeout(500)
          await p.screenshot({ path: 'design/winch.jpg', quality: 94 })
        }
        if (m === 'cleared' && l === 1) {
          await p.screenshot({ path: 'design/porthole.jpg', quality: 94 })
        }
        if (m === 'rescue') {
          await act(mode === 'story' ? 'saveFuel' : 'saveWard')
          m = 'cleared'
        }
        if (m !== 'play') {
          assert.equal(m, done)
          console.log('Performance ' + l, JSON.stringify(d.stats))
          break
        }
        if (d) assert.equal(d.locked, true)
      }
      if (l !== 2) await act('next')
    }
    const finale = mode === 'rookie' ? 3 : 2
    await act('end' + finale)
    await p.waitForTimeout(500)
    let result = await p.evaluate(() => ({
      stat: readGame().s.stats,
      data: JSON.parse(localStorage['saltline.2']),
      history: window.report.history,
    }))
    console.log('Finished', JSON.stringify(result))
    assert.deepEqual(result.data.endings, [finale])
    assert.equal(result.data.career.done.length, 8)
    assert.deepEqual(result.data.logs, [0, 1, 2])
    assert.equal(result.data.opt.difficulty, difficulty)
    const total = { rookie: 50, story: 75, regular: 101, veteran: 101 }[mode]
    assert.ok(result.stat.kills >= total - 1 && result.stat.kills <= total)
    assert.equal(result.data.save, null)
    await p.reload()
    await p.waitForSelector('[data-do=campaign]')
    const reopened = await p.evaluate(() => JSON.parse(localStorage.getItem('saltline.2')))
    assert.deepEqual(reopened.career, result.data.career)
    assert.deepEqual(reopened.endings, [finale])
    assert.deepEqual(reopened.logs, [0, 1, 2])
    assert.equal(reopened.save, null)
    assert.equal(errors.length, 0)
    console.log('Career, ending and all three logs survived reload')
  } finally {
    await b.close()
    fs.unlinkSync(file)
    fs.rmdirSync(dir)
  }
})()
