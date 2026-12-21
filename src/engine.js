import { overflight } from './cinema'
import { weatherIndex, ICE, PIER, pierLights, blackout } from './operation'
import { graphics, lostGraphics, downgrade } from './graphics'
import { portable } from './portable'
import { attach, reset, end, seed, sin, cos, PI, setLight, plane, white, clamp } from './geometry'
import { buildWorld, drawWorld, ocean } from './world'
import { viewModel, casings, drawActors, knockingHand, inspectWeapon } from './models'
import { cockpit } from './helm'
import { minigun, seaScene } from './chase'
import { paint } from './hud'
export const assets = window.saltAssets
export const stage = document.querySelector('#world'),
  fx = document.querySelector('#fx'),
  ct = fx.getContext('2d')
const ctx = stage.getContext('2d', { alpha: false })
let geometry,
  activeView,
  activeQuality,
  poor = 0,
  deck,
  skyId = 0,
  emergencyDeck
const textures = (id) => new Uint8Array(buffer, core.data(6 + id), 512 * 512 * 4)
let skies,
  hatchPane,
  jsFallback = false,
  core,
  buffer,
  frame,
  angles,
  depth,
  base,
  camera,
  oldF = 0
export let fps = 60
let dp = 1,
  ratio = 1,
  frames = 0,
  total = 0,
  cost = 0
