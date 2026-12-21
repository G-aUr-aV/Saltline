// Test the rendered rack, equip behavior and persistence using an otherwise empty profile.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const url = process.env.TARGET || 'file://' + process.cwd() + '/dist/index.html'
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    for (let [name, width, height, id] of [
      ['desktop', 1440, 900, 1],
      ['compact', 844, 390, 2],
      ['phone', 390, 844, 1],
      ['small', 568, 320, 2],
    ]) {
      const hasTouch = name !== 'desktop'
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch,
        isMobile: hasTouch,
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(5800)
      p.on('pageerror', (e) => {
        errors.push(e)
        console.error(e)
      })
      const action = (a) => p.locator('[data-do="' + a + '"]')[hasTouch ? 'tap' : 'click']()
      const shot = async (n) => {
        await p.waitForTimeout(260)
        await p.screenshot({ path: 'design/kit-' + name + '-' + n + '.jpg', quality: 94 })
      }
      await p.goto(url)
      await action('campaign')
      await action('diff0')
      await shot('brief')
      await action('kit')
      await p.waitForFunction(() => document.querySelector('#weapon')?.width > 300)
      for (const i of [0, 1, 2]) {
        await action('gun' + i)
        await shot('item' + i)
        const pixels = await p.evaluate(() => {
          const c = document.querySelector('#weapon'),
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
          let k = 0
          for (let i = 3; i < d.length; i += 4) if (d[i]) k++
          return k
        })
        assert.ok(pixels > 2200, 'Empty display')
      }
      if (!hasTouch) {
        await p.mouse.move(995, 341)
        await p.mouse.down()
        await p.mouse.move(1220, 410, { steps: 17 })
        await p.mouse.up()
        await shot('turn')
        await p.keyboard.press('ArrowLeft')
        assert.equal(await p.locator('.rack [aria-pressed=true]').getAttribute('data-do'), 'gun1')
      }
      await action('gun' + id)
      await action('equip')
      assert.equal(await p.evaluate(() => JSON.parse(localStorage['saltline.2']).opt.primary), id)
      await action('deploy')
      await p.waitForSelector('[data-mode=play]')
      await shot('play')
      if (hasTouch) {
        await action('shoot')
        await action('pause')
      } else {
        await p.mouse.down()
        await p.waitForTimeout(880)
        await p.mouse.up()
        await p.keyboard.press('p')
      }
      await action('retry')
      await p.waitForSelector('[data-mode=play]')
      if (hasTouch) await action('pause')
      else await p.keyboard.press('p')
      await action('home')
      await p.reload()
      await action('campaign')
      await action('kit')
      assert.equal(await p.locator('.rack [aria-pressed=true]').getAttribute('data-do'), 'gun' + id)
      assert.deepEqual(errors, [])
      await p.close()
      console.log('Loadout passed', name)
    }
  } finally {
    await b.close()
  }
})()
