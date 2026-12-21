import { beginShot, shotLength } from './cinema'
import { selectGraphics } from './graphics'
import { poll } from './controller'
import * as game from './game'
import * as ui from './ui'
import * as audio from './audio'
import { assets, init, setup, render, resize, inspect, needsStage } from './engine'
import { sequence, ARENA, RANGE } from './operation'
import { career, settle } from './career'
import { primaries, attachments } from './loadout'
import { clamp } from './geometry'
import { ROOKIE, isDifficulty } from './balance'
import { teaching } from './training'
import { openBoard, configureRank, autoRank, rankChoice } from './rankings'

const $ = (id) => document.getElementById(id)
const app = $('app'),
  root = $('ui'),
  live = $('live'),
  world = $('world'),
  touchEl = $('touch')
// Local files can share storage. Classic rewrites its own record on every launch.
// Import a previous save once and keep both editions independent thereafter.
const storageKey = 'saltline.2'
const preference = () => ({
  sensitivity: 73,
  fov: 86,
  quality: 0,
  renderer: 0,
  volume: 76,
  music: 52,
  voice: 88,
  subs: true,
  mute: false,
  assist: true,
  guidance: true,
  motion: +!matchMedia('(prefers-reduced-motion: reduce)').matches,
  invert: false,
  stats: false,
  difficulty: ROOKIE,
  holdDifficulty: ROOKIE,
  botDifficulty: ROOKIE,
  mod: 0,
  primary: 0,
})
let data = {
    career: career(),
    trained: false,
    opt: preference(),
    save: null,
    logs: [],
    endings: [],
    best: 0,
    archive: ['mayday'],
  },
  canSave = true
const validList = (a, valid = [0, 1, 2]) =>
  Array.isArray(a) && new Set(a).size === a.length && a.every((x) => valid.includes(x))
try {
  let old = JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem('saltline.1'))
  if (old) {
    data.career = career(old.career)
    data.trained = old.trained === true
    let settings = old.opt || {}
    for (let [k, v] of Object.entries(data.opt)) {
      if (typeof settings[k] === typeof v) data.opt[k] = settings[k]
    }
    let p = old.save
    if (
      p &&
      sequence.includes(p.level) &&
      Number.isInteger(p.phase) &&
      p.phase >= 0 &&
      p.phase < game.objectives[p.level].length &&
      validList(p.logs) &&
      Object.keys(game.blank()).every((k) => Number.isFinite(p.stats?.[k]))
    )
      data.save = p.replay ? { ...p, replay: false } : p
    if (validList(old.logs)) data.logs = old.logs
    if (validList(old.endings, [0, 1, 2, 3])) data.endings = old.endings
    if (Array.isArray(old.archive)) {
      const known = ui.recordings.flatMap((t) => t.slice(2))
      data.archive = [...new Set(['mayday', ...old.archive.filter((k) => known.includes(k))])]
    }
    if (Number.isFinite(old.best)) data.best = old.best
  }
} catch {}
const o = data.opt
if (!isDifficulty(o.botDifficulty)) o.botDifficulty = ROOKIE
if (!attachments[o.mod] || attachments[o.mod].xp > data.career.xp) o.mod = 0
o.renderer = clamp(Math.round(o.renderer), 0, 3)
o.quality = clamp(Math.round(o.quality), 0, 2)
o.fov = clamp(o.fov, 70, 105)
o.sensitivity = clamp(o.sensitivity, 10, 180)
for (const key of ['volume', 'music', 'voice']) o[key] = clamp(o[key], 0, 100)
o.motion = +!!o.motion
if (!isDifficulty(o.difficulty)) o.difficulty = ROOKIE
if (!isDifficulty(o.holdDifficulty)) o.holdDifficulty = ROOKIE
o.primary = clamp(Math.round(o.primary), 0, primaries.length - 1)
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    canSave = false
  }
}
save()
let mode = 'home',
  tab = 0,
  tape = null,
  from = 'home',
  prev = 'home',
  lastAction = '',
  recordParent = 'home',
  ending = 0,
  level = 0,
  plan = null,
  s = null,
  ready = false
let controller = false,
  touch = matchMedia('(pointer: coarse)').matches,
  fallback = false,
  locked = false,
  drag = null,
  lastTime = 0,
  pending = false
let picked = data.save?.level ?? 0,
  replaySave = null,
  mod = 0,
  freeRange = false
const record = () => (s?.replay ? replaySave : data.save)
let selected = 0,
  angle = 1.23,
  tilt = 0.2,
  spin = null,
  lastDraw = 0,
  drawDriver = ''
function selectKit(index) {
  selected = index
  root.querySelector('.spec').innerHTML = ui.specification(selected, mod)
  root
    .querySelectorAll('.rack .segments button')
    .forEach((el, j) => el.setAttribute('aria-pressed', j === selected))
  angle = 1.23
  tilt = 0.2
  lastDraw = 0
  audio.sound('swap')
}
let keys = new Set(),
  mouse = new Set(),
  pad = new Map(),
  stick = { x: 0, y: 0 },
  finger = null,
  touchAim = false,
  touchCrouch = false,
  radio = ''
