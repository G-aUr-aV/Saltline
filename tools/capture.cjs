// Offline cinematography for the preview only. The published game runs its
// own real-time clock. This temporary build steps the same simulation, poses,
// Web Audio graph and renderer at a fixed 30 fps, with staged checkpoints.
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { pathToFileURL } = require('node:url')
const out = process.argv[2]
if (!out) throw Error('Supply a folder for the film rushes')
const draft = process.argv.includes('--draft')
const cpu = process.argv.includes('--software') || draft
const emulation = process.argv.includes('--emulated')
const fps = 30
// Durations stop at natural radio breaks.
const shots = [
  ['mayday', 5.33],
  ['deck', 6.3, 0],
  ['studio', 3.15],
  ['pier', 5.99, 6],
  ['knocks', 6.66, 1, 2],
  ['pursuit', 4.83, 4],
  ['helm', 6.41, 4, 1],
  ['rescue', 5.33, 7, 2],
  ['cold', 5.51, 8],
  ['signal', 4.33, 2],
  ['title', 2.31],
]
const only = process.argv.slice(3).filter((k) => !k.startsWith('--'))
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify({ fps, shots }))
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'saltline-preview-'))
const url = path.join(temp, 'camera.html')
const html = fs.readFileSync('dist/index.html', 'utf8')
const source = fs.readFileSync('src/main.js', 'utf8').replaceAll('requestAnimationFrame(loop)', 'void 0')
const take = `
window.film={
  get ready(){return ready},
  open(shot){
    world.requestPointerLock=()=>{}
    audio.unlock()
    if(shot==='title')return
    if(shot==='mayday'){command('signal');return}
    command('campaign')
    if(shot==='studio'){command('kit');return}
    command('deploy')
    if(shot==='rescue'){
      s.enemies.length=0
      s.awaiting=true
      audio.clearRadio()
      audio.say('coastWard')
      switchMode('rescue')
    }
    while(deployFrames()){}
    if(shot==='signal')game.action(s,'jump')
    if(shot==='helm'){
      // Pick up at the approach to the fourth gate for the falling crane.
      Object.assign(s.helm,{travel:202,safe:3,index:3,speed:13})
      s.p.x=1
    }
  },
  tick(shot,i){
    const sec=i/30, now=1000*(1+sec)
    const hold=(key,a,b)=>{if(i>=a&&i<b)keys.add(key);else keys.delete(key)}
    const action=key=>game.action(s,key)
    const aimAt=(e,eye)=>{
      if(!e)return
      const p=s.p
      const dx=e.x-p.x,dz=e.z-p.z
      const diff=Math.atan2(dx,dz)-p.yaw
      p.yaw+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff))*.29,-.069,.069)
      p.pitch+=clamp((Math.atan2(eye-p.eye,Math.hypot(dx,dz))-p.pitch)*.27,-.048,.048)
    }
    if(shot==='studio'){
      if(i===32)command('gun2')
      if(i===58)command('gun1')
      if(i===72)command('mod1')
      angle=1.24-.64*Math.sin(i*.068)
      tilt=.19+Math.sin(.072*i)*.21
      lastDraw=0
    }
    if(shot==='deck'){
      hold('KeyW',136,151)
      hold('KeyZ',143,168)
      hold('KeyF',152,166)
      if(i>138&&i<167)aimAt(s.enemies.find(e=>!e.dead&&game.visible(s,e)),1.46)
      if(i===169)action('reload')
    }
    if(shot==='pier'){
      if(i===49)action('jump')
      hold('KeyC',51,79)
      hold('KeyW',52,86)
      if(i>64&&i<133)aimAt(s.enemies.find(e=>!e.dead&&game.visible(s,e)),1.65)
      hold('KeyZ',90,134);hold('KeyF',113,116)
      if(i===135)action('reload')
    }
    if(shot==='knocks' && (i===32||i===63))action('use')
    if(shot==='pursuit'){
      if(i>62)aimAt(s.boats.find(e=>!e.dead),1.1)
      hold('KeyZ',67,119)
      hold('KeyF',83,124)
    }
    if(shot==='helm'){
      hold('KeyW',0,200)
      const h=s.helm
      const x=h.gates[h.index].x-s.p.x-h.velocity*.4
      hold('KeyA',0,x<-.85?200:0)
      hold('KeyD',0,x>.85?200:0)
    }
    if(shot==='cold'){
      if(i===103)action('jump')
      hold('KeyW',106,170)
      hold('ShiftLeft',108,145)
      if(i>=106)aimAt({x:-2,z:19},1.57)
      if(i===138)action('slide')
    }
    if(shot==='signal'){
      hold('KeyD',5,19)
      const e=s.enemies.find(q=>!q.dead&&game.visible(s,q))
      if(i<56)aimAt(e,1.44)
      if(i===27)action('grenade')
      hold('KeyZ',52,93)
      if(i>=56&&i<109)aimAt(e,1.47)
      hold('KeyF',66,103)
      hold('KeyW',104,140)
    }
    lastTime=now-1000/30
    loop(now)
    return [mode,s?.renderer,s?.stats?.kills,s?.helm?.index,radio]
  },
}
`
const code = buildSync({
  stdin: { contents: source + '\n' + take, resolveDir: path.resolve('src') },
  bundle: true,
  format: 'iife',
  target: 'es2021',
  minify: true,
  write: false,
}).outputFiles[0].text
const start = html.indexOf('};\n', html.indexOf('window.saltAssets=')) + 3
assert.ok(start > 1000000)
fs.writeFileSync(url, html.slice(0, start) + code + html.slice(html.indexOf('</script>', start)))

