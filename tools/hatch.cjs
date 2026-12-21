// Start with a valid checkpoint at the pressure hatch, run the sequence in the shipped page.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const url = process.env.TARGET || 'file://' + process.cwd() + '/dist/index.html'
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    for (const [mode, width, height] of [
      ['desk', 1440, 900],
      ['touch', 844, 390],
      ['tall', 390, 844],
    ]) {
      const isMobile = mode !== 'desk'
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: isMobile,
        isMobile,
        deviceScaleFactor: 1,
      })
      p.setDefaultTimeout(6500)
      p.on('pageerror', (e) => {
        console.error(e)
        errors.push(e)
      })
      const act = (btn) => p.locator('[data-do="' + btn + '"]')[isMobile ? 'tap' : 'click']()
      const key = () => p.keyboard.press('Enter')
      const snap = (part) => p.screenshot({ path: 'design/hatch-' + mode + '-' + part + '.jpg', quality: 94 })
      await p.goto(url)
      await p.evaluate(() => {
        const data = JSON.parse(localStorage['saltline.2'])
        data.save = {
          level: 1,
          phase: 2,
          logs: [0, 1],
          stats: { kills: 21, heads: 8, score: 3262, shots: 153, hits: 76, seconds: 221 },
        }
        localStorage['saltline.2'] = JSON.stringify(data)
      })
      await p.reload()
      if (isMobile) {
        await act('campaign')
        await act('deploy')
      } else {
        await key()
        assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'deploy')
        await key()
      }
      await p.waitForSelector('[data-mode=play]')
      await p.waitForTimeout(740)
      await snap('door')
      const knock = () => (isMobile ? act('use') : p.keyboard.press('e'))
      await knock()
      await p.waitForTimeout(920)
      await snap('knock')
      if (!isMobile) {
        await p.keyboard.press('p')
        await act('resume')
      }
      await knock()
      await p.waitForTimeout(1950)
      await snap('open')
      await p.waitForSelector('[data-mode=cleared]')
      await p.waitForTimeout(700)
      const overlap = await p.evaluate(() => {
        const a = document.querySelector('.actions').getBoundingClientRect(),
          b = document.querySelector('#live').getBoundingClientRect()
        return a.bottom > b.top && a.top < b.bottom && a.left < b.right && a.right > b.left
      })
      assert.equal(overlap, false, 'Radio caption covers a mission button')
      await snap('clear')
      assert.equal(await p.evaluate(() => JSON.parse(localStorage['saltline.2']).save.level), 4)
      await act('next')
      assert.match(await p.locator('h2').innerText(), /whitewater/i)
      await act('back')
      await p.reload()
      await act('records')
      await act('tab3')
      const playTape = () =>
        p.locator('.tape button').filter({ hasText: 'Through the glass' })[isMobile ? 'tap' : 'click']()
      await playTape()
      await p.waitForSelector('[data-line=door].spoken')
      await p.waitForTimeout(440)
      await snap('tape')
      assert.equal(await p.locator('.transcript:not([hidden]) [data-line]').count(), 4)
      assert.equal(await p.locator('[data-line=home]').count(), 0)
      await playTape()
      assert.equal(await p.locator('.spoken').count(), 0)
      await act('back')
      assert.equal(await p.locator('[data-mode=home]').count(), 1)
      assert.deepEqual(errors, [])
      console.log('Pressure hatch passed', mode)
      await p.close()
    }
  } finally {
    await browser.close()
  }
})()