const held = (k) => keys.has(k)
const textStatus = (msg) => {
  $('announce').textContent = msg
}
app.insertAdjacentHTML('beforeend', '<div id="announce" class="sr" role="status"></div>')
function updateCaption(key, line) {
  radio = key || ''
  if (s) s.radio = radio
  live.innerHTML = key ? ui.captionHTML(line, o.subs) : ''
  if (tape !== null) {
    root.querySelector('.spoken')?.classList.remove('spoken')
    if (key) root.querySelector('[data-line="' + key + '"]')?.classList.add('spoken')
  }
  const trigger = document.querySelector('.signal')
  if (trigger) {
    trigger.classList.toggle('playing', !!key)
    trigger.setAttribute('aria-label', key ? 'Stop distress call' : 'Play distress call')
    trigger.querySelector('.radioPlay').innerHTML = ui.icon(key ? 'pause' : 'play')
  }
}
function apply() {
  if (s?.arcade || s?.range)
    Object.assign(s.opt, o, {
      difficulty: s.match ? o.botDifficulty : s.range ? o.difficulty : o.holdDifficulty,
    })
  if (s && !o.guidance) s.guide = null
  selectGraphics(o.renderer)
  audio.configure(o, updateCaption)
  audio.mute(o.mute)
  document.body.classList.toggle('reduce', !o.motion)
  save()
}
apply()
app.style.setProperty('--horizon', 'url(' + assets['horizon.webp'] + ')')
app.style.setProperty('--latitude', 'url(' + assets['latitudes.webp'] + ')')
app.style.setProperty('--squall', 'url(' + assets['squall.webp'] + ')')
function transmit(...keys) {
  if (keys[0] === 'coastDown') audio.supersede('coast', 'coastMina')
  if (keys[0] === 'coastCall') audio.supersede('coast', 'coastMina', 'coastDown')
  audio.say(...keys)
  const fresh = keys.filter((k) => !data.archive.includes(k) && ui.recordings.some((row) => row.includes(k)))
  if (fresh.length) {
    data.archive.push(...fresh)
    save()
  }
}
let rankParent, rankAction
const events = {
  radio: transmit,
  sound: audio.sound,
  status: textStatus,
  collect(logs) {
    if (record()) record().logs = [...logs]
    data.logs = [...new Set([...data.logs, ...logs])]
    save()
  },
  save(record) {
    if (record.replay) replaySave = record
    else data.save = record
    data.logs = [...new Set([...data.logs, ...record.logs])]
    save()
  },
  state(next) {
    if (['cleared', 'trained', 'board', 'rangeScore'].includes(next) || (next === 'dead' && s.arcade)) {
      settle(data.career, s, next)
      save()
    }
    if (next === 'trained') {
      data.trained = true
      save()
      audio.clearRadio()
      audio.say('drillReady')
    }
    if (next === 'cleared') beginShot(s)
    if (next === 'cleared' && s.level === 0) {
      s.cut = true
    }
    if (next === 'dead') {
      audio.clearRadio()
      if (s.arcade) {
        data.best = Math.max(data.best, s.stats.score)
        save()
      }
    }
    switchMode(next)
    if (globalThis.SALTLINE_ONLINE) autoRank(next, s, root)
  },
}
function clearInput() {
  keys.clear()
  mouse.clear()
  tapTime = 0
  pad.clear()
  finger = null
  drag = null
  stick.x = stick.y = 0
  touchAim = false
  touchCrouch = false
}
function switchMode(next, focus = '') {
  prev = mode
  warm = 0
  if (tape !== null) {
    audio.clearRadio()
    tape = null
  }
  if (next !== 'play') {
    clearInput()
    if (document.pointerLockElement) document.exitPointerLock()
    locked = false
  }
  mode = next
  if (next === 'home') {
    s = null
    audio.clearRadio()
    audio.freezeRadio(false)
  }
  if (next === 'pause') {
    audio.freezeRadio(true)
  }
  if (['brief', 'records', 'settings', 'controls', 'new'].includes(next) && prev === 'home')
    audio.clearRadio()
  root.dataset.mode = next
  document.body.classList.toggle('inGame', next === 'play')
  document.body.classList.toggle('playingTouch', next === 'play' && touch)
  live.hidden = ['pause', 'settings', 'controls', 'records', 'new', 'rankings', 'endRun'].includes(next)
  if (next === 'play') {
    s.controller = controller
    s.touch = touch
    audio.freezeRadio(false)
    root.innerHTML = ui.pauseButton + (s.training ? '<div id="lesson" role="status"></div>' : '')
    touchEl.classList.toggle('insertion', !!s.intro)
    touchEl.classList.toggle('practice', !!s.training)
    touchEl.innerHTML = touch ? ui.touchPad : ''
    touchEl.classList.toggle('air', s.sea)
    touchEl.classList.toggle('helm', !!s.helm)
    fallback = false
    if (!touch && !controller) requestLock()
    lastTime = performance.now()
  } else {
    if (next === 'home') root.innerHTML = ui.menu(o, data.save, !!data.endings.length, data.trained)
    else if (next === 'preparing')
      root.innerHTML = '<div class="preparing" role="status">Preparing the practice deck…</div>'
    else if (next === 'select') root.innerHTML = ui.selection(data.career, picked, !!data.save)
    else if (next === 'modes') root.innerHTML = ui.modes(data)
    else if (globalThis.SALTLINE_ONLINE && next === 'rankings') {
      root.innerHTML = ui.rankings()
      rankAction = openBoard(root.querySelector('.standings'), rankParent, s, o)
    }
    else if (next === 'brief')
      root.innerHTML = ui.brief(level, o, plan, level === RANGE ? data.career.range : data.best, touch)
    else if (next === 'kit') {
      mod = o.mod
      root.innerHTML = ui.locker(o.primary, mod, data.career)
      spin = null
      selectKit(o.primary)
    } else if (next === 'records') root.innerHTML = ui.records(tab, data)
    else if (next === 'end') root.innerHTML = ui.finale(ending, s)
    else root.innerHTML = ui.overlay(next, o, s, from, touch, controller)
    if (!canSave && ['home', 'brief'].includes(next))
      root
        .querySelector('.page')
        .insertAdjacentHTML('beforeend', '<div class="unsaved">Saves last until this tab closes.</div>')
    const btn =
      (focus && root.querySelector('[data-do="' + focus + '"]')) ||
      root.querySelector('.cta') ||
      root.querySelector('.segments button[aria-pressed=true]') ||
      root.querySelector('.choices button:enabled') ||
      root.querySelector('button:not(.ico)')
    if (btn && lastAction === 'key') btn.focus({ preventScroll: true })
  }
}
function fallbackControls() {
  if (!s || mode !== 'play' || locked || touch) return
  fallback = true
  if (s.dragHelp || s.training || s.helm || s.intro || warm || needsStage(s)) return
  s.dragHelp = true
  if (!root.querySelector('.fallback'))
    root.insertAdjacentHTML(
      'beforeend',
      '<span class="fallback">Drag to look &nbsp; • &nbsp; F to fire &nbsp; • &nbsp; Z to aim</span>',
    )
  // The current prompt belongs to this deployment. A previous timeout
  // must never dismiss the next mission's controls.
  const tip = root.querySelector('.fallback')
  setTimeout(() => tip?.remove(), 5500)
}
function requestLock() {
  try {
    if (!world.requestPointerLock) return fallbackControls()
    const promise = world.requestPointerLock()
    promise?.catch(fallbackControls)
  } catch {
    fallbackControls()
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === world) {
    if (mode !== 'play') {
      document.exitPointerLock()
      return
    }
    locked = true
    fallback = false
    root.querySelector('.fallback')?.remove()
  } else if (locked && mode === 'play') {
    locked = false
    switchMode('pause')
  }
})
document.addEventListener('pointerlockerror', fallbackControls)
function briefing(j, checkpoint, preferred) {
  s = null
  plan = checkpoint
  level = j
  if (isDifficulty(preferred)) o.difficulty = preferred
  else if (plan && isDifficulty(plan.difficulty)) o.difficulty = plan.difficulty
  audio.clearRadio()
  switchMode('brief')
}
function setDifficulty(id) {
  if (!isDifficulty(id)) return
  const hold = level === 3 || level === ARENA
  if (level === ARENA) o.botDifficulty = id
  else if (hold) o.holdDifficulty = id
  else o.difficulty = id
  if (!hold && record() && (plan === record() || (s && !s.training && s.level === record().level)))
    record().difficulty = id
  if (s && !s.training) {
    if (globalThis.SALTLINE_ONLINE && mode === 'pause' && s.opt.difficulty !== id) s.changedTier = true
    s.opt.difficulty = id
    s.guide = null
    s.orient = null
    if (id !== ROOKIE) s.protection = 0
    if (id === ROOKIE && !s.arcade && !s.done && s.p.hp < 35) {
      s.protection = 4
    }
  }
  save()
  root
    .querySelectorAll('.tiers button')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.do === 'diff' + id))
  const info = root.querySelector('.tierCopy')
  if (info) info.textContent = ui.difficultyCopy(id, level, mode === 'pause' || !!plan?.phase)
}
function startPractice() {
  audio.clearRadio()
  audio.freezeRadio(false)
  level = game.TRAINING
  plan = null
  s = null
  if (!ready) switchMode('preparing')
  deploy()
}
function coach() {
  const banner = $('lesson')
  if (!banner) return
  const lesson = teaching(s, fallback)
  const signature = lesson.step + lesson.key + lesson.title + lesson.detail
  if (signature !== banner.dataset.style) {
    banner.dataset.style = signature
    banner.dataset.step = lesson.step
    banner.innerHTML = ui.lessonBanner(lesson)
    touchEl.dataset.coach = lesson.action
    touchEl.dataset.stage = lesson.step
  }
  // A quick learner can be several steps ahead of the current voice.
  // Stop obsolete directions at a step boundary and let the HUD lead.
  const lessonVoices = [
    'drillStart',
    'drillStart',
    'drillSight',
    s.training.hits ? 'drillHit' : '',
    'drillLoad',
    'drillGate',
  ]
  if (radio.startsWith('drill') && radio !== lessonVoices[lesson.step]) audio.clearRadio()
  if (s.instructor && !audio.speaking()) {
    audio.say(s.instructor)
    s.instructor = null
  }
}
function deploy() {
  if (globalThis.SALTLINE_ONLINE && !rankChoice() &&
      (level === 3 || level === ARENA || (level === RANGE && !freeRange))) {
    configureRank(deploy)
    return
  }
  if (!ready) {
    pending = true
    textStatus('Preparing the deck')
    return
  }
  pending = false
  audio.clearRadio()
  audio.freezeRadio(false)
  const arcade = level === 3
  if (plan && plan === data.save) {
    data.save.difficulty = o.difficulty
    save()
  }
  const opt =
    level === ARENA
      ? { ...o, difficulty: o.botDifficulty }
      : level === RANGE
        ? { ...o, free: freeRange }
        : arcade
          ? { ...o, difficulty: o.holdDifficulty }
          : o
  s = game.session(arcade ? 2 : level, opt, events, plan, arcade)
  s.controller = controller
  s.touch = touch
  s.keysOnly = controller
  setup(s)
  game.begin(s)
  audio.sound('deploy')
  switchMode('play')
}
function back() {
  if (globalThis.SALTLINE_ONLINE && mode === 'rankings') {
    rankAction = null
    return switchMode(rankParent, 'rankings')
  }
  if (globalThis.SALTLINE_ONLINE && mode === 'endRun') return switchMode('pause', 'endRun')
  if (mode === 'modes') return switchMode('home', 'modes')
  if (mode === 'trained' || mode === 'preparing') {
    pending = false
    return switchMode('home', 'tutorial')
  }
  if (mode === 'kit') return switchMode('brief', 'kit')
  if (mode === 'play') return switchMode('pause')
  if (mode === 'pause') return switchMode('play')
  if (mode === 'settings' || mode === 'controls') return switchMode(from, mode)
  if (mode === 'records') return switchMode(recordParent, 'records')
  if (mode === 'brief' || mode === 'new' || mode === 'select') {
    pending = false
    if (mode === 'brief' && plan?.replay) return switchMode('select', 'pick' + picked)
    if (mode === 'brief' && [3, ARENA, RANGE].includes(level))
      return switchMode('modes', level === 3 ? 'hold' : level === ARENA ? 'arena' : 'range')
    return switchMode('home', mode === 'select' ? 'select' : 'campaign')
  }
}
function command(a) {
  if (!a) return
  audio.unlock()
  if (a !== 'sound') audio.sound('click')
  if (globalThis.SALTLINE_ONLINE && mode === 'rankings') return a === 'back' ? back() : rankAction(a)
  if (globalThis.SALTLINE_ONLINE && a === 'rankings') {
    rankParent = mode
    return switchMode('rankings')
  }
  if (globalThis.SALTLINE_ONLINE && a === 'endRun' && mode === 'pause' && s.arcade && !s.match)
    return switchMode('endRun')
  if (globalThis.SALTLINE_ONLINE && a === 'bank' && mode === 'endRun' && !s.done) {
    s.banked = true
    s.done = true
    audio.freezeRadio(false)
    return events.state('dead')
  }
  if (a === 'sound') {
    o.mute = !o.mute
    apply()
    document.querySelector('.tools').innerHTML = ui.tools(o)
    if (!o.mute) audio.sound('use')
  } else if (a === 'full') {
    try {
      ;(document.fullscreenElement ? document.exitFullscreen() : app.requestFullscreen()).catch(() =>
        textStatus('Full screen unavailable'),
      )
    } catch {}
  } else if (a === 'signal') {
    if (radio) audio.clearRadio()
    else {
      if (o.mute) {
        o.mute = false
        apply()
        document.querySelector('.tools').innerHTML = ui.tools(o)
      }
      audio.say('mayday')
    }
  } else if (a === 'tutorial') startPractice()
  else if (a === 'rookie') briefing(data.save?.level ?? 0, data.save, ROOKIE)
  else if (a === 'campaign') briefing(data.save?.level ?? 0, data.save)
  else if (a === 'next') {
    const q = record()
    briefing(q?.level ?? 0, q)
  } else if (a === 'modes') {
    audio.clearRadio()
    switchMode('modes', 'arena')
  } else if (a === 'career') {
    recordParent = 'modes'
    tab = 4
    switchMode('records', 'tab4')
  } else if (a === 'arena') briefing(ARENA, null)
  else if (a === 'range') {
    freeRange = false
    briefing(RANGE, null)
  } else if (a === 'free') {
    freeRange = true
    deploy()
  } else if (mode === 'rescue' && (a === 'saveWard' || a === 'saveFuel'))
    game.decide(s, a === 'saveWard' ? 1 : 2)
  else if (a.startsWith('mod') && mode === 'kit') {
    const next = Number(a.slice(3))
    if (!attachments[next] || attachments[next].xp > data.career.xp) return
    mod = next
    root.querySelectorAll('.mods button').forEach((b, i) => b.setAttribute('aria-pressed', i === mod))
    selectKit(selected)
  } else if (a === 'kit') switchMode('kit')
  else if (a.startsWith('gun')) selectKit(Number(a.slice(3)))
  else if (a === 'equip') {
    o.primary = selected
    o.mod = mod
    save()
    audio.sound('use')
    switchMode('brief', 'deploy')
  } else if (a === 'hold') briefing(3, null)
  else if (a === 'new') switchMode('new')
  else if (a === 'select') {
    audio.clearRadio()
    switchMode('select', 'pick' + picked)
  } else if (a.startsWith('pick') && mode === 'select') {
    const id = +a.slice(4)
    if (!sequence.includes(id)) return
    picked = id
    root.querySelector('.operationSelect').className = 'page operationSelect mission' + id
    root
      .querySelectorAll('.chapters button')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.do === a))
    root.querySelector('.dossier').innerHTML = ui.missionPage(id, data.career)
    if (lastAction === 'key') root.querySelector('.dossier .cta').focus()
  } else if (a.startsWith('replay')) {
    const id = +a.slice(6)
    if (!sequence.includes(id)) return
    picked = id
    replaySave = {
      level: id,
      phase: 0,
      replay: true,
      logs: [...data.logs],
      stats: game.blank(),
      story: { ward: data.career.spared ? 1 : 0 },
    }
    briefing(id, replaySave)
  } else if (a === 'briefing')
    briefing(
      s.match ? ARENA : s.range ? RANGE : s.arcade ? 3 : s.level,
      s.arcade || s.range ? null : record(),
    )
  else if (a === 'confirm') briefing(0, null)
  else if (a === 'controls' || a === 'settings') {
    from = mode
    switchMode(a)
  } else if (a === 'records') {
    recordParent = mode
    tab = mode === 'end' ? 2 : 0
    switchMode('records')
  } else if (a.startsWith('tab')) {
    tab = +a[3]
    if (tab === 3) audio.clearRadio()
    switchMode('records', a)
  } else if (a.startsWith('tape')) {
    const i = +a.slice(4)
    const previous = tape
    audio.clearRadio()
    for (const b of root.querySelectorAll('.tape button')) {
      const open = b.dataset.do === a && previous !== i
      b.setAttribute('aria-expanded', open)
      b.nextElementSibling.hidden = !open
      b.querySelector('i').innerHTML = ui.icon(open ? 'pause' : 'play')
    }
    tape = previous === i ? null : i
    if (tape !== null) {
      const row = root.querySelector('[data-do="' + a + '"]')
      row.parentElement.scrollIntoView({ block: 'nearest', behavior: o.motion ? 'smooth' : 'instant' })
      audio.say(...ui.recordedLines(data, i))
    }
  } else if (a.startsWith('diff')) {
    setDifficulty(+a[4])
  } else if (a === 'reset') {
    let { difficulty, holdDifficulty, botDifficulty } = o
    Object.assign(o, preference(), { difficulty, holdDifficulty, botDifficulty })
    apply()
    switchMode('settings', 'reset')
  } else if (a === 'pause') switchMode('pause')
  else if (a === 'resume') switchMode('play')
  else if (a === 'deploy') {
    freeRange = false
    deploy()
  } else if (a === 'retry' || a === 'easier') {
    if (a === 'easier') setDifficulty(ROOKIE)
    level = s.match ? ARENA : s.range ? RANGE : s.arcade ? 3 : s.level
    plan = s.arcade || s.range ? null : record()
    deploy()
  } else if (a === 'home') switchMode('home')
  else if (a === 'back') back()
  else if (a.startsWith('end') && mode === 'choice') {
    ending = +a[3]
    if (ending < 0 || ending >= ui.endings.length || (ending === 3 && s.story.ward !== 1)) return
    if (ending === 2 && s.logs.length !== 3) return
    data.endings = [...new Set([...data.endings, ending])]
    settle(data.career, s, 'end', ending)
    if (!s.replay) data.save = null
    save()
    audio.clearRadio()
    transmit(...ui.endings[ending].slice(2))
    app.style.setProperty('--last', 'url(' + assets[ending === 3 ? 'hearing.webp' : 'outro.webp'] + ')')
    switchMode('end')
  }
}
root.addEventListener('click', (e) => {
  let b = e.target.closest('button')
  if (b && !b.disabled) {
    if (e.detail) lastAction = 'pointer'
    command(b.dataset.do)
  }
})
root.addEventListener('pointerover', (e) => {
  if (e.target.closest('button') && e.pointerType === 'mouse') audio.sound('hover')
})
root.addEventListener('pointerdown', (e) => {
  if (mode !== 'kit' || e.target.id !== 'weapon') return
  spin = { id: e.pointerId, x: e.clientX, y: e.clientY }
  e.target.setPointerCapture(e.pointerId)
  e.preventDefault()
})
root.addEventListener('pointermove', (e) => {
  if (mode !== 'kit' || spin?.id !== e.pointerId) return
  angle -= (e.clientX - spin.x) * 0.009
  tilt = clamp(tilt + (e.clientY - spin.y) * 0.008, -1.38, 1.38)
  spin.x = e.clientX
  spin.y = e.clientY
  lastDraw = 0
})
for (const ev of ['pointerup', 'lostpointercapture', 'pointercancel'])
  root.addEventListener(ev, () => {
    spin = null
  })
