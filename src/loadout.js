// Balance values are simulated game units. Each kit also carries the Osprey marksman rifle.
export const primaries = [
  {
    name: 'Kestrel M4',
    type: 'Assault rifle',
    label: 'AUTO',
    sound: 'gun',
    max: 30,
    stock: 180,
    gap: 0.095,
    damage: 37,
    reload: 1.56,
    kick: 0.012,
    note: 'Steady in short bursts. A versatile choice for the open decks.',
  },
  {
    name: 'Marlin 9',
    type: 'Submachine gun',
    label: 'SMG',
    sound: 'smg',
    max: 40,
    stock: 200,
    gap: 0.064,
    damage: 27,
    reload: 1.32,
    kick: 0.0086,
    note: 'Fast handling and a large magazine. Most effective inside the pump room.',
  },
  {
    name: 'Breaker 8',
    type: 'Shotgun',
    label: 'SEMI',
    sound: 'shell',
    max: 8,
    stock: 48,
    gap: 0.62,
    damage: 29,
    pellets: 8,
    reload: 1.97,
    kick: 0.045,
    note: 'Eight pellets per shell. Aim down sights for a tighter spread.',
  },
]
export const marksman = {
  name: 'Osprey 12',
  label: 'DMR',
  sound: 'dmr',
  max: 12,
  stock: 60,
  gap: 0.31,
  damage: 112,
  reload: 1.88,
  kick: 0.031,
}

export const attachments = [
  { name: 'Standard', xp: 0, desc: 'Standard handling and magazine.' },
  {
    name: 'Suppressor',
    xp: 0,
    desc: 'Quieter shots. Guards farther away stay unaware. Slightly less damage.',
  },
  { name: 'Grip', xp: 350, desc: '35% less recoil. Slightly slower to aim.' },
  { name: 'Extended mag', xp: 1000, desc: 'A third more shots. Takes longer to reload.' },
]
export function configureKit(index, mod = 0) {
  const w = { ...(primaries[index] || primaries[0]), mod }
  if (mod === 1) {
    w.damage *= 0.95
    w.quiet = true
  }
  if (mod === 2) {
    w.kick *= 0.65
    w.grip = true
  }
  if (mod === 3) {
    w.max += Math.ceil(w.max / 3)
    w.reload = Math.round((w.reload + 0.26) * 100) / 100
    w.extended = true
  }
  return w
}
