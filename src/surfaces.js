import * as T from 'three/webgpu'
import { albedo, exposure, seed, clamp } from './geometry'

// Convert the game's +Z-forward triangles into right-handed material batches.
// Static buffers live for a chapter. Moving geometry reuses its allocation.
const toLinear = Array.from({ length: 256 }, (_, i) =>
  i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
)
function batch(layer, key, count) {
  const g = new T.BufferGeometry()
  const size = layer.fixed ? count : Math.max(36, 2 ** Math.ceil(Math.log2(count)))
  const attr = (name, n = 3) => {
    const a = new T.BufferAttribute(new Float32Array(size * n * 3), n)
    if (!layer.fixed) a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a.array
  }
  const data = {
    size,
    geometry: g,
    pos: attr('position'),
    norm: attr('normal'),
    color: attr('color'),
    uv: attr('uv', 2),
    light: key === 6 ? attr('uv1', 2) : null,
  }
  const mesh = new T.Mesh(g, layer.material(key))
  data.mesh = mesh
  mesh.frustumCulled = false
  mesh.castShadow = !layer.hand && ![6, 14, 20, 21, 26].includes(key)
  mesh.receiveShadow = !layer.hand && key !== 20
  mesh.name = 'Surface ' + key
  layer.scene.add(mesh)
  return data
}
function keyFor(a, i) {
  const t = a[i * 19 + 18]
  return t === 15 && exposure[i] <= 0 ? 26 : t
}
export class Batches {
  constructor(scene, material, fixed = false, hand = false) {
    Object.assign(this, { scene, material, fixed, hand })
    this.packets = []
    this.count = new Int32Array(28)
  }
  dispose() {
    for (const b of this.packets)
      if (b) {
        this.scene.remove(b.mesh)
        b.geometry.dispose()
      }
    this.packets = []
  }
  fill(a, start, stop) {
    const counts = this.count,
      slots = this.packets
    counts.fill(0)
    for (let i = start; i < stop; i++) counts[keyFor(a, i)]++
    for (let j = 0; j < counts.length; j++) {
      const n = counts[j]
      let b = slots[j]
      if (n && (!b || n > b.size)) {
        if (b) {
          this.scene.remove(b.mesh)
          b.geometry.dispose()
        }
        b = slots[j] = batch(this, j, n)
      }
      if (!b) continue
      b.mesh.visible = n > 0
      if (!n) continue
      b.n = 0
      b.geometry.setDrawRange(0, n * 3)
      if (!this.fixed)
        for (let attr of Object.values(b.geometry.attributes)) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, n * 3 * attr.itemSize)
          attr.needsUpdate = true
        }
    }
    for (let i = start; i < stop; i++) {
      const j = i * 19,
        key = keyFor(a, i)
      const b = slots[key],
        col = albedo[i],
        s = exposure[i]
      const gain = s === 0 ? (key === 26 ? 1.56 : 1) : Math.min(7, Math.pow(Math.abs(s), 1.58))
      const red = toLinear[(col >> 16) & 255] * gain,
        green = toLinear[(col >> 8) & 255] * gain,
        blue = toLinear[col & 255] * gain
      const px = a[j],
        py = a[j + 1],
        pz = a[j + 2]
      const x1 = a[j + 10] - px,
        y1 = a[j + 11] - py,
        z1 = pz - a[j + 12],
        x2 = a[j + 5] - px,
        y2 = a[j + 6] - py,
        z2 = pz - a[j + 7]
      const nx = y1 * z2 - z1 * y2,
        ny = z1 * x2 - x1 * z2,
        nz = x1 * y2 - y1 * x2
      const rec = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      for (let v = 0; v < 3; v++) {
        const k = j + (v === 0 ? 0 : v === 1 ? 10 : 5)
        const dest = b.n++,
          idx = dest * 3,
          uv = dest * 2
        b.pos[idx] = a[k]
        b.pos[idx + 1] = a[k + 1]
        b.pos[idx + 2] = -a[k + 2]
        b.norm[idx] = nx * rec
        b.norm[idx + 1] = ny * rec
        b.norm[idx + 2] = nz * rec
        b.color[idx] = red
        b.color[idx + 1] = green
        b.color[idx + 2] = blue
        b.uv[uv] = a[k + 3]
        b.uv[uv + 1] = a[k + 4]
        if (b.light) {
          b.light[uv] = a[k] / 64 + 0.5
          b.light[uv + 1] = a[k + 2] / 64
        }
      }
    }
  }
}

