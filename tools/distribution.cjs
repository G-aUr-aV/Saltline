// Open a local export outside the dev server. Validate every voice clip,
// run with storage and Wasm unavailable, and optionally play the trailer.
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const html = path.resolve(process.env.ARTIFACT || 'release/Saltline.html')
const movie = path.resolve(process.env.MOVIE || 'release/Saltline - Gameplay.mp4')
const seconds = (x) => Math.round(x * 100) / 100

async function test() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  try {
    const errors = []
    const p = await browser.newPage({ viewport: { width: 1160, height: 660 }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(16000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route(/^https?:/, (r) => {
      errors.push('Unexpected network request ' + r.request().url())
      return r.abort()
    })
    await p.addInitScript(() => {
      Object.defineProperty(window, 'WebAssembly', { value: undefined })
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage blocked', 'SecurityError')
        },
      })
      HTMLCanvasElement.prototype.requestPointerLock = undefined
    })
    await p.goto(pathToFileURL(html).href)
    await p.waitForSelector('.unsaved')
    const radio = await p.evaluate(async () => {
      const context = new OfflineAudioContext(1, 24000, 24000)
      const sounds = Object.entries(window.saltAssets).filter(([k]) => k.startsWith('radio/'))
      let total = 0
      for (const [id, clip] of sounds) {
        const bytes = Uint8Array.from(atob(clip.split(',')[1]), (c) => c.charCodeAt(0))
        const audio = await context.decodeAudioData(bytes.buffer)
        const samples = audio.getChannelData(0)
        if (
          audio.duration < 0.22 ||
          !samples.every(Number.isFinite) ||
          !samples.some((x) => Math.abs(x) > 0.03)
        )
          throw Error('Invalid clip ' + id)
        total += audio.duration
      }
      return { count: sounds.length, total }
    })
    assert.equal(radio.count, Object.keys(require('../src/dialogue.json')).length)
    console.log(radio.count, 'radio clips decoded,', seconds(radio.total), 'seconds')
    const act = (name) => p.locator('[data-do="' + name + '"]').click()
    await act('campaign')
    await act('deploy')
    await p.waitForSelector('[data-mode=play]')
    await p.keyboard.down('w')
    await p.waitForTimeout(630)
    await p.keyboard.up('w')
    await p.keyboard.down('f')
    await p.waitForTimeout(390)
    await p.keyboard.up('f')
    const colors = await p.evaluate(() => {
      const ctx = document.getElementById('world').getContext('2d')
      const { width, height } = ctx.canvas
      const pixels = new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer)
      const colors = new Set()
      for (let i = 0; i < pixels.length; i += 173) colors.add(pixels[i])
      return colors.size
    })
    assert.ok(colors > 80)
    assert.equal(await p.evaluate(() => document.documentElement.dataset.renderer), 'Software')
    await p.keyboard.press('p')
    await act('home')
    await p.waitForSelector('text=Continue campaign')
    await p.reload()
    await p.waitForSelector('[data-do=tutorial].cta')
    console.log(
      'JavaScript renderer, blocked storage, drag fallback and tab-only checkpoint passed, sampled colors',
      colors,
    )
    if (fs.existsSync(movie)) {
      await p.goto(pathToFileURL(movie).href, { waitUntil: 'domcontentloaded' })
      await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
      await p.evaluate(() => {
        const v = document.querySelector('video')
        v.muted = true
        return v.play()
      })
      await p.waitForFunction(() => document.querySelector('video').currentTime > 0.5)
      const meta = await p.evaluate(() => {
        const v = document.querySelector('video')
        v.currentTime = v.duration - 1
        return [v.videoWidth, v.videoHeight, v.duration]
      })
      assert.deepEqual(meta.slice(0, 2), [1280, 720])
      assert.ok(meta[2] > 50)
      await p.waitForFunction(() => document.querySelector('video').ended)
      console.log('Video playback and seek to end passed', meta)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
