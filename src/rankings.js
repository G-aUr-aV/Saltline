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
    } else if (!best) note = 'Finish a round and choose Post score from its leaderboard.'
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
