// Numeric IDs 0-4 are part of the version 1 save format. Campaign order is independent.
export const DRILL = 5,
  PIER = 6,
  POINT = 7,
  ICE = 8,
  FERRY = 9,
  ARENA = 10,
  RANGE = 11
// The same circuit drives guard sight, the mast fixtures and the deck illumination.
export const pierLights = [
  [-7.8, 17],
  [8.8, 37],
  [-2, 57],
]
export const blackout = (s) => s.level === PIER && s.phase > 0
export const beaconPower = (s) =>
  !s.story.alert ? 0 : s.opt.motion ? 0.69 + Math.sin(s.time * 4.1) * 0.31 : 0.74
export const sequence = [0, PIER, 1, 4, POINT, ICE, FERRY, 2]
export const numberOf = (level) => String(sequence.indexOf(level) + 1).padStart(2, '0')
export const nextChapter = (level) => sequence[sequence.indexOf(level) + 1]
export const weatherIndex = (level) =>
  level === PIER ? 2 : level === ICE || level === POINT ? 3 : level === 2 ? 1 : 0
export const checkStory = (s) => ({
  ward: s?.ward === 1 ? 1 : s?.ward === 2 ? 2 : 0,
  stealth: s?.stealth === true,
  alert: s?.alert === true,
  towers: (s?.towers | 0) & 3,
  tuned: s?.tuned === true,
})

