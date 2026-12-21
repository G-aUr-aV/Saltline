const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { buildSync } = require('esbuild')
const ext = {
  glb: 'model/gltf-binary+gzip',
  webp: 'image/webp',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  wasm: 'application/wasm',
}
const assets = {}
for (const file of fs.readdirSync('assets', { recursive: true }).sort()) {
  const type = ext[file.split('.').pop()]
  if (type)
    assets[file.replaceAll('\\', '/')] =
      'data:' +
      type +
      ';base64,' +
      (file.endsWith('.glb')
        ? require('node:zlib').gzipSync(fs.readFileSync(path.join('assets', file)), { level: 9 })
        : fs.readFileSync(path.join('assets', file))
      ).toString('base64')
}
for (const key of Object.keys(require('../src/dialogue.json'))) {
  assert.ok(assets['radio/' + key + '.mp3'], 'Missing radio clip for ' + key)
}
for (const name of [
  'alloy',
  'cast',
  'hatch',
  'horizon',
  'hearing',
  'latitudes',
  'keyart',
  'materials',
  'outro',
  'rigging',
  'sea',
  'squall',
]) {
  assert.ok(assets[name + '.webp'], 'Missing image ' + name)
}
for (const name of ['guard', 'kestrel', 'rescue', 'ward'])
  assert.ok(assets[name + '.glb'], 'Missing model ' + name)
assert.ok(WebAssembly.validate(fs.readFileSync('assets/core.wasm')), 'Invalid core.wasm')
const online = process.argv.includes('--online')
const code = buildSync({
  define: { 'globalThis.SALTLINE_ONLINE': String(online) },
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: 'es2021',
  write: false,
  minify: true,
}).outputFiles[0].text
const cssSource = fs.readFileSync('src/style.css', 'utf8') + (online ? fs.readFileSync('src/rankings.css', 'utf8') : '')
const style = cssSource.replace(/asset\((.+?)\)/g, (_, name) => {
  assert.ok(assets[name], 'Missing style asset ' + name)
  return 'url(' + assets[name] + ')'
})
for (const key in assets)
  if (key.endsWith('.woff2') || key === 'keyart.webp' || key === 'cast.webp') delete assets[key]
let licenses = fs
  .readdirSync('licenses')
  .sort()
  .map((f) => fs.readFileSync('licenses/' + f, 'utf8'))
  .join('\n')
const script = 'window.saltAssets=' + JSON.stringify(assets) + ';\n' + code
const html = fs
  .readFileSync('src/index.html', 'utf8')
  .replace('/*styles*/', () => style)
  .replace('/*code*/', () => script)
  .replace('</html>', () => '<!--\n' + licenses + '\n--></html>')
assert.ok(
  !/window\.readGame|window\.scene\s*=|<script[^>]*\bsrc=|url\(undefined\)/i.test(html),
  'Unexpected test hook or external script',
)
assert.ok(html.includes('window.saltAssets=') && html.includes('data:font/woff2;base64,'), 'Build incomplete')
if (online) {
  // Keep embedded media outside the Worker. Give each release its own static URLs.
  const hash = require('node:crypto').createHash('sha256').update(script).update(style).digest('hex').slice(0, 16)
  const name = 'saltline-' + hash + '.js'
  const css = 'saltline-' + hash + '.css'
  const hosted = html
    .replace('<script>' + script + '</script>', '<script src="/' + name + '"></script>')
    .replace('<style>' + style + '</style>', '<link rel="stylesheet" href="/' + css + '">')
  assert.ok(!hosted.includes('window.saltAssets='))
  fs.mkdirSync('dist/online', { recursive: true })
  fs.writeFileSync('dist/online/' + name, script)
  fs.writeFileSync('dist/online/' + css, style)
  fs.writeFileSync('dist/online/index.html', hosted)
  console.log('dist/online/index.html', Buffer.byteLength(hosted), 'bytes +', name)
  process.exit(0)
}
assert.ok(!html.includes('/api/leaderboard'), 'Online code leaked into the standalone build')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/index.html', html)
console.log('dist/index.html', Buffer.byteLength(html), 'bytes')