root.addEventListener('input', (e) => {
  let n = e.target,
    v = n.name
  if (!v || !(v in o)) return
  o[v] = n.type === 'checkbox' ? (v === 'motion' ? +n.checked : n.checked) : +n.value
  if (n.nextElementSibling) n.nextElementSibling.textContent = n.value + (v === 'fov' ? '°' : '')
  if (v === 'volume' && o.volume) o.mute = false
  apply()
})
document.addEventListener('fullscreenchange', () => {
  let n = document.querySelector('.tools')
  if (n) n.innerHTML = ui.tools(o)
})
window.addEventListener('keydown', (e) => {
  if (globalThis.SALTLINE_ONLINE && document.querySelector('.rankSetup[open]')) return
  if (e.metaKey || e.altKey || e.ctrlKey) return
  controller = false
  if (s) s.controller = false
  lastAction = 'key'
  let k = e.code
  if (k === 'Escape' || k === 'KeyP') {
    if (!e.repeat && !(k === 'Escape' && locked)) back()
    return
  }
  if (mode !== 'play') {
    if (mode === 'kit' && ['ArrowLeft', 'ArrowRight'].includes(k)) {
      selectKit((selected + (k === 'ArrowRight' ? 1 : -1) + primaries.length) % primaries.length)
      root.querySelector('[data-do="gun' + selected + '"]').focus()
      e.preventDefault()
      return
    }
    if ((k === 'ArrowUp' || k === 'ArrowDown') && !e.target.matches('input,select')) {
      let list = Array.from(root.querySelectorAll('button:not([disabled]):not(.ico)'))
      let i = list.indexOf(document.activeElement)
      let next = (i + (k === 'ArrowUp' ? -1 : 1) + list.length) % list.length
      list[next]?.focus()
      e.preventDefault()
    }
    if (k === 'Enter' && !e.target.matches('button,input,select') && !e.repeat) {
      e.preventDefault()
      command(root.querySelector('.cta')?.dataset.do)
    }
    return
  }
  e.preventDefault()
  keys.add(k)
  if (k.startsWith('Arrow') || k === 'KeyF' || k === 'KeyZ') s.keysOnly = true
  if (e.repeat) return
  if (k === 'KeyF') tapTime = 0.045
  if (k === 'Digit1' || k === 'Digit2') {
    if (s.p.slot !== +k.at(-1) - 1) game.action(s, 'swap')
  }
  let a = {
    KeyG: 'grenade',
    KeyV: 'melee',
    KeyE: 'use',
    KeyQ: 'swap',
    KeyR: 'reload',
    Space: 'jump',
    KeyC: 'slide',
  }[k]
  if (a) game.action(s, a)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function look(dx, dy, isTouch = false) {
  if (warm || s.atDoor || s.tuner || s.match?.slots[0].wait) return
  let p = s.p,
    speed = o.sensitivity * (isTouch ? 0.000069 : 0.000032) * (1 - p.aim * (p.slot ? 0.54 : 0.36))
  if (absurd(dx) || absurd(dy)) return
  if (s.helm) {
    s.helm.mouse = clamp(s.helm.mouse + dx * (isTouch ? 0.028 : 0.008), -1, 1)
    return
  }
  if (dx || dy) {
    s.orient = null
    if (!s.training && Math.abs(dy) > 1) p.manualAim = 0.18
  }
  p.yaw += dx * speed
  p.pitch = clamp(p.pitch + dy * speed * (o.invert ? 1 : -1), -1.18, 1.18)
  p.sway += dx * speed * 0.23
  if (dx || dy) s.keysOnly = false
}
function absurd(d) {
  return !Number.isFinite(d) || Math.abs(d) > 1800
}
document.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || touch) return
  if (locked) look(e.movementX, e.movementY)
  else if (drag) {
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.dist += Math.abs(dx) + Math.abs(dy)
    look(dx, dy)
    drag.x = e.clientX
    drag.y = e.clientY
  }
})
document.addEventListener('mousedown', (e) => {
  if (mode !== 'play' || touch || e.target.closest('button')) return
  if (!locked) {
    drag = { x: e.clientX, y: e.clientY, dist: 0 }
    if (e.button === 2) mouse.add(2)
  } else {
    if (e.button === 0) tapTime = 0.045
    mouse.add(e.button)
  }
})
let tapTime = 0
document.addEventListener('mouseup', (e) => {
  if (!locked && drag && drag.dist < 6 && e.button === 0) tapTime = 0.045
  drag = null
  mouse.delete(e.button)
})
document.addEventListener('wheel', (e) => {
  if (mode === 'play' && Math.abs(e.deltaY) > 1) game.action(s, 'swap')
})
document.addEventListener('contextmenu', (e) => {
  if (mode === 'play') e.preventDefault()
})
document.addEventListener('pointerdown', (e) => {
  if (e.isPrimary && (e.pointerType === 'mouse' || e.pointerType === 'touch')) {
    controller = false
    if (s) s.controller = false
  }
  if (e.pointerType === 'touch' && mode !== 'play') touch = true
  if (e.pointerType === 'mouse' && mode !== 'play' && e.isPrimary) touch = false
})
function dragPad(e) {
  let padEl = $('pad'),
    r = padEl.getBoundingClientRect()
  let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.39),
    y = (e.clientY - r.top - r.height / 2) / (r.height * 0.39)
  let len = Math.max(1, Math.hypot(x, y))
  stick.x = x / len
  stick.y = y / len
  padEl.firstChild.style.transform = 'translate(' + stick.x * 72 + '%,' + stick.y * 72 + '%)'
}
touchEl.addEventListener('pointerdown', (e) => {
  if (mode !== 'play') return
  e.preventDefault()
  let btn = e.target.closest('button'),
    a = btn?.dataset.do
  if (s.intro) {
    s.skip = true
    return
  }
  if (s.atDoor && !btn) return
  if ((!s.sea || s.helm) && !a && e.clientX < innerWidth * 0.396 && finger == null) {
    finger = e.pointerId
    a = 'stick'
    dragPad(e)
  } else if (a === 'aim') touchAim = !touchAim
  else if (a === 'crouch') {
    touchCrouch = !touchCrouch
    game.action(s, 'slide')
  } else if (a === 'shoot') tapTime = 0.045
  else if (a) game.action(s, a)
  if (mode !== 'play') return
  if (btn) btn.classList.toggle('active', a === 'aim' ? touchAim : a === 'crouch' ? touchCrouch : true)
  pad.set(e.pointerId, { a, x: e.clientX, y: e.clientY, btn })
  touchEl.setPointerCapture(e.pointerId)
})
touchEl.addEventListener('pointermove', (e) => {
  let item = pad.get(e.pointerId)
  if (!item || mode !== 'play') return
  if (item.a === 'stick') dragPad(e)
  else if (!item.a || item.a === 'shoot') look(e.clientX - item.x, e.clientY - item.y, true)
  item.x = e.clientX
  item.y = e.clientY
})
function release(e) {
  let item = pad.get(e.pointerId)
  if (!item) return
  if (item.a === 'stick') {
    stick.x = stick.y = 0
    finger = null
    $('pad').firstChild.style.transform = 'none'
  }
  if (item.a !== 'aim' && item.a !== 'crouch') item.btn?.classList.remove('active')
  pad.delete(e.pointerId)
}
for (let type of ['pointerup', 'pointercancel', 'lostpointercapture']) touchEl.addEventListener(type, release)
function inputs() {
  return {
    forward: held('KeyW') - held('KeyS') - stick.y,
    side: held('KeyD') - held('KeyA') + stick.x,
    turn: held('ArrowRight') - held('ArrowLeft'),
    tilt: held('ArrowUp') - held('ArrowDown'),
    shooting:
      held('KeyF') || mouse.has(0) || tapTime > 0 || Array.from(pad.values()).some((t) => t.a === 'shoot'),
    aim: held('KeyZ') || mouse.has(2) || touchAim,
    crouch: held('KeyC') || touchCrouch,
    sprint: held('ShiftLeft') || held('ShiftRight') || stick.y < -0.87,
  }
}
function blur() {
  if (mode === 'play') switchMode('pause')
  clearInput()
}
window.addEventListener('blur', blur)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
  audio.visibility(document.hidden)
})
window.addEventListener('resize', () => {
  lastDraw = 0
  resize()
  if (s && !warm && (mode === 'play' || s.coda || s.awaiting || s.cut)) render(s, 0)
})
const padActions = {
  enable() {
    audio.unlock()
    controller = true
    touch = false
    if (s) {
      s.controller = true
      s.keysOnly = true
    }
  },
  disconnect() {
    if (!controller) return
    controller = false
    touch = matchMedia('(pointer: coarse)').matches
    if (s) {
      s.controller = s.keysOnly = false
      s.touch = touch
    }
    if (mode === 'play') switchMode('pause')
  },
  pause() {
    switchMode('pause')
  },
  action(k) {
    if (s) game.action(s, k)
  },
  back,
}
// Let the compositor present the mission card before shader compilation.
// Movement, waves, timers and dialogue all start with the first visible frame.
let warm = 0
function deployFrames() {
  if (mode !== 'play') return false
  if (!warm) {
    if (!needsStage(s)) return false
    audio.freezeRadio(true)
    root.insertAdjacentHTML('beforeend', ui.incoming(level))
    warm = 1
    return true
  }
  if (warm <= 2) {
    render(s, 0)
    warm++
    return true
  }
  warm = 0
  $('arrival')?.remove()
  audio.freezeRadio(false)
  lastTime = performance.now()
  return false
}
function loop(now) {
  if (deployFrames()) {
    requestAnimationFrame(loop)
    return
  }
  const interval = Math.max(0, (now - lastTime) / 1000)
  let dt = clamp(interval, 0.001, 0.094)
  lastTime = now
  audio.audioTick(dt, mode, s)
  if (tape !== null && !audio.speaking()) {
    const icon = root.querySelector('[data-do="tape' + tape + '"] i')
    if (icon) icon.innerHTML = ui.icon('play')
    tape = null
  }
  const padInput = poll(mode, dt, padActions)
  if (
    mode === 'kit' &&
    ready &&
    (!lastDraw ||
      drawDriver !== document.documentElement.dataset.renderer ||
      (o.motion && now - lastDraw >= 30))
  ) {
    inspect(
      $('weapon'),
      primaries[selected].sound,
      angle + (spin ? 0 : o.motion * 0.095 * Math.sin(now * 0.00073)),
      tilt,
      mod,
    )
    drawDriver = document.documentElement.dataset.renderer
    lastDraw = now
  }
  if (mode === 'play' && s) {
    let i = inputs(),
      n = Math.ceil(dt / 0.0167)
    if (padInput && Object.values(padInput).some(Boolean)) {
      controller = true
      s.controller = true
      s.keysOnly = true
      i = { ...padInput, tilt: padInput.tilt * (o.invert ? -1 : 1) }
    }
    const shots = s.stats.shots
    for (let j = 0; j < n; j++) {
      game.update(s, i, dt / n)
      if (tapTime && s.stats.shots !== shots) {
        tapTime = 0
        if (!padInput?.shooting) i.shooting = inputs().shooting
      }
    }
    tapTime = Math.max(0, tapTime - dt)
    if (s.training && mode === 'play') {
      if (s.touchRelease) {
        touchAim = false
        s.touchRelease = false
        touchEl.querySelector('.aim')?.classList.remove('active')
      }
      coach()
    }
    if (touch && s.sea) touchEl.classList.toggle('helm', !!s.helm)
    if (touch) touchEl.classList.toggle('insertion', !!s.intro)
    if (fallback && !s.intro && !s.dragHelp && !s.training && !s.helm) fallbackControls()
    if (touch && !s.sea) {
      touchEl.classList.toggle('hatch', !!s.atDoor)
      touchEl.classList.toggle('safe', s.level === 1 && s.phase === 2)
      let btn = touchEl.querySelector('.use')
      if (btn) btn.hidden = !s.prompt || s.prompt[0] === 'wait'
    }
    render(s, dt, interval)
  } else if ((mode === 'rescue' && s.awaiting) || (mode === 'cleared' && s.coda && s.coda.age < shotLength)) {
    const step = o.motion ? dt : 0
    s.time += step
    if (s.coda) s.coda.age = o.motion ? Math.min(shotLength, s.coda.age + dt) : shotLength
    render(s, step, interval)
  } else if (mode === 'cleared' && s?.level === 0 && s.boat < 1) {
    s.boat = o.motion ? Math.min(1, s.boat + dt * 0.22) : 1
    s.time += dt
    render(s, 0)
  }
  requestAnimationFrame(loop)
}
resize()
switchMode('home')
init()
  .then(() => {
    ready = true
    if (pending && (mode === 'brief' || mode === 'preparing')) deploy()
  })
  .catch((e) => {
    console.error(e)
    app.insertAdjacentHTML(
      'beforeend',
      '<div class="failure">Graphics could not start. Open Saltline in a browser with Canvas enabled. <button onclick="location.reload()">Retry</button></div>',
    )
  })
requestAnimationFrame(loop)