// Schedule the actual mixer into stereo PCM, using simulated frame time instead
// of the amount of wall time spent waiting for the graphics device.
function setupCapture({ shot, frames, level, phase, cpu }) {
  localStorage['saltline.2'] = JSON.stringify({
    career: { xp: 1300 },
    opt: {
      renderer: cpu ? 3 : 2,
      difficulty: 3,
      primary: shot === 'pier' ? 1 : shot === 'signal' ? 2 : 0,
      quality: 2,
      volume: 81,
      music: 62,
      motion: 1,
      stats: false,
      guidance: false,
    },
    save:
      level == null
        ? null
        : {
            level,
            phase: phase || 0,
            difficulty: 3,
            logs: [],
            stats: { kills: 0, shots: 0, heads: 0, hits: 0, score: 0, seconds: 0 },
          },
  })
  window.seconds = 0
  const target = (window.mix = new OfflineAudioContext(2, frames * 1600, 48000))
  Object.defineProperties(target, { currentTime: { get: () => seconds }, state: { get: () => 'running' } })
  window.AudioContext = function () {
    return target
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (when, ...args) {
    return start.call(this, when || seconds, ...args)
  }
  const timers = []
  const later = window.setTimeout.bind(window)
  window.setTimeout = function (cb, ms, ...args) {
    if (ms !== 227) return later(cb, ms, ...args)
    timers.push([seconds + ms / 1000, cb])
    return 0
  }
  const animStart = new WeakMap()
  window.roll = (shot, i) => {
    window.seconds = i / 30
    while (timers.length && timers[0][0] <= seconds) timers.shift()[1]()
    const result = film.tick(shot, i)
    for (const animation of document.getAnimations()) {
      if (!animStart.has(animation)) {
        animation.pause()
        animStart.set(animation, seconds)
      }
      const early = ['arrive', 'enter'].includes(animation.animationName) && i === 0
      animation.currentTime = early ? 620 : (seconds - animStart.get(animation)) * 1000
      if (early) animStart.set(animation, -0.62)
    }
    return result
  }
  window.encode = async () => {
    const audio = await mix.startRendering()
    let text = ''
    for (let id = 0; id < 2; id++) {
      const data = new Uint8Array(audio.getChannelData(id).buffer)
      for (let i = 0; i < data.length; i += 16384) text += String.fromCharCode(...data.subarray(i, i + 16384))
    }
    return btoa(text)
  }
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: cpu
      ? ['--disable-gpu']
      : emulation
        ? ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
        : [],
  })
  try {
    for (const [shot, seconds, level, phase] of shots) {
      if (only.length && !only.includes(shot)) continue
      const errors = [],
        frames = Math.round(seconds * fps)
      const dir = path.join(out, shot)
      fs.mkdirSync(dir, { recursive: true })
      const p = await browser.newPage({
        viewport: draft ? { width: 800, height: 450 } : { width: 1280, height: 720 },
      })
      p.setDefaultTimeout(65000)
      p.on('pageerror', (e) => {
        errors.push(e.message)
        console.error(e.message.slice(0, 360))
      })
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 220))
      })
      await p.addInitScript(setupCapture, { shot, frames, level, phase, cpu })
      await p.goto(pathToFileURL(url).href)
      await p.waitForFunction(
        () =>
          window.film?.ready && ['WebGL 2', 'Software'].includes(document.documentElement.dataset.renderer),
      )
      await p.evaluate(() => document.fonts.ready)
      if (!cpu) assert.equal(await p.evaluate(() => document.documentElement.dataset.renderer), 'WebGL 2')
      await p.evaluate((k) => film.open(k), shot)
      await p.waitForTimeout(160)
      let last = ''
      for (let i = 0; i < frames; i++) {
        const state = await p.evaluate(([name, n]) => roll(name, n), [shot, i])
        if (state.join() !== last || i % 60 === 0) console.log(shot, i, state.join(' '))
        last = state.join()
        if (!draft || i % 15 === 0 || i === frames - 1)
          await p.screenshot({ path: path.join(dir, i + '.jpg'), quality: draft ? 85 : 95 })
        if (errors.length) throw Error(errors[0])
      }
      const pcm = await p.evaluate(() => window.encode())
      fs.writeFileSync(path.join(dir, 'audio.f32'), Buffer.from(pcm, 'base64'))
      assert.deepEqual(errors, [])
      console.log('Rendered', shot, frames)
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
run()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => {
    fs.unlinkSync(url)
    fs.rmdirSync(temp)
  })
