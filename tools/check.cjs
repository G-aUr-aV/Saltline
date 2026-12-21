const { chromium } = require('playwright-core'),
  fs = require('node:fs'),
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
    for (let [name, width, height, hasTouch] of [
      ['desktop', 1440, 900, false],
      ['phone', 390, 844, true],
      ['compact', 844, 390, true],
    ]) {
      const p = await b.newPage({ viewport: { width, height }, hasTouch })
      p.setDefaultTimeout(3200)
      p.on('pageerror', (e) => {
        errors.push(e)
        console.log(String(e))
      })
      p.on('console', (m) => {
        if (m.type() === 'warning' || m.type() === 'error') console.log(m.text().slice(0, 120))
      })
      let act = async (a) => {
        let el = p.locator('[data-do="' + a + '"]')
        if (hasTouch) await el.tap()
        else await el.click()
      }
      let snap = async (n) => {
        await p.waitForTimeout(550)
        await p.screenshot({ path: 'design/' + name + '-' + n + '.jpg', quality: 94 })
      }
      await p.goto(url)
      await p.evaluate(() => document.fonts.ready)
      await snap('menu')
      await act('signal')
      await p.waitForSelector('#live strong')
      await act('signal')
      await act('records')
      await act('tab1')
      await act('tab0')
      await snap('records')
      await act('back')
      await act('settings')
      await p.locator('[name=stats]').check()
      await act('back')
      await act('campaign')
      await snap('brief')
      await act('diff0')
      await act('deploy')
      await p.waitForSelector('[data-mode=play]')
      await p.waitForTimeout(4960)
      console.log(
        name,
        await p.evaluate(() => [
          document.pointerLockElement?.id,
          document.querySelector('#live')?.innerText,
          !!document.createElement('canvas').getContext('webgl2'),
        ]),
      )
      await snap('game')
      if (hasTouch) {
        await p.locator('.aim').tap()
        await p.locator('.grenade').tap()
        await snap('aim')
        await p.locator('.pause').tap()
      } else {
        await p.mouse.down({ button: 'right' })
        await p.mouse.down({ button: 'left' })
        await snap('aim')
        await p.mouse.up()
        await p.mouse.up({ button: 'right' })
        await p.keyboard.press('g')
        await p.keyboard.down('w')
        await p.waitForTimeout(550)
        await p.keyboard.up('w')
        await p.keyboard.press('r')
        await snap('reload')
        await p.keyboard.press('p')
      }
      await act('controls')
      await act('back')
      await act('resume')
      await p.waitForTimeout(160)
      if (hasTouch) await p.locator('.pause').tap()
      else await p.keyboard.press('p')
      await act('home')
      await p.reload()
      await p.waitForSelector('text=Continue campaign')
      await snap('resume')
      await act('modes')
      await act('hold')
      await act('deploy')
      await snap('hold')
      await p.close()
      if (process.argv[2] === 'one') break
    }
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
})()