function texture(data, w = 512, h = 512, srgb = true) {
  const t = new T.DataTexture(data, w, h)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.needsUpdate = true
  return t
}
function weathering(src, water) {
  // Derive micro-normals from the metal and wave plates. Metallic patches
  // reflect the horizon more strongly than the oxide in the joints.
  const n = new Uint8Array(src.length),
    r = new Uint8Array(src.length)
  const rnd = seed(9281)
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4
      const u = src[(((x + 511) % 512) + y * 512) * 4] - src[(((x + 1) % 512) + y * 512) * 4]
      const v = src[(((y + 511) % 512) * 512 + x) * 4] - src[(((y + 1) % 512) * 512 + x) * 4]
      const power = water ? 1.29 : 0.9
      n[i] = clamp(128 + power * u, 50, 205)
      n[i + 1] = clamp(128 + power * v, 50, 205)
      n[i + 2] = n[i + 3] = 255
      r[i + 1] = clamp(149 - src[i] * 0.93 + 8 * rnd(), 47, 152)
      r[i + 3] = 255
    }
  return { normalMap: texture(n, 512, 512, false), roughnessMap: texture(r, 512, 512, false) }
}
export function library(read, light, quality) {
  const materials = new Map(),
    maps = new Set()
  const get = (key) => {
    if (materials.has(key)) return materials.get(key)
    const water = key === 20,
      deck = key === 6,
      emissive = key === 26
    const flat = emissive || key === 21 || key === 14 || key === 13 || key === 9
    const pixel = key < 26 ? read(key) : null
    const d = { vertexColors: true, side: T.FrontSide }
    if (key !== 15 && !emissive) {
      d.map = texture(pixel)
      d.map.anisotropy = quality === 1 ? 2 : 8
    }
    if (!flat) {
      // Distant water meets the photographed sea. Dense deck fog would
      // otherwise paint a pale, opaque band across that dark horizon.
      if (water) d.fog = false
      d.metalness = water ? 0.48 : deck ? 0.38 : [16, 17, 19, 12].includes(key) ? 0.32 : 0.13
      d.roughness = water ? 0.5 : deck ? 0.96 : key === 16 ? 0.46 : 0.71
      if (deck || water) {
        Object.assign(d, weathering(pixel, water))
        d.normalScale = new T.Vector2(water ? 0.73 : 0.43, water ? 0.73 : 0.43)
      }
      if (deck) {
        d.lightMap = texture(light)
        d.lightMap.channel = 1
        d.lightMapIntensity = 1.2
      }
    } else if (key === 14 || key === 21) {
      d.transparent = true
      d.depthWrite = false
      d.alphaMap = d.map
      d.alphaMap.colorSpace = T.NoColorSpace
      delete d.map
      if (key === 14) {
        d.color = 0x06101a
        d.opacity = 0.61
        const pixels = (d.alphaMap.image.data = new Uint8Array(pixel))
        for (let i = 1; i < pixels.length; i += 4) pixels[i] = 255 - pixels[i]
      } else d.opacity = 0.65
    } else if (emissive) d.toneMapped = false
    const mat = flat ? new T.MeshBasicMaterial(d) : new T.MeshStandardMaterial(d)
    for (const param of Object.values(d)) if (param?.isTexture) maps.add(param)
    materials.set(key, mat)
    return mat
  }
  return {
    get,
    dispose() {
      for (let m of materials.values()) m.dispose()
      for (let t of maps) t.dispose()
    },
  }
}

export function horizon(pixels) {
  // Wrap the original ship panorama at its photographed field of view.
  const vertices = [],
    uv = [],
    indices = []
  for (let j = 0; j <= 40; j++)
    for (let i = 0; i <= 96; i++) {
      const pitch = (j / 40 - 0.5) * Math.PI,
        a = (i / 96 - 0.5) * 2 * Math.PI
      const cp = Math.cos(pitch)
      vertices.push(203 * Math.sin(a) * cp, 203 * Math.sin(pitch), -203 * Math.cos(a) * cp)
      let sy = Math.sin(pitch)
      if (sy > 0.52) sy = 0.52 + (sy - 0.52) / (1 + 7.4 * (sy - 0.52))
      uv.push(0.5 + (a * 977.848) / 2048, clamp((575 - sy * 875) / 768, 0.002, 0.999))
      if (j < 40 && i < 96) {
        const k = j * 97 + i
        indices.push(k, k + 1, k + 97, k + 97, k + 1, k + 98)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const image = texture(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength), 2048, 768)
  image.wrapT = T.ClampToEdgeWrapping
  const sky = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      map: image,
      fog: false,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  sky.renderOrder = -50
  sky.frustumCulled = false
  const env = new Uint8Array(512 * 256 * 4)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const u = (1024 + Math.floor((x / 512 - 0.25) * 6144) + 4096) % 2048
      const v = clamp(Math.floor(575 - Math.sin((y / 256 - 0.5) * Math.PI) * 875), 1, 767)
      let k = (v * 2048 + u) * 4,
        m = (y * 512 + x) * 4
      for (let c = 0; c < 3; c++) env[m + c] = y < 125 ? [30, 43, 57][c] : pixels[k + c]
      env[m + 3] = 255
    }
  const environment = texture(env, 512, 256)
  environment.mapping = T.EquirectangularReflectionMapping
  return {
    sky,
    environment,
    dispose() {
      image.dispose()
      g.dispose()
      sky.material.dispose()
      environment.dispose()
    },
  }
}
