// Optional accelerated smoke test. "emulated" is for a headless Linux machine
// with Chrome's SwiftShader and the Mesa CPU Vulkan driver. Never ship flags.
const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const emulated = process.argv.includes('emulated')
const driver = process.argv.includes('webgpu') ? 'WebGPU' : 'WebGL 2'
const webgpu = driver === 'WebGPU'
const env = { ...process.env }
const args = []
if (emulated) {
  args.push('--enable-unsafe-swiftshader')
  if (webgpu) {
    if (fs.existsSync('/usr/share/vulkan/icd.d/lvp_icd.json'))
      env.VK_DRIVER_FILES = '/usr/share/vulkan/icd.d/lvp_icd.json'
    args.push(
      '--enable-unsafe-webgpu',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--use-vulkan=swiftshader',
    )
  } else args.push('--use-gl=angle', '--use-angle=swiftshader')
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    env,
    args,
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1072, height: 604 } })
    p.setDefaultTimeout(65000)
    const problems = []
    p.on('pageerror', (e) => problems.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().startsWith('Using standard '))
        problems.push(m.text().slice(0, 480))
      if (m.type() === 'warning' && !/GPU stall/.test(m.text()))
        console.log('warning', m.text().slice(0, 230))
    })
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) problems.push('External request: ' + req.url())
    })
    await p.addInitScript(
      (renderer) => {
        localStorage.setItem(
          'saltline.2',
          JSON.stringify({
            opt: { renderer, quality: 0, volume: 0, motion: 0, stats: true, difficulty: 3 },
            trained: true,
            career: { xp: 1200 },
          }),
        )
      },
      webgpu ? 1 : 2,
    )
    await p.goto(
      process.env.TARGET || pathToFileURL(path.resolve(process.env.ARTIFACT || 'dist/index.html')).href,
    )
    const renderer = () => p.evaluate(() => document.documentElement.dataset.renderer)
    const mode = (m) => p.waitForFunction((m) => document.querySelector('#ui').dataset.mode === m, m)
    await p.waitForFunction(() =>
      ['Software', 'WebGPU', 'WebGL 2'].includes(document.documentElement.dataset.renderer),
    )
    console.log('Renderer', await renderer())
    assert.equal(await renderer(), driver)
    const act = (a) => p.locator('[data-do="' + a + '"]').click()
    const hold = (n) =>
      p.evaluate(
        (n) =>
          new Promise((resolve) => {
            function tick() {
              if (n-- <= 0) resolve()
              else requestAnimationFrame(tick)
            }
            tick()
          }),
        n,
      )
    async function shot(name, check = false) {
      const b = await p.screenshot({ type: 'jpeg', quality: 93 })
      if (process.env.CAPTURES)
        fs.writeFileSync(path.join(process.env.CAPTURES, (webgpu ? 'wg-' : 'gl-') + name + '.jpg'), b)
      if (check) {
        const image = await p.locator('#enhanced').screenshot({ type: 'png' })
        const stats = await p.evaluate(async (png) => {
          const x = document.createElement('canvas')
          x.width = 96
          x.height = 64
          const ctx = x.getContext('2d')
          const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob())
          ctx.drawImage(img, 0, 0, 96, 64)
          img.close()
          const data = ctx.getImageData(0, 0, 96, 64).data
          const colors = new Set()
          let min = 255,
            max = 0
          for (let i = 0; i < data.length; i += 4) {
            colors.add((data[i] >> 3) * 1024 + (data[i + 1] >> 3) * 32 + (data[i + 2] >> 3))
            min = Math.min(min, data[i])
            max = Math.max(max, data[i])
          }
          return [colors.size, max - min]
        }, image.toString('base64'))
        assert.ok(stats[0] > 55 && stats[1] > 50, 'Expected a populated color frame, got ' + stats)
        console.log(name, stats)
      } else console.log(name)
      assert.equal(await renderer(), name === 'recovered' ? 'Software' : driver)
    }
    await act('campaign')
    await act('kit')
    await p.waitForSelector('.turntable #enhanced')
    await hold(3)
    await shot('locker', true)
    for (const [i, mod] of [
      [1, 1],
      [2, 3],
      [0, 2],
      [1, 0],
    ]) {
      await act('gun' + i)
      await act('mod' + mod)
      await hold(2)
      await shot('kit' + i + 'mod' + mod)
    }
    await act('equip')
    const before = Date.now()
    await act('deploy')
    await mode('play')
    await p.waitForSelector('#enhanced', { state: 'visible' })
    await hold(3)
    console.log('Deploy to three frames (ms)', Date.now() - before)
    await shot('field', true)
    await p.keyboard.down('z')
    await hold(9)
    await shot('aim')
    await p.keyboard.down('f')
    await hold(6)
    await p.keyboard.up('f')
    await p.keyboard.up('z')
    await p.keyboard.press('r')
    await hold(8)
    await shot('reload')
    await hold(23)
    await p.keyboard.press('2')
    await hold(14)
    await shot('marksman')
    await p.keyboard.down('z')
    await hold(9)
    await shot('scope')
    await p.keyboard.up('z')
    await p.keyboard.press('p')
    await mode('pause')
    await act('settings')
    await p.locator('select[name=quality]').selectOption('1')
    await act('back')
    await act('resume')
    await mode('play')
    await hold(6)
    await shot('performance', true)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('saltline.2')).opt.quality), 1)
    await p.keyboard.press('p')
    await mode('pause')
    await act('retry')
    await mode('play')
    await hold(6)
    await shot('restart')
    if (!webgpu) {
      const simulated = await p.evaluate(() => {
        const gl = document.querySelector('#enhanced').getContext('webgl2')
        const reset = gl?.getExtension('WEBGL_lose_context')
        reset?.loseContext()
        return !!reset
      })
      assert.ok(simulated)
      await p.waitForFunction(() => document.documentElement.dataset.renderer === 'Software')
      await hold(7)
      await shot('recovered')
      assert.equal(await p.locator('#enhanced').count(), 0)
      await mode('play')
    }
    assert.deepEqual(problems, [])
    console.log(driver, 'passed')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
