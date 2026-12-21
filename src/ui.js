import { titles, objectives } from './game'
import { order, tiers, ROOKIE } from './balance'
import { lessons } from './training'
import { crew } from './audio'
import lines from './dialogue.json'
import { sequence, extra, numberOf, PIER, ICE, FERRY, POINT, challenges, ARENA, RANGE } from './operation'
import { board } from './matches'
import { rank, awards, summary, challenge } from './career'
import { primaries, attachments, configureKit } from './loadout'
const symbols = {
  trophy: '<path d="M6 3h12v5a6 6 0 0 1-12 0V3zM6 5H2v2q0 5 5 5m11-7h4v2q0 5-5 5m-5 2v6m-5 1h10"/>',
  training:
    '<path d="M2 17h20M5 20h14M12 2v3M4 5l2 2m14-2-2 2"/><path d="M5 17a7 7 0 1 1 14 0M9 17a3 3 0 1 1 6 0"/>',
  shield: '<path d="M12 2 3.5 5v6c0 6 5 9.5 8.5 11 3.5-1.5 8.5-5 8.5-11V5zM8 12l3 3 5-6"/>',
  kit: '<path d="M2 7h20v12H2zM8 7V4h8v3M2 12h20M6 10v5m12-5v5"/>',
  campaign: '<path d="M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/><circle cx="12" cy="11" r="2"/>',
  hold: '<circle cx="12" cy="12" r="8"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/><circle cx="12" cy="12" r="1.3"/>',
  logs: '<path d="M2 5h7l3 3h10v12H2zM6 12h12M6 16h8"/>',
  cog: '<path d="M10 2h4l.8 3 2 .9 2.7-1.1 2 3.5-2.2 2v3.4l2.2 2-2 3.5-2.7-1.1-2 .9-.8 3h-4l-.8-3-2-.9-2.7 1.1-2-3.5 2.2-2v-3.4l-2.2-2 2-3.5L7.2 6l2-1Z"/><circle cx="12" cy="12" r="3.3"/>',
  keys: '<rect x="1" y="5" width="22" height="14" rx="1"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  exit: '<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
  sound: '<path d="M2 9h4l5-5v16l-5-5H2zM15 8q4 4 0 8m3-11q7 7 0 14"/>',
  quiet: '<path d="M2 9h4l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
  pause: '<path stroke-width="4" d="M7.5 4v16m9-16v16"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  back: '<path d="M18 5L7 12l11 7"/>',
  close: '<path d="M5 5l14 14m0-14L5 19"/>',
  check: '<path d="M3 12l6 6L21 5"/>',
  restart: '<path d="M3 3v6h6M4 9a9 9 0 1 1 0 7"/>',
  home: '<path d="M3 10l9-7 9 7v11H3zM9 21v-8h6v8"/>',
  grenade:
    '<path d="M10 8V4h5v4m-4-5h7l4 5M5 14h14M6 18h12M12 8v14"/><ellipse cx="12" cy="15" rx="7" ry="7"/>',
  swap: '<path d="M3 6h17v5H3zm1 8h17v5H4z"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1"/><path d="M4 12h4m8 0h4M12 4v4m0 8v4"/>',
  fire: '<path d="M6 18L4 8l4-5 4 5-2 10H6zm0 3h4m4-3L13 8l4-5 4 5-2 10h-5zm0 3h5"/>',
  blade: '<path d="M8 13L20 2l1 7-10 7zm-3-2l8 8m-5-4l-6 6"/>',
  jump: '<path d="M4 13L12 5l8 8M4 20l8-8 8 8"/>',
  down: '<path d="M4 7l8 8 8-8M3 20h18"/>',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="square">' +
  symbols[k] +
  '</svg>'
const mark = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>'
const cmd = (action, label, classes = '', ico = '') =>
  '<button class="' + classes + '" data-do="' + action + '">' + (ico ? icon(ico) : '') + label + '</button>'
const ic = (action, ico, title, cls = '') =>
  '<button data-do="' +
  action +
  '" class="ico ' +
  cls +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(ico) +
  '</button>'
const bar = () => '<div class="badging">' + mark + '<span>COASTAL RESCUE</span><em></em>UNIT 07</div>'
const back = () => cmd('back', 'Back', 'back', 'back')
const mainbutton = (a, l, k = 'play') => cmd(a, l + mark, 'cta', k)
const label = (l) => '<div class="kicker">' + l + '</div>'
const heading = (l) => '<h2>' + l + '</h2>'
const paragraph = (l) => '<p>' + l + '</p>'
const actions = (html) => '<div class="actions">' + html + '</div>'
const frame = (cls, content) => '<div class="page ' + cls + '">' + content + '</div>'
// Keep the live caption in view while the player scrolls a long debrief.
const report = (cls, content) => frame(cls + ' report', '<div class="reportBody">' + content + '</div>')
const photo = (j) => '<span class="face face' + j + '"></span>'
const stats = (s) =>
  '<dl class="stats">' +
  [
    ['Eliminations', s.kills],
    ['Headshots', s.heads],
    ['Accuracy', (s.shots ? Math.round((100 * s.hits) / s.shots) : 0) + '%'],
    ['Time', Math.floor(s.seconds / 60) + 'm ' + Math.floor(s.seconds % 60) + 's'],
  ]
    .map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>')
    .join('') +
  '</dl>'
export const chapters = [
  [
    'A1   /   Cargo deck',
    'Breakwater says the rig was evacuated last winter. Now a pirate signal is coming from aboard. Captain Ward has one order for you, Mina Rao. Silence it.',
    'Board the rig. Trace the signal.',
  ],
  [
    'B2   /   Pump room',
    'Your sister is alive. The sea is pouring into the lower decks and nineteen people are trapped behind a pressure door. Get them to the lifeboat.',
    'Restart both pumps.',
  ],
  [
    'C3   /   Flight deck',
    'Briggs has a rescue tug standing by. He needs the boat’s position. Breakwater has sent a final team to make sure no one hears it.',
    'Bring the beacon online. Defend it.',
  ],
  [
    'C3   /   Flight deck',
    'Stand your ground against escalating waves of Breakwater guards. Each wave restores health, reserve ammunition and grenades.',
    'Survive as long as you can.',
  ],
  [
    'Over the strait',
    'Hold back the patrol boats from the helicopter. Then take the wheel as Noor and steer nineteen people through the wreckage.',
    'Fire in bursts. Pilot the boat between the green lights.',
  ],
]
for (const [id, info] of Object.entries(extra)) chapters[id] = [info.place, info.brief, info.goal]
chapters[ARENA] = [
  'Flight deck   /   Offline',
  'You and five independent bots race to ten eliminations. Everyone respawns. Listen for footsteps and watch for crossfire.',
  'First to 10 wins.',
]
chapters[RANGE] = [
  'T1   /   Practice deck',
  'Practice with your equipped loadout or take the forty-five second challenge. Each hit brings up a fresh moving target. Your first shot starts the clock.',
  'No enemies. Unlimited reserve ammunition.',
]
export const endings = [
  [
    'A light in the swell',
    'The tug finds the boat. Nineteen people step ashore. By sunrise the rig has sunk, taking the only signed record of their captivity with it.',
    'fix',
    'found',
    'lie',
  ],
  [
    'The long search',
    'Thirty vessels hear the ledger. The inquiry opens before dawn. The search for the missing lifeboat continues. Then you hear two knocks.',
    'wide',
    'search',
    'dark',
  ],
  [
    'Both of us',
    'The tug reaches the boat in six minutes. On shore, nineteen workers walk into the inquiry carrying copies of Ward’s orders. Noor takes you to the memorial.',
    'both',
    'safe',
    'home',
    'last',
  ],
  [
    'On the record',
    'Ward gives his position and his name on an open channel. The tug brings all nineteen ashore. At the inquiry, Mina and Noor sit together in the front row. An orange rolls between them.',
    'witness',
    'confess',
    'orange',
    'winter',
  ],
]
const logs = [
  [
    'Ship’s clock',
    '02:13   /   Cargo deck',
    '“Radio clocks reset at every shift. If you want the time a thing really happened, check the winch. It’s older than the company.”',
    'Deck engineer’s pocket book',
  ],
  [
    'Pump register',
    '02:21   /   Pump room',
    '“Mina, it’s the fourteenth today. I scratched a little cake into the paint behind the valve. If they ever let you in, blow out the candles.”',
    'Noor, shift 218',
  ],
  [
    'Beacon header',
    '02:34   /   Flight deck',
    '“The emergency packet holds three time stamps. In combination, they can encode a position without touching the voice channel.”',
    'Relay service manual',
  ],
]
const bios = [
  [
    'Rescue Seven',
    'The last time she saw her little sister, they argued about who would get their father’s boat. Mina still pays for the mooring.',
  ],
  [
    'Pump engineer',
    'Noor fixes things by ear. She can pick a failing bearing out of a room full of running pumps. She taught Mina to tap messages through the wall.',
  ],
  [
    'Rescue command',
    'Ward pulled both sisters out of a capsized trawler twenty years ago. He taught Mina that a captain counts everyone twice.',
  ],
  [
    'Flight lead',
    'Cal Briggs has flown with Mina for eleven years. He keeps a pair of dry socks in the cockpit for the first person he pulls out of the water.',
  ],
]
function waves() {
  return (
    '<span class="waves" aria-hidden="true">' +
    Array.from(
      { length: 39 },
      (_, i) =>
        '<i style="--i:' +
        i +
        ';--h:' +
        (12 + Math.sin(i * 0.41) ** 2 * 72 * (0.22 + 0.78 * Math.cos(i * 1.3) ** 2)) +
        '%"></i>',
    ).join('') +
    '</span>'
  )
}
export function tools(opt) {
  let full = document.fullscreenElement
  return (
    ic('sound', opt.mute ? 'quiet' : 'sound', opt.mute ? 'Enable sound' : 'Mute sound') +
    (document.fullscreenEnabled
      ? ic('full', full ? 'exit' : 'full', full ? 'Exit full screen' : 'Full screen')
      : '')
  )
}
export function menu(opt, save, won, trained = false) {
  const first = !trained && !save && !won
  const tutorial = cmd(
    'tutorial',
    'Tutorial<small>' + (trained ? 'Replay' : 'Start here') + '</small>',
    'row practiceLink',
    'training',
  )
  let rain = Array.from(
    { length: 50 },
    (_, i) =>
      '<b style="--n:' +
      i +
      ';--x:' +
      ((i * 13.363) % 100) +
      '%;--speed:' +
      (0.8 + ((i * 3.53) % 1)) +
      's"></b>',
  ).join('')
  return frame(
    'front',
    '<div class="atmos" aria-hidden="true">' +
      rain +
      '</div>' +
      '<div class="top">' +
      bar() +
      '<div class="tools">' +
      tools(opt) +
      '</div></div>' +
      '<div class="hero"><h1>SALTLINE</h1><nav aria-label="Game modes">' +
      (first
        ? mainbutton('tutorial', 'Tutorial', 'training') + cmd('campaign', 'Campaign', 'row', 'campaign')
        : mainbutton('campaign', save ? 'Continue campaign' : 'Campaign', 'campaign') + tutorial) +
      cmd('select', 'Mission select', 'row', 'restart') +
      cmd('modes', 'More modes', 'row', 'hold') +
      cmd('records', 'Field records', 'row', 'logs') +
      '</nav></div><footer><div>' +
      cmd('settings', 'Settings', 'sub', 'cog') +
      cmd('controls', 'Controls', 'sub', 'keys') +
      '</div>' +
      '<button class="signal" data-do="signal" aria-label="Play distress call"><span class="radioPlay">' +
      icon('play') +
      '</span><span>Distress call<small>156.800 MHz</small></span>' +
      waves() +
      '</button></footer>',
  )
}
export function difficultyCopy(id, level, ongoing = false) {
  if (level === 4)
    return {
      Rookie: 'Hull repairs, steering assistance and a cooler gun.',
      Story: 'Fewer boats, faster cooling and repairs between waves.',
      Regular: 'Eight patrol boats. Fire short bursts to avoid overheating.',
      Veteran: 'The hull takes heavy damage. Keep an eye on the heat gauge.',
    }[tiers[id].name]
  if (level === ARENA)
    return [
      'Patient bots with slower reactions.',
      'Bots trade fire and pursue opponents.',
      'Accurate bots with quick reactions.',
      'A gentle first match. More time to aim.',
    ][id]
  if (level === 3)
    return ongoing && id === ROOKIE
      ? 'Slower guards and more time to recover. You can still fall.'
      : tiers[id].survival
  if ((level !== 0 || ongoing) && id === ROOKIE)
    return 'A rescue shield keeps you alive. Reload as often as you need.'
  return tiers[id].help
}
function difficulties(id, level, ongoing = false) {
  const bars = (n) =>
    '<i class="tierBars" aria-hidden="true">' +
    [1, 2, 3, 4].map((i) => '<b class="' + (i <= n ? 'filled' : '') + '"></b>').join('') +
    '</i>'
  return (
    '<fieldset class="tiers"><legend>Difficulty</legend><div class="segments">' +
    order
      .map(
        (value, i) =>
          '<button aria-pressed="' +
          (id === value) +
          '" data-do="diff' +
          value +
          '">' +
          bars(i + 1) +
          tiers[value].name +
          '</button>',
      )
      .join('') +
    '</div><p class="tierCopy" role="status">' +
    difficultyCopy(id, level, ongoing) +
    '</p></fieldset>'
  )
}

export function lessonBanner({ step, title, btn, detail }) {
  return (
    '<div class="course"><span>Tutorial &nbsp; / &nbsp; ' +
    (step + 1) +
    ' of ' +
    lessons.length +
    '</span><i>' +
    lessons
      .map((_, i) => '<b class="' + (i < step ? 'passed' : i === step ? 'current' : '') + '"></b>')
      .join('') +
    '</i></div><strong>' +
    title +
    '</strong><div class="teaching"><kbd>' +
    btn +
    '</kbd>' +
    detail +
    '</div>'
  )
}

export function brief(level, opt, save, best, touch) {
  let [place, story, objective] = chapters[level],
    checkpoint = save && save.phase > 0
  if (checkpoint && level === 4)
    story =
      'You are Noor. Steer the lifeboat through nine gaps in the wreckage. ' +
      (touch
        ? 'Use the stick to steer and set speed.'
        : 'Steer with A and D. Use W to speed up and S to slow down.')
  let title = titles[level]
  let diff =
    level === RANGE
      ? '<p class="tierCopy">Personal best &nbsp; / &nbsp; ' + best + ' targets</p>'
      : difficulties(
          level === ARENA ? opt.botDifficulty : level === 3 ? opt.holdDifficulty : opt.difficulty,
          level,
          checkpoint,
        )
  return frame(
    'detail brief mission' + level,
    back() +
      (level === 4 ? '' : cmd('controls', 'Controls', 'briefKeys sub', 'keys')) +
      '<div class="briefbody">' +
      label(
        (level === ARENA
          ? 'Free-for-all'
          : level === RANGE
            ? 'Training'
            : level === 3
              ? 'Survival'
              : 'Campaign &nbsp; / &nbsp; ' + numberOf(level) + ' of 08') +
          ' &nbsp; &nbsp; ' +
          place,
      ) +
      heading(title) +
      paragraph(story) +
      '<div class="objective"><i></i>' +
      (checkpoint ? 'Checkpoint &nbsp; / &nbsp; ' + objectives[level][save.phase] : objective) +
      '</div>' +
      (level === 3 && best ? '<div class="best">Best score &nbsp; ' + best + '</div>' : '') +
      diff +
      actions(
        mainbutton(
          'deploy',
          level === RANGE ? 'Timed run' : level === ARENA ? 'Start match' : checkpoint ? 'Resume' : 'Deploy',
        ) +
          (level === RANGE ? cmd('free', 'Free practice', 'sub', 'training') : '') +
          (level === 4
            ? cmd('controls', 'Controls', 'sub', 'keys')
            : cmd(
                'kit',
                '<span>Loadout<small>' + primaries[opt.primary].name + '</small></span>',
                'sub kitButton',
                'kit',
              )),
      ) +
      '<p class="tip">' +
      (level === 4
        ? touch
          ? 'Drag to aim and hold fire. Release to cool the gun.'
          : 'Mouse to track. Hold fire for a burst. Right click to zoom.'
        : touch
          ? 'Move with the left stick. Drag on the right to look.'
          : 'WASD to move. Mouse to look. Esc or P to pause.') +
      '</p></div>',
  )
}
export function specification(i, mod = 0) {
  const w = configureKit(i, mod)
  return (
    label('Primary 0' + (i + 1) + ' &nbsp; / &nbsp; ' + w.type) +
    heading(w.name) +
    paragraph(mod ? attachments[mod].desc : w.note) +
    '<dl class="stats">' +
    [
      ['Magazine', w.max],
      ['Reserve', w.stock],
      ['Reload', w.reload + 's'],
    ]
      .map(([l, n]) => '<div><dt>' + l + '</dt><dd>' + n + '</dd></div>')
      .join('') +
    '</dl>'
  )
}
export function locker(index, mod, c) {
  return frame(
    'locker',
    '<header>' +
      back() +
      bar() +
      '</header>' +
      '<div class="displayCase"><div class="spec" aria-live="polite">' +
      specification(index, mod) +
      '</div>' +
      '<div class="turntable"><canvas id="weapon" aria-label="Weapon inspection"></canvas><span>↔ &nbsp; Drag to rotate</span></div></div>' +
      '<div class="mods"><span>Attachment<small>' +
      c.xp +
      ' XP</small></span>' +
      attachments
        .map(
          (v, j) =>
            '<button data-do="mod' +
            j +
            '" aria-pressed="' +
            (mod === j) +
            '" ' +
            (v.xp > c.xp ? 'disabled' : '') +
            '>' +
            v.name +
            (c.xp < v.xp ? '<small>' + icon('lock') + v.xp + ' XP</small>' : '') +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="rack"><div><div class="segments">' +
      primaries
        .map(
          (w, j) =>
            '<button data-do="gun' + j + '" aria-pressed="' + (j === index) + '">' + w.name + '</button>',
        )
        .join('') +
      '</div><small>Also equipped &nbsp; / &nbsp; Osprey 12 &nbsp; + &nbsp; 3 grenades</small></div>' +
      mainbutton('equip', 'Equip', 'check') +
      '</div>',
  )
}
export function overlay(mode, o, s, from, touch, controller) {
  if (mode === 'rescue')
    return report(
      'detail decision rescueCall',
      label('The Narrows &nbsp; / &nbsp; Decision') +
        heading('One pass') +
        paragraph(
          'Ward is stranded on the landing pad. Briggs has fuel for a single pass. Who gets the helicopter?',
        ) +
        '<div class="choices">' +
        cmd(
          'saveWard',
          '<span>Lift Ward<small>Save the captain. He can testify on the radio. You’ll cross the ferry without air cover.</small></span>',
          '',
          'shield',
        ) +
        cmd(
          'saveFuel',
          '<span>Cover the ferry<small>Mark Ward for the tug. Briggs will support your crossing. Ward cannot testify.</small></span>',
          '',
          'hold',
        ) +
        '</div>',
    )
  if (mode === 'settings') {
    const slider = (name, title, lo, hi, unit = '') =>
      '<label class="setting">' +
      title +
      '<input type="range" name="' +
      name +
      '" min="' +
      lo +
      '" max="' +
      hi +
      '" value="' +
      o[name] +
      '"><output>' +
      o[name] +
      unit +
      '</output></label>'
    const check = (name, title) =>
      '<label class="setting">' +
      title +
      '<input type="checkbox" name="' +
      name +
      '" ' +
      (o[name] ? 'checked' : '') +
      '></label>'
    return frame(
      'detail sheet',
      back() +
        '<div class="sheetBody">' +
        heading('Settings') +
        slider('sensitivity', 'Look sensitivity', 10, 180) +
        slider('fov', 'Field of view', 70, 105, '°') +
        '<label class="setting"><span>Renderer <small id="driver">' +
        (document.documentElement.dataset.renderer || 'Auto') +
        '</small></span><select name="renderer">' +
        ['Auto', 'WebGPU preferred', 'WebGL 2', 'Software']
          .map(
            (t, i) =>
              '<option value="' + i + '" ' + (o.renderer === i ? 'selected' : '') + '>' + t + '</option>',
          )
          .join('') +
        '</select></label>' +
        '<label class="setting">Graphics<select name="quality">' +
        ['Adaptive', 'Performance', 'High']
          .map(
            (t, i) =>
              '<option value="' + i + '" ' + (i === o.quality ? 'selected' : '') + '>' + t + '</option>',
          )
          .join('') +
        '</select></label>' +
        slider('volume', 'Master volume', 0, 100) +
        slider('music', 'Music', 0, 100) +
        slider('voice', 'Radio volume', 0, 100) +
        check('subs', 'Subtitles') +
        check('assist', 'Aim assist') +
        check('guidance', 'Route markers on Rookie and Story') +
        check('motion', 'Camera motion & rain') +
        check('invert', 'Invert vertical look') +
        check('stats', 'Show frame rate') +
        cmd('reset', 'Restore defaults', 'sub', 'restart') +
        '</div>',
    )
  }
  if (mode === 'controls') {
    const bindings = controller
      ? [
          ['Left stick', 'Move • press to sprint'],
          ['Right stick', 'Look • press for melee'],
          ['LT / RT', 'Aim / fire'],
          ['A / B', 'Jump or climb / crouch or slide'],
          ['X / Y', 'Reload / switch weapon'],
          ['LB / RB', 'Grenade / use or collect'],
          ['Menu', 'Pause'],
          ['Left stick', 'Steer the lifeboat and set speed'],
          ['D-pad', 'Navigate menus'],
        ]
      : touch
        ? [
            ['Left stick', 'Move • push all the way to sprint'],
            ['Drag right side', 'Look around'],
            ['Bullets', 'Hold to fire • drag to aim'],
            ['Reticle', 'Toggle sights'],
            ['Circular arrow', 'Reload'],
            ['Two bars', 'Switch weapon'],
            ['Knife', 'Melee'],
            ['Grenade', 'Throw grenade'],
            ['Down', 'Crouch • slide during a sprint'],
            ['Up', 'Jump • move forward to climb low crates'],
            ['Use', 'Activate nearby equipment'],
            ['Left stick', 'Steer the lifeboat and set speed'],
          ]
        : [
            ['W A S D', 'Move'],
            ['Mouse', 'Look around'],
            ['Left click', 'Fire'],
            ['Right click', 'Aim down sights'],
            ['R', 'Reload'],
            ['Q / 1 / 2 / Wheel', 'Switch weapon'],
            ['G', 'Throw grenade'],
            ['V', 'Melee'],
            ['E', 'Use / collect'],
            ['Shift', 'Sprint'],
            ['C', 'Crouch • slide during a sprint'],
            ['Space', 'Jump • move forward to climb low crates'],
            ['Arrows', 'Keyboard look'],
            ['F / Z', 'Fire / aim with keys'],
            ['Esc / P', 'Pause'],
            ['A D / W S', 'Steer the lifeboat / set speed'],
          ]
    return frame(
      'detail sheet',
      back() +
        '<div class="sheetBody">' +
        heading('Controls') +
        '<dl class="bindings">' +
        bindings.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
        '</dl>' +
        paragraph(
          controller
            ? 'Press A to select and B to go back. Crouch at a low crate and aim to peek over it.'
            : touch
              ? 'Crouch at a low crate to take cover. Tap Aim to peek over it.'
              : 'Crouch by a low crate and aim to peek. If mouse capture is blocked, drag to look and press F to fire. On Rookie, press E to face the route or a guard when prompted.',
        ) +
        '</div>',
    )
  }
  if (mode === 'new') {
    return frame(
      'detail dark',
      label('Campaign') +
        heading('Start over?') +
        paragraph(
          'Deploying again from Dead Air will replace your checkpoint. Recovered records and Holdout scores stay in your archive.',
        ) +
        actions(mainbutton('confirm', 'Start over', 'restart') + cmd('back', 'Cancel', 'sub')),
    )
  }
  if (mode === 'trained')
    return report(
      'detail dark qualified',
      label('Tutorial &nbsp; / &nbsp; 6 of 6 complete') +
        heading('Ready for the rig') +
        paragraph(
          'Take the same controls into the campaign. Rookie adds a rescue shield and a route to each objective.',
        ) +
        '<nav>' +
        mainbutton('rookie', 'Campaign on Rookie', 'campaign') +
        cmd('tutorial', 'Practice again', 'row', 'restart') +
        cmd('home', 'Main menu', 'row', 'home') +
        '</nav>',
    )
  if (mode === 'board') {
    const result = board(s)
    return report(
      'detail dark board',
      label('Crossfire &nbsp; / &nbsp; Match complete') +
        heading(s.match.winner === 0 ? 'Victory' : s.match.winner < 0 ? 'Draw' : result[0].name + ' wins') +
        '<table><thead><tr><th>Player</th><th>Eliminations</th><th>Deaths</th></tr></thead><tbody>' +
        result
          .map(
            (q) =>
              '<tr class="' +
              (!q.id ? 'won' : '') +
              '"><td>' +
              q.name +
              (!q.id ? ' &nbsp; / &nbsp; You' : '') +
              '</td><td>' +
              q.kills +
              '</td><td>' +
              q.deaths +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table>' +
        reward(s) +
        actions(
          mainbutton('retry', 'Rematch', 'restart') +
            cmd('briefing', 'Loadout & rules', 'sub', 'kit') +
            cmd('home', 'Main menu', 'sub', 'home'),
        ),
    )
  }
  if (mode === 'rangeScore')
    return report(
      'detail dark rangeScore',
      label('Firing range &nbsp; / &nbsp; 45 seconds') +
        heading(s.range.hits + ' targets') +
        paragraph(
          s.stats.shots +
            ' shots fired with ' +
            Math.round((s.range.hits / Math.max(1, s.stats.shots)) * 100) +
            '% accuracy.',
        ) +
        reward(s) +
        actions(
          mainbutton('retry', 'Try again', 'restart') +
            cmd('briefing', 'Loadout', 'sub', 'kit') +
            cmd('home', 'Main menu', 'sub', 'home'),
        ),
    )
  if (globalThis.SALTLINE_ONLINE && mode === 'endRun')
    return frame(
      'detail dark qualified',
      label('Holdout &nbsp; / &nbsp; Wave ' + s.wave) +
        heading('End this run?') +
        paragraph('Finish with ' + s.stats.score + ' points. Your score stays private until you post it.') +
        '<nav>' + mainbutton('resume', 'Keep playing', 'play') +
        cmd('bank', 'Finish run', 'row', 'check') + '</nav>',
    )
  if (mode === 'pause') {
    const training = s.training
    return frame(
      'detail dark paused' + (training ? ' practicePause' : ''),
      label(
        s.match
          ? 'Offline match &nbsp; / &nbsp; Crossfire'
          : s.range
            ? 'Firing range &nbsp; / &nbsp; ' + (s.range.free ? 'Practice' : 'Timed')
            : training
              ? 'Tutorial &nbsp; / &nbsp; Practice deck'
              : (s.arcade ? 'Holdout' : 'Campaign') + ' &nbsp; / &nbsp; ' + titles[s.arcade ? 3 : s.level],
      ) +
        heading('Paused') +
        paragraph(
          s.match
            ? 'You &nbsp; ' +
                s.match.slots[0].kills +
                ' &nbsp; / &nbsp; Leader &nbsp; ' +
                board(s)[0].name +
                ' &nbsp; ' +
                board(s)[0].kills
            : s.range
              ? s.range.hits + ' targets hit'
              : training
                ? lessons[training.step]
                : s.arcade
                  ? 'Wave ' + s.wave
                  : objectives[s.level][s.phase],
        ) +
        (training || s.range
          ? ''
          : difficulties(s.opt.difficulty, s.match ? ARENA : s.arcade ? 3 : s.level, true)) +
        '<nav>' +
        mainbutton('resume', 'Resume') +
        (globalThis.SALTLINE_ONLINE && s.arcade && !s.match && s.stats.score > 0
          ? cmd('endRun', 'End run', 'row', 'trophy')
          : '') +
        (training
          ? cmd('rookie', 'Skip to campaign', 'row', 'campaign')
          : s.range
            ? cmd('briefing', 'Change loadout', 'row', 'kit')
            : '') +
        cmd('settings', 'Settings', 'row', 'cog') +
        cmd('controls', 'Controls', 'row', 'keys') +
        cmd(
          training ? 'tutorial' : 'retry',
          training
            ? 'Restart tutorial'
            : s.match
              ? 'Restart match'
              : s.range
                ? 'Restart practice'
                : s.arcade
                  ? 'Retry'
                  : 'Restart checkpoint',
          'row',
          'restart',
        ) +
        cmd('home', 'Main menu', 'row', 'home') +
        '</nav>',
    )
  }
  if (mode === 'dead') {
    return frame(
      'detail dark defeated',
      label(
        (s.arcade ? 'Wave ' + s.wave + ' &nbsp; / &nbsp; ' + s.stats.score + ' points' : titles[s.level]) +
          ' &nbsp; / &nbsp; ' +
          tiers[s.opt.difficulty].name,
      ) +
        heading(s.banked ? 'Run complete' : s.arcade ? 'Deck overrun' : 'Signal lost') +
        stats(s.stats) +
        reward(s) +
        (s.opt.difficulty !== ROOKIE && !s.banked
          ? paragraph(
              s.arcade
                ? 'Rookie starts with one guard and slower attacks.'
                : 'Keep this checkpoint and try Rookie with a rescue shield.',
            )
          : '') +
        actions(
          mainbutton('retry', s.arcade ? 'Retry' : 'Retry checkpoint', 'restart') +
            (s.opt.difficulty !== ROOKIE ? cmd('easier', 'Retry on Rookie', 'sub easier', 'shield') : '') +
            cmd('briefing', 'Briefing', 'sub', 'campaign') +
            cmd('home', 'Main menu', 'sub', 'home'),
        ),
    )
  }
  if (mode === 'cleared') {
    return report(
      'detail dark complete result' + s.level,
      label('Mission ' + numberOf(s.level) + ' &nbsp; / &nbsp; Complete') +
        heading(titles[s.level]) +
        stats(summary(s)) +
        reward(s) +
        actions(mainbutton('next', 'Next mission') + cmd('home', 'Main menu', 'sub', 'home')),
    )
  }
  if (mode === 'choice') {
    let secret = s.logs.length === 3
    return report(
      'detail dark decision',
      label('Flight deck &nbsp; / &nbsp; 02:41 UTC') +
        heading('One last burst') +
        paragraph('A single transmission before the battery dies. Who gets the signal?') +
        '<div class="choices">' +
        [
          ['Guide the tug', 'Send the lifeboat’s position to Briggs. The ledger goes down with the rig.'],
          ['Broadcast the ledger', 'Expose Breakwater to the fleet. Leave the tug to search without a fix.'],
          [
            'Encode both',
            secret
              ? 'Use the time stamps to include coordinates in the broadcast.'
              : 'Requires all three ship logs. You have ' + s.logs.length + '.',
          ],
          ...(s.story.ward === 1
            ? [['Put Ward on air', 'Ask the captain to testify and guide the tug.']]
            : []),
        ]
          .map(
            ([t, b], i) =>
              '<button data-do="end' +
              i +
              '" ' +
              (i === 2 && !secret ? 'disabled' : '') +
              '>' +
              (i === 2 && !secret ? icon('lock') : icon('sound')) +
              '<span>' +
              t +
              '<small>' +
              b +
              '</small></span></button>',
          )
          .join('') +
        '</div>',
    )
  }
}
// The logbook is arranged by story beat. Only transmissions reached in play are listed.
export const recordings = [
  ['02:10', 'Distress call', 'mayday'],
  ['02:13', 'Orders from Ward', 'orders', 'drop', 'look'],
  ['02:15', 'Two knocks', 'taps', 'ghost', 'wall'],
  ['02:18', 'The winch', 'order', 'brake', 'cold'],
  ['02:19', 'Sunday calls', 'pier', 'pierReply', 'pierOff', 'pierRed'],
  ['02:20', 'Initials', 'pierKey', 'pierKey2', 'pierOut', 'pierIn'],
  ['02:21', 'Flood line', 'water', 'guide'],
  ['02:23', 'The ledger', 'ledger', 'mine', 'fear', 'truth'],
  ['02:26', 'Through the glass', 'door', 'porch', 'kept', 'leave'],
  ['02:27', 'Nineteen aboard', 'board', 'pump'],
  ['02:29', 'Door gun', 'pickup', 'chase', 'boat', 'wake'],
  ['02:30', 'Both hands', 'helm', 'helmGuide', 'helmCall', 'helmReply', 'helmTurn', 'helmHome', 'helmHold'],
  ['02:31', 'The squall', 'boats', 'lost', 'back'],
  ['02:32', 'The call', 'coast', 'coastMina', 'coastDown', 'coastIn', 'coastCall', 'coastName', 'coastWard'],
  ['02:33', 'One pass', 'spared', 'aboard', 'decoy', 'abandon'],
  ['02:34', 'The twentieth name', 'ice', 'iceMemory', 'tape', 'tape2', 'tape3'],
  ['02:35', 'Recorded orders', 'tapePlay', 'tapePlay2', 'tapePlay3', 'iceExit', 'iceWake'],
  ['02:36', 'Lena', 'winch', 'winch2', 'tow', 'tow2', 'wing', 'onboard'],
  ['02:37', 'At the bow', 'arrived', 'arrived2', 'flight', 'flight2'],
  ['02:38', 'The beacon', 'beacon', 'swarm', 'cover'],
  ['02:38', 'Last stand', 'half', 'evac'],
  ['02:41', 'One last burst', 'choice', 'warn', 'call', 'reply'],
  ...endings.map(([title, body, ...keys]) => ['02:42', title, ...keys]),
  ['A1', 'Ship’s clock', 'log0'],
  ['B2', 'Pump register', 'log1'],
  ['C3', 'Beacon header', 'log2'],
]
export const recordedLines = (profile, i) => recordings[i].slice(2).filter((k) => profile.archive.includes(k))
function library(profile) {
  const list = recordings
    .map(([time, title], i) => {
      const received = recordedLines(profile, i)
      if (!received.length) return ''
      const text = received
        .map((k) => {
          const [actor, line] = lines[k]
          return (
            '<div data-line="' +
            k +
            '">' +
            photo(actor) +
            '<p><strong>' +
            crew[actor] +
            '</strong>' +
            line +
            '</p></div>'
          )
        })
        .join('')
      return (
        '<section class="tape"><button data-do="tape' +
        i +
        '" aria-expanded="false"><time>' +
        time +
        '</time>' +
        '<span>' +
        title +
        '</span><i>' +
        icon('play') +
        '</i></button><div class="transcript" hidden>' +
        text +
        '</div></section>'
      )
    })
    .join('')
  return (
    '<div class="tapes">' +
    list +
    '</div>' +
    (profile.archive.length === 1 ? paragraph('New conversations appear as you play the campaign.') : '')
  )
}
export function records(tab, profile) {
  return frame(
    'detail records' + (tab === 3 ? ' radioLibrary' : ''),
    back() +
      '<div class="recordBody">' +
      heading('Field records') +
      '<div class="segments">' +
      ['Crew', 'Ship logs', 'Endings', 'Radio', 'Career']
        .map((n, i) => '<button aria-pressed="' + (tab === i) + '" data-do="tab' + i + '">' + n + '</button>')
        .join('') +
      '</div>' +
      (tab === 4
        ? careerPage(profile.career)
        : tab === 3
          ? library(profile)
          : '<div class="entries">' +
            (tab === 0
              ? bios
                  .map(
                    ([role, b], i) =>
                      '<article>' +
                      photo(i) +
                      '<div>' +
                      label(role) +
                      '<h3>' +
                      crew[i] +
                      '</h3>' +
                      paragraph(b) +
                      '</div></article>',
                  )
                  .join('')
              : (tab === 1 ? logs : endings)
                  .map(([title, a, b, c], i) => {
                    let seen = (tab === 1 ? profile.logs : profile.endings).includes(i)
                    return (
                      '<article><div>' +
                      label(tab === 1 ? a : 'Transmission 0' + (i + 1)) +
                      '<h3>' +
                      (seen
                        ? title
                        : icon('lock') + ' &nbsp; ' + (tab === 1 ? 'Not recovered' : 'Undiscovered')) +
                      '</h3>' +
                      paragraph(
                        seen
                          ? tab === 1
                            ? b
                            : a
                          : tab === 1
                            ? 'Find the gold data drive during ' + titles[i] + '.'
                            : 'Complete the campaign to reveal this outcome.',
                      ) +
                      (seen && tab === 1 ? '<small>' + c + '</small>' : '') +
                      '</div></article>'
                    )
                  })
                  .join('')) +
            '</div>') +
      '</div>',
  )
}
export function finale(i, s) {
  let [t, p] = endings[i]
  return report(
    'detail finale ending' + i,
    '<div class="last">' +
      label('Campaign complete &nbsp; / &nbsp; Ending 0' + (i + 1)) +
      heading(t) +
      paragraph(p) +
      stats(s.stats) +
      reward(s) +
      actions(mainbutton('home', 'Main menu', 'home') + cmd('records', 'Field records', 'sub', 'logs')) +
      '</div>',
  )
}
export function captionHTML([who, line], subs) {
  return (
    photo(who) +
    '<div><strong>' +
    crew[who] +
    '</strong>' +
    (subs ? '<span>' + line + '</span>' : waves()) +
    '</div>'
  )
}
export const pauseButton = ic('pause', 'pause', 'Pause game', 'pause')
export const touchPad =
  '<div id="pad"><i></i></div>' +
  [
    ['shoot', 'fire', 'Fire'],
    ['swap', 'swap', 'Change weapon'],
    ['aim', 'aim', 'Aim'],
    ['grenade', 'grenade', 'Grenade'],
    ['melee', 'blade', 'Melee'],
    ['jump', 'jump', 'Jump'],
    ['crouch', 'down', 'Crouch'],
    ['reload', 'restart', 'Reload'],
    ['use', 'check', 'Use'],
  ]
    .map(([a, k, l]) => ic(a, k, l, 'padBtn ' + a))
    .join('')

function reward(s) {
  const r = s.earned
  if (!r) return ''
  const challengeTitle = !s.arcade && challenges[s.level] && challenge(s) ? challenges[s.level][0] : ''
  return (
    '<div class="earned"><span>+' +
    r.xp +
    ' XP</span>' +
    (globalThis.SALTLINE_ONLINE && (s.arcade || s.match || (s.range && !s.range.free)) ? rankLink() : '') +
    [r.promotion, challengeTitle, ...r.won]
      .filter(Boolean)
      .map((t) => '<em>' + icon('check') + t + '</em>')
      .join('') +
    '</div>'
  )
}
function careerPage(c) {
  const badge = rank(c)
  return (
    '<div class="career"><header>' +
    icon('shield') +
    '<div><h3>' +
    badge.name +
    '</h3><small>' +
    c.xp +
    ' XP' +
    (badge.next ? ' &nbsp; / &nbsp; ' + badge.next + ' XP' : '') +
    '</small></div><progress max="1" value="' +
    badge.progress +
    '"></progress></header>' +
    stats(c) +
    '<p>' +
    c.wins +
    ' / ' +
    c.matches +
    ' Crossfire wins &nbsp; · &nbsp; Best wave ' +
    c.wave +
    ' &nbsp; · &nbsp; Range best ' +
    c.range +
    '</p>' +
    label('Commendations &nbsp; / &nbsp; ' + c.badges.length + ' of ' + awards.length) +
    '<div class="commend">' +
    awards
      .map(
        ([t, d], i) =>
          '<div class="' +
          (c.badges.includes(i) ? 'won' : '') +
          '">' +
          icon(c.badges.includes(i) ? 'check' : 'lock') +
          '<span>' +
          t +
          '<small>' +
          d +
          '</small></span></div>',
      )
      .join('') +
    '</div></div>'
  )
}
export function selection(c, selected, hasSave) {
  return frame(
    'operationSelect mission' + selected,
    back() +
      '<div class="selectBody"><div class="roster">' +
      heading('Mission select') +
      '<div class="chapters">' +
      sequence
        .map((id, j) => {
          const done = c.challenges.includes(id)
          return (
            '<button data-do="pick' +
            id +
            '" aria-pressed="' +
            (selected === id) +
            '"><b>0' +
            (j + 1) +
            '</b><span>' +
            titles[id] +
            '</span>' +
            (done ? icon('shield') : c.done.includes(id) ? icon('check') : '') +
            '</button>'
          )
        })
        .join('') +
      '</div></div><div class="dossier" aria-live="polite">' +
      missionPage(selected, c) +
      '</div></div>' +
      (hasSave ? cmd('new', 'New campaign', 'sub resetRun', 'restart') : ''),
  )
}
export function missionPage(id, c) {
  const earned = c.challenges.includes(id)
  const [name, goal] = challenges[id]
  return (
    label(numberOf(id) + ' &nbsp; / &nbsp; ' + chapters[id][0]) +
    heading(titles[id]) +
    '<div class="challenge ' +
    (earned ? 'won' : '') +
    '">' +
    icon('shield') +
    '<span>' +
    name +
    '<small>' +
    goal +
    '</small></span></div>' +
    '<span class="bestTime">' +
    (earned ? 'Challenge complete' : c.done.includes(id) ? 'Mission complete' : 'Mission challenge') +
    (c.best[id] ? ' &nbsp; / &nbsp; ' + Math.floor(c.best[id] / 60) + 'm ' + (c.best[id] % 60) + 's' : '') +
    '</span>' +
    mainbutton('replay' + id, 'Briefing') +
    '<small class="protect">Mission select keeps your campaign checkpoint.</small>'
  )
}
const rankLink = () => cmd('rankings', 'Leaderboard', 'sub rankLink', 'trophy')
export function rankings() {
  return frame('detail rankings', back() + '<div class="standings"></div>')
}
export function modes(data) {
  const c = data.career,
    b = rank(c)
  return frame(
    'detail modes',
    back() +
      '<div class="modeList">' +
      (globalThis.SALTLINE_ONLINE
        ? '<div class="rankHeader">' + heading('More modes') + rankLink() + '</div>'
        : label('Offline play') + heading('More modes')) +
      '<div class="choices">' +
      cmd(
        'arena',
        '<span>Crossfire<small>You against five bots. First to 10 wins.</small></span>',
        '',
        'hold',
      ) +
      cmd(
        'hold',
        '<span>Holdout<small>Survive escalating waves.' +
          (data.best ? ' Best score ' + data.best + '.' : '') +
          '</small></span>',
        '',
        'shield',
      ) +
      cmd(
        'range',
        '<span>Firing range<small>Free practice or a 45-second challenge.</small></span>',
        '',
        'training',
      ) +
      cmd(
        'career',
        '<span>Career<small>' +
          b.name +
          ' &nbsp; / &nbsp; ' +
          c.xp +
          ' XP &nbsp; / &nbsp; ' +
          c.badges.length +
          ' commendations</small></span>',
        '',
        'logs',
      ) +
      '</div></div>',
  )
}
export function incoming(level) {
  return (
    '<div id="arrival" role="status"><div><i></i><i></i><i></i></div><strong>' +
    titles[level] +
    '</strong><span>Preparing scene</span></div>'
  )
}
