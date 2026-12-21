const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
const url = process.env.TARGET || 'file://' + process.cwd() + '/dist/index.html'
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
    p.setDefaultTimeout(4200)
    p.on('pageerror', (e) => {
      errors.push(e)
      console.log(String(e))
    })
    const act = (a) => p.locator('[data-do="' + a + '"]').click()
    const snap = async (n) => p.screenshot({ path: 'design/' + n + '.jpg', quality: 94 })
    await p.goto(url)
    for (let level of [4, 1, 2, 0, 6, 7, 8, 9]) {
      await p.evaluate((level) => {
        let data = JSON.parse(localStorage['saltline.2'])
        data.save = {
          level,
          phase: 0,
          difficulty: 0,
          logs: [0, 1],
          stats: { kills: 21, seconds: 73, hits: 40, shots: 89, score: 3180, heads: 8 },
        }
        data.opt.stats = true
        localStorage['saltline.2'] = JSON.stringify(data)
      }, level)
      await p.reload()
      await act('campaign')
      await act('deploy')
      await p.waitForTimeout(1380)
      await snap('chapter-' + level)
      if (level > 5) {
        await p.waitForTimeout(4100)
        await snap('dock-' + level)
      }
      if (level === 0) {
        await p.waitForTimeout(4200)
        await snap('deck')
      }
      if (level === 4) {
        await p.waitForTimeout(4600)
        await snap('chase')
        await p.mouse.down()
        await p.waitForTimeout(3050)
        await snap('hot')
        await p.mouse.up()
      }
      await p.keyboard.press('p')
      await act('home')
    }
    await p.evaluate(() => {
      let data = JSON.parse(localStorage['saltline.2'])
      data.save.level = 2
      data.save.phase = 2
      data.save.logs = [0, 1, 2]
      localStorage['saltline.2'] = JSON.stringify(data)
    })
    await p.reload()
    await act('campaign')
    await act('deploy')
    await p.waitForTimeout(600)
    await p.keyboard.press('e')
    await p.waitForTimeout(600)
    await snap('decision')
    await act('end2')
    await p.waitForTimeout(760)
    await snap('last')
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
})()
