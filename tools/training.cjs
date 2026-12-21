// Complete the lessons with browser inputs against the exact public build.
// A legacy version 1 save is present for the touch run.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.TARGET || 'file://' + process.cwd() + '/dist/index.html'
const legacy = {
  level: 0,
  phase: 1,
  difficulty: 1,
  logs: [0],
  stats: { kills: 8, heads: 3, hits: 12, shots: 30, seconds: 76, score: 1360 },
}
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  try {
    for (const touch of [false, true]) {
      const errors = []
      const p = await browser.newPage({
        hasTouch: touch,
        isMobile: touch,
        viewport: touch ? { width: 844, height: 390 } : { width: 1224, height: 690 },
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(6900)
      p.on('pageerror', (e) => errors.push(String(e)))
      p.on('request', (r) => {
        if (/^https?:/.test(r.url()) && r.url() !== url) errors.push(r.url())
      })
      await p.addInitScript(() => {
        Element.prototype.requestPointerLock = () => Promise.reject(new Error('Unavailable in embed'))
      })
      const session = touch ? await p.context().newCDPSession(p) : null
      const post = (type, x, y) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
      const btn = (n) => p.locator('[data-do="' + n + '"]').first()
      const act = (n) => btn(n)[touch ? 'tap' : 'click']()
      const wait = (ms) => p.waitForTimeout(ms)
      const snap = (label) =>
        p.screenshot({
          path: 'design/learn-' + (touch ? 'touch' : 'desktop') + '-' + label + '.jpg',
          quality: 90,
        })
      const mode = (m) => p.locator('#ui[data-mode="' + m + '"]').waitFor({ state: 'attached' })
      const step = (i) => p.locator('#lesson[data-step="' + i + '"]').waitFor()
      const state = () => p.evaluate(() => JSON.parse(localStorage['saltline.2']))
      const walk = async (fn) => {
        if (touch) {
          const pad = await p.locator('#pad').boundingBox()
          const x = pad.x + pad.width / 2,
            y = pad.y + pad.height / 2
          await post('touchStart', x, y)
          await post('touchMove', x, y - pad.height * 0.63)
        } else await p.keyboard.down('w')
        try {
          await fn()
        } finally {
          if (touch) await post('touchEnd')
          else await p.keyboard.up('w')
        }
      }
      const turn = async (pixels) => {
        if (touch) {
          await post('touchStart', 521, 194)
          await post('touchMove', 521 + pixels, 194)
          await wait(71)
          await post('touchEnd')
        } else {
          await p.mouse.move(610, 351)
          await p.mouse.down()
          await p.mouse.move(610 + pixels, 351, { steps: 5 })
          await p.mouse.up()
        }
      }
      const fire = async () => {
        if (touch) await act('shoot')
        else {
          await p.keyboard.down('f')
          await wait(130)
          await p.keyboard.up('f')
        }
      }
      const pause = async () => {
        if (touch) await act('pause')
        else await p.keyboard.press('p')
        await mode('pause')
      }
      const original = JSON.stringify({ save: legacy, opt: { difficulty: 1 }, logs: [0], endings: [0, 1] })
      await p.goto(url)
      await mode('home')
      assert.equal((await state()).opt.difficulty, 3)
      if (touch) {
        // Seed once in this test context. Subsequent reloads must use the game's own writes.
        await p.evaluate((record) => {
          localStorage.setItem('saltline.1', record)
          localStorage.removeItem('saltline.2')
        }, original)
        await p.reload()
        await mode('home')
        assert.deepEqual((await state()).save, legacy)
      }
      try {
        await act('tutorial')
        await step(0)
        await snap('begin')
        await walk(async () => {
          await step(1)
          await wait(247)
        })
        await turn(touch ? 40 : 82)
        await step(2)
        if (touch) await act('aim')
        else await p.keyboard.down('z')
        await step(3)
        await wait(240)
        await snap('aim')
        await fire()
        if (!touch) await p.keyboard.up('z')
        await wait(540)
        await turn(touch ? -125 : -162)
        await fire()
        await step(4)
        if (touch) await act('reload')
        else await p.keyboard.press('r')
        await step(5)
        await wait(276)
        await turn(touch ? 39 : 81)
        await walk(async () => {
          await wait(touch ? 1800 : 2880)
        })
        await snap('radio')
        if (touch) await act('use')
        else await p.keyboard.press('e')
        await mode('trained')
        const record = await state()
        assert.equal(record.trained, true)
        assert.ok(record.career.badges.includes(0))
        assert.deepEqual(record.save, touch ? legacy : null)
        if (touch) assert.deepEqual(record.endings, [0, 1])
        await act('rookie')
        assert.equal(await btn('diff3').getAttribute('aria-pressed'), 'true')
        await act('deploy')
        await mode('play')
        await pause()
        await act('diff0')
        await act('resume')
        await mode('play')
        await wait(356)
        await pause()
        await act('home')
        await p.reload()
        const saved = (await state()).save
        assert.equal(saved.phase, touch ? 1 : 0)
        assert.equal(saved.difficulty, 0)
        await act('campaign')
        assert.equal(await btn('diff0').getAttribute('aria-pressed'), 'true')
        await act('diff3')
        await act('deploy')
        await mode('play')
        await wait(270)
        await snap('rookie')
        await pause()
        await act('home')
        const final = await state()
        assert.equal(final.save.difficulty, 3)
        const classic = await p.evaluate(() => localStorage.getItem('saltline.1'))
        assert.equal(classic, touch ? original : null)
        if (touch) {
          // Simulate opening Classic again in the same browser after this upgrade.
          await p.evaluate(() => {
            localStorage.setItem('saltline.1', JSON.stringify({ save: null, opt: { difficulty: 0 } }))
          })
          await p.reload()
          await mode('home')
          assert.deepEqual(await state(), final)
        }
        assert.deepEqual(errors, [])
        console.log(
          'Tutorial, Rookie handoff, difficulty and persistence passed',
          touch ? 'touch and legacy save' : 'keyboard with mouse capture blocked',
        )
      } catch (error) {
        await snap('failure')
        console.warn(
          await p
            .locator('#ui')
            .innerText()
            .then((t) => t.slice(0, 144)),
          errors,
        )
        throw error
      } finally {
        await p.close()
      }
    }
  } finally {
    await browser.close()
  }
})()
