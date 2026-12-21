// Standard browser gamepad mapping. The first press activates controller hints.
let last = [],
  active = null,
  neutral = true,
  hold = 0,
  sprint = false,
  crouch = false,
  ready = false
const axis = (x) => (Math.abs(x) < 0.16 ? 0 : Math.sign(x) * ((Math.abs(x) - 0.16) / 0.84) ** 1.45)
export function poll(mode, dt, ui) {
  let pads
  try {
    pads = navigator.getGamepads?.()
  } catch {
    return
  }
  const pad = pads && Array.from(pads).find((p) => p?.connected && p.mapping === 'standard')
  if (!pad) {
    if (ready) ui.disconnect()
    last = []
    ready = false
    return
  }
  let held = pad.buttons.map((b) => b.pressed || b.value > 0.42)
  if (!ready && held.some(Boolean)) {
    ready = true
    ui.enable()
  }
  if (!ready) return
  const rising = held.map((v, i) => v && !last[i])
  last = held
  let [lx, ly, rx, ry] = pad.axes.map(axis)
  if (active !== mode) {
    neutral = Math.hypot(lx, ly) < 0.35
    active = mode
    crouch = sprint = false
    hold = 0
  }
  if (mode === 'play') {
    if (rising[9]) {
      ui.pause()
      return
    }
    if (rising[10]) sprint = true
    if (ly > -0.33) sprint = false
    if (rising[1]) {
      crouch = !crouch
      ui.action('slide')
    }
    if (rising[0]) {
      ui.action('jump')
      crouch = false
    }
    if (rising[2]) ui.action('reload')
    if (rising[3]) ui.action('swap')
    if (rising[4]) ui.action('grenade')
    if (rising[5]) ui.action('use')
    if (rising[11]) ui.action('melee')
    return {
      side: lx,
      forward: -ly,
      turn: rx * 1.36,
      tilt: -ry,
      aim: held[6],
      shooting: held[7],
      crouch,
      sprint,
    }
  }
  if (rising[1] || (rising[9] && mode === 'pause')) {
    const setup = document.querySelector('.rankSetup[open]')
    if (setup) setup.close()
    else ui.back()
    return
  }
  if (!neutral) {
    neutral = Math.hypot(lx, ly) < 0.35
    return
  }
  let dir = held[12] || ly < -0.5 ? -1 : held[13] || ly > 0.5 ? 1 : 0
  let horizontal = held[14] || lx < -0.5 ? -1 : held[15] || lx > 0.5 ? 1 : 0
  const dialog = document.querySelector('.rankSetup[open]')
  const focus = document.activeElement
  const controls = Array.from(
    dialog ? dialog.querySelectorAll('input, button:enabled') : document.querySelectorAll('#ui button:not(:disabled):not(.ico),#ui input,#ui select'),
  )
  if (!controls.length) return
  if (!controls.includes(focus)) {
    let primary = dialog ? controls[0] : document.querySelector('#ui .cta') || controls[0]
    primary.focus()
  }
  if (rising[0]) {
    document.activeElement?.click()
    return
  }
  if (!dir && !horizontal) {
    hold = 0
    return
  }
  if (hold > 0) {
    hold -= dt
    return
  }
  hold = 0.24
  if (horizontal && focus?.type === 'range') {
    focus.value = +focus.value + horizontal * 3
    focus.dispatchEvent(new Event('input', { bubbles: true }))
  } else if (horizontal && focus?.tagName === 'SELECT') {
    focus.selectedIndex = (focus.selectedIndex + horizontal + focus.length) % focus.length
    focus.dispatchEvent(new Event('input', { bubbles: true }))
  } else {
    let j = controls.indexOf(document.activeElement)
    controls[(j + (dir || horizontal) + controls.length) % controls.length].focus()
  }
}
