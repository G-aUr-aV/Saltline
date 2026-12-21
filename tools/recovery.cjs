// Exercise the exact release file with browser permissions and storage deliberately limited.
const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
const url = process.env.TARGET || 'file://' + process.cwd() + '/dist/index.html'
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  let errors = []
  try {
    for (let variant of ['blocked', 'normal']) {
      let p = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
      p.on('pageerror', (e) => {
        errors.push(e)
        console.log(String(e))
      })
      p.setDefaultTimeout(5000)
      const act = (a) => p.locator('[data-do="' + a + '"]').click()
      if (variant === 'blocked')
        await p.addInitScript(() => {
          Object.defineProperty(window, 'WebAssembly', { value: undefined })
          Element.prototype.requestPointerLock = () => Promise.reject(new Error('unavailable'))
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw Error('Storage blocked')
            },
          })
        })
      await p.goto(url)
      await act('campaign')
      await act('deploy')
      if (variant === 'blocked') {
        await p.waitForSelector('.fallback')
        await p.keyboard.press('p')
        await act('resume')
        await p.waitForTimeout(320)
        assert.equal(await p.locator('.fallback').count(), 0, 'Drag help repeated on resume')
        await p.mouse.move(412, 228)
        await p.mouse.down()
        await p.mouse.move(532, 243)
        await p.mouse.up()
        await p.keyboard.down('f')
        await p.waitForTimeout(275)
        await p.keyboard.up('f')
      }
      await p.waitForTimeout(725)
      await p.screenshot({ path: 'design/' + variant + '.jpg', quality: 94 })
      await p.keyboard.press('p')
      await act('retry')
      await p.waitForSelector('[data-mode=play]')
      if (variant === 'blocked') await p.waitForSelector('.fallback')
      await p.waitForTimeout(400)
      await p.keyboard.press('p')
      await act('home')
      if (variant === 'blocked') assert.equal(await p.locator('.unsaved').count(), 1)
      else {
        await p.evaluate(() => {
          localStorage['saltline.2'] = 'bad-json'
        })
        await p.reload()
        await act('campaign')
        await act('back')
        await p.evaluate(() => {
          let d = JSON.parse(localStorage['saltline.2'])
          d.endings = [0]
          d.logs = [0, 1]
          d.save = {
            level: 1,
            phase: 1,
            logs: [0, 1],
            difficulty: 1,
            stats: { kills: 21, seconds: 70, hits: 57, heads: 5, shots: 86, score: 3000 },
          }
          localStorage['saltline.2'] = JSON.stringify(d)
        })
        await p.reload()
        await act('select')
        await act('pick2')
        await act('replay2')
        await act('deploy')
        await p.waitForTimeout(850)
        await p.keyboard.press('p')
        await act('home')
        const saved = await p.evaluate(() => JSON.parse(localStorage['saltline.2']).save)
        assert.deepEqual(saved.logs, [0, 1])
        assert.equal(saved.level, 1)
        assert.equal(saved.phase, 1)
        assert.equal(saved.stats.kills, 21)
        for (let i = 0; i < 4; i++) {
          await p.evaluate((i) => {
            let d = JSON.parse(localStorage['saltline.2'])
            d.save = {
              level: 2,
              phase: 2,
              story: { ward: i === 3 ? 1 : 2 },
              stats: { seconds: 127, kills: 40, heads: 10, hits: 46, shots: 97, score: 7624 },
              logs: i === 2 ? [0, 1, 2] : [],
            }
            localStorage['saltline.2'] = JSON.stringify(d)
          }, i)
          await p.reload()
          await act('campaign')
          await act('deploy')
          await p.waitForTimeout(520)
          await p.keyboard.press('e')
          assert.equal(await p.locator('[data-do=end2]').isDisabled(), i !== 2)
          assert.equal(await p.locator('[data-do=end3]').count(), i === 3 ? 1 : 0)
          await act('end' + i)
          await p.waitForSelector('.finale')
          await act('home')
          assert.equal(await p.evaluate(() => JSON.parse(localStorage['saltline.2']).save), null)
        }
        assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['saltline.2']).endings), [0, 1, 2, 3])
      }
      await p.close()
      console.log(variant, 'passed')
    }
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
})()
