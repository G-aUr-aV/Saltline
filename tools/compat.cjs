// Optional browser engines use a private, intercepted document URL and a clean save.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const drivers = require('playwright-core')
const html = fs.readFileSync(process.env.ARTIFACT || 'dist/index.html')
const origin = 'https://saltline.invalid/'

async function probe(engine) {
  const touch = engine === 'webkit'
  const browser = await drivers[engine].launch(
    engine === 'chromium'
      ? { executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--disable-gpu'] }
      : {},
  )
  try {
    const p = await browser.newPage({
      viewport: touch ? { width: 852, height: 393 } : { width: 1224, height: 720 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (e) => {
      console.error(e.message.slice(0, 180))
      errors.push(e.message)
    })
    p.setDefaultTimeout(12000)
    await p.route('**/*', (req) => {
      if (req.request().url() === origin) return req.fulfill({ contentType: 'text/html', body: html })
      // WebKit exposes the in-memory image URLs created by GLTFLoader.
      // These blobs are local. Anything else remains blocked, including same-host HTTP.
      if (
        req
          .request()
          .url()
          .startsWith('blob:' + origin)
      )
        return req.continue()
      errors.push('Unexpected request ' + req.request().url().slice(0, 100))
      return req.abort()
    })
    const act = (cmd) => p.locator('[data-do="' + cmd + '"]')[touch ? 'tap' : 'click']()
    const pause = () => (touch ? act('pause') : p.keyboard.press('p'))
    await p.goto(origin)
    await p.evaluate(() => document.fonts.ready)
    await act('signal')
    await p.waitForSelector('#live strong')
    const voice = await p.evaluate(async () => {
      const ac = new AudioContext()
      try {
        const bytes = atob(window.saltAssets['radio/mayday.mp3'].split(',')[1])
        return (await ac.decodeAudioData(Uint8Array.from(bytes, (c) => c.charCodeAt(0)).buffer)).duration
      } finally {
        await ac.close()
      }
    })
    assert.ok(voice > 2)
    await act('campaign')
    await act('diff0')
    await act('kit')
    await act('gun1')
    await act('equip')
    await act('deploy')
    await p.waitForSelector('[data-mode=play]')
    await p.waitForTimeout(5350)
    if (touch) {
      await act('aim')
      await act('shoot')
      await p.setViewportSize({ width: 393, height: 852 })
      await p.waitForTimeout(680)
    } else {
      await p.keyboard.down('w')
      await p.keyboard.down('f')
      await p.waitForTimeout(680)
      await p.keyboard.up('f')
      await p.keyboard.up('w')
    }
    const frame = await p.evaluate(() => {
      const gpu = document.querySelector('#enhanced:not([hidden])')
      const canvas = gpu || document.querySelector('#world')
      const driver = document.documentElement.dataset.renderer
      if (gpu) return { width: gpu.width, height: gpu.height, driver }
      const { width, height } = canvas
      const { data } = canvas.getContext('2d').getImageData(0, 0, width, height)
      const colors = new Set()
      for (let i = 0; i < data.length; i += 4 * 97)
        colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
      return { width, height, colors: colors.size, driver }
    })
    if (frame.colors == null) {
      const shot = await p.locator('#enhanced').screenshot()
      assert.ok(shot.length > 11000, 'Empty accelerated frame')
    } else assert.ok(frame.colors > 100, 'Empty CPU frame')
    assert.ok(frame.width > 150 && frame.height > 150)
    assert.equal(frame.width < frame.height, touch)
    await p.screenshot({ path: 'design/' + engine + '.jpg', quality: 92 })
    await pause()
    await p.waitForSelector('[data-mode=pause]')
    await act('resume')
    await p.waitForTimeout(350)
    await pause()
    await act('home')
    await p.reload()
    await p.waitForSelector('text=Continue campaign')
    await act('campaign')
    await p.waitForSelector('text=Marlin 9')
    assert.deepEqual(errors, [])
    console.log(engine, 'passed', frame, 'radio clip in seconds', voice.toFixed(2))
  } finally {
    await browser.close()
  }
}
;(async () => {
  const requested = process.argv.slice(2)
  for (const engine of requested.length ? requested : ['chromium', 'webkit', 'firefox']) await probe(engine)
})()
