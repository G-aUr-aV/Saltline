const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  http = require('node:http'),
  fs = require('node:fs')
const game = fs.readFileSync(process.env.ARTIFACT || 'dist/index.html')
const server = http.createServer((req, res) => {
  const embedded = req.url === '/'
  res.writeHead(200, {
    'Content-Type': 'text/html',
    'Content-Security-Policy':
      "default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'",
  })
  res.end(
    embedded
      ? '<style>body{margin:0}</style><iframe style="border:0;width:100%;height:100%" sandbox="allow-scripts" src="/saltline/"></iframe>'
      : game,
  )
})
;(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  let errors = []
  try {
    let page = await b.newPage({ viewport: { width: 960, height: 640 } })
    page.setDefaultTimeout(6000)
    page.on('pageerror', (e) => {
      errors.push(e)
      console.log(String(e))
    })
    page.on('request', (r) => assert.ok(r.url().startsWith(url) || r.url().startsWith('data:')))
    await page.goto(url)
    let f = page.frames()[1]
    await f.locator('[data-do=campaign]').click()
    await f.locator('[data-do=deploy]').click()
    await f.waitForSelector('.fallback')
    await page.keyboard.down('w')
    await page.waitForTimeout(760)
    await page.keyboard.up('w')
    await page.keyboard.down('f')
    await page.waitForTimeout(640)
    await page.keyboard.up('f')
    assert.ok(await f.evaluate(() => document.querySelector('#world').width > 350))
    await page.screenshot({ path: 'design/embedded.jpg', quality: 92 })
    await page.keyboard.press('p')
    await f.waitForSelector('[data-mode=pause]')
    console.log('Sandboxed embedded static site reached combat and paused')
    await page.close()
    page = await b.newPage({ viewport: { width: 1200, height: 720 } })
    page.setDefaultTimeout(4400)
    page.on('pageerror', (e) => {
      errors.push(e)
      console.log(String(e))
    })
    await page.addInitScript(() => {
      window.pad = {
        mapping: 'standard',
        connected: true,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
    })
    await page.goto(url + '/saltline/')
    let press = async (i, ms = 125) => {
      await page.evaluate((i) => (window.pad.buttons[i].pressed = true), i)
      await page.waitForTimeout(ms)
      await page.evaluate((i) => (window.pad.buttons[i].pressed = false), i)
      await page.waitForTimeout(160)
    }
    await press(0)
    await page.waitForSelector('[data-mode=play] #lesson')
    await press(9)
    await page.waitForSelector('[data-mode=pause]')
    await press(13)
    await press(0)
    await page.waitForSelector('[data-mode=brief]')
    await press(0)
    await page.waitForSelector('[data-mode=play]')
    await page.evaluate(() => {
      window.pad.axes[1] = -0.76
      window.pad.axes[2] = 0.21
    })
    await press(7, 1350)
    await page.evaluate(() => window.pad.axes.fill(0))
    await press(9)
    await page.waitForSelector('[data-mode=pause]')
    await press(13)
    await press(13)
    await press(0)
    await page.waitForSelector('[data-mode=controls]')
    assert.ok(
      await page
        .locator('body')
        .innerText()
        .then((t) => t.includes('Left stick')),
    )
    await press(1)
    await press(9)
    await page.waitForSelector('[data-mode=play]')
    await page.evaluate(() => {
      window.pad.connected = false
    })
    await page.waitForSelector('[data-mode=pause]')
    await page.locator('[data-do=resume]').click()
    await page.waitForSelector('[data-mode=play]')
    await page.keyboard.down('w')
    await page.waitForTimeout(250)
    await page.keyboard.up('w')
    await page.keyboard.press('p')
    await page.waitForSelector('[data-mode=pause]')
    console.log('Gamepad navigation, deployment, bindings, disconnect pause and keyboard recovery passed')
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
    server.close()
  }
})()
