// The first release stored 0, 1, 2 in checkpoints. Keep those IDs stable.
export const STORY = 0,
  REGULAR = 1,
  VETERAN = 2,
  ROOKIE = 3
export const order = [ROOKIE, STORY, REGULAR, VETERAN]
export const isDifficulty = (id) => order.includes(id)
export const tiers = {
  [ROOKIE]: {
    name: 'Rookie',
    guided: true,
    rookie: true,
    help: 'One guard to start. A rescue shield keeps you alive.',
    survival: 'One guard to start. More time to heal. You can still fall.',
    squads: [[1, 2], [2, 3], [3]],
    waves: [2, 3, 4],
    boats: [1, 2, 2],
    grace: 6,
    pace: 0.59,
    delay: 1.75,
    accuracy: 0.54,
    damage: 0.28,
    regenDelay: 1.45,
    healing: 42,
    recoil: 0.24,
    aim: 0.145,
    tracking: 1.2,
    hullDamage: 0.92,
    boatHealth: 63,
    heat: 0.54,
    boatAim: 1.9,
    firstWave: 1,
  },
  [STORY]: {
    name: 'Story',
    guided: true,
    help: 'Smaller squads and faster healing. You can still fall.',
    survival: 'Gentle opening waves. Guards move more slowly and you heal faster.',
    squads: [[3, 4], [4, 5], [4]],
    waves: [3, 4, 5],
    boats: [2, 2, 3],
    grace: 3.3,
    pace: 0.79,
    delay: 1.41,
    accuracy: 0.73,
    damage: 0.42,
    regenDelay: 2.1,
    healing: 32,
    recoil: 0.56,
    aim: 0.08,
    tracking: 0.72,
    hullDamage: 1.45,
    boatHealth: 88,
    heat: 0.76,
    boatAim: 1.3,
    firstWave: 2,
  },
  [REGULAR]: {
    name: 'Regular',
    help: 'Full squads and standard damage. Use cover to recover.',
    survival: 'Full waves and standard damage. Use cover to recover.',
    waves: [4, 5, 6],
    boats: [2, 3, 3],
    grace: 1.35,
    pace: 1,
    delay: 1,
    accuracy: 1,
    damage: 0.86,
    regenDelay: 3.4,
    healing: 26,
    recoil: 1,
    aim: 0.045,
    tracking: 0.37,
    hullDamage: 3.6,
    boatHealth: 100,
    heat: 1,
    boatAim: 1,
    firstWave: 4,
  },
  [VETERAN]: {
    name: 'Veteran',
    help: 'Full squads, accurate guards and heavy damage. Every shot counts.',
    survival: 'Accurate guards and heavy damage from the first wave.',
    waves: [4, 5, 6],
    boats: [2, 3, 3],
    grace: 0,
    pace: 1,
    delay: 0.84,
    accuracy: 1.14,
    damage: 1.36,
    regenDelay: 3.4,
    healing: 26,
    recoil: 1,
    aim: 0.045,
    tracking: 0.37,
    hullDamage: 5.6,
    boatHealth: 100,
    heat: 1,
    boatAim: 1,
    firstWave: 4,
  },
}

export function rules(s) {
  return tiers[s.training ? ROOKIE : s.opt.difficulty] || tiers[REGULAR]
}

// Rookie is a practice-friendly way to see the whole story. Survival always has stakes.
export function takeDamage(s, amount) {
  const p = s.p
  if (s.done || s.protection > 0) return false
  p.hp = Math.max(0, p.hp - amount)
  if (!p.hp && rules(s).rookie && !s.arcade) {
    p.hp = 65
    s.protection = 5
    s.notice = s.sea ? 'Hull patched' : 'Rescue shield active'
    s.noticeTime = 2.5
    s.events.status(s.notice)
    s.events.sound('use')
    return false
  }
  return true
}
