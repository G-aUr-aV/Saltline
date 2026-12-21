// HTTP integration checks against an expendable local D1 database only.
const assert = require('node:assert/strict')
const base = new URL(process.env.TARGET || 'http://127.0.0.1:8647/')
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname))
const clients = []
async function call(client, method = 'GET', board = 'arena&difficulty=2', payload, code = 200, origin = base.origin) {
  const response = await fetch(base.origin + '/api/leaderboard?mode=' + board, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Saltline': '1', Cookie: client.cookie || '' },
    body: payload && JSON.stringify(payload),
  })
  assert.equal(response.status, code, method + ' ' + board + ' returned ' + response.status)
  assert.ok(response.headers.get('cache-control').includes('no-store'))
  const token = response.headers.get('set-cookie')
  if (token) {
    assert.match(token, /HttpOnly/i)
    assert.match(token, /SameSite=Strict/i)
    client.cookie = token.split(';')[0]
  }
  const data = await response.json()
  assert.doesNotMatch(JSON.stringify(data), /"owner"|"token"|"cookie"/)
  return data
}
const mine = (data) => data.rows.find((row) => row.mine)
const arena = 'arena&difficulty=2', hold = 'hold&difficulty=3', range = 'range&difficulty=-1'
async function test() {
  const a = {}, b = {}
  clients.push(a, b)
  await call(a, 'POST', arena, { score: 10, detail: 0 }, 401)
  await call(a)
  await call(b)
  await call(a, 'GET', 'arena&difficulty=9', null, 400)
  await call(a, 'POST', arena, { score: 10, detail: 0 }, 403, 'https://example.invalid')
  for (const [board, score, detail] of [[arena, 11, 0], [arena, 3.5, 1], [arena, '10', 1], [range, 6, 5],
    [range, 0, 0], [hold, 5000, 1], [hold, 100, 9], [hold, 174, 2]]) {
    await call(a, 'POST', board, { score, detail }, 422)
  }
  for (const name of ['a', 'a b', '<svg>', 'x'.repeat(15), 7])
    await call(a, 'PATCH', arena, { name }, 422)
  await call(a, 'PATCH', arena, { name: 'Echo_7' })
  assert.equal((await call(a)).name, 'Echo_7')
  await call(a, 'PATCH', arena, { name: '' })
  const post = (who, score, detail, board = arena) => call(who, 'POST', board, { score, detail })
  assert.equal((await post(a, 5, 3)).changed, true)
  assert.equal((await post(a, 5, 4)).changed, false)
  assert.equal((await post(a, 5, 2)).changed, true)
  assert.equal((await post(a, 4, 0)).changed, false)
  assert.equal(mine(await post(b, 5, 2)).rank, 1)
  assert.equal((await call(a, 'GET', 'arena&difficulty=0')).rows.length, 0)
  assert.equal(mine(await post(a, 200, 2, hold)).detail, 2)
  assert.equal((await post(a, 200, 2, hold)).changed, false)
  assert.equal((await post(a, 300, 3, hold)).changed, true)
  assert.equal((await post(a, 300, 2, hold)).changed, false)
  assert.equal((await call(b, 'DELETE', hold)).changed, false)
  assert.equal(mine(await call(a, 'GET', hold)).score, 300)
  for (let i = 0; i < 11; i++) {
    const c = {}
    clients.push(c)
    await call(c)
    await post(c, 6, i)
  }
  const list = await call(a)
  assert.equal(list.rows.length, 11)
  assert.equal(mine(list).rank, 12)
  await Promise.all([post(a, 8, 1), post(a, 9, 4), post(a, 9, 2), post(a, 7, 0)])
  const top = mine(await call(a))
  assert.deepEqual([top.rank, top.score, top.detail], [1, 9, 2])
  console.log('Passed validation, cookie isolation, tier separation, ties, best-only writes, personal rank beyond top ten and concurrent posts.')
}
test().finally(async () => {
  for (const client of clients) if (client.cookie) await call(client, 'DELETE', arena)
  if (clients[0]?.cookie) await call(clients[0], 'DELETE', hold)
}).catch((e) => { console.error(e); process.exitCode = 1 })
