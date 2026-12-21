import { ICE } from './operation'
import lines from './dialogue.json'
import { assets } from './engine'
import { clamp, sin, PI, random } from './geometry'

export const crew = ['Mina Rao', 'Noor Rao', 'Capt. Ward', 'Briggs']
let ac,
  master,
  bus,
  hearing,
  reflection,
  lastCasing = 0,
  music,
  radio,
  ambience,
  noise,
  engine,
  motor,
  voiceStart = 0,
  voices = {},
  queue = [],
  active = null,
  elapsed = 0,
  source
let beat = 0,
  clock = 0,
  wind,
  rotor,
  lowPulse = 0,
  muted = false,
  paused = false
let opt,
  caption,
  waiting = 0
const node = (type, parent) => {
  let obj = ac['create' + type]()
  obj.connect(parent)
  return obj
}
function gain(parent, v) {
  let n = node('Gain', parent)
  n.gain.value = v
  return n
}
function filter(parent, type, hz, q = 0.65) {
  let n = node('BiquadFilter', parent)
  n.type = type
  n.frequency.value = hz
  n.Q.value = q
  return n
}
function pan(parent, v) {
  if (!v || !ac.createStereoPanner) return parent
  let n = node('StereoPanner', parent)
  n.pan.value = v
  return n
}
function amp(parent, t, duration, level, fade = 0.002) {
  let n = gain(parent, 0)
  n.gain.setValueAtTime(0, t)
  n.gain.linearRampToValueAtTime(level, t + fade)
  n.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  return n
}
function tone(to, t, hz, end, d, v, type = 'sine', attack) {
  let n = node('Oscillator', amp(to, t, d, v, attack))
  n.type = type
  n.frequency.setValueAtTime(hz, t)
  n.frequency.exponentialRampToValueAtTime(end, t + d)
  n.start(t)
  n.stop(t + d + 0.015)
}
function hiss(to, t, freq, d, v, q = 0.6, type = 'lowpass') {
  let n = node('BufferSource', filter(amp(to, t, d, v), type, freq, q))
  n.buffer = noise
  n.start(t, random() * 1.7, d + 0.02)
}
function snap(to, t, k) {
  hiss(to, t, 6300, 0.048, k * 0.4)
  tone(to, t, 1350, 510, 0.054, k * 0.18, 'triangle')
  hiss(to, t + 0.017, 2400, 0.068, k * 0.6, 2, 'bandpass')
}
export function configure(settings, update) {
  opt = settings
  caption = update
  if (!ac) return
  master.gain.setTargetAtTime(muted ? 0 : settings.volume / 100, ac.currentTime, 0.017)
  music.gain.setTargetAtTime(settings.music / 100, ac.currentTime, 0.07)
  radio.gain.setTargetAtTime((settings.voice / 100) * 1.86, ac.currentTime, 0.045)
  if (active) caption(active, lines[active])
}
export function mute(v) {
  muted = v
  configure(opt, caption)
}
export function unlock() {
  if (ac) {
    if (ac.state !== 'running') ac.resume().catch(() => {})
    return
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)()
    // Allow headroom when the score, a close shot and the voice bus peak together.
    let comp = node('DynamicsCompressor', gain(ac.destination, 0.82))
    comp.threshold.value = -13
    comp.ratio.value = 6
    comp.knee.value = 10
    comp.attack.value = 0.004
    master = gain(comp, 0.8)
    hearing = filter(master, 'lowpass', 18000, 0.58)
    bus = gain(hearing, 0.83)
    // The walls of the pump room give a short pair of stereo reflections.
    // A separate send keeps dialogue clear while nearby blasts muffle effects.
    reflection = gain(hearing, 0)
    for (const [delay, side, level] of [
      [0.037, -0.49, 0.88],
      [0.062, 0.55, 0.69],
      [0.133, -0.11, 0.39],
    ]) {
      const echo = node('Delay', pan(gain(reflection, level), side))
      echo.delayTime.value = delay
      bus.connect(filter(echo, 'lowpass', 3100))
    }
    music = gain(master, 0.6)
    ambience = gain(master, 0.7)
    radio = gain(master, 1.43)
    noise = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate)
    let data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
    rotor = gain(ambience, 0)
    const rotorTone = filter(rotor, 'lowpass', 180)
    const vibration = node('Oscillator', rotorTone)
    vibration.type = 'sawtooth'
    vibration.frequency.value = 34
    vibration.start()
    engine = gain(ambience, 0)
    motor = node('Oscillator', filter(engine, 'lowpass', 238))
    motor.type = 'sawtooth'
    motor.frequency.value = 51
    motor.start()
    for (let [hz, v] of [
      [350, 0.11],
      [3500, 0.019],
      [100, 0.17],
    ]) {
      let band = filter(gain(ambience, v), 'lowpass', hz)
      if (hz === 350) wind = band
      let n = node('BufferSource', band)
      n.buffer = noise
      n.loop = true
      n.start(0, random() * 2)
    }
    for (const key of queue.slice(0, 3)) prepareVoice(key)
    configure(opt, caption)
    clock = ac.currentTime + 0.01
  } catch (e) {
    ac?.close?.().catch(() => {})
    ac = null
    console.warn('Audio unavailable', e)
  }
}
export function sound(name, v = 1, pos = 0, duration = 1.56) {
  if (!ac || muted) return
  let t = ac.currentTime,
    n = pan(bus, pos)
  if (v !== 1 && !['gun', 'dmr', 'foe', 'foot'].includes(name)) n = gain(n, v)
  if (['gun', 'shell', 'smg', 'dmr', 'quiet'].includes(name) && t > lastCasing + 0.159) {
    lastCasing = t
    const ding = pan(bus, 0.72)
    const pitch = name === 'shell' ? 980 : 3100 + random() * 1030
    const at = t + 0.32 + random() * 0.12
    tone(ding, at, pitch, pitch * 0.91, 0.087, 0.027)
    tone(ding, at + 0.087, pitch * 1.26, pitch * 1.18, 0.047, 0.013)
    hiss(ding, at, 5510, 0.079, 0.059)
  }
  switch (name) {
    case 'ring': {
      const pitch = 1240 + random() * 1430
      hiss(n, t + 0.018, 4380, 0.154, 0.32, 1.6, 'bandpass')
      tone(n, t + 0.019, pitch, pitch * 0.68, 0.268, 0.099, 'triangle')
      break
    }
    case 'quiet':
      tone(n, t, 260, 69, 0.122, 0.64, 'triangle')
      hiss(n, t, 850, 0.144, 1)
      snap(n, t + 0.036, 0.5)
      hiss(n, t + 0.075, 1590, 0.23, 0.16)
      break
    case 'snap':
      hiss(n, t, 2760, 0.22, 0.85)
      tone(n, t, 198, 57, 0.18, 0.57, 'triangle')
      for (let j = 0; j < 4; j++) snap(n, t + 0.05 + j * 0.086, 0.5 - j * 0.09)
      break
    case 'shell':
      hiss(n, t, 5000, 0.34, 1.3)
      hiss(n, t + 0.026, 850, 0.77, 1.37)
      tone(n, t, 146, 28, 0.51, 1.19, 'triangle')
      tone(n, t + 0.029, 90, 42, 0.44, 0.84)
      hiss(n, t + 0.187, 1400, 0.94, 0.32)
      snap(n, t + 0.238, 0.84)
      snap(n, t + 0.356, 0.72)
      break
    case 'smg':
      hiss(n, t, 6300, 0.063, 0.54)
      hiss(n, t, 1720, 0.148, 0.78)
      tone(n, t, 260, 52, 0.146, 0.59, 'triangle')
      tone(n, t, 150, 71, 0.102, 0.46)
      snap(n, t + 0.033, 0.65)
      hiss(n, t + 0.086, 960, 0.31, 0.12)
      break
    case 'gun':
    case 'dmr':
    case 'foe': {
      let k = (name === 'foe' ? 0.47 : 1) * v,
        slow = name === 'dmr'
      hiss(n, t, 6800, 0.095, k * 0.86)
      hiss(n, t, 920, 0.252, k * 1.44)
      tone(n, t, slow ? 165 : 220, 39, slow ? 0.36 : 0.22, k * 0.78, 'triangle')
      tone(n, t, 109, 48, 0.158, k * 0.71)
      hiss(n, t + 0.027, 2400, 0.159, k * 0.33, 1.1, 'bandpass')
      snap(n, t + 0.063, k * 0.35)
      hiss(n, t + 0.105, 1300, slow ? 0.92 : 0.49, k * 0.23)
      if (slow) {
        tone(n, t + 0.014, 102, 37, 0.41, 0.92)
        snap(n, t + 0.238, 0.51)
      }
      break
    }
    case 'hit':
      tone(n, t, 854, 360, 0.068, 0.26, 'triangle')
      hiss(n, t, 7300, 0.065, 0.24)
      break
    case 'kill':
      tone(n, t, 1430, 490, 0.124, 0.34, 'triangle')
      tone(n, t + 0.035, 510, 118, 0.15, 0.36)
      hiss(n, t, 6000, 0.11, 0.42)
      break
    case 'reload':
      snap(n, t, 0.76)
      snap(n, t + duration * 0.163, 0.52)
      hiss(n, t + duration * 0.236, 828, 0.25, 0.19)
      snap(n, t + duration * 0.613, 0.85)
      tone(n, t + duration * 0.688, 205, 88, 0.138, 0.32, 'triangle')
      snap(n, t + duration * 0.772, 0.7)
      snap(n, t + duration * 0.848, 1)
      break
    case 'swap':
    case 'throw':
    case 'slide':
    case 'swing':
      hiss(n, t, 1326, name === 'slide' ? 0.65 : 0.32, 0.38)
      if (name !== 'swing') snap(n, t + 0.128, 0.55)
      break
    case 'foot':
      hiss(n, t, 633, 0.176, 0.42 * v)
      tone(n, t, 142, 46, 0.12, 0.148 * v)
      hiss(n, t + 0.022, 3280, 0.102, 0.11 * v)
      break
    case 'hurt':
      hiss(n, t, 2216, 0.205, 0.83)
      tone(n, t, 217, 40, 0.22, 0.48, 'triangle')
      break
    case 'boom':
      if (v > 0.54) {
        hearing.frequency.cancelScheduledValues(t)
        hearing.frequency.setTargetAtTime(1100, t + 0.025, 0.047)
        hearing.frequency.setTargetAtTime(18000, t + 0.19, 0.38)
        tone(master, t + 0.091, 3380, 2750, 0.98, 0.017 * v, 'sine', 0.085)
      }
      hiss(n, t, 2600, 0.45, 1.8)
      hiss(n, t, 543, 1.7, 2.2)
      tone(n, t, 162, 27, 1.4, 1.17)
      hiss(n, t + 0.267, 881, 1.84, 0.38)
      break
    case 'thunder':
      hiss(n, t + 0.36, 774, 0.9, 0.84)
      hiss(n, t + 0.46, 265, 2.69, 1.58)
      tone(n, t + 0.43, 66, 36, 2.25, 0.28)
      break
    case 'breaker':
      snap(n, t, 0.67)
      tone(n, t + 0.032, 167, 42, 0.17, 0.46, 'triangle')
      hiss(n, t + 0.043, 720, 0.18, 0.77)
      tone(n, t + 0.075, 214, 34, 0.82, 0.19, 'triangle')
      hiss(n, t + 0.093, 2410, 0.57, 0.14, 2.5, 'bandpass')
      break
    case 'use':
      tone(n, t, 554, 562, 0.14, 0.23)
      tone(n, t + 0.083, 831, 835, 0.27, 0.22)
      snap(n, t, 0.28)
      break
    case 'radio':
      hiss(n, t, 2800, 0.157, 0.17, 1.7, 'bandpass')
      tone(n, t, 1700, 1700, 0.081, 0.042)
      break
    case 'tap':
      tone(n, t, 119, 67, 0.14, 0.48)
      hiss(n, t, 620, 0.12, 0.35)
      break
    case 'knock':
      hiss(n, t, 3800, 0.062, 0.58)
      tone(n, t, 235, 84, 0.19, 0.73, 'triangle')
      for (let hz of [172, 357, 593]) {
        tone(n, t, hz, hz * 0.96, 0.51, 0.13)
        tone(n, t + 0.057, hz, hz * 0.94, 0.66, 0.043)
      }
      break
    case 'vent':
      snap(n, t, 0.84)
      hiss(n, t, 3400, 1.87, 0.78, 0.82, 'bandpass')
      tone(filter(n, 'lowpass', 315), t, 68, 120, 1.35, 0.22, 'sawtooth', 0.27)
      snap(n, t + 0.92, 0.72)
      break
    case 'hover':
      tone(n, t, 934, 689, 0.053, 0.055)
      break
    case 'click':
      snap(n, t, 0.44)
      tone(n, t, 362, 114, 0.155, 0.19, 'triangle')
      break
    case 'deploy':
      hiss(n, t, 1340, 1.26, 0.45)
      tone(n, t, 98, 27, 1.83, 0.85)
      snap(n, t + 0.03, 0.91)
      break
  }
}
// Retain a short radio buffer. Decoding the whole cast at unlock can
// stall the first deployment and needs tens of MB on a phone.
const decoding = new Set(),
  unavailable = new Set()
