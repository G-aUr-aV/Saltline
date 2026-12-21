// Two separate browser profiles. Play the real timed range, publish, reload and remove.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const url = process.env.TARGET || 'http://127.0.0.1:8647/'
const act = (page, name) => page.locator('[data-do="' + name + '"]').first().click()
const snap = (p, id) => p.screenshot({ path: 'design/leaderboard-' + id + '.jpg', quality: 90 })
const ready = (page) => page.locator('[data-do="refresh"]').waitFor()
const homeBoard = async (p) => {
  await p.goto(url)
  await act(p, 'modes')
  await act(p, 'rankings')
  await ready(p)
}
const rows = (page) => page.locator('.standings table tbody').innerText()
async function round(p, id) {
  await p.goto(url)
  await act(p, 'modes')
  await snap(p, 'modes')
  await act(p, 'range')
  await act(p, 'deploy')
  await p.locator('#ui[data-mode="play"]').waitFor({ state: 'attached' })
  await p.waitForTimeout(250)
  await p.keyboard.down('f')
  await p.waitForTimeout(id === 1 ? 1950 : 1100)
  await p.keyboard.up('f')
  if (id === 1) {
    await p.keyboard.press('r')
    await p.waitForTimeout(2100)
    await p.keyboard.down('f')
    await p.waitForTimeout(2000)
    await p.keyboard.up('f')
  }
  await p.locator('.rangeScore').waitFor({ timeout: 85000 })
  const targets = parseInt(await p.locator('.rangeScore h2').textContent(), 10)
  assert.ok(targets > 0)
  console.log('Range round ' + id, targets, 'targets')
  await snap(p, 'result')
  await act(p, 'rankings')
  await ready(p)
  await snap(p, 'auto')
  await p.locator('tr.self').waitFor()
  const self = p.locator('tr.self td')
  assert.equal(Number(await self.nth(2).textContent()), targets)
  const name = (await self.nth(1).innerText()).split(' ')[0]
  await p.keyboard.press('Escape')
  await p.locator('.rangeScore').waitFor()
  await act(p, 'rankings')
  await ready(p)
  assert.equal(await p.locator('[data-do="post"]').count(), 0)
  return name
}
async function holdout(p, changeTier) {
  await p.goto(url)
  await act(p, 'modes')
  await act(p, 'hold')
  await act(p, 'diff3')
  await act(p, 'deploy')
  const field = p.locator('#rankName')
  await field.fill('bad name')
  await p.locator('[data-choice=auto]').click()
  assert.equal(await field.evaluate(el => el.validity.valid), false)
  await field.fill(changeTier ? '' : 'Pilot-07')
  await snap(p, 'setup')
  await p.locator('[data-choice=auto]').click()
  await p.locator('#ui[data-mode="play"]').waitFor({state: 'attached'})
  // Use Rookie's face-guard assist, fire a burst, then check the real pause menu.
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(450)
    if (i % 3 === 0) await p.keyboard.down('w')
    await p.keyboard.press('e')
    await p.waitForTimeout(430)
    await p.keyboard.down('z')
    await p.keyboard.down('f')
    await p.waitForTimeout(1150)
    for (const key of ['w', 'z', 'f']) await p.keyboard.up(key)
    await p.keyboard.press('p')
    await p.locator('.paused').waitFor()
    if (await p.locator('[data-do="endRun"]').count()) break
    await act(p, 'resume')
    if (i % 2) {
      await p.keyboard.press('r')
      await p.waitForTimeout(1750)
    }
  }
  await act(p, 'endRun')
  await p.keyboard.press('Escape')
  await p.locator('.paused').waitFor()
  if (changeTier) {
    await act(p, 'diff2')
    await act(p, 'diff3')
  }
  await act(p, 'endRun')
  await act(p, 'bank')
  await p.getByText('Run complete', { exact: true }).waitFor()
  const state = () => p.evaluate(() => localStorage['saltline.2'])
  const saved = await state()
  await act(p, 'rankings')
  await ready(p)
  assert.equal(await p.locator('.rankTabs [aria-pressed=true]').getAttribute('data-do'), 'rank-hold')
  assert.equal(await p.locator('.rankTiers [aria-pressed=true]').getAttribute('data-do'), 'tier-3')
  if (changeTier) {
    assert.equal(await p.locator('[data-do="post"]').count(), 0)
    assert.match(await p.locator('.rankStatus').innerText(), /one difficulty/)
  } else {
    assert.equal(await p.locator('[data-do=post]').count(), 0)
    await p.locator('tr.self').waitFor()
    assert.match(await p.locator('tr.self').innerText(), /Pilot-07/)
    await act(p, 'configure')
    await p.locator('#rankName').fill('Captain_Seas')
    await p.locator('[data-choice=auto]').click()
    await p.locator('.rankSetup').waitFor({state:'detached'})
    await ready(p)
    assert.match(await p.locator('tr.self').innerText(), /Captain_Seas/)
    console.log('Posted Holdout', await p.locator('tr.self').innerText())
    await snap(p, 'holdout')
    await act(p, 'remove')
    await act(p, 'confirmRemove')
    await ready(p)
    assert.equal(await p.locator('tr.self').count(), 0)
  }
  await act(p, 'back')
  assert.equal(await state(), saved)
  await act(p, 'retry')
  await p.locator('#ui[data-mode="play"]').waitFor({state: 'attached'})
}
async function test() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-gpu'], ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  })
  try {
    const errors = []
    const pages = []
    for (let i = 0; i < 2; i++) {
      const page = await browser.newPage({ viewport: { width: 1170, height: 660 }, reducedMotion: 'reduce' })
      page.setDefaultTimeout(12000)
      page.on('pageerror', (e) => errors.push(e.message))
      pages.push(page)
    }
    const [a, b] = pages
    await homeBoard(b)
    await snap(b, 'empty')
    for (const id of ['hold', 'arena']) {
      await act(b, 'rank-' + id)
      await act(b, 'tier-2')
      await ready(b)
      await snap(b, id)
    }
    await holdout(a, false)
    await holdout(b, true)
    console.log('Holdout cancel, finish, tier change and retry passed.')
    const first = await round(a, 1)
    await homeBoard(b)
    assert.ok((await rows(b)).includes(first))
    assert.equal(await b.locator('[data-do="remove"]').count(), 0)
    const second = await round(b, 2)
    assert.notEqual(first, second)
    await homeBoard(a)
    assert.ok((await rows(a)).includes(second))
    assert.ok((await a.locator('tr.self').innerText()).includes(first))
    console.log('Independent profiles and reload', await rows(a))
    for (const [width, height] of [[1170,660],[390,844],[740,360],[320,568]]) {
      await a.setViewportSize({ width, height })
      await a.waitForTimeout(300)
      await snap(a, width)
      assert.ok(await a.locator('.rankings').evaluate((el) => el.scrollWidth <= el.clientWidth))
    }
    for (const [page, name] of [[b,second],[a,first]]) {
      await act(page, 'remove')
      await act(page, 'cancelRemove')
      await act(page, 'remove')
      await act(page, 'confirmRemove')
      await ready(page)
      assert.ok(!(await rows(page)).includes(name))
    }
    await homeBoard(a)
    assert.ok(!(await rows(a)).includes(second))
    await act(a, 'configure')
    await a.locator('#rankName').fill('')
    await a.locator('[data-choice=auto]').click()
    await a.locator('.rankSetup').waitFor({state:'detached'})
    await ready(a)
    await a.route('**/api/leaderboard?*', (route) => route.abort())
    await act(a, 'refresh')
    await a.getByText('Retry', { exact: true }).waitFor()
    await a.unroute('**/api/leaderboard?*')
    await act(a, 'refresh')
    await a.locator('.rankTools [data-do="refresh"]').waitFor()
    await act(a, 'back')
    await a.locator('.modeList').waitFor()
    assert.deepEqual(errors, [])
    console.log('Rankings, mobile layouts, removal, failure recovery and Back passed.')
  } finally {
    await browser.close()
  }
}
test().catch((e) => { console.error(e); process.exitCode = 1 })
