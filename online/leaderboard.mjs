// Saltline's only online feature. No campaign data or account IDs.
const names = ['Kite', 'Marlin', 'Pilot', 'Finch', 'Osprey', 'Sable', 'Tern', 'Coral',
  'Heron', 'Pike', 'Manta', 'Reef', 'Rook', 'Otter', 'Gull', 'Orca']

function callsign(owner) {
  return names[parseInt(owner[0], 16)] + '-' + owner.slice(1, 6).toUpperCase()
}

async function ownerKey(token) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}

function validRun(mode, difficulty, { score, detail }) {
  if (!Number.isSafeInteger(score) || score < 1 || !Number.isSafeInteger(detail)) return false
  if (mode === 'range') return score <= 150 && detail >= score && detail <= 1000
  if (mode === 'arena') return score <= 10 && detail >= 0 && detail <= 60
  if (detail < 1 || detail > 1000 || score % 25 || score < 100) return false
  // The deck starts with 1, 2 or 4 guards, increasing to a maximum of 11.
  const first = [2, 4, 4, 1][difficulty]
  const ramp = Math.min(detail, 11 - first)
  const guards = (waves) => {
    const n = Math.min(ramp, waves)
    return n * first + (n * (n - 1)) / 2 + (waves - n) * 11
  }
  return score >= guards(detail - 1) * 100 && score <= guards(detail) * 375
}

const partition = 'mode = ? AND difficulty = ?'
const upsert = `INSERT INTO scores (mode, difficulty, owner, score, tie, achieved)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT (mode, difficulty, owner) DO UPDATE SET
    score = excluded.score, tie = excluded.tie, achieved = excluded.achieved
  WHERE (excluded.score, excluded.tie) > (scores.score, scores.tie)`

async function serve(request, db) {
  const { method, headers } = request
  const url = new URL(request.url)
  const reply = (data, status = 200, extra) => Response.json(data, {
    status, headers: { 'Cache-Control': 'private, no-store', ...extra },
  })
  const mode = url.searchParams.get('mode')
  const level = url.searchParams.get('difficulty')
  if (!['hold', 'arena', 'range'].includes(mode) ||
      !(mode === 'range' ? level === '-1' : /^[0-3]$/.test(level)))
    return reply({ error: 'board' }, 400)
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method))
    return reply({ error: 'method' }, 405, { Allow: 'GET, POST, PATCH, DELETE' })
  const stored = /(?:^|;\s*)saltlinePlayer=([0-9a-f-]{36})(?:;|$)/.exec(headers.get('Cookie') || '')?.[1]
  const difficulty = Number(level)
  const token = stored || crypto.randomUUID()
  const queries = []
  const owner = await ownerKey(token)
  if (method !== 'GET') {
    if (headers.get('Origin') !== url.origin || headers.get('X-Saltline') !== '1')
      return reply({ error: 'origin' }, 403)
    if (!stored) return reply({ error: 'cookies' }, 401)
    if (method === 'DELETE') {
      queries.push(db.prepare('DELETE FROM scores WHERE ' + partition + ' AND owner = ?')
        .bind(mode, difficulty, owner))
    } else {
      if (headers.get('Content-Type') !== 'application/json' ||
          !/^\d{1,3}$/.test(headers.get('Content-Length')))
        return reply({ error: 'format' }, 400)
      const run = await request.json().catch(() => null)
      if (method === 'PATCH') {
        if (typeof run?.name !== 'string' || (run.name && !/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,13}$/.test(run.name)))
          return reply({ error: 'name' }, 422)
        if (run.name) {
          await db.prepare('INSERT INTO profiles (owner,name) VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name')
            .bind(owner, run.name).run()
        } else {
          await db.prepare('DELETE FROM profiles WHERE owner = ?').bind(owner).run()
        }
        return reply({ name: run.name || callsign(owner) })
      }
      if (!run || !validRun(mode, difficulty, run))
        return reply({ error: 'score' }, 422)
      queries.push(db.prepare(upsert).bind(mode, difficulty, owner, run.score,
        mode === 'hold' ? run.detail : -run.detail, Date.now()))
    }
  }
  // A batch is atomic. Equally good results share a rank, earliest shown first.
  queries.push(
    db.prepare('SELECT name FROM profiles WHERE owner = ?').bind(owner),
    db.prepare(`SELECT owner, score, tie, (SELECT name FROM profiles WHERE owner = scores.owner) AS alias FROM scores WHERE ${partition}
      ORDER BY score DESC, tie DESC, achieved, owner LIMIT 10`).bind(mode, difficulty),
    db.prepare(`SELECT owner, score, tie, (SELECT name FROM profiles WHERE owner = me.owner) AS alias, 1 + (
        SELECT count(*) FROM scores WHERE mode = me.mode AND difficulty = me.difficulty
        AND (score, tie) > (me.score, me.tie)
      ) AS rank FROM scores me WHERE ${partition} AND owner = ?`).bind(mode, difficulty, owner),
  )
  const result = await db.batch(queries)
  const [top, personal] = result.slice(-2).map((q) => q.results)
  const entry = (row, rank) => ({
    rank, name: row.alias || callsign(row.owner), mine: row.owner === owner,
    score: row.score, detail: Math.abs(row.tie),
  })
  let rank = 0
  const rows = top.map((row, i) => {
    if (!i || row.score !== top[i - 1].score || row.tie !== top[i - 1].tie) rank = i + 1
    return entry(row, rank)
  })
  if (personal.length && !rows.some((r) => r.mine)) rows.push(entry(personal[0], personal[0].rank))
  return reply({
    name: result.at(-3).results[0]?.name || callsign(owner), rows, changed: method !== 'GET' && result[0].meta.changes > 0,
  }, 200, stored ? {} : {
    'Set-Cookie': 'saltlinePlayer=' + token +
      '; Path=/api/leaderboard; HttpOnly; SameSite=Strict; Max-Age=31536000' +
      (url.protocol === 'https:' ? '; Secure' : ''),
  })
}

export async function leaderboard(request, env) {
  try {
    return await serve(request, env.DB)
  } catch {
    return Response.json({ error: 'unavailable' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' },
    })
  }
}
