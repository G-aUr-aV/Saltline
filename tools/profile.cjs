// Synthetic stress scene. The benchmark spawns a full 11-guard wave, then rotates the camera.
// Use this to compare renderer changes on the same machine, not to infer real device performance.
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const target = fs.mkdtempSync(path.join(os.tmpdir(), 'saltline-profile-'))
const copy = path.join(target, 'wave.html')
const html = fs.readFileSync('dist/index.html', 'utf8')
const source = fs.readFileSync('src/main.js', 'utf8') + '\nwindow.scene=()=>s'
const code = buildSync({
  stdin: { contents: source, resolveDir: path.resolve('src') },
  bundle: true,
  target: 'es2021',
  format: 'iife',
  minify: true,
  write: false,
}).outputFiles[0].text
const index = html.indexOf('};\n', html.indexOf('window.saltAssets=')) + 3
fs.writeFileSync(copy, html.slice(0, index) + code + html.slice(html.indexOf('</script>', index)))
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  try {
    for (let backend of ['wasm', 'javascript']) {
      const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
      const errors = []
      p.on('pageerror', (e) => {
        errors.push(e)
        console.error(e)
      })
      if (backend === 'javascript')
        await p.addInitScript(() => Object.defineProperty(window, 'WebAssembly', { value: undefined }))
      await p.goto('file://' + copy)
      await p.locator('[data-do=modes]').click()
      await p.locator('[data-do=hold]').click()
      await p.locator('[data-do=diff1]').click()
      await p.locator('[data-do=deploy]').click()
      await p.waitForSelector('[data-mode=play]')
      const data = await p.evaluate(async () => {
        let s = scene()
        s.wave = 10
        s.enemies.length = 0
        s.intermission = 0.1
        s.opt.stats = true
        let n = 0,
          times = [],
          measurements = [],
          start = performance.now(),
          last = 0,
          maxTriangles = 0
        s.p.z = 18.4
        await new Promise((resolve) => {
          function tick(now) {
            let time = now - start
            s.p.hp = 100
            s.p.yaw = time * 0.00085
            maxTriangles = Math.max(maxTriangles, s.tris || 0)
            if (time > 2500 && last) {
              times.push(now - last)
              if (!n || n % 30 === 0)
                measurements.push([
                  s.fps?.toFixed(1),
                  s.ms?.toFixed(1),
                  document.querySelector('#world').width,
                ])
              n++
            }
            last = now
            if (time < 11500) requestAnimationFrame(tick)
            else resolve()
          }
          requestAnimationFrame(tick)
        })
        let fps = (times.length * 1000) / times.reduce((a, b) => a + b, 0)
        times.sort((a, b) => a - b)
        let pct = (q) => +times[Math.floor(q * times.length)].toFixed(2)
        return {
          opponents: s.enemies.length,
          wave: s.wave,
          frames: times.length,
          fps: +fps.toFixed(2),
          p50: pct(0.5),
          p95: pct(0.95),
          p99: pct(0.99),
          maxTriangles,
          measurements,
        }
      })
      console.log(backend, JSON.stringify(data))
      await p.screenshot({ path: 'design/profile-' + backend + '.jpg', quality: 94 })
      assert.equal(data.opponents, 11)
      assert.equal(data.wave, 11)
      assert.deepEqual(errors, [])
      await p.close()
    }
  } finally {
    await b.close()
    fs.unlinkSync(copy)
    fs.rmdirSync(target)
  }
})()