async function prepareVoice(key) {
  if (!ac || !key || voices[key] || decoding.has(key) || unavailable.has(key)) return
  decoding.add(key)
  try {
    const file = atob(assets['radio/' + key + '.mp3'].split(',')[1])
    voices[key] = await ac.decodeAudioData(Uint8Array.from(file, (c) => c.charCodeAt(0)).buffer)
    if (key === active && !source && !paused && elapsed < voices[key].duration) talk(key, elapsed)
    const ids = Object.keys(voices)
    if (ids.length > 10) {
      const evict = ids.find((k) => k !== active && !queue.includes(k))
      if (evict) delete voices[evict]
    }
  } catch {
    unavailable.add(key)
  } finally {
    decoding.delete(key)
  }
}
// A fast sniper can hit both cores while Briggs is still talking.
// Retire pending instructions that no longer apply. Preserve story lines,
// the currently playing recording and full Radio Log replays.
export function supersede(...keys) {
  queue = queue.filter((k) => !keys.includes(k))
}
export function say(...keys) {
  queue.push(...keys)
  for (const key of queue.slice(0, 3)) prepareVoice(key)
}
export function speaking() {
  return !!active || queue.length > 0
}
function closeVoice() {
  if (!source) return
  const t = ac.currentTime
  source.fade.gain.setTargetAtTime(0, t, 0.012)
  source.stop(t + 0.06)
  source = null
}
export function clearRadio() {
  closeVoice()
  active = null
  elapsed = 0
  waiting = 0
  queue.length = 0
  caption?.(null)
}
export function freezeRadio(freeze) {
  if (paused === freeze) return
  paused = freeze
  if (freeze) {
    if (source) elapsed = Math.max(0, ac.currentTime - voiceStart)
    closeVoice()
  } else if (!freeze && active && elapsed < voices[active]?.duration) talk(active, elapsed)
}
function talk(k, offset = 0) {
  let b = voices[k]
  if (!ac || !b) return
  let hp = filter(filter(radio, 'lowpass', 3850, 1.16), 'highpass', 250)
  const fade = gain(hp, 0)
  fade.gain.setTargetAtTime(1, ac.currentTime, 0.003)
  let n = node('BufferSource', fade)
  n.fade = fade
  n.buffer = b
  n.start(0, offset)
  voiceStart = ac.currentTime - offset
  source = n
}
function score(t, intensity, mode, s) {
  const quiet = mode === 'play' && s.map.stealth && !s.story.alert
  const sea = mode === 'play' && s.helm
  const resolve = mode === 'rescue' || mode === 'end' || mode === 'cleared'
  let seq = resolve
      ? [55, 73.416, 65.406, 82.407]
      : quiet
        ? [55, 58.27, 55, 48.999]
        : sea
          ? [65.406, 55, 48.999, 73.416]
          : [55, 55, 65.406, 48.999],
    root = seq[(beat >> 4) % 4]
  let i = beat % 16,
    vel = 0.33 + intensity * 0.61
  if (!i) {
    for (let detune of [1, 0.994, 1.501]) {
      tone(music, t, root * detune, root * detune * 0.994, 5.2, 0.108, 'triangle', 0.88)
    }
    let osc = filter(music, 'lowpass', 327)
    tone(osc, t, root * 0.5, root * 0.5, 4.1, 0.124, 'sawtooth', 0.3)
    if (mode !== 'play') tone(music, t + 0.38, root * 4, root * 4, 2.51, 0.048, 'sine', 0.17)
  }
  // The sisters share a two-note phrase. During their boat run it
  // becomes a quicker, interlocking call and answer.
  if (quiet || resolve || sea) {
    if (i === 0 || i === 3 || i === 8 || i === 11) {
      const semis = quiet ? [0, 7, 0, 1] : [0, 7, 3, 10]
      const hz = 220 * 2 ** (semis[(i > 6 ? 2 : 0) + (i % 8 ? 1 : 0)] / 12)
      const side = i > 6 ? 0.47 : -0.47
      const string = pan(music, side)
      tone(string, t, hz, hz * 0.999, 2.43, quiet ? 0.031 : 0.062, 'triangle', 0.075)
      tone(string, t + 0.047, hz * 2.006, hz * 2.002, 1.86, 0.029, 'sine', 0.114)
    }
    if (quiet && s.detection > 0.11 && i % 2 === 0) tone(music, t, 97, 46, 0.3, s.detection * 0.24)
  }
  if (!quiet && !resolve && (i === 0 || i === 6 || i === 10 || (intensity > 0.6 && i % 2 === 0))) {
    tone(music, t, root * 2, root, 0.34, 0.22 * vel, 'triangle')
    tone(music, t, 104, 40, 0.51, 0.23 * vel)
    if (intensity > 0.35) hiss(music, t, 457, 0.41, 0.21 * vel)
  }
  if (i === 4 || i === 12) hiss(music, t, 1116, 0.238, intensity * 0.26 + 0.02)
  if (beat % 32 === 3 || beat % 32 === 9) {
    let off = beat % 32 === 3 ? 1.5 : 2
    for (let j = 0; j < 3; j++)
      tone(
        music,
        t + j * 0.368,
        root * 4 * off,
        root * 4 * off * 0.995,
        1.59,
        0.074 / (1 + j * 2),
        'sine',
        0.04,
      )
  }
  if (intensity > 0.65 && beat % 2) hiss(music, t, 5400, 0.081, 0.039, 1.6, 'bandpass')
  beat++
}
export function audioTick(dt, mode, s) {
  if (ac && ac.state === 'running') {
    let t = ac.currentTime,
      play = mode === 'play'
    reflection.gain.setTargetAtTime(play ? (s.level === 1 ? 0.29 : s.sea ? 0.037 : 0.091) : 0, t, 0.21)
    const weather = play ? (s.level === ICE ? 618 : s.helm ? 1210 : s.map.stealth ? 260 : 439) : 330
    wind.frequency.setTargetAtTime(weather + 156 * sin(t * 0.88), t, 0.23)
    music.gain.setTargetAtTime((opt.music / 100) * (active ? 0.57 : 1), t, 0.22)
    const sailing = play && s.helm
    motor.frequency.setTargetAtTime(sailing ? 30 + 2.63 * s.helm.speed : 37, t, 0.22)
    engine.gain.setTargetAtTime(sailing ? 0.098 + 0.024 * sin(t * 9.5) : 0, t, 0.16)
    const flying =
      (play && ((s.sea && !s.helm) || (s.intro && !s.map.stealth) || s.support > 0)) ||
      mode === 'rescue' ||
      (mode === 'cleared' && s?.coda && (s.story.ward === 1 || s.coda.age < 3.7))
    rotor.gain.setTargetAtTime(flying ? 0.13 + 0.09 * sin(t * 49) : 0, t, 0.03)
    ambience.gain.setTargetAtTime(play && s?.level === 1 ? 0.39 : 0.83, t, 0.45)
    if (t - clock > 1) clock = t
    if (!muted && clock < t + 0.06) {
      score(clock, play ? s.threat : 0, mode, s)
      clock += !play
        ? 0.223
        : s.map.stealth && !s.story.alert
          ? 0.283
          : s.sea
            ? 0.167
            : 0.226 - 0.045 * s.threat
    }
    if (play && s.p.hp < 35 && t > lowPulse) {
      sound('tap')
      tone(bus, t + 0.172, 78, 48, 0.18, 0.2)
      lowPulse = t + 0.76
    }
  }
  if (paused) return
  if (active) {
    elapsed = source && ac?.state === 'running' ? ac.currentTime - voiceStart : elapsed + dt
    if (elapsed > (voices[active]?.duration ?? Math.max(2, lines[active][1].length * 0.057)) + 0.32) {
      caption(null)
      active = null
      source = null
    }
  }
  if (!active && queue.length) {
    // A first interaction can request a line in the same frame that starts audio decoding.
    if (ac && !voices[queue[0]] && !unavailable.has(queue[0])) {
      prepareVoice(queue[0])
      if ((waiting += dt) < 1) return
    }
    waiting = 0
    active = queue.shift()
    prepareVoice(queue[2])
    caption(active, lines[active])
    elapsed = 0
    sound('radio')
    if (active === 'taps' || active === 'dark') {
      sound('tap')
      setTimeout(() => sound('tap'), 227)
    }
    talk(active)
  }
}
export function visibility(hidden) {
  if (ac) (hidden ? ac.suspend() : ac.resume()).catch(() => {})
}
