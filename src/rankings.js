import { tiers, order } from './balance'

const boards = {
  range: ['Firing range', 'Targets', 'Shots', '45 seconds. Fewer shots break ties.'],
  hold: ['Holdout', 'Points', 'Wave', 'Highest score wins. Later waves break ties.'],
  arena: ['Crossfire', 'Elims', 'Deaths', 'Most eliminations win. Fewer deaths break ties.'],
}

function result(parent, session) {
  if (parent === 'rangeScore') return { mode: 'range', score: session.range.hits, detail: session.stats.shots }
  if (parent === 'dead' && session.arcade)
    return { mode: 'hold', score: session.stats.score, detail: session.wave }
  if (parent === 'board') {
    const { kills, deaths } = session.match.slots[0]
    return { mode: 'arena', score: kills, detail: deaths }
  }
}

const button = (action, text, selected) =>
  '<button data-do="' + action + '"' +
  (selected == null ? '' : ' aria-pressed="' + selected + '"') + '>' + text + '</button>'

export function openBoard(panel, parent, session, options) {
  const run = result(parent, session)
  let mode = run?.mode || 'range'
  const levels = { range: -1, hold: options.holdDifficulty, arena: options.botDifficulty }
  let data, request, saving = false
  const get = (selector) => panel.querySelector(selector)
  const currentRun = () => run?.mode === mode && (mode === 'range' || levels[mode] === session.opt.difficulty)
  const eligible = () => currentRun() && run.score > 0 && (mode === 'range' || !session.changedTier)
  const mine = () => data?.rows.find((row) => row.mine)
  function canPost() {
    if (!data || !eligible()) return false
    const best = mine()
    if (!best || run.score !== best.score) return !best || run.score > best.score
    return mode === 'hold' ? run.detail > best.detail : run.detail < best.detail
  }
  function render(focus) {
    const [, score, detail, rules] = boards[mode]
    panel.innerHTML =
      '<div class="kicker">Global &nbsp; / &nbsp; Top 10</div><h2>Leaderboard</h2>' +
      '<div class="rankTabs" role="group" aria-label="Mode">' +
      Object.keys(boards).map((id) => button('rank-' + id, boards[id][0], mode === id)).join('') +
      '</div>' +
      (mode === 'range' ? '' : '<div class="rankTiers" role="group" aria-label="Difficulty">' +
        order.map((id) => button('tier-' + id, tiers[id].name, levels[mode] === id)).join('') + '</div>') +
      '<div class="rankConfig">' + button('configure', 'Callsign · Auto-save ' + (rankChoice()?.enabled ? 'on' : 'off')) + '</div>' +
      '<div class="rankRules">' + rules + '</div>' +
      '<div class="rankStatus" role="status" aria-live="polite"></div>' +
      '<table aria-label="' + boards[mode][0] + ' rankings"><thead><tr>' +
      '<th>Rank</th><th>Callsign</th><th>' + score + '</th><th>' + detail +
      '</th></tr></thead><tbody></tbody></table><div class="rankTools"></div>'
    if (focus) get('[data-do="' + focus + '"]')?.focus({ preventScroll: true })
    load()
  }
  function show(message = '') {
    const body = get('tbody')
    body.replaceChildren()
    for (const row of data.rows) {
      const tr = body.insertRow()
      if (row.mine) tr.className = 'self'
      for (const value of ['#' + row.rank, row.name + (row.mine ? ' · You' : ''), row.score, row.detail])
        tr.insertCell().textContent = value
    }
    if (!data.rows.length) {
      const cell = body.insertRow().insertCell()
      cell.colSpan = 4
      cell.textContent = 'No scores yet. Take the first spot.'
    }
    const status = get('.rankStatus')
    const tools = get('.rankTools')
    const best = mine()
    let note = ''
    if (currentRun()) {
      const unit = boards[mode][1].toLowerCase()
      note = 'This run · ' + run.score + ' ' + (run.score === 1 ? unit.slice(0, -1) : unit) + '. '
      if (!eligible()) note += run.score ? 'Keep one difficulty for a ranked run.' : 'Score at least once to post.'
      else if (canPost()) note += 'Post publicly as ' + data.name + '?'
      else if (!message) note += 'Your best is already on the board.'
    } else if (!best) note = rankChoice()?.enabled ? 'Personal bests save automatically as ' + data.name + '.' : 'Enable auto-save to share personal bests.'
    status.textContent = message || note || 'Your best · #' + best.rank + ' as ' + data.name
    if (canPost()) {
      if (message) status.textContent += ' ' + note
      status.append(makeButton('post', 'Post score'))
    }
    tools.innerHTML = button('refresh', 'Refresh') + (best ? button('remove', 'Remove my score') : '')
  }
  function makeButton(action, label) {
    const el = document.createElement('button')
    el.dataset.do = action
    el.textContent = label
    return el
  }
  async function load(method = 'GET') {
    if (saving) return
    request?.abort()
    const controller = new AbortController()
    request = controller
    const timeout = setTimeout(() => controller.abort(), 8000)
    saving = method !== 'GET'
    const status = get('.rankStatus')
    status.textContent = saving ? 'Updating score…' : 'Loading scores…'
    get('.rankTools').replaceChildren()
    for (const b of panel.querySelectorAll('[aria-pressed]')) b.disabled = saving
    data = null
    try {
      if (session?.posting) await session.posting
      if (!panel.isConnected || request !== controller) return
      const response = await fetch('/api/leaderboard?mode=' + mode + '&difficulty=' + levels[mode], {
        method,
        signal: controller.signal,
        cache: 'no-store',
        headers: saving ? { 'X-Saltline': '1', 'Content-Type': 'application/json' } : {},
        body: method === 'POST' ? JSON.stringify({ score: run.score, detail: run.detail }) : undefined,
      })
      const content = await response.json()
      if (!response.ok || !Array.isArray(content.rows)) throw new Error(content.error)
      if (!panel.isConnected || request !== controller) return
      data = content
      const message = method === 'DELETE' ? 'Score removed.' :
        method === 'POST' && mine() ? (content.changed ? 'Score posted' : 'Best kept') + ' · Rank #' + mine().rank : ''
      show(message)
    } catch (error) {
      if (!panel.isConnected || request !== controller) return
      get('tbody').replaceChildren()
      status.textContent = error.message === 'cookies' ? 'Allow site cookies to manage your score.' :
        error.message === 'score' ? 'This run could not be ranked.' :
        saving ? 'Update unconfirmed. Refresh to check your score.' : 'Leaderboard unavailable. You can still play.'
      status.append(makeButton('refresh', 'Retry'))
    } finally {
      clearTimeout(timeout)
      if (request === controller) {
        saving = false
        for (const b of panel.querySelectorAll('[aria-pressed]')) b.disabled = false
      }
    }
  }
  render()
  return (action) => {
    if (saving || !action) return
    if (action === 'configure') return configureRank(() => render('configure'))
    if (action.startsWith('rank-')) {
      mode = action.slice(5)
      render(action)
    } else if (action.startsWith('tier-')) {
      levels[mode] = +action.slice(5)
      render(action)
    } else if (action === 'post' && canPost()) load('POST')
    else if (action === 'refresh') load()
    else if (action === 'remove' && mine()) {
      get('.rankTools').innerHTML = 'Remove this score?' + button('confirmRemove', 'Remove') + button('cancelRemove', 'Cancel')
      get('[data-do="cancelRemove"]').focus()
    } else if (action === 'confirmRemove' && mine()) load('DELETE')
    else if (action === 'cancelRemove') show()
  }
}

