import { challenges, sequence, PIER, POINT, ICE, FERRY } from './operation'
export const ranks = ['Deckhand', 'Coxswain', 'Rescue diver', 'Flight medic', 'Crew chief', 'Commander']
const thresholds = [0, 350, 1000, 2200, 4000, 6500]
export const awards = [
  ['Radio check', 'Complete the six training drills.'],
  ['Night watch', 'Slip through Customs without an alarm.'],
  ['Clear channel', 'Recover all three ship logs.'],
  ['Whole crew', 'Rescue Captain Ward.'],
  ['Never ashore', 'Survive five waves of Holdout.'],
  ['Top of the board', 'Win a Crossfire match.'],
  ['Steady hands', 'Hit 20 targets in a timed range session.'],
  ['Witness', 'Finish the campaign with Ward’s testimony.'],
  ['Every angle', 'Earn every mission challenge.'],
]
const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
const list = (ids, allowed) =>
  Array.isArray(ids) ? [...new Set(ids.filter((i) => allowed.includes(i)))] : []
export function career(old = {}) {
  old = old || {}
  return {
    xp: count(old.xp),
    kills: count(old.kills),
    shots: count(old.shots),
    hits: count(old.hits),
    heads: count(old.heads),
    seconds: count(old.seconds),
    matches: count(old.matches),
    wins: count(old.wins),
    range: count(old.range),
    wave: count(old.wave),
    done: list(old.done, sequence),
    badges: list(
      old.badges,
      awards.map((_, i) => i),
    ),
    challenges: list(old.challenges, sequence),
    spared: !!old.spared,
    best: Object.fromEntries(sequence.map((id) => [id, count(old.best?.[id])])),
  }
}
export function rank(c) {
  const index = thresholds.filter((x) => x <= c.xp).length - 1
  const next = thresholds[index + 1]
  return {
    index,
    name: ranks[index],
    next,
    progress: next ? (c.xp - thresholds[index]) / (next - thresholds[index]) : 1,
  }
}
const grant = (items, id) => {
  if (items.includes(id)) return false
  items.push(id)
  return true
}
export function summary(s) {
  const delta = Object.fromEntries(
    Object.entries(s.stats).map(([k, v]) => [k, Math.max(0, v - (s.initial?.[k] || 0))]),
  )
  // Report completed seconds consistently on the debrief, record and career screens.
  delta.seconds = Math.floor(delta.seconds)
  return delta
}
export function challenge(s) {
  const q = summary(s)
  if (!challenges[s.level]) return false
  switch (s.level) {
    case 0:
      return q.shots > 0 && q.hits / q.shots >= 0.5
    case PIER:
      return s.story.stealth
    case 1:
      return q.seconds < 180
    case 4:
      return s.p.hp >= 80
    case POINT:
      return s.story.towers === 3
    case ICE:
      return s.story.tuned
    case FERRY:
      return s.p.hp >= 100 / 3
    case 2:
      return s.logs.length === 3
  }
  return false
}
export function settle(c, s, mode, ending) {
  const delta = summary(s),
    prevRank = rank(c)
  let xp = 0
  const won = [],
    award = (id) => {
      if (grant(c.badges, id)) {
        xp += 120
        won.push(awards[id][0])
      }
    }
  const completed = mode === 'cleared' || mode === 'end'
  if (completed) {
    grant(c.done, s.level)
    if (delta.seconds > 0) c.best[s.level] = Math.min(c.best[s.level] || Infinity, delta.seconds)
    xp += 180
    if (challenge(s) && grant(c.challenges, s.level)) xp += 150
    if (c.challenges.length === sequence.length) award(8)
    if (s.level === PIER && s.story.stealth) award(1)
    if (s.logs.length === 3) award(2)
    if (s.story.ward === 1) {
      c.spared = true
      award(3)
    }
    if (ending === 3) award(7)
  }
  if (mode === 'trained') award(0)
  if (mode === 'dead' && s.arcade) {
    c.wave = Math.max(s.wave, c.wave)
    xp += Math.min(500, (s.wave - 1) * 40)
    if (s.wave > 5) award(4)
  }
  if (mode === 'board') {
    c.matches++
    if (s.match.winner === 0) {
      c.wins++
      xp += 160
      award(5)
    } else xp += 65
  }
  if (mode === 'rangeScore') {
    c.range = Math.max(c.range, s.range.hits)
    if (c.range >= 20) award(6)
    xp += Math.min(s.range.hits * 4, 150)
  }
  if (!s.training && !s.range) {
    for (let k of ['kills', 'shots', 'hits', 'heads', 'seconds']) c[k] += delta[k]
    xp += delta.kills * 8 + delta.heads * 4
  }
  c.xp += xp
  const now = rank(c)
  s.earned = { won, xp, promotion: now.index > prevRank.index ? now.name : '' }
}