// Positions are deck meters. All playable spaces fit the 64 meter baked light field.
export const extra = {
  [PIER]: {
    title: 'Silent Running',
    place: 'D4   /   Customs pier',
    code: 'D4',
    sign: 'CUSTOMS',
    brief:
      'Noor found a way into the pump room. Breakwater still has eyes on the pier. Kill the lights and slip past their patrols. The crew needs time.',
    goal: 'Crouch to stay quiet. Avoid the red cones.',
    tasks: ['Cut the floodlights', 'Lift the gate lock', 'Open the pump hall'],
    stealth: true,
    w: 30,
    len: 62,
    start: [0, 3],
    nodes: [
      [-9, 18],
      [9, 39],
      [-4, 58],
    ],
    supplies: [
      [10, 16],
      [-11, 43],
    ],
    patrols: [
      [
        [5, 14, 0, 0.52],
        [9.5, 22, 1, -0.45],
        [1, 22, 0, 1.25],
      ],
      [
        [-6, 31, 1, -1.2],
        [-10, 38, 0, 0.15],
        [1, 40, 0, -1.5],
      ],
      [
        [7, 50, 0, 1.22],
        [3, 56, 1, 0.5],
        [-10, 53, 0, -1.4],
      ],
    ],
    radio: [
      ['pier', 'pierReply'],
      ['pierOff', 'pierRed'],
      ['pierKey', 'pierKey2'],
    ],
    exit: ['pierOut', 'pierIn'],
    checks: ['Lights out', 'Gate unlocked'],
    counts: [
      [1, 1, 2],
      [2, 2, 2],
      [3, 3, 3],
    ],
  },
  [POINT]: {
    title: 'The Narrows',
    place: 'E5   /   Headland',
    code: 'E5',
    sign: 'JAMMER',
    brief:
      'The lifeboat has gone dark. Two transmitters on the headland are blocking its signal. Briggs can land you on the seawall, but a second voice is calling for a lift.',
    goal: 'Shoot the amber cores or overload them up close.',
    tasks: ['Break the west jammer', 'Break the east jammer', 'Answer the distress call'],
    w: 36,
    len: 60,
    start: [0, 3],
    nodes: [
      [-12, 22],
      [12, 42],
      [0, 56],
    ],
    supplies: [
      [11, 12],
      [1, 31],
      [-10, 48],
    ],
    patrols: [
      [
        [4, 14, 0],
        [-8, 19, 0],
        [10, 23, 1],
        [-4, 28, 1],
        [8, 28, 2],
      ],
      [
        [8, 31, 1],
        [12, 38, 0],
        [-10, 37, 2],
        [0, 44, 0],
        [-7, 45, 1],
      ],
      [
        [0, 48, 0],
        [-12, 53, 1],
        [8, 52, 2],
        [12, 56, 0],
      ],
    ],
    radio: [
      ['coast', 'coastMina'],
      ['coastDown', 'coastIn'],
      ['coastCall', 'coastName', 'coastWard'],
    ],
    exit: [],
    checks: ['West jammer down', 'East jammer down'],
    counts: [
      [2, 3, 2],
      [3, 4, 3],
      [5, 5, 4],
    ],
  },
  [ICE]: {
    title: 'Cold Storage',
    place: 'F6   /   North radar',
    code: 'F6',
    sign: 'RADAR',
    brief:
      'Breakwater’s weather station keeps every distress call for a year. Find the one Ward received before the evacuation. Noor says there were twenty names on it.',
    goal: 'Retrieve the tape. Match the distress frequency.',
    tasks: ['Recover the flight tape', 'Tune the receiver', 'Send Noor the recording'],
    stealth: true,
    w: 36,
    len: 60,
    start: [0, 3],
    nodes: [
      [11, 17],
      [-11, 38],
      [2, 56],
    ],
    supplies: [
      [-12, 15],
      [11, 42],
    ],
    patrols: [
      [
        [-7, 14, 1, -1.27],
        [-4, 21, 0, 0.23],
        [9, 26, 0, -0.1],
        [0, 18, 0, 1.3],
      ],
      [
        [6, 32, 0, 1.5],
        [9, 37, 2, 0.7],
        [-6, 41, 0, 1.2],
        [-13, 32, 1, 0.1],
      ],
      [
        [-7, 51, 1, -0.3],
        [10, 53, 0, 1.27],
        [13, 47, 0, -1.3],
        [1, 47, 1, 0.69],
      ],
    ],
    radio: [
      ['ice', 'iceMemory'],
      ['tape', 'tape2', 'tape3'],
      ['tapePlay', 'tapePlay2', 'tapePlay3'],
    ],
    exit: ['iceExit', 'iceWake'],
    checks: ['Tape recovered', 'Carrier locked'],
    counts: [
      [2, 2, 2],
      [3, 3, 3],
      [4, 4, 4],
    ],
  },
  [FERRY]: {
    title: 'Crossing Fire',
    place: 'G7   /   Rescue ferry',
    code: 'G7',
    sign: 'FERRY',
    brief:
      'The last ferry carries the battery for the rig’s beacon. Its deck is under fire. Start the cable winch, stay beside the battery and deliver it to Briggs at the bow.',
    goal: 'Escort the orange battery sled across the deck.',
    tasks: ['Power the cable winch', 'Escort the battery', 'Signal the helicopter'],
    w: 32,
    len: 62,
    start: [0, 3],
    nodes: [
      [0, 13],
      [0, 47],
      [0, 57],
    ],
    supplies: [
      [-11, 16],
      [10, 33],
      [-12, 47],
    ],
    patrols: [
      [
        [5, 12, 0],
        [-7, 14, 1],
        [2, 23, 2],
        [-8, 24, 0],
        [12, 24, 1],
      ],
      [
        [7, 25, 1],
        [-7, 26, 0],
        [-12, 31, 0],
        [7, 36, 2],
        [-5, 34, 1],
        [3, 39, 0],
      ],
      [
        [-4, 47, 2],
        [9, 49, 1],
        [13, 54, 0],
        [-8, 54, 2],
        [4, 56, 0],
        [1, 53, 1],
      ],
    ],
    radio: [
      ['winch', 'winch2'],
      ['tow', 'tow2'],
      ['arrived', 'arrived2'],
    ],
    exit: ['flight', 'flight2'],
    checks: ['Winch running', 'Battery aboard'],
    counts: [
      [2, 3, 3],
      [3, 4, 4],
      [5, 6, 6],
    ],
  },
}
export const titles = ['Dead Air', 'Below the Line', 'Open Channel', 'Holdout', 'Whitewater', 'Tutorial']
export const objectives = [
  ['Trace the signal', 'Lower the lifeboat'],
  ['Start the east pump', 'Start the west pump', 'Knock twice on the hatch'],
  ['Power the beacon', 'Defend the beacon', 'Transmit the signal'],
  ['Survive the waves'],
  ['Protect the lifeboat', 'Steer between the green lights'],
  ['Complete training'],
]
for (const [id, map] of Object.entries(extra)) {
  titles[id] = map.title
  objectives[id] = map.tasks
}
titles[ARENA] = 'Crossfire'
titles[RANGE] = 'Firing Range'
objectives[ARENA] = ['First to 10 eliminations']
objectives[RANGE] = ['Hit the moving targets']
export const challenges = {
  0: ['Clean sweep', 'Finish the cargo deck with at least 50% accuracy.'],
  [PIER]: ['Ghost ship', 'Reach the pump hall without raising the alarm.'],
  1: ['Close quarters', 'Clear the pump room in under three minutes.'],
  4: ['Smooth water', 'Keep at least 80% of the lifeboat’s hull intact.'],
  [POINT]: ['Dead signal', 'Shoot both jammer cores from a distance.'],
  [ICE]: ['Perfect pitch', 'Match the signal on your first attempt.'],
  [FERRY]: ['Unbroken line', 'Finish with at least a third of your health.'],
  2: ['All hands', 'Find the three ship logs and make the final transmission.'],
}
export function radioStatus(s) {
  if (s.level === PIER || s.level === ICE)
    return s.story.alert
      ? 'Alarm raised'
      : s.detection > 0.08
        ? 'Suspicion  ' + Math.round(s.detection * 100) + '%'
        : 'Undetected'
  if (s.level === FERRY && s.phase === 1) {
    const percent = Math.round(((s.sled.z - 16) / 31) * 100)
    return percent + '%   /   ' + (s.sled.moving ? 'Stay in the circle' : 'Return to the circle')
  }
  return ''
}
export function nonCombat(s) {
  return (
    (s.map.stealth || (s.level === POINT && s.phase < 2) || (s.level === FERRY && s.phase === 1)) && !s.arcade
  )
}
// Aim at the nearest clear side of the moving battery. Its center is
// occupied, so targeting it can alternate between opposite grid cells.
export function escortPoint({ sled, p }) {
  const dx = p.x - sled.x,
    dz = p.z - sled.z
  if (Math.abs(dx) > Math.abs(dz)) return { x: sled.x + Math.sign(dx) * 2.25, z: sled.z }
  return { x: sled.x, z: sled.z + (dz > 0 ? 2.25 : -2.25) }
}
export function objectiveTarget(s) {
  if (s.sled && s.phase === 1) return [0, s.sled.z]
  return s.map.nodes[Math.min(s.phase, s.map.nodes.length - 1)]
}
