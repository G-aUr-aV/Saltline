const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { buildSync } = require('esbuild'),
  { chromium } = require('playwright-core')
// A private fixture renders production results and live subtitles at common
// viewport sizes. It does not change the shipped HTML or the owner's saves.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'salt-report-'))
const html = fs.readFileSync('dist/index.html', 'utf8')
function drawScreen(key, who, line) {
  let id = { board: 10, rangeScore: 11, end: 2, cleared: 7, hatch: 1, trained: 5, rescue: 7, choice: 2 }[key]
  clearInput()
  s = game.session(id, { ...o, difficulty: 3, quality: 1, motion: 0 }, events, {
    level: id,
    phase: 0,
    story: { ward: 1 },
    logs: [0, 1, 2],
    stats: game.blank(),
  })
  s.earned = { won: key === 'end' ? ['Every angle', 'Witness'] : [], xp: 360, promotion: 'Crew chief' }
  s.stats = { kills: 51, hits: 116, shots: 224, heads: 11, score: 9100, seconds: 511.2 }
  if (s.match) {
    s.match.winner = 2
    s.match.slots[2].kills = 10
  }
  s.logs = [0, 1, 2]
  ending = 3
  app.style.setProperty('--last', 'url(' + assets['hearing.webp'] + ')')
  switchMode(key === 'hatch' ? 'cleared' : key)
  mode = 'still'
  s = null
  live.innerHTML = ui.captionHTML([who, line], true)
  for (const a of root.getAnimations({ subtree: true })) if (a.effect.getTiming().iterations === 1) a.finish()
}
const code = buildSync({
  stdin: {
    contents: fs.readFileSync('src/main.js', 'utf8') + '\nwindow.debrief=' + drawScreen.toString(),
    resolveDir: path.resolve('src'),
  },
  format: 'iife',
  bundle: true,
  write: false,
  target: 'es2021',
  minify: true,
}).outputFiles[0].text
const at = html.indexOf('};\n', html.indexOf('window.saltAssets=')) + 3
const file = path.join(temp, 'show.html')
fs.writeFileSync(file, html.slice(0, at) + code + html.slice(html.indexOf('</script>', at)))
const lines = require(process.cwd() + '/src/dialogue.json')
const states = {
  board: 'arenaEnd',
  rangeScore: 'rangeEnd',
  trained: 'drillReady',
  end: 'confess',
  choice: 'choice',
  rescue: 'coastWard',
  cleared: 'decoy',
  hatch: 'leave',
}
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'],
  })
  try {
    const p = await b.newPage({ reducedMotion: 'reduce' })
    const issues = []
    p.on('pageerror', (e) => issues.push(e.message))
    await p.goto(pathToFileURL(file).href)
    await p.evaluate(() => document.fonts.ready)
    let n = 0
    for (const [width, height] of [
      [1440, 900],
      [1180, 560],
      [1024, 600],
      [852, 393],
      [740, 380],
      [568, 320],
      [390, 844],
      [320, 568],
      [680, 640],
      [800, 720],
    ]) {
      await p.setViewportSize({ width, height })
      for (const [screen, key] of Object.entries(states)) {
        const r = await p.evaluate(
          async ([key, who, line]) => {
            window.debrief(key, who, line)
            await document.fonts.ready
            let res = []
            let caption = document.querySelector('#live').getBoundingClientRect()
            for (let body of document.querySelectorAll('.page,.reportBody')) {
              if (body.scrollWidth > body.clientWidth + 2)
                res.push('width+' + (body.scrollWidth - body.clientWidth))
              if (body.scrollHeight > body.clientHeight + 3)
                res.push('height+' + (body.scrollHeight - body.clientHeight))
            }
            for (let el of document.querySelectorAll(
              '.page button, .page th, .page td, .page .earned, .page p',
            )) {
              let q = el.getBoundingClientRect()
              if (!(q.width > 0)) continue
              if (
                q.bottom > caption.top + 1 &&
                q.top < caption.bottom - 1 &&
                q.right > caption.left + 1 &&
                q.left < caption.right - 1
              ) {
                if (
                  !el.closest('.reportBody') ||
                  el.closest('.reportBody').getBoundingClientRect().bottom > caption.top + 1
                )
                  res.push('overlap ' + (el.dataset.do || el.nodeName))
              }
            }
            if (
              caption.left < -1 ||
              caption.top < 0 ||
              caption.right > innerWidth + 1 ||
              caption.bottom > innerHeight + 1
            )
              res.push('caption bounds')
            return res
          },
          [screen, ...lines[key]],
        )
        if (r.length) issues.push([screen, width, height, ...r])
        if (process.env.CAPTURES && (width === 568 || width === 390 || width === 1440)) {
          await p.screenshot({
            path: path.join(process.env.CAPTURES, 'summary-' + width + '-' + screen + '.jpg'),
            quality: 92,
          })
        }
        n++
      }
    }
    assert.deepEqual(issues, [])
    console.log('Results and caption layouts checked', n)
  } finally {
    await b.close()
    fs.unlinkSync(file)
    fs.rmdirSync(temp)
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
