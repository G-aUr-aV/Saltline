// Port the hosted build to a separately prepared Sites Vinext starter.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
assert.ok(process.argv[2], 'Pass a Saltline Sites staging directory')
const root = path.resolve(process.argv[2])
const dest = (file) => path.join(root, file)
const manifest = JSON.parse(fs.readFileSync(dest('.openai/hosting.json')))
assert.ok(manifest.project_id && fs.existsSync(dest('scripts/vite/sites-vite-plugin.ts')))
assert.ok(!manifest.d1 || manifest.d1 === 'DB')
const output = path.join(__dirname, '../dist/online')
const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8')
const files = html.match(/saltline-[a-f0-9]{16}\.(js|css)/g)
assert.equal(files?.length, 2)
for (const file of files) fs.copyFileSync(path.join(output, file), dest('public/' + file))
for (const file of fs.readdirSync(dest('public'))) {
  if (/^saltline-[a-f0-9]{16}\.(js|css)$/.test(file) && !files.includes(file))
    fs.unlinkSync(dest('public/' + file))
}
delete manifest.static
manifest.d1 = 'DB'
fs.writeFileSync(dest('.openai/hosting.json'), JSON.stringify(manifest, null, 2) + '\n')
fs.cpSync(path.join(__dirname, 'drizzle'), dest('drizzle'), { recursive: true })
fs.copyFileSync(path.join(__dirname, 'schema.ts'), dest('db/schema.ts'))
fs.copyFileSync(path.join(__dirname, 'leaderboard.mjs'), dest('worker/leaderboard.mjs'))
fs.writeFileSync(dest('worker/shell.html'), html)
const worker = dest('worker/index.ts')
const current = fs.readFileSync(worker, 'utf8')
const start = '    let binding = ctx.props?.CONNECTORS;'
if (!current.includes('./leaderboard.mjs')) {
  assert.ok(current.includes(start))
  fs.writeFileSync(worker, `import { leaderboard } from "./leaderboard.mjs";
import shell from "./shell.html?raw";
` + current.replace(start, `    const path = new URL(request.url).pathname;
    if (path === "/api/leaderboard") return leaderboard(request, env);
    if (path === "/") return new Response(shell, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }
    });
` + start))
}
fs.writeFileSync(dest('app/layout.tsx'), `export const metadata = { title: 'Saltline', description: 'A coastal rescue thriller' }
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
`)
fs.writeFileSync(dest('app/page.tsx'), `export default function Page() {
  return <a href="/">Launch Saltline</a>
}
`)
console.log('Prepared Saltline with D1 in', root)
