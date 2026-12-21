// The accelerated path can fall back to procedural models, so a visual
// browser smoke test alone could miss broken or renamed exported parts.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const expected = {
  guard: { clips: ['idle', 'run', 'strafe', 'fire', 'crouch', 'fall'] },
  ward: { clips: ['idle'] },
  rescue: { nodes: ['RescueSeven', 'MainRotor', 'TailRotor', 'Lifeboat', 'Interceptor'] },
  kestrel: {
    nodes: [
      'Receiver',
      'KestrelFront',
      'MarlinFront',
      'MarlinMagazine',
      'BreakerFront',
      'BreakerMagazine',
      'OspreyFront',
      'OspreyMagazine',
      'Bolt',
      'Magazine',
      'Stock',
      'Grip',
      'Suppressor',
      'LeftArm',
      'RightArm',
      'Muzzle',
    ],
  },
}
for (const [id, { clips, nodes }] of Object.entries(expected)) {
  const bytes = fs.readFileSync('assets/' + id + '.glb')
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  const end = 20 + bytes.readUInt32LE(12)
  const doc = JSON.parse(bytes.toString('utf8', 20, end))
  const size = bytes.readUInt32LE(end)
  assert.equal(bytes.readUInt32LE(end + 4), 0x004e4942)
  assert.equal(end + 8 + size, bytes.length)
  assert.equal(doc.buffers.length, 1)
  assert.ok(!doc.buffers[0].uri && doc.buffers[0].byteLength <= size)
  for (const view of doc.bufferViews) {
    assert.equal(view.buffer, 0)
    assert.ok((view.byteOffset || 0) + view.byteLength <= size)
  }
  for (const img of doc.images)
    assert.ok(!img.uri && doc.bufferViews[img.bufferView], id + ' must embed all textures')
  for (const name of nodes || [])
    assert.ok(
      doc.nodes.some((b) => b.name === name),
      'Missing ' + id + ' part ' + name,
    )
  let triangles = 0
  for (const prim of doc.meshes.flatMap((m) => m.primitives)) {
    assert.equal(prim.mode ?? 4, 4)
    const count = doc.accessors[prim.indices].count
    assert.ok(count > 0 && count % 3 === 0)
    triangles += count / 3
    const vertices = doc.accessors[prim.attributes.POSITION].count
    for (const k of ['NORMAL', 'TEXCOORD_0', ...(clips ? ['JOINTS_0', 'WEIGHTS_0'] : [])]) {
      assert.equal(doc.accessors[prim.attributes[k]]?.count, vertices, id + ' vertex attribute ' + k)
    }
  }
  if (clips) {
    const joints = new Set(doc.skins[0].joints)
    assert.equal(joints.size, 16)
    for (const name of clips) {
      const clip = doc.animations.find((a) => a.name.toLowerCase().split('|').pop() === name)
      assert.ok(
        clip?.channels.some((c) => c.target.path === 'rotation' && joints.has(c.target.node)),
        id + ' missing joint rotations for ' + name,
      )
      for (const c of clip.channels) {
        const sample = clip.samplers[c.sampler]
        const t = doc.accessors[sample.input]
        assert.ok(t.count >= 2 && t.max[0] > t.min[0], id + ' invalid motion ' + name)
        assert.ok(doc.accessors[sample.output].count >= t.count)
      }
    }
  }
  console.log(
    id,
    triangles,
    'triangles',
    clips ? clips.length + ' skeletal clips' : nodes.length + ' named parts',
  )
}
const lines = require('../src/dialogue.json')
const files = fs
  .readdirSync('assets/radio')
  .filter((k) => k.endsWith('.mp3'))
  .sort()
assert.deepEqual(
  files,
  Object.keys(lines)
    .map((k) => k + '.mp3')
    .sort(),
)
for (const [key, [who, text]] of Object.entries(lines)) {
  assert.ok(
    [0, 1, 2, 3].includes(who) && text.trim() && fs.statSync('assets/radio/' + key + '.mp3').size > 1024,
    key,
  )
}
console.log(files.length, 'radio clips matched to subtitles')