const load = async (src) => {
  let i = new Image()
  i.src = assets[src + '.webp']
  await i.decode()
  return i
}
function scratch(w, h, cb) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  let g = c.getContext('2d', { willReadFrequently: true })
  cb(g)
  return g.getImageData(0, 0, w, h).data
}
function texture(id, draw) {
  new Uint8Array(buffer, core.data(6 + id), 512 * 512 * 4).set(scratch(512, 512, draw))
  core.bake(id)
}
function sign(g, title, sub) {
  g.fillStyle = '#142634'
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = '#b0c9ca'
  g.lineWidth = 12
  g.strokeRect(16, 16, 480, 480)
  g.fillStyle = '#ffc267'
  g.fillRect(30, 350, 452, 125)
  g.textAlign = 'center'
  g.font = '272px Anton'
  g.fillStyle = 'white'
  g.fillText(title, 256, 305, 445)
  g.font = '92px Cond'
  g.fillStyle = '#10212a'
  g.fillText(sub, 256, 445, 424)
}
export async function init() {
  let raw = atob(assets['core.wasm'].split(',')[1])
  let module = async () => {
    try {
      return await WebAssembly.instantiate(Uint8Array.from(raw, (s) => s.charCodeAt(0)))
    } catch {
      jsFallback = true
      return { instance: { exports: portable() } }
    }
  }
  let [m, sky, atlas, alloy, sea, storm, hatch, kit, latitudes] = await Promise.all([
    module(),
    load('horizon'),
    load('materials'),
    load('alloy'),
    load('sea'),
    load('squall'),
    load('hatch'),
    load('rigging'),
    load('latitudes'),
    document.fonts.load('24px Anton'),
    document.fonts.load('24px Cond'),
  ])
  core = m.instance.exports
  buffer = core.memory.buffer
  geometry = new Float32Array(buffer, core.data(1), 96000 * 19)
  attach(geometry)
  angles = new Float32Array(buffer, core.data(5), 2048)
  depth = new Float32Array(buffer, core.data(4), 1920 * 1200)
  const bands = [0, 1].map((n) => {
    const plate = document.createElement('canvas')
    plate.width = 2048
    plate.height = 768
    plate.getContext('2d').drawImage(latitudes, 0, n * 512 + 3, 1536, 506, 0, -42, 2048, 779)
    plate.getContext('2d').drawImage(latitudes, 0, n * 512 + 505, 1536, 3, 0, 736, 2048, 32)
    return plate
  })
  skies = [sky, storm, ...bands].map((i) =>
    scratch(2048, 768, (g) => {
      g.drawImage(i, 0, 0, 2048, 768)
      // Blend the outermost sliver of the panorama at the wrap.
      for (let x = 0; x < 92; x++) {
        g.globalAlpha = (1 - x / 92) * 0.5
        g.drawImage(i, i.width - 1 - (x * i.width) / 2048, 0, i.width / 2048, i.height, x, 0, 1, 768)
        g.drawImage(i, (x * i.width) / 2048, 0, i.width / 2048, i.height, 2047 - x, 0, 1, 768)
      }
    }),
  )
  texture(20, (g) => g.drawImage(sea, 0, 0, 512, 512))
  for (let i = 0; i < 4; i++) {
    const size = kit.width / 2
    texture(22 + i, (g) =>
      g.drawImage(kit, (i % 2) * size + 3, Math.floor(i / 2) * size + 3, size - 6, size - 6, 0, 0, 512, 512),
    )
  }
  let b = alloy.width / 2
  for (let i = 0; i < 4; i++)
    texture(16 + i, (g) =>
      g.drawImage(alloy, (i % 2) * b + 1, Math.floor(i / 2) * b + 1, b - 2, b - 2, 0, 0, 512, 512),
    )
  let a = atlas.width / 3
  for (let i = 0; i < 9; i++)
    texture(i, (g) =>
      g.drawImage(atlas, (i % 3) * a + 2, Math.floor(i / 3) * a + 2, a - 4, a - 4, 0, 0, 512, 512),
    )
  deck = textures(6).slice()
  texture(10, (g) => {
    g.fillStyle = '#191e22'
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#f8b941'
    for (let j = -8; j < 8; j += 2) {
      g.beginPath()
      g.moveTo(j * 64, 0)
      g.lineTo(j * 64 + 64, 0)
      g.lineTo(j * 64 - 192, 512)
      g.lineTo(j * 64 - 256, 512)
      g.fill()
    }
  })
  let rnd = seed(40)
  for (let k of [11, 12])
    texture(k, (g) => {
      let im = g.createImageData(512, 512)
      for (let i = 0; i < 512 * 512; i++) {
        let b =
          210 +
          rnd() * 36 +
          (k === 11 ? sin((i % 512) * 0.92) * 7 + sin(i / 535) * 7 : sin((i / 510) * 3) * 9)
        im.data.set([b, b, b, 255], 4 * i)
      }
      g.putImageData(im, 0, 0)
      for (let i = 0; i < 220; i++) {
        g.strokeStyle = 'rgba(55,64,74,' + rnd() * 0.47 + ')'
        g.lineWidth = 0.4 + rnd()
        let x = rnd() * 512,
          y = rnd() * 512
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + rnd() * 35, y + rnd() * 5)
        g.stroke()
      }
    })
  hatchPane = hatch
  texture(14, (g) => {
    let b = g.createRadialGradient(256, 256, 60, 256, 256, 250)
    b.addColorStop(0, '#151515')
    b.addColorStop(1, 'white')
    g.fillStyle = b
    g.fillRect(0, 0, 512, 512)
  })
  texture(21, (g) => {
    // Spindrift has a broken, bubbly edge and gaps through which the sea
    // stays visible. Vary strand widths across the patch before mipmapping.
    const im = g.createImageData(512, 512),
      seeded = seed(340),
      ocean = textures(20)
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const i = 4 * (x + y * 512)
        const u = x / 256 - 1,
          v = y / 256 - 1
        const radius = clamp(1 - u * u - v * v)
        const swell = ocean[i + 1] / 255
        const fleck = ocean[(((x * 3) % 512) + ((y * 5) % 512) * 512) * 4 + 1] / 255
        const level =
          255 * radius * radius * clamp((swell * 0.72 + fleck * 0.28 - 0.22) * 3.48 + seeded() * 0.34)
        im.data[i] = im.data[i + 1] = im.data[i + 2] = level
        im.data[i + 3] = 255
      }
    g.putImageData(im, 0, 0)
  })
  texture(15, (g) => {
    g.fillStyle = 'white'
    g.fillRect(0, 0, 512, 512)
  })
}
export function needsStage(s) {
  const next = graphics()
  return next && (next !== activeView || activeQuality !== s.opt.quality)
}
export function setup(s) {
  poor = 0
  activeView = null
  skyId = weatherIndex(s.level)
  new Uint8Array(buffer, core.data(2), 2048 * 768 * 4).set(skies[skyId])
  const px = textures(6)
  px.set(deck)
  if (s.level === ICE) {
    const rnd = seed(3381)
    for (let i = 0; i < 512 * 512; i++) {
      let x = ((i % 512) * PI) / 256,
        y = (Math.floor(i / 512) * PI) / 256
      let wind = sin(x * 4 + y * 2 + sin(y * 8) * 0.36) + sin(x * 2 + y * 4) + sin(x * 12 + y * 4) * 0.47
      let frost = clamp(0.74 + wind * 0.23 + rnd() * 0.21)
      for (let k = 0; k < 3; k++)
        px[4 * i + k] = deck[4 * i + k] * (1 - frost) + (177 + rnd() * 32 + k * 11) * frost
    }
  }
  core.bake(6)
  reset(0)
  setLight(s.level === 1, false)
  if (s.training || s.range) {
    texture(13, (g) => {
      // Painted steel target face. The orange and ivory rings also differ in brightness.
      for (let [r, color] of [
        [270, '#142834'],
        [240, '#fff4cf'],
        [226, '#ff6920'],
        [178, '#132331'],
        [139, '#fff0d9'],
        [112, '#142532'],
        [77, '#ff6d24'],
        [38, '#fff7ba'],
      ]) {
        g.beginPath()
        g.arc(256, 256, r, 0, 2 * PI)
        g.fillStyle = color
        g.fill()
      }
    })
  } else if (s.sea || s.level === 0) texture(13, (g) => sign(g, '07', 'RESCUE'))
  if (s.sea) {
    base = 0
    s.lamps = []
    total = frames = cost = 0
    ratio = 1
    oldF = 0
    return
  }
  if (s.level === 1) texture(13, (g) => g.drawImage(hatchPane, 0, 0, 512, 512))
  texture(9, (g) =>
    s.training || s.range
      ? sign(g, 'T1', 'RANGE')
      : s.map.code
        ? sign(g, s.map.code, s.map.sign)
        : sign(g, ['A1', 'B2', 'C3'][s.level], ['CARGO', 'PUMPS', 'FLIGHT'][s.level]),
  )
  emergencyDeck = null
  let light = scratch(512, 512, (g) => {
    g.scale(8, 8)
    g.translate(32, 0)
    buildWorld(s, g)
    // Bake both deck states once. The switch is one-way and a restored
    // checkpoint begins on emergency power. The GPU shares this buffer.
    if (s.level === PIER) {
      g.save()
      g.globalCompositeOperation = 'multiply'
      g.fillStyle = '#778cb7'
      g.fillRect(-32, 0, 64, 64)
      if (!blackout(s)) {
        emergencyDeck = g.getImageData(0, 0, 512, 512).data
        g.globalCompositeOperation = 'source-over'
        g.fillStyle = '#748bb871'
        g.fillRect(-32, 0, 64, 64)
        for (const [x, z] of pierLights) {
          const spill = g.createRadialGradient(x, z, 0.8, x, z, 7.4)
          spill.addColorStop(0, '#ffbc6b')
          spill.addColorStop(0.52, '#ff994fa1')
          spill.addColorStop(1, '#ff914400')
          g.fillStyle = spill
          g.fillRect(x - 8, z - 8, 16, 16)
        }
      }
      g.restore()
    }
  })
  new Uint8Array(buffer, core.data(3), light.length).set(light)
  base = end()
  if (base >= 79000) throw Error('Scene too complex')
  total = frames = cost = 0
  ratio = 1
  oldF = 0
}
export function resize() {
  dp = Math.min(1.5, devicePixelRatio || 1, 2400 / innerWidth)
  fx.width = Math.round(innerWidth * dp)
  fx.height = Math.round(innerHeight * dp)
  ct.setTransform(dp, 0, 0, dp, 0, 0)
}
// The armory and the 3D world are mutually exclusive. Reuse their color and depth buffers.
let studioFrame
export function inspect(canvas, kind, yaw, pitch, mod) {
  const px = Math.min(1.5, 1920 / canvas.clientWidth, 1200 / canvas.clientHeight)
  const w = Math.floor(canvas.clientWidth * px),
    h = Math.floor(canvas.clientHeight * px)
  if (!w || !h) return
  const scale = kind === 'smg' ? 1.21 : kind === 'shell' ? 0.93 : 1
  const view = graphics()
  if (view)
    try {
      const f = Math.min(w * 0.718 * scale * (mod === 1 ? 0.88 : 1), h * 1.62) * 2.4
      if (view.inspect(canvas, w, h, f, kind, yaw, pitch, mod)) return
    } catch (err) {
      lostGraphics(err)
    }
  if (
    canvas.width !== w ||
    canvas.height !== h ||
    !studioFrame ||
    studioFrame.width !== w ||
    studioFrame.height !== h
  ) {
    canvas.width = w
    canvas.height = h
    studioFrame = new ImageData(new Uint8ClampedArray(buffer, core.data(0), w * h * 4), w, h)
  }
  core.studio(w, h, Math.min(w * 0.755 * scale, h * 1.75) * 2.4)
  reset(0)
  setLight(false, true)
  inspectWeapon(kind, yaw, pitch, mod)
  core.render(0, end())
  canvas.getContext('2d').putImageData(studioFrame, 0, 0)
}
export function project(x, y, z, clip = false, clearance = 0.14) {
  let { X, Y, Z, co, si, cp, sp, F, w, h } = camera
  let side = (x - X) * co - (z - Z) * si,
    flat = (z - Z) * co + (x - X) * si,
    zp = flat * cp + (y - Y) * sp
  if (zp < 0.05) return null
  let sx = w / 2 + (side * F) / zp,
    sy = h / 2 - (((y - Y) * cp - flat * sp) * F) / zp
  if (clip && activeView) {
    if (activeView.hidden(X, Y, Z, x, y, z)) return null
  } else if (clip) {
    let d = depth[(((sy * stage.height) / h) | 0) * stage.width + (((sx * stage.width) / w) | 0)]
    if (zp > clearance && d > 1 / (zp - clearance)) return null
  }
  return [sx, sy, F / zp]
}
export function render(s, dt, interval = dt) {
  let now = performance.now(),
    w = innerWidth,
    h = innerHeight
  if (!w || !h) return
  const view = graphics()
  const budget = view ? (s.opt.quality === 2 ? 2860000 : s.opt.quality === 1 ? 635000 : 1620000 * ratio) : 0
  let px = clamp(
    Math.sqrt(
      (budget ||
        (s.opt.quality === 2
          ? 1350000
          : s.opt.quality === 1
            ? 380000
            : (jsFallback ? 370000 : 830000) * ratio)) /
        (w * h),
    ),
    0.16,
    1.4,
  )
  px = view ? Math.min(px, 2880 / w, 1960 / h) : Math.min(px, 1920 / w, 1200 / h)
  let W = Math.max(1, Math.floor(w * px)),
    H = Math.max(1, Math.floor(h * px))
  if (!view && (stage.width !== W || stage.height !== H || !frame)) {
    stage.width = W
    stage.height = H
    frame = new ImageData(new Uint8ClampedArray(buffer, core.data(0), W * H * 4), W, H)
    oldF = 0
  }
  let p = s.p,
    aim = p.aim,
    drift = s.opt.motion,
    shake = p.shake * drift
  let yaw = p.yaw + sin(s.time * 94) * shake * 0.02,
    pitch = p.pitch + cos(s.time * 80) * shake * 0.027
  let X = p.x,
    Z = p.z
  // The stern camera tracks the lifeboat as the winch pays out.
  if (s.cut) {
    X = 4.22 + s.boat * 2.62
    Z = 45.8 + s.boat * 4.25
    drift = 0
    aim = 0
    yaw = -0.104 - s.boat * 0.44
    pitch = -0.31 - s.boat * 0.572
  }
  if (s.atDoor) {
    pitch = yaw = aim = drift = 0
  }
  const shot = overflight(s, w, h)
  if (shot) {
    X = shot.x
    Z = shot.z
    pitch = shot.pitch
    yaw = shot.yaw
    drift = aim = 0
  }
  let si = sin(yaw),
    co = cos(yaw),
    cp = cos(pitch),
    sp = sin(pitch),
    Y = p.eye + sin(p.step * 2) * p.walk * 0.031 * drift
  if (shot) Y = shot.y
  if (s.cut) Y = 8.42 - s.boat * 2.32
  const fov = ((s.opt.fov - (s.sea && !s.helm ? 15 : 0)) * PI) / 360
  let f =
    ((Math.max(H * 1.34, W) * 0.5) / Math.tan(fov)) *
    (1 + (p.slot === 1 ? 0.94 : 0.42) * aim - 0.065 * p.sprint * drift)
  if (s.atDoor) {
    // A physical dolly toward the inspection hatch. Hold its aperture clear of the results text.
    const d = s.atDoor,
      wide = W > H * 1.1
    let framed = s.opt.motion ? clamp(d.lift) : 1
    f = Math.min(H * 0.91, W * 0.61)
    const distance = 1.02 + (1 - framed) * 0.5
    X = wide ? ((-0.217 * W) / f) * framed : 0
    Y = 1.62 - (H / f) * (wide ? 0.073 : 0.232) * framed
    Z = 47.7 - distance
  }
  if (!view && f !== oldF) {
    for (let i = 0; i < W; i++) angles[i] = Math.atan((i - W / 2) / f) * 977.848
    oldF = f
  }
  camera = { X, Y, Z, si, co, cp, sp, F: (f * w) / W, w, h }
  if (emergencyDeck && blackout(s)) {
    new Uint8Array(buffer, core.data(3), emergencyDeck.length).set(emergencyDeck)
    emergencyDeck = null
  }
  if (needsStage(s)) {
    try {
      view.prepare(
        s,
        geometry,
        base,
        textures,
        skies[skyId],
        new Uint8Array(buffer, core.data(3), 512 * 512 * 4),
      )
      activeView = view
      activeQuality = s.opt.quality
      total = frames = cost = poor = 0
      ratio = 1
    } catch (err) {
      lostGraphics(err)
      return render(s, 0)
    }
  }
  if (!view) {
    activeView = null
    core.start(W, H, X, Y, Z, si, co, sp, cp, f, yaw, s.sea ? 2 : s.level === 1)
  }
  setLight(s.level === 1, false)
  reset(base)
  if (s.sea) seaScene(s, view?.ships())
  else {
    drawWorld(s, !!view?.rescue, !!view?.ward, view?.ships())
    drawActors(s, camera, !!view?.guard)
  }
  let solids = end()
  if (!s.sea)
    plane(
      0,
      0,
      s.map.len / 2,
      s.map.w,
      s.map.len,
      s.level === 1 ? 0x9cafb2 : 0xcad8dc,
      6,
      s.map.w / (s.level === ICE ? 8 : 2.8),
      s.map.len / (s.level === ICE ? 8 : 2.8),
    )
  if (!view) core.render(0, end())
  let n = end()
  if (!s.sea && s.level !== 1 && (shot || s.cut || s.intro || pitch < 0.43)) ocean(s)
  if (!view || !view.shadows)
    for (let e of s.enemies) if (e.dead < 2) plane(e.x, 0.018, e.z, 1.55, 1.1, white, 14)
  if (!view) core.render(n, end())
  n = end()
  const lens = Math.min(H * 1.22, Math.max(W * 0.54, H * 0.82))
  if (!view) core.viewmodel(lens)
  setLight(false, true)
  const weapon =
    !(p.slot && p.aim >= 0.92) &&
    !shot &&
    !s.sea &&
    !s.atDoor &&
    !s.intro &&
    !s.cut &&
    !(s.level === 1 && s.phase === 2)
  const hero = !!(view?.kestrel && weapon)
  if (s.helm && !shot) cockpit(s)
  else if (s.sea && !shot) minigun(s)
  else if (s.atDoor) knockingHand(s)
  else if (weapon && !hero) viewModel(s)
  if (weapon && s.brass.length) casings(s)
  if (end() >= 96000) throw Error('Geometry overflow')
  if (view) {
    try {
      view.draw(s, dt, camera, W, H, f, lens, geometry, base, n, end(), hero)
      view.canvas.hidden = false
    } catch (err) {
      lostGraphics(err)
      return render(s, 0)
    }
  } else {
    core.render(n, end())
    ctx.putImageData(frame, 0, 0)
  }
  s.renderer = view?.name || (jsFallback ? 'Canvas' : 'Wasm')
  s.tris = end()
  s.staticCount = base
  s.worldCount = solids
  ct.clearRect(0, 0, w, h)
  paint(ct, s, w, h, project)
  if (dt > 0) {
    total += interval
    frames++
    cost += performance.now() - now
    if (total >= 0.8) {
      fps = frames / total
      s.ms = cost / frames
      s.fps = fps
      if (!s.opt.quality) {
        if (view) {
          const slow = fps < 50 || s.ms > 15
          if (slow) ratio = Math.max(0.36, ratio * (fps < 30 ? 0.62 : 0.86))
          else if (fps > 57 && s.ms < 12) ratio = Math.min(1.28, ratio + 0.055)
          poor = ratio <= 0.38 && fps < 23 ? poor + 1 : 0
          if (poor >= 3 && downgrade()) ratio = 1
        } else if (((fps < 54 && s.ms > 5.6) || s.ms > 14 || fps < 30) && ratio > 0.42)
          ratio = Math.max(0.42, ratio - (fps < 34 ? 0.24 : 0.12))
        else if (fps > 57 && s.ms < 8 && ratio < 1.16) ratio = Math.min(1.16, ratio + 0.08)
      }
      total = frames = cost = 0
    }
  }
}
