import * as T from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { flight, harness } from './cinema'
import { weaponPose } from './models'
import { clamp, sin, cos } from './geometry'

export async function asset(name) {
  const packed = window.saltAssets[name + '.glb']
  if (!packed) return null
  const data = Uint8Array.from(atob(packed.split(',')[1]), (c) => c.charCodeAt(0))
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  const object = await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(), '')
  object.scene.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    o.frustumCulled = !o.isSkinnedMesh
  })
  return object
}
export function freeAsset(object) {
  if (!object) return
  const free = new Set()
  object.scene.traverse((o) => {
    if (!o.isMesh) return
    if (o.skeleton) free.add(o.skeleton)
    free.add(o.geometry)
    if (!o.material) return
    free.add(o.material)
    for (const item of Object.values(o.material)) if (item?.isTexture) free.add(item)
  })
  for (const obj of free) {
    obj.dispose()
    obj.image?.close?.()
  }
}

export function actors(scene, asset) {
  const list = new Map()
  function add(e) {
    const body = clone(asset.scene)
    const player = new T.AnimationMixer(body)
    const clips = {}
    for (const anim of asset.animations) {
      const key = anim.name.toLowerCase().split('|').pop()
      const a = (clips[key] = player.clipAction(anim))
      if (key === 'fall' || key === 'fire') {
        a.setLoop(T.LoopOnce, 1)
        a.clampWhenFinished = true
      }
      if (key === 'idle') a.time = e.step % anim.duration
    }
    const mats = new Set()
    body.traverse((o) => {
      if (!o.isMesh) return
      if (o.material.name.toLowerCase().includes('insignia')) {
        o.material = o.material.clone()
        o.material.color.set(e.kind === 2 ? 0xf8a832 : e.kind === 1 ? 0xff6044 : 0xd53d25)
        mats.add(o.material)
      }
    })
    if (e.kind === 2) body.scale.set(1.12, 1.015, 1.12)
    scene.add(body)
    const instance = { body, player, clips, mats, x: e.x, z: e.z }
    list.set(e, instance)
    return instance
  }
  function remove(e) {
    let item = list.get(e)
    item.player.stopAllAction()
    item.player.uncacheRoot(item.body)
    item.body.traverse((o) => o.skeleton?.dispose())
    item.body.removeFromParent()
    for (const mat of item.mats) mat.dispose()
    list.delete(e)
  }
  return {
    update(s, dt) {
      for (let e of list.keys()) if (!s.enemies.includes(e) || e.dead >= 2) remove(e)
      for (let e of s.enemies) {
        if (e.dead >= 2) continue
        const item = list.get(e) || add(e)
        const { body, player, clips } = item
        const across = (e.x - item.x) * cos(e.face) - (e.z - item.z) * sin(e.face)
        const forward = (e.x - item.x) * sin(e.face) + (e.z - item.z) * cos(e.face)
        item.x = e.x
        item.z = e.z
        const strafe = Math.abs(across) > Math.abs(forward)
        const state = e.dead
          ? 'fall'
          : e.flash || item.fire > 0
            ? 'fire'
            : e.crouch
              ? 'crouch'
              : e.walk > 0.2
                ? strafe
                  ? 'strafe'
                  : 'run'
                : 'idle'
        let clip = clips[state] || clips.idle
        if (clip && clip !== item.current) {
          item.current?.fadeOut(e.dead ? 0.09 : 0.16)
          clip
            .reset()
            .fadeIn(e.dead ? 0.09 : 0.16)
            .play()
          item.current = clip
          if (state === 'fire') item.fire = Math.min(0.22, clip.getClip().duration)
        }
        if (clip && (state === 'run' || state === 'strafe')) {
          clip.timeScale =
            clamp(Math.hypot(across, forward) / Math.max(dt, 0.001) / (strafe ? 0.95 : 2.42), 0.56, 1.52) *
            ((strafe ? across : forward) < 0 ? -1 : 1)
        }
        if (item.fire) item.fire = Math.max(0, item.fire - dt)
        body.position.set(e.x, -clamp((e.dead - 1.4) / 0.6) * 0.62, -e.z)
        body.rotation.set(e.dead ? 0 : e.hurt * 0.5, -e.face, 0, 'YXZ')
        player.update(dt)
      }
    },
    dispose() {
      for (let e of list.keys()) remove(e)
    },
  }
}
// Each craft uses the very same water sample, pitch and bank as the
// fallback hull. Reuse the patrol meshes as successive waves enter.
export function boats(scene, model) {
  const friendly = model.scene.getObjectByName('Lifeboat')
  const patrol = model.scene.getObjectByName('Interceptor')
  if (!friendly || !patrol) return null
  const pool = []
  let index = 1
  const place = (x, y, z, yaw, pitch, roll, rescue) => {
    const n = rescue ? 0 : index++
    let body = pool[n]
    if (!body) {
      pool[n] = body = (rescue ? friendly : patrol).clone(true)
      scene.add(body)
    }
    body.visible = true
    body.position.set(x, y, -z)
    body.rotation.set(pitch, -yaw, roll, 'YXZ')
  }
  return () => {
    for (const ship of pool) if (ship) ship.visible = false
    index = 1
    return place
  }
}
export function helicopter(scene, prefab) {
  const body = prefab.scene.clone(true)
  body.getObjectByName('Lifeboat')?.removeFromParent()
  body.getObjectByName('Interceptor')?.removeFromParent()
  const rotor = body.getObjectByName('MainRotor'),
    tail = body.getObjectByName('TailRotor')
  const base = rotor?.rotation.y || 0,
    side = tail?.rotation.x || 0
  scene.add(body)
  return (s) => {
    const t = s.time
    const ship = flight(s)
    body.position.set(ship.x, ship.y, -ship.z)
    body.rotation.set(ship.pitch, -ship.yaw, ship.bank, 'YXZ')
    if (rotor) rotor.rotation.y = base - t * 21
    if (tail) tail.rotation.x = side + t * 30
  }
}
export function survivor(scene, model) {
  const body = model.scene,
    mix = new T.AnimationMixer(body)
  if (model.animations.length) mix.clipAction(model.animations[0]).play()
  scene.add(body)
  return {
    update(s, dt) {
      body.visible = s.phase === 2
      if (!body.visible) return
      const pose = harness(s)
      body.position.set(pose.x, pose.y, -pose.z)
      body.rotation.set(-pose.lift * 0.06, -pose.yaw, pose.lift * sin(s.time * 4) * 0.037, 'YXZ')
      mix.update(dt)
    },
    dispose() {
      mix.stopAllAction()
      mix.uncacheRoot(body)
    },
  }
}
// The four original meshes share a chassis and hand rig, but have independent
// silhouettes, service markings, sight geometry and magazine animations.
const parts = {
  gun: ['Kestrel', 'Magazine', 0, 0.119],
  smg: ['Marlin', 'MarlinMagazine', 0.234, 0.119],
  shell: ['Breaker', 'BreakerMagazine', -0.057, 0.098],
  dmr: ['Osprey', 'OspreyMagazine', -0.136, 0.119],
}