// Separate from campaign saves. Only a deliberate choice enables public posting.
const settingKey = 'saltline.ranked.v1'
let preference
export function rankChoice() {
  if (!preference) {
    try { preference = JSON.parse(localStorage.getItem(settingKey)) } catch {}
  }
  return preference
}

async function send(path, method = 'GET', payload) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch('/api/leaderboard?' + path, {
      method, signal: controller.signal, cache: 'no-store',
      headers: payload ? { 'Content-Type': 'application/json', 'X-Saltline': '1' } : {},
      body: payload ? JSON.stringify(payload) : undefined,
    })
    const data = await response.json()
    if (!response.ok || !data.name) throw Error(data.error || 'offline')
    return data
  } finally {
    clearTimeout(timer)
  }
}

const rangePath = 'mode=range&difficulty=-1'
export function configureRank(done) {
  if (document.querySelector('.rankSetup')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'rankSetup'
  dialog.setAttribute('aria-labelledby', 'rankTitle')
  dialog.innerHTML = `<form>
    <div class="kicker">Rescue Seven &nbsp; / &nbsp; Leaderboard</div>
    <h2 id="rankTitle">Your callsign</h2>
    <label for="rankName">Public username</label>
    <input id="rankName" autocapitalize="off" autocomplete="off" spellcheck="false"
      maxlength="14" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{2,13}" placeholder="Use a generated name">
    <small>Start with a letter or number. Use 3–14 characters, including _ or -. Leave blank for a generated name.</small>
    <p>Auto-save publishes your best scores. Renaming updates all boards. Turning it off keeps existing scores.</p>
    <small role="alert"></small>
    <button type="submit" class="cta" data-choice="auto">Enable auto-save</button>
    <button type="button" class="row" data-choice="private">Play privately</button>
    <button type="button" class="sub" data-choice="cancel">Cancel</button>
  </form>`
  const input = dialog.querySelector('input')
  input.value = rankChoice()?.alias || ''
  const error = dialog.querySelector('[role=alert]')
  const auto = dialog.querySelector('.cta')
  const finish = (enabled, alias) => {
    preference = { enabled, alias }
    try { localStorage.setItem(settingKey, JSON.stringify(preference)) } catch {}
    dialog.close()
    dialog.remove()
    done()
  }
  dialog.onclose = () => dialog.remove()
  if (rankChoice()?.enabled) {
    auto.textContent = 'Save callsign'
    dialog.querySelector('.row').textContent = 'Turn off auto-save'
  }
  dialog.querySelector('.sub').onclick = () => dialog.close()
  dialog.querySelector('.row').onclick = () => finish(false, rankChoice()?.alias || '')
  dialog.querySelector('form').onsubmit = async (e) => {
    e.preventDefault()
    if (auto.disabled) return
    const alias = input.value
    auto.disabled = input.disabled = true
    dialog.querySelector('.row').disabled = true
    auto.textContent = 'Connecting…'
    error.textContent = ''
    try {
      await send(rangePath)
      if (!dialog.open) return
      await send(rangePath, 'PATCH', { name: alias })
      if (dialog.open) finish(true, alias)
    } catch (err) {
      auto.disabled = input.disabled = dialog.querySelector('.row').disabled = false
      auto.textContent = 'Try again'
      error.textContent = err.message === 'cookies' ? 'Allow site cookies to join the leaderboard.' :
        'Could not save callsign. Try again or play privately.'
    }
  }
  document.getElementById('app').append(dialog)
  dialog.showModal()
}

export function autoRank(parent, session, root) {
  if (!session || !rankChoice()?.enabled) return
  const run = result(parent, session)
  if (!run || !run.score || (run.mode !== 'range' && session.changedTier)) return
  const tier = run.mode === 'range' ? -1 : session.opt.difficulty
  const path = 'mode=' + run.mode + '&difficulty=' + tier
  const link = root.querySelector('.rankLink')
  const label = (text) => { if (link) link.textContent = text }
  label('Saving…')
  session.posting = send(path, 'POST', { score: run.score, detail: run.detail })
    .then((data) => {
      const row = data.rows.find(r => r.mine)
      label((data.changed ? 'Saved' : 'Best') + ' · Rank #' + row.rank)
    })
    .catch(() => label('Not confirmed · Retry'))
}
