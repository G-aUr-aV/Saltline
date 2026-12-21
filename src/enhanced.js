import * as T from 'three/webgpu'
import { library, horizon, Batches } from './surfaces'
import { flight, flare } from './cinema'
import { actors, asset, helicopter, boats, survivor, arms, armory, freeAsset } from './cast'
import { PIER, ICE, POINT, pierLights, blackout, beaconPower } from './operation'
import { sin, cos } from './geometry'

function blocked(blocks, X, Y, Z, x, y, z) {
  const dx = x - X,
    dy = y - Y,
    dz = z - Z
  const cap = 1 - 0.18 / Math.max(0.2, Math.hypot(dx, dy, dz))
  for (let b of blocks) {
    if (
      b.h < Math.min(Y, y) ||
      Math.abs(b.x - X) > b.w / 2 + Math.abs(dx) ||
      Math.abs(b.z - Z) > b.d / 2 + Math.abs(dz)
    )
      continue
    let l = (b.x - b.w / 2 - X) / (dx || 1e-6),
      r = (b.x + b.w / 2 - X) / (dx || 1e-6)
    let f = (b.z - b.d / 2 - Z) / (dz || 1e-6),
      a = (b.z + b.d / 2 - Z) / (dz || 1e-6)
    let near = Math.max(0, Math.min(l, r), Math.min(f, a))
    let far = Math.min(cap, Math.max(l, r), Math.max(f, a))
    if (near < far && Y + (dy > 0 ? near : far) * dy < b.h) return true
  }
  return false
}
function cameraLens(camera, w, h, f) {
  const aspect = w / h,
    fov = (Math.atan((h * 0.5) / f) * 360) / Math.PI
  if (camera.aspect !== aspect || camera.fov !== fov) {
    camera.fov = fov
    camera.aspect = aspect
    camera.updateProjectionMatrix()
  }
}
function makeStage(s, read, sky, light, models, shadows) {
  const scene = new T.Scene(),
    hands = new T.Scene()
  const mat = library(read, light, s.opt.quality)
  const bg = horizon(sky)
  const room = s.level === 1,
    night = s.level === PIER,
    cold = s.level === ICE || s.level === POINT,
    storm = s.level === 2 || night
  const fixed = new Batches(scene, mat.get, true),
    dynamic = new Batches(scene, mat.get),
    details = new Batches(hands, mat.get, false, true)
  scene.add(bg.sky)
  scene.environment = hands.environment = bg.environment
  scene.environmentIntensity = room ? 0.28 : 0.62
  hands.environmentIntensity = 0.85
  const sun = new T.DirectionalLight(
    room ? 0xb5ecff : storm ? 0xffd0a3 : 0xffc48d,
    room ? 1.2 : storm ? 2.4 : 3.35,
  )
  const ambient = new T.HemisphereLight(
    room ? 0xb4ddec : 0xc5e2ff,
    0x738897,
    room ? 1.65 : storm ? 1.7 : 2.17,
  )
  const center = s.sea ? 24 : s.map.len / 2
  sun.position.set(-34, 31, -center - 20)
  sun.target.position.set(0, 0, -center)
  sun.castShadow = shadows
  if (shadows) {
    let dim = s.opt.quality === 2 ? 2048 : 1024
    const d = Math.max(22, center + 5)
    sun.shadow.mapSize.set(dim, dim)
    Object.assign(sun.shadow.camera, { near: 1, far: 116, left: -d, right: d, top: d, bottom: -d })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00035
    sun.shadow.normalBias = 0.029
    sun.shadow.radius = 2
  }
  scene.add(sun, sun.target, ambient)
  const fixture = (parent, color, power = 0) => {
    const lamp = new T.PointLight(color, power, 12, 2)
    parent.add(lamp)
    return lamp
  }
  const bloom = fixture(scene, 0xff762c),
    muzzle = fixture(scene, 0xffc494),
    interior = fixture(scene, 0x83ecff)
  const key = new T.DirectionalLight(0xe3f2ff, 2.0),
    rim = new T.DirectionalLight(0xffa04f, 3.4)
  key.position.set(-2, 5, 1)
  rim.position.set(-1, 2, -4.8)
  hands.add(new T.HemisphereLight(0xe2f0ff, 0x8f9eb0, 1.34), key, rim)
  const cast = models.guard ? actors(scene, models.guard) : null
  const fly =
    models.rescue && !night && s.level !== ICE && !room && !s.sea ? helicopter(scene, models.rescue) : null
  const fleet =
    models.rescue && (s.sea || (s.level === 0 && !s.range && !s.training))
      ? boats(scene, models.rescue)
      : null
  const ward = s.level === POINT && models.ward ? survivor(scene, models.ward) : null
  const search = fly ? new T.SpotLight(0xffead1, 420, 32, 0.34, 0.66, 1.6) : null
  if (search) scene.add(search, search.target)
  const rifle = models.kestrel ? arms(hands, models.kestrel) : null
  scene.fog = new T.FogExp2(
    room ? 0x234959 : storm ? 0x8296a6 : 0xa6b9c3,
    s.sea ? 0.008 : room ? 0.026 : storm ? 0.019 : 0.015,
  )
  if (cold) {
    sun.color.set(0xfff6e6)
    ambient.color.set(0xd4ecff)
    sun.intensity = 2.63
    scene.fog.color.set(0xcbd5df)
  }
  const masts = []
  let powerCut = blackout(s)
  if (night) {
    sun.color.set(0x849cee)
    sun.intensity = 1.4
    ambient.color.set(0x7f9bd4)
    scene.fog.color.set(0x284263)
    scene.environmentIntensity = 0.96
    for (const [x, z] of pierLights) {
      const lamp = fixture(scene, 0xffad49, 93)
      lamp.position.set(x, 3.77, -z)
      masts.push(lamp)
    }
  }
  const env = sun.intensity
  return {
    scene,
    hands,
    fixed,
    dynamic,
    details,
    cast,
    fly,
    ward,
    rifle,
    fleet,
    sky: bg.sky,
    illuminate(s, c) {
      sun.intensity = env + (s.storm || 0) * 5
      if (night) {
        if (powerCut !== blackout(s)) {
          powerCut = blackout(s)
          mat.get(6).lightMap.needsUpdate = true
        }
        const pulse = beaconPower(s)
        for (const lamp of masts) {
          lamp.color.setHex(powerCut ? 0xff280d : 0xffad49)
          lamp.intensity = powerCut ? pulse * 41 : 104
        }
        ambient.intensity = powerCut ? 1.26 : 1.89
        rim.intensity = powerCut ? 1.34 : 3.4
        scene.environmentIntensity = powerCut ? 0.74 : 0.96
      }
      let b = s.bursts.at(-1)
      bloom.intensity = b ? Math.pow(b.t, 3) * 310 : 0
      if (b) bloom.position.set(b.x, b.y + 0.65, -b.z)
      const enemy = s.enemies.find((e) => e.flash > 0)
      if (s.p.flash) {
        muzzle.position.set(c.X + 0.91 * c.si, c.Y - 0.18, -c.Z - 0.91 * c.co)
        muzzle.intensity = (s.weapons[s.p.slot].quiet ? 60 : 420) * s.p.flash
      } else if (enemy) {
        muzzle.position.set(enemy.x + sin(enemy.face) * 0.81, 1.44, -enemy.z - cos(enemy.face) * 0.81)
        muzzle.intensity = enemy.flash * 220
      } else muzzle.intensity = 0
      if (room) {
        interior.position.set(3 * cos(c.Z * 0.45), 4.6, -c.Z - 3)
        interior.intensity = 92 + sin(s.time * 4) * 5
      } else if (fly) {
        const a = flight(s)
        const dx = sin(a.yaw),
          dz = cos(a.yaw)
        search.position.set(a.x + dx * 2.96 - dz * 0.393, a.y - 1.118, -a.z - dz * 2.96 - dx * 0.393)
        if (s.level === POINT && (s.awaiting || s.coda)) {
          search.target.position.set(1.31, 0, -56.34)
          search.intensity = 235
        } else {
          search.target.position.set(a.x + dx * 8, 0, -a.z - dz * 8)
          search.intensity = 740
        }
        if (s.level === POINT && s.phase === 2) {
          interior.position.set(flare.x, 0.59, -flare.z)
          interior.color.set(0xff2d0b)
          interior.intensity = 17 + 3 * sin(s.time * 42)
        } else interior.intensity = 0
      }
    },
    dispose() {
      ward?.dispose()
      rifle?.dispose()
      cast?.dispose()
      fixed.dispose()
      dynamic.dispose()
      details.dispose()
      mat.dispose()
      bg.dispose()
      sun.shadow.dispose()
      scene.clear()
      hands.clear()
    },
  }
}
// Some virtual drivers advertise WebGPU but never present a texture. Check
// one pixel before handing over the screen, with no readback during play.
function validateSurface(renderer) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 4
  const device = renderer.backend.device
  const ctx = canvas.getContext('webgpu')
  ctx.configure({ device, format: navigator.gpu.getPreferredCanvasFormat(), alphaMode: 'opaque' })
  const pass = device.createCommandEncoder()
  pass
    .beginRenderPass({
      colorAttachments: [
        {
          view: ctx.getCurrentTexture().createView(),
          clearValue: { r: 1, g: 0.1, b: 0.07, a: 1 },
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
    })
    .end()
  device.queue.submit([pass.finish()])
  const read = document.createElement('canvas')
  read.width = read.height = 1
  const pixel = read.getContext('2d')
  pixel.drawImage(canvas, 0, 0, 1, 1)
  const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data
  ctx.unconfigure()
  return r > 175 && g < 138 && b < 138 && a > 210
}
export async function create(canvas, forceWebGL, lost) {
  const renderer = new T.WebGPURenderer({
    canvas,
    forceWebGL,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  try {
    await renderer.init()
    if (!renderer.backend.isWebGLBackend && !validateSurface(renderer)) throw Error('Empty canvas')
  } catch (err) {
    renderer.onDeviceLost = () => {}
    try {
      renderer.dispose()
    } catch {}
    throw err
  }
  renderer.onDeviceLost = lost
  renderer.setPixelRatio(1)
  renderer.autoClear = false
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(60, 1, 0.045, 245)
  const gear = new T.PerspectiveCamera(60, 1, 0.018, 5)
  const models = {}
  let level,
    closed = false,
    terrain,
    studio
  renderer.setClearColor(0, 0)
  const view = {
    canvas,
    name: renderer.backend.isWebGLBackend ? 'WebGL 2' : 'WebGPU',
    get guard() {
      return !!level?.cast
    },
    ships() {
      return level?.fleet?.()
    },
    get ward() {
      return !!level?.ward
    },
    get rescue() {
      return !!level?.fly
    },
    get kestrel() {
      return !!level?.rifle
    },
    hidden(...args) {
      return terrain ? blocked(terrain, ...args) : false
    },
    prepare(s, geometry, base, read, sky, light) {
      level?.dispose()
      terrain = s.sea ? null : s.blocks
      view.shadows = !s.sea && s.level !== 1 && s.opt.quality !== 1
      renderer.shadowMap.enabled = view.shadows
      level = makeStage(s, read, sky, light, models, view.shadows)
      level.fixed.fill(geometry, 0, base)
    },
    inspect(target, w, h, f, kind, yaw, pitch, mod) {
      if (!models.kestrel) return false
      if (!studio) studio = armory(models.kestrel)
      if (canvas.previousElementSibling !== target) target.after(canvas)
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
      cameraLens(gear, w, h, f)
      studio.update(kind, yaw, pitch, mod)
      renderer.clear(true, true, false)
      renderer.render(studio.scene, gear)
      canvas.hidden = false
      return true
    },
    draw(s, dt, c, w, h, f, lens, a, base, n, total, hero) {
      if (!canvas.isConnected) document.getElementById('fx').before(canvas)
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
      cameraLens(camera, w, h, f)
      cameraLens(gear, w, h, lens)
      camera.position.set(c.X, c.Y, -c.Z)
      camera.rotation.set(Math.atan2(c.sp, c.cp), -Math.atan2(c.si, c.co), 0, 'YXZ')
      level.sky.position.copy(camera.position)
      level.illuminate(s, c)
      level.dynamic.fill(a, base, n)
      level.details.fill(a, n, total)
      level.cast?.update(s, dt)
      level.fly?.(s)
      level.ward?.update(s, dt)
      level.rifle?.update(s, hero)
      renderer.clear(true, true, false)
      renderer.render(level.scene, camera)
      if (n < total || hero) {
        renderer.clearDepth()
        renderer.render(level.hands, gear)
      }
    },
    dispose() {
      if (closed) return
      closed = true
      renderer.onDeviceLost = () => {}
      level?.dispose()
      for (const item of Object.values(models)) freeAsset(item)
      renderer.dispose()
    },
  }
  // Mesh decoding is independent of loading the base game. A missing model
  // leaves the corresponding articulated procedural mesh available.
  await Promise.all(
    ['guard', 'kestrel', 'rescue', 'ward'].map(async (key) => {
      try {
        models[key] = await asset(key)
      } catch (error) {
        console.warn('Using standard ' + key + ' model.', error)
      }
    }),
  )
  return view
}
