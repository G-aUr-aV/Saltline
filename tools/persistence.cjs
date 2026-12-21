// Run each stage in a new Chrome process. Never open a player's browser profile.
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

const game = path.resolve(process.env.ARTIFACT || 'release/Saltline.html')
const classic = path.resolve(process.env.CLASSIC || 'release/Classic/Saltline.html')
const upgrade = fs.existsSync(classic)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'saltline-restart-'))
const active = path.join(dir, 'Saltline.html')

async function visit(file, run) {
  const ctx = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    headless: true,
    args: ['--disable-gpu'],
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
    viewport: { width: 1260, height: 710 },
    reducedMotion: 'reduce',
  })
  try {
    const p = ctx.pages()[0] || (await ctx.newPage())
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(9500)
    const act = (name) => p.locator('[data-do="' + name + '"]').first().click()
    const play = async (difficulty) => {
      await act('campaign')
      await act('diff' + difficulty)
      await act('deploy')
      await p.waitForSelector('[data-mode=play]')
      await p.keyboard.down('w')
      await p.waitForTimeout(500)
      await p.keyboard.up('w')
      await p.keyboard.press('p')
      await act('home')
      await p.waitForSelector('[data-do=campaign]')
    }
    await p.goto(pathToFileURL(file).href)
    await p.waitForSelector('[data-do=campaign]')
    const read = (key) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
    await run({ play, read, act, p })
    assert.deepEqual(errors, [])
  } finally {
    await ctx.close()
  }
}

async function test() {
  let previous = null
  let current
  if (upgrade) {
    fs.copyFileSync(classic, active)
    await visit(active, async ({ read, play }) => {
      await play(0)
      previous = await read('saltline.1')
      assert.equal(previous.save.difficulty, 0)
      assert.equal(await read('saltline.2'), null)
    })
  }
  fs.copyFileSync(game, active)
  await visit(active, async ({ read, play }) => {
    const first = await read('saltline.2')
    if (upgrade) assert.deepEqual(first.save, previous.save)
    else assert.equal(first.opt.difficulty, 3)
    await play(3)
    current = await read('saltline.2')
    assert.equal(current.save.difficulty, 3)
    assert.deepEqual(await read('saltline.1'), previous)
  })
  if (upgrade) {
    await visit(classic, async ({ read, play }) => {
      await play(1)
      previous = await read('saltline.1')
      assert.equal(previous.save.difficulty, 1)
      assert.deepEqual(await read('saltline.2'), current)
    })
  }
  await visit(active, async ({ read, act, p }) => {
    assert.deepEqual(await read('saltline.2'), current)
    assert.deepEqual(await read('saltline.1'), previous)
    await act('campaign')
    assert.equal(await p.locator('[data-do=diff3]').getAttribute('aria-pressed'), 'true')
  })
  console.log(upgrade ? 'Upgrade, Classic isolation and three Chrome restarts passed' : 'Chrome restart passed')
}

test().finally(() => fs.rmSync(dir, { force: true, recursive: true }))
