const { chromium } = require('playwright-core')
;(async () => {
  let b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu'] })
  let p = await b.newPage({ viewport: { width: 1120, height: 900 } })
  await p.goto('file://' + process.cwd() + '/design/directions.html')
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ fullPage: true, path: 'design/directions.png' })
  await b.close()
})()