function equipment(model, inspect) {
  // Share vertex and texture storage. Keep transforms and effects local to
  // the scene, including after returning from the armory or restarting.
  const unit = model.scene.clone(true)
  const meshes = {}
  for (const node of unit.children) {
    meshes[node.name] = node
    node.userData.home = node.position.clone()
    node.traverse((child) => {
      child.castShadow = child.receiveShadow = false
    })
  }
  const { LeftArm: left, RightArm: right, Bolt: bolt, Grip: grip, Stock: stock, Suppressor: muzzle } = meshes
  left.visible = right.visible = !inspect
  stock.visible = inspect
  let previous, magazine
  return {
    unit,
    left,
    bolt,
    select(kind, mod = 0, quiet = false) {
      const id = kind + mod + quiet
      if (previous === id) return magazine
      previous = id
      for (const [key, [name, mag]] of Object.entries(parts)) {
        meshes[name + 'Front'].visible = meshes[mag].visible = key === kind
      }
      const [, mag, offset, axis] = parts[kind]
      magazine = meshes[mag]
      magazine.scale.y = mod === 3 ? 1.28 : 1
      grip.visible = mod === 2
      muzzle.visible = mod === 1 || !!quiet
      muzzle.position.z = muzzle.userData.home.z + offset
      muzzle.position.y = -axis
      return magazine
    },
  }
}

export function armory(model) {
  const equipmentRack = equipment(model, true)
  const { unit } = equipmentRack
  const scene = new T.Scene(),
    mount = new T.Group()
  const key = new T.DirectionalLight(0xf4f7ff, 3.65),
    rim = new T.DirectionalLight(0xffad68, 5.8)
  const fill = new T.DirectionalLight(0x96d7ff, 2.45)
  key.position.set(1.7, 4.8, 3.8)
  rim.position.set(2, 3, -3.6)
  fill.position.set(-2.2, 1, -1.2)
  scene.add(new T.HemisphereLight(0xd9f4ff, 0x7a7e8a, 1.73), key, rim, fill, mount)
  mount.add(unit)
  return {
    scene,
    update(kind, yaw, pitch, mod) {
      equipmentRack.select(kind, mod)
      const axis = parts[kind][2]
      unit.position.set(0, kind === 'smg' ? 0.176 : 0.144, 0.055 - 0.5 * axis + (mod === 1 ? 0.081 : 0))
      mount.position.z = -2.4
      mount.rotation.set(0, -yaw, pitch, 'YXZ')
    },
  }
}

export function arms(scene, model) {
  const rig = equipment(model, false)
  const { unit, left, bolt } = rig
  const flash = new T.PointLight(0xffa254, 0, 1.66, 2)
  unit.add(flash)
  const flame = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffda9e, toneMapped: false }),
  )
  flash.add(flame)
  scene.add(unit)
  return {
    update(s, on) {
      unit.visible = on
      if (!on) return
      const { X, Y, Z, a, b, c, lift, load, r, kind } = weaponPose(s)
      const weapon = s.weapons[s.p.slot],
        quiet = weapon.quiet
      const magazine = rig.select(kind, weapon.mod, quiet)
      unit.position.set(X, Y + 0.112 * load, -Z - 0.089 * load)
      unit.rotation.set(b - 0.26 * load, -a - 0.03 * load, c - 0.02 * load, 'YXZ')
      const reach = clamp(load * 1.78)
      magazine.position.copy(magazine.userData.home)
      magazine.position.y -= lift * 0.292
      magazine.position.x -= lift * 0.059
      magazine.position.z -= lift * 0.064
      left.position.copy(left.userData.home)
      left.position.x += 0.025 * reach - lift * 0.059
      left.position.y -= 0.075 * reach + lift * 0.292
      left.position.z += 0.238 * reach - lift * 0.064
      bolt.position.copy(bolt.userData.home)
      bolt.position.z += clamp(r) * 0.049
      const [, , offset, axis] = parts[kind]
      flash.position.set(0, -axis, (quiet ? -0.868 : -0.72) + offset)
      flash.intensity = s.p.flash * (quiet ? 5 : 39)
      flame.visible = s.p.flash > 0.018 && !quiet
      flame.scale.set(0.035, 0.046, kind === 'shell' ? 0.178 : 0.138)
      flame.rotation.z = s.time * 181
    },
    dispose() {
      flame.geometry.dispose()
      flame.material.dispose()
      unit.removeFromParent()
    },
  }
}
