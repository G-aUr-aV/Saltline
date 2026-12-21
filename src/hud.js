import {
  sin,
  cos,
  atan2,
  clamp,
  abs,
  wrap,
  range,
  min,
  max,
  round,
  floor,
  ceil,
  PI,
  tau,
  hypot,
  seed,
} from './geometry'
import { titles, objectives, coords, objectiveNode, signalWidth } from './game'
import { flare, flight } from './cinema'
import {
  pierLights,
  blackout,
  beaconPower,
  nonCombat,
  numberOf,
  extra,
  radioStatus,
  ICE,
  FERRY,
  POINT,
  PIER,
} from './operation'
import { board } from './matches'
import { drillCue } from './training'
import { rules } from './balance'
const ice = '#75ffdf',
  orange = '#ff8645',
  gold = '#ffca77',
  paper = '#fbfaf4',
  red = '#ff6244',
  ink = '#03111ac9'
const rnd = seed(767)
const rain = Array.from({ length: 165 }, () => [rnd(), rnd(), rnd() * 1.6 + 1, rnd() * 0.68 + 0.1])
// Cache the static tone and corner darkening at the canvas's native size.
// A single alpha blend replaces several full-screen gradients every frame.
let grade, stormGrade
function vignette(ctx, storm) {
  const { width: w, height: h } = ctx.canvas
  if (!grade || grade.width !== w || grade.height !== h || storm !== stormGrade) {
    stormGrade = storm
    grade = document.createElement('canvas')
    grade.width = w
    grade.height = h
    const g = grade.getContext('2d')
    if (storm) rect(g, 0, 0, w, h, '#05203636')
    const grad = g.createRadialGradient(w / 2, h / 2, h * 0.17, w / 2, h / 2, hypot(w, h) * 0.55)
    grad.addColorStop(0, 'transparent')
    grad.addColorStop(0.66, '#040f1728')
    grad.addColorStop(1, '#020a11cc')
    rect(g, 0, 0, w, h, grad)
    let fade = g.createLinearGradient(0, 0, 0, h)
    fade.addColorStop(0, '#010a118a')
    fade.addColorStop(0.21, 'transparent')
    fade.addColorStop(0.76, 'transparent')
    fade.addColorStop(1, '#02080fde')
    rect(g, 0, 0, w, h, fade)
  }
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(grade, 0, 0)
  ctx.restore()
}
// Fade behind the radio-style readout, especially when looking into the
// low sun. Cache the mask so its cost is independent of text changes.
let objectiveShade
function shadeLabel(g, x, y) {
  if (!objectiveShade) {
    objectiveShade = document.createElement('canvas')
    objectiveShade.width = 386
    objectiveShade.height = 148
    const mask = objectiveShade.getContext('2d')
    const horizontal = mask.createLinearGradient(0, 0, 386, 0)
    horizontal.addColorStop(0, '#03101a00')
    horizontal.addColorStop(0.19, '#03101aca')
    horizontal.addColorStop(0.61, '#03101a9e')
    horizontal.addColorStop(1, '#03101a00')
    rect(mask, 0, 0, 386, 148, horizontal)
    const edge = mask.createLinearGradient(0, 0, 0, 148)
    edge.addColorStop(0, 'transparent')
    edge.addColorStop(0.25, 'white')
    edge.addColorStop(0.71, 'white')
    edge.addColorStop(1, 'transparent')
    mask.globalCompositeOperation = 'destination-in'
    rect(mask, 0, 0, 386, 148, edge)
  }
  g.drawImage(objectiveShade, x - 87, y - 46)
}
const blooms = new Map()
function glow(g, x, y, r, c, alpha = 1) {
  if (r < 1 || alpha <= 0) return
  g.save()
  g.globalAlpha = alpha
  g.globalCompositeOperation = 'lighter'
  if (!blooms.has(c)) {
    const disc = document.createElement('canvas')
    disc.width = disc.height = 192
    const bg = disc.getContext('2d')
    const grad = bg.createRadialGradient(96, 96, 0, 96, 96, 96)
    grad.addColorStop(0, c)
    grad.addColorStop(0.16, c + '77')
    grad.addColorStop(1, c + '00')
    bg.fillStyle = grad
    bg.fillRect(0, 0, 192, 192)
    blooms.set(c, disc)
  }
  g.drawImage(blooms.get(c), x - r, y - r, r * 2, r * 2)
  g.restore()
}
function circle(g, x, y, r, c, stroke = 0) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (stroke) {
    g.strokeStyle = c
    g.lineWidth = stroke
    g.stroke()
  } else {
    g.fillStyle = c
    g.fill()
  }
}
function line(g, x, y, X, Y, c, k = 1) {
  g.lineWidth = k
  g.strokeStyle = c
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(X, Y)
  g.stroke()
}
function rect(g, x, y, w, h, c) {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
function text(g, copy, x, y, font, c = paper, align = 'left') {
  g.font = font
  g.fillStyle = c
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(copy, x, y)
}
function drawMap(g, s, x, y, r) {
  let p = s.p,
    scale = r / 17
  g.save()
  g.translate(x, y)
  circle(g, 0, 0, r + 3, '#020b10a8')
  circle(g, 0, 0, r + 1, '#d3e4e787', 1)
  circle(g, 0, 0, r - 2, '#0b2029bb')
  g.clip()
  g.save()
  g.rotate(-p.yaw)
  g.scale(scale, -scale)
  g.translate(-p.x, -p.z)
  for (let i = -20; i <= 60; i += 4) {
    line(g, i, -16, i, 74, '#83afbc30', 0.13)
    line(g, -34, i, 34, i, '#83afbc30', 0.13)
  }
  rect(g, -s.map.w / 2, 0, s.map.w, s.map.len, '#84b4bd26')
  for (let b of s.blocks) rect(g, b.x - b.w / 2, b.z - b.d / 2, b.w, b.d, '#a8b8bba6')
  for (let [i, [x, z]] of s.map.supplies.entries())
    if (!(s.resupply[i] > s.time)) {
      rect(g, x - 0.82, z - 0.22, 1.64, 0.44, ice)
      rect(g, x - 0.22, z - 0.82, 0.44, 1.64, ice)
    }
  if (s.guide?.route.length) {
    let a = p
    for (let b of s.guide.route) {
      line(g, a.x, a.z, b.x, b.z, s.guide.foe ? red : gold, 0.47)
      a = b
    }
  }
  for (let e of s.enemies)
    if (
      !e.dead &&
      (s.map.stealth || s.guide || e.seen > 0 || s.reveal || range(e, p) < 9 || s.killsToGo <= 2 || s.arcade)
    ) {
      const d = range(e, p),
        scale = Math.min(1, 14.9 / d)
      const x = p.x + (e.x - p.x) * scale,
        z = p.z + (e.z - p.z) * scale
      if (s.map.stealth && !s.story.alert && !e.alert && d < 16) {
        g.fillStyle = e.watch > 0.1 ? '#ff572a90' : '#ff785548'
        g.beginPath()
        g.moveTo(e.x, e.z)
        for (let j = -8; j <= 8; j++) {
          const a = e.face + j * 0.082,
            span = e.radius || 12
          g.lineTo(e.x + span * sin(a), e.z + span * cos(a))
        }
        g.closePath()
        g.fill()
      }
      circle(g, x, z, 1.02, '#491916')
      circle(g, x, z, 0.77, red)
    }
  if (!s.arcade) {
    let [x, z] = objectiveNode(s)
    circle(g, x, z, 1.46, gold, 0.44)
    if (s.map.intel && !s.logs.includes(s.level))
      rect(g, s.map.intel[0] - 0.56, s.map.intel[1] - 0.56, 1.12, 1.12, '#fff9c4')
  }
  g.restore()
  g.fillStyle = '#cafaff20'
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(-r * 0.75, -r)
  g.lineTo(r * 0.75, -r)
  g.fill()
  g.fillStyle = paper
  g.beginPath()
  g.moveTo(0, -8)
  g.lineTo(6, 6)
  g.lineTo(0, 3)
  g.lineTo(-6, 6)
  g.fill()
  g.restore()
}
function compass(g, s, x, y, w) {
  let angle = (s.p.yaw * 180) / PI
  for (let i = -108; i <= 108; i++) {
    let dx = (i * 5 - angle) * 3.92
    if (abs(dx) > w) continue
    g.globalAlpha = clamp((w - abs(dx)) / 38)
    let j = (i + 144) % 72
    line(g, x + dx, y, x + dx, y + (i % 3 === 0 ? 8 : 4), paper, 1)
    if (j % 9 === 0)
      text(
        g,
        ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][j / 9],
        x + dx,
        y + 22,
        '16px Cond',
        paper,
        'center',
      )
    else if (j % 3 === 0) text(g, j * 5, x + dx, y + 22, '12px Mono', '#e1ecec', 'center')
  }
  g.globalAlpha = 1
  g.fillStyle = orange
  g.beginPath()
  g.moveTo(x - 4, y - 6)
  g.lineTo(x + 4, y - 6)
  g.lineTo(x, y + 3)
  g.fill()
}
function bearing(g, s, w, h, project, scale) {
  const q = s.guide
  if (!q && (s.arcade || (s.phase === 1 && s.level === 2))) return
  const cue = s.training ? drillCue(s) : null
  if (s.training && !cue) return
  const foe = q?.foe,
    moving = q && q.route.length > 1
  const target = cue || (moving ? q.point : q?.goal)
  let p = s.p,
    [x, z] = target ? [target.x, target.z] : objectiveNode(s),
    d = hypot(p.x - x, p.z - z)
  if (s.prompt?.[0] === 'node' || (!cue && !foe && !moving && d < 2.45)) return
  const plate = cue && s.training.step > 0 && s.training.step < 4
  let screen = project(
    x,
    plate ? cue.y : cue ? cue.y + 0.24 : foe && q.found ? 2.1 : moving ? 1.06 : q?.core ? 1.53 : 2.48,
    z,
  )
  let angle = wrap(atan2(x - p.x, z - p.z) - p.yaw)
  let sx = screen?.[0] ?? (angle > 0 ? w : 0),
    sy = screen?.[1] ?? h * 0.43
  let off = sx < 40 || sx > w - 40
  if (q?.core && !off && sy > h * 0.14 && sy < h * 0.82) {
    const radius = max(scale * 17, min(h * 0.2, screen[2] * 0.97))
    g.save()
    g.translate(sx, sy)
    g.shadowColor = '#03101d'
    g.shadowBlur = 4
    g.globalAlpha = 1 - p.aim * 0.76
    for (let i = 0; i < 4; i++) {
      const gap = radius * 0.62
      line(g, gap, radius, radius, radius, gold, 2)
      line(g, radius, gap, radius, radius, gold, 2)
      g.rotate(PI / 2)
    }
    if (p.aim < 0.45) {
      g.translate(0, -radius - 17 * scale)
      g.scale(scale, scale)
      text(g, 'FIRE AT CORE', 0, 0, '15px Cond', gold, 'center')
    }
    g.restore()
    return
  }
  if ((foe && q.found) || plate) {
    if (plate && !off && sy > h * 0.15 && sy < h * 0.87) return
    let color = plate ? gold : red
    g.save()
    const arrowX = off ? (angle > 0 ? w * 0.92 : w * 0.08) : sx
    g.translate(arrowX, clamp(sy, h * 0.23, h * 0.72))
    g.scale(scale, scale)
    g.shadowColor = '#171410'
    g.shadowBlur = 5
    if (off) {
      if (angle > 0) g.rotate(-PI / 2)
      else g.rotate(PI / 2)
    } else if (sy < h * 0.15) g.rotate(PI)
    g.globalAlpha = p.aim > 0.62 && !off ? 0.56 : 1
    line(g, -7, -6, 0, 0, color, 3)
    line(g, 0, 0, 7, -6, color, 3)
    g.restore()
    return
  }
  g.save()
  g.translate(clamp(sx, w * 0.065, w * 0.935), clamp(sy, h * 0.21, h * 0.72))
  g.scale(scale, scale)
  g.globalAlpha = p.aim > 0.4 ? 0.48 : 1
  g.shadowColor = '#071213'
  g.shadowBlur = 5
  if (off) text(g, angle > 0 ? '›' : '‹', angle > 0 ? 20 : -20, -3, '26px Cond', gold, 'center')
  g.save()
  g.rotate(PI / 4)
  rect(g, -9, -9, 18, 18, '#301603a6')
  g.lineWidth = 2
  g.strokeStyle = gold
  g.strokeRect(-9, -9, 18, 18)
  rect(g, -3, -3, 6, 6, gold)
  g.restore()
  text(g, moving ? 'ROUTE' : ceil(d) + ' m', 0, 26, '14px Mono', paper, 'center')
  g.restore()
}
function weather(g, s, w, h, project) {
  let p = s.p,
    t = s.time
  if (s.level !== 1) {
    if (s.level === 2) {
      if (s.storm && s.opt.motion) {
        g.globalAlpha = 0.21 * s.storm * s.storm
        rect(g, 0, 0, w, h, '#d3f6ff')
        g.globalAlpha = 1
      }
    }
    if (s.level === PIER && s.renderer !== 'WebGPU' && s.renderer !== 'WebGL 2') {
      // The software path has no physical fill lights. Keep the steel blue
      // after the cut without obscuring the sight or objective markings.
      rect(g, 0, 0, w, h, blackout(s) ? '#02123150' : '#08183719')
    }
    let sun = s.level === 0 && project(p.x - 53, 30, p.z + 100)
    if (sun) glow(g, sun[0], sun[1], h * 0.69, '#ff912d', 0.32)
    if (s.opt.motion) {
      g.lineWidth = 1
      g.strokeStyle = '#d8eaff52'
      g.beginPath()
      for (let [x, y, v, k] of rain) {
        let Y = ((y + t * v * 0.72) % 1) * h,
          X = ((x + 5 - p.yaw * 0.45 - (Y / h) * 0.14) % 1) * w
        g.moveTo(X, Y)
        if (s.level === ICE) {
          g.lineWidth = 2.5
          g.strokeStyle = '#f1faffaa'
          let sy = ((y + t * v * 0.11) % 1) * h
          let sx = X + 14 * sin(y * 7 + t * 0.9)
          g.moveTo(sx, sy)
          g.lineTo(sx + k, sy + k * 1.84)
        } else g.lineTo(X - 2 * k, Y + 14 * k)
      }
      g.stroke()
    }
  }
  if (s.level === 1) {
    for (let z = 3; z < 48; z += 6) {
      let x = 12.55 * ((z / 3) % 4 === 1 ? 1 : -1)
      let q = project(x, 2.51, z - 0.65, true)
      if (q)
        glow(
          g,
          q[0],
          q[1],
          min(182, q[2] * 2.5),
          s.phase === 2 || (s.phase && z < 23) ? '#1bcbaa' : '#ef3814',
          0.37 + 0.26 * sin(t * 4),
        )
    }
    // Water sprays through a broken high-pressure line until its pump comes online.
    for (let j = s.phase; j < 2; j++) {
      let origin = j ? [-5.2, 4.8, 30] : [4.3, 4.8, 15]
      for (let i = 0; i < 68; i++) {
        let f = (t * 0.92 + rain[i][0]) % 1
        let q = project(
          origin[0] + (j ? 1 : -1) * f * (2 + rain[i][1]),
          origin[1] - f * f * 5.1,
          origin[2] + f * (rain[i][2] - 2),
          true,
        )
        if (q) line(g, q[0], q[1], q[0] + (j ? 1 : -1) * 2, q[1] + f * 9, '#b9f4ff77', 1.2)
      }
    }
  }
  if (s.level === POINT && s.phase === 2) {
    let q = project(flare.x, 0.36, flare.z, true)
    if (q) {
      glow(g, q[0], q[1], min(q[2] * 2.85, h * 0.65), '#ff260a', 0.77)
      glow(g, q[0], q[1], min(q[2] * 0.41, 165), '#ffeaae', 0.98)
      for (let i = 0; i < 17; i++) {
        const d = (i / 17 + t * 0.33) % 1
        const smoke = project(flare.x + d * 2.5, 0.38 + 2.4 * d, flare.z + sin(12 * d) * 0.18)
        if (smoke) glow(g, smoke[0], smoke[1], min(q[2] * (0.24 + d * 0.94), 168), '#ff3013', 0.26 * (1 - d))
      }
    }
  }
  if (!s.sea && ![1, PIER, ICE].includes(s.level)) {
    const a = flight(s)
    const q = project(
      a.x + 2.95 * sin(a.yaw) - 0.393 * cos(a.yaw),
      a.y - 1.11,
      a.z + 2.95 * cos(a.yaw) + 0.393 * sin(a.yaw),
      true,
    )
    if (q) glow(g, q[0], q[1], min(190, 2.47 * q[2]), '#ffe1af', 0.42)
  }
  if (s.level === PIER) {
    const power = beaconPower(s)
    for (const [x, z] of pierLights) {
      if (!blackout(s)) {
        const light = project(x, 4.06, z, true, 0.44)
        if (light) {
          const [u, v, k] = light
          glow(g, u, v, min(k * 4.6, 220), '#ffa53f', 0.64)
          glow(g, u, v, min(k * 0.94, 52), '#ffefc1', 0.84)
        }
      }
      if (power) {
        const q = project(x, 4.49, z, true, 0.37)
        if (q) glow(g, q[0], q[1], min(135, q[2] * 2.88), '#ff250e', power)
      }
    }
  }
  for (let l of s.lamps) {
    let q = project(l.x, l.y, l.z, true)
    if (q && q[0] > -90 && q[0] < w + 90) glow(g, q[0], q[1], min(128, q[2] * 1.34), l.color, 0.53)
  }
  for (let a of s.holes) {
    let q = project(a.x, a.y, a.z, true)
    if (q) circle(g, q[0], q[1], min(q[2] * 0.024, 6), '#151719bc')
  }
  for (let e of s.enemies)
    if (!e.dead) {
      let q = project(e.x + 0.35 * sin(e.face), 1.64 - 0.51 * (e.duck || 0), e.z + 0.35 * cos(e.face), true)
      if (q) {
        glow(g, q[0], q[1], min(q[2] * 0.29, 27), '#ff3916', 0.42 + e.wind * 0.58)
        if (e.wind > 0.1) glow(g, q[0], q[1] + q[2] * 0.16, min(q[2] * 0.68, 55), '#ff6d23', e.wind * 0.76)
        if ((s.reveal || s.killsToGo === 1) && !p.aim)
          text(g, '⌄', q[0], q[1] - q[2] * 0.27 - 12, 'bold 22px sans-serif', red, 'center')
      }
    }
  for (let a of s.tracers) {
    let q = project(a.x, a.y, a.z)
    if (!q) continue
    let [x, y] = q
    if (a.to) {
      let t = project(a.to.x, 1, a.to.z)
      if (t) {
        line(g, x, y, t[0], t[1], '#ff8934af', 2)
        glow(g, x, y, 26, '#ff6926', 0.9)
      }
    } else if (a.player) {
      let u = w * (0.55 - 0.05 * p.aim),
        v = h * (0.68 - 0.15 * p.aim)
      line(g, x, y, x * 0.66 + u * 0.34, y * 0.66 + v * 0.34, '#ffd383a8', 1.5)
    } else {
      glow(g, x, y, min(110, q[2] * 0.82), '#ff9a36', clamp(a.t * 11))
      let X = w * (0.5 + a.side * (a.hit ? 0.12 : 0.54)),
        Y = h * (a.hit ? 0.62 : 0.75)
      let f = clamp(1 - a.t * 9)
      line(
        g,
        x + (X - x) * f,
        y + (Y - y) * f,
        x + (X - x) * (f + 0.24),
        y + (Y - y) * (f + 0.24),
        '#ffbc64cf',
        1.8,
      )
    }
  }
  if (p.flash > 0 && !s.weapons[p.slot].quiet)
    glow(g, w * (0.549 - 0.049 * p.aim), h * (0.619 - 0.105 * p.aim), h * 0.23, '#ff8a28', p.flash * 12)
  for (let a of s.particles) {
    let q = project(a.x, a.y, a.z, true)
    if (!q || a.y < 0) continue
    let d = clamp(q[2] * 0.026, 1, 7)
    line(
      g,
      q[0],
      q[1],
      q[0] + a.dx * d * 0.43,
      q[1] - a.dy * d * 0.44,
      a.water ? '#b9ecfff2' : a.t / a.life > 0.6 ? '#fff6c1' : '#ff7816',
      d * 0.72,
    )
  }
  for (let a of s.bursts) {
    let q = project(a.x, a.y, a.z)
    if (!q) continue
    let r = min(q[2] * 3.1, h) * (0.5 + 1 - a.t)
    for (let i = 0; i < 8; i++)
      glow(
        g,
        q[0] + sin(2.37 * i) * r * 0.27,
        q[1] + cos(2.37 * i) * r * 0.27 - r * (0.8 - a.t),
        r * 0.64,
        i === 0 ? '#fff55b' : '#ff5218',
        a.t * 0.8,
      )
  }
  vignette(g, s.level === 2)
  if (!s.sea && (p.hurt || p.hp < 36)) {
    let alpha = clamp(p.hurt * 1.4 + (p.hp < 36 ? 0.36 + 0.09 * sin(6 * t) : 0))
    g.globalAlpha = alpha
    let b = g.createRadialGradient(w / 2, h / 2, h * 0.18, w / 2, h / 2, h * 0.73)
    b.addColorStop(0, '#a5151200')
    b.addColorStop(1, '#b11005')
    rect(g, 0, 0, w, h, b)
    g.globalAlpha = 1
    if (p.hurt) {
      let a = s.foeAngle - p.yaw - PI / 2
      g.beginPath()
      g.arc(w / 2, h / 2, h * 0.207, a - 0.37, a + 0.37)
      g.strokeStyle = red
      g.lineWidth = 4
      g.stroke()
    }
  }
}
// The long optic passes the eye at the end of the aim animation. Both
// renderers then show the live world directly through the same lens mask.
function optic(g, w, h, kick) {
  const r = min(w * 0.448, h * 0.414),
    radius = r * (1 - 0.016 * clamp(kick))
  g.save()
  g.translate(w * 0.5, h * 0.5)
  const glass = g.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.17)
  for (const [offset, color] of [
    [0, '#2a565900'],
    [0.54, '#2846520c'],
    [0.697, '#1228384a'],
    [0.742, '#172228b5'],
    [0.748, '#090f14fa'],
    [0.805, '#1b2b32'],
    [0.811, '#505a5c'],
    [0.82, '#0a1117'],
    [0.94, '#161e22'],
    [0.96, '#2a373d'],
    [0.97, '#04090e'],
    [1, '#010409db'],
  ])
    glass.addColorStop(offset, color)
  rect(g, -w / 2, -h / 2, w, h, glass)
  // Graduated ring around the aperture, with five-unit index marks.
  g.save()
  for (let i = 0; i < 96; i++) {
    const major = i % 8 === 0
    line(
      g,
      0,
      -r * 1.06,
      0,
      -r * (major ? 1.115 : 1.082),
      i === 0 ? '#ff9643' : major ? '#9cabad' : '#525f62',
      major ? 2 : 1,
    )
    g.rotate(tau / 96)
  }
  g.restore()
  const pitch = r * 0.074,
    wire = '#0a0c0de0'
  for (const side of [-1, 1]) {
    line(g, side * pitch * 0.78, 0, side * r, 0, wire, 1)
    line(g, side * pitch * 7.7, 0, side * r, 0, wire, 3.7)
    for (let i = 2; i <= 7; i++)
      line(g, side * i * pitch, -(i % 2 ? 2 : 4), side * i * pitch, i % 2 ? 2 : 4, wire)
  }
  line(g, 0, pitch * 0.8, 0, r, wire)
  for (let i = 1; i <= 6; i++) {
    const half = i % 2 ? pitch * 0.31 : pitch * 0.61
    line(g, -half, pitch * i, half, pitch * i, wire)
    if (i % 2 === 0 && r > 140) text(g, String(i), pitch * 1.1, pitch * i, '10px Mono', wire)
  }
  const glint = g.createLinearGradient(-r * 0.5, -r, r * 0.5, r)
  glint.addColorStop(0, '#aadcff3a')
  glint.addColorStop(0.29, '#bedef200')
  glint.addColorStop(0.78, '#ee915100')
  glint.addColorStop(1, '#df90582a')
  circle(g, 0, 0, r * 0.998, glint)
  g.restore()
}

export function paint(g, s, w, h, project) {
  let p = s.p,
    t = s.time,
    scale = clamp(min(w / 1220, h / 690), 0.78, 1.43),
    small = h < 560 || w < 800,
    portrait = w < h
  weather(g, s, w, h, project)
  if (s.cut || s.coda || s.awaiting) return
  if (s.tuner) {
    const Y = h * 0.365,
      C = w / 2,
      k = Math.min(1.4, w / 392, h / 401)
    const target = signalWidth(s),
      mark = (s.tuner.frequency - 0.5) * 288
    g.save()
    g.translate(C, Y)
    g.scale(k, k)
    rect(g, -172, -77, 344, 154, '#071820f5')
    text(g, '156.800  MHz', 0, -46, '26px Cond', ice, 'center')
    rect(g, -144, -6, 288, 12, '#657078')
    rect(g, -target * 288, -11, target * 576, 22, ice)
    for (let j = -12; j < 13; j++) rect(g, j * 12, -14, 1, j % 4 ? 4 : 8, '#b9cacf')
    rect(g, mark - 3, -18, 6, 36, '#ff6d26')
    text(
      g,
      Math.abs(mark) < target * 288 ? 'LOCK NOW' : 'Match the orange mark to the band',
      0,
      45,
      '18px Cond',
      paper,
      'center',
    )
    g.restore()
    if (!s.touch)
      text(
        g,
        (s.controller ? 'RB' : 'E') + '   LOCK SIGNAL',
        C,
        Y + 106 * k,
        'bold 19px Cond',
        paper,
        'center',
      )
    return
  }
  if (s.atDoor) {
    const d = s.atDoor
    if (d.lift === 1) return
    const x = w * 0.5,
      y = h * 0.67
    g.save()
    g.translate(x, y)
    g.scale(scale, scale)
    g.globalAlpha = 1 - d.lift
    rect(g, -114, -32, 228, 66, ink)
    text(
      g,
      d.second
        ? 'TWO KNOCKS'
        : s.touch
          ? 'TAP TO KNOCK AGAIN'
          : (s.controller ? '[ RB ]' : '[ E ]') + '    KNOCK AGAIN',
      0,
      -9,
      '18px Cond',
      paper,
      'center',
    )
    for (let j = 0; j < 2; j++) rect(g, j * 48 - 44, 13, 40, 4, d.taps > j ? gold : '#556877')
    g.restore()
    return
  }
  if (s.helm) return helmHud(g, s, w, h, scale, project)
  if (s.sea) {
    chaseHud(g, s, w, h, scale, project)
    return
  }
  if (s.intro) {
    insertion(g, s, w, h, scale)
    return
  }
  if (p.slot && p.aim >= 0.92) optic(g, w, h, p.recoil)
  else if (!s.range) bearing(g, s, w, h, project, scale)
  g.save()
  g.scale(scale, scale)
  w /= scale
  h /= scale
  let X = w / 2,
    Y = h / 2,
    r = small ? 46 : 63,
    l = small ? 18 : 34
  if (s.range) shadeLabel(g, l, 34)
  else if (!s.training) shadeLabel(g, r * 2 + l + 21, small ? 32 : 51)
  g.shadowColor = '#020c12'
  g.shadowBlur = 4
  if (s.range) {
    const target = s.range
    const accuracy = Math.round((target.hits / Math.max(1, s.stats.shots)) * 100)
    text(
      g,
      target.free ? 'FREE PRACTICE' : 'FIRING RANGE    /    ' + ceil(target.remaining) + 's',
      l,
      34,
      '15px Mono',
      gold,
    )
    text(g, target.hits + ' targets    ' + accuracy + '%', l, 64, '26px Cond')
    if (!target.started)
      text(g, target.free ? 'Fire at the moving target' : 'First shot starts the clock', l, 92, '17px Barlow')
  } else if (!s.training) {
    drawMap(g, s, r + l, r + l * 0.82, r)
    let ox = r * 2 + l + 21,
      oy = small ? 32 : 51
    let count = s.killsToGo
    if (s.match) {
      const m = s.match,
        top = board(s)[0]
      text(
        g,
        'CROSSFIRE    /    ' + floor(m.remain / 60) + ':' + String(floor(m.remain) % 60).padStart(2, '0'),
        ox,
        oy,
        '14px Mono',
        gold,
      )
      text(g, 'You   ' + m.slots[0].kills + '  /  10', ox, oy + 25, '23px Cond')
      text(g, 'Leading   ' + top.name + '   ' + top.kills, ox, oy + 49, '15px Barlow', ice)
      if (!portrait)
        for (const [i, item] of m.feed.entries())
          text(g, item.text, w - 38, 99 + i * 23, '17px Cond', item.player ? gold : paper, 'right')
      if (m.slots[0].wait) {
        rect(g, -1, 0, w + 2, h, '#08152199')
        text(g, 'REDEPLOYING   ' + ceil(m.slots[0].wait), X, Y, '29px Cond', paper, 'center')
        g.restore()
        return
      }
    } else {
      let title = s.arcade
        ? 'WAVE ' + String(s.wave).padStart(2, '0')
        : numberOf(s.level) + '    /    ' + titles[s.level].toUpperCase()
      text(g, title, ox, oy, '14px Mono', gold)
      let objective = s.arcade
        ? s.intermission
          ? 'Next wave in ' + ceil(s.intermission) + 's'
          : 'Hold the flight deck'
        : objectives[s.level][s.phase]
      if (s.guide && !s.arcade && !nonCombat(s) && count && !(s.level === 2 && s.phase === 1))
        objective = count === 1 ? 'Clear the last guard' : 'Clear the guards'
      text(g, objective, ox, oy + 25, '23px Cond')
      const status = radioStatus(s)
      if (status && !s.arcade) {
        text(g, status, ox, oy + 49, '15px Barlow', s.detection > 0.45 ? red : s.sled?.moving ? ice : gold)
        if (s.level === FERRY) {
          rect(g, ox, oy + 61, 138, 3, '#091720')
          rect(g, ox, oy + 61, 138 * clamp((s.sled.z - 16) / 31), 3, s.sled.moving ? ice : gold)
        }
        if (s.detection > 0.08 && !s.story.alert) {
          rect(g, ox, oy + 61, 138, 3, '#091720')
          rect(g, ox, oy + 61, s.detection * 138, 3, red)
        }
      } else if (!count && s.guide && !s.arcade && !s.prompt && !s.intermission)
        text(g, 'Follow the gold route', ox, oy + 49, '15px Barlow', gold)
      if (count && (!status || s.arcade))
        text(
          g,
          count +
            ' hostile' +
            (count === 1 ? '' : 's') +
            (s.level === 2 && s.phase === 1 ? '   /   Wave ' + s.wave + ' of 3' : ''),
          ox,
          oy + 49,
          '14px Barlow',
          '#eaeef0',
        )
    }
    if (!portrait && w > 880) compass(g, s, X, 26, min(170, X - 380))
    if (s.opt.stats)
      text(
        g,
        (s.fps ? round(s.fps) + ' FPS' : '…') + (portrait ? '' : '    ' + s.renderer),
        portrait ? w - 22 : w - 95,
        portrait ? 95 : 32,
        '14px Mono',
        paper,
        'right',
      )
    if (s.arcade && !s.match && !portrait)
      text(g, String(s.stats.score).padStart(6, '0'), w - 98, 68, '26px Cond', paper, 'right')
  }
  g.save()
  g.translate(X, Y)
  if (s.level === 1 && s.phase === 2) {
    circle(g, 0, 0, 1.6, paper)
  } else if (p.aim > 0.84) {
    circle(g, 0, 0, 3.1, '#fe3819')
    circle(g, 0, 0, 1.3, '#ffdfae')
    if (p.slot) circle(g, 0, 0, 14, '#e63316bd', 1.6)
  } else {
    g.globalAlpha = 1 - p.aim
    let gap = (s.weapons[p.slot].pellets ? 19 : 7) + p.heat * 11 + p.walk * 3 + p.sprint * 5
    if (s.weapons[p.slot].pellets) circle(g, 0, 0, gap + 3, paper, 1.46)
    if (p.sprint > 0.35) text(g, '⌃', 0, 0, '20px Mono', paper, 'center')
    else
      for (let i = 0; i < 4; i++) {
        g.rotate(PI / 2)
        line(g, gap, 0, gap + 7, 0, '#061019b8', 3.6)
        line(g, gap, 0, gap + 7, 0, paper, 1.6)
      }
    circle(g, 0, 0, 1.4, paper)
  }
  g.restore()
  if (p.hit) {
    g.save()
    g.translate(X, Y)
    g.rotate(PI / 4)
    g.globalAlpha = min(1, p.hit * 12)
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2)
      line(g, 8, 0, 17, 0, s.hitKind === 1 ? red : s.hitKind === 2 ? gold : paper, 2.4)
    }
    g.restore()
  }
  for (let [i, a] of s.points.slice(-4).entries()) {
    g.globalAlpha = clamp(a.t * 3)
    text(g, a.text, X + 44, Y - 24 + i * 19 - (1.35 - a.t) * 11, '16px Cond', gold)
    g.globalAlpha = 1
  }
  if (s.prompt && p.aim < 0.68) {
    let [type, label] = s.prompt
    let content =
      (type === 'wait' ? '' : s.touch ? 'TAP   ' : s.controller ? '[ RB ]   ' : '[ E ]   ') +
      label.toUpperCase()
    g.font = '18px Cond'
    let ww = g.measureText(content).width
    rect(g, X - ww / 2 - 14, Y + 48, ww + 28, 35, ink)
    text(g, content, X, Y + 65, '18px Cond', type === 'log' ? gold : paper, 'center')
  } else if (
    !(s.level === 1 && s.phase === 2) &&
    (p.reload || p.ammo[p.slot] < (p.aim > 0.64 ? 1 : Math.ceil(s.weapons[p.slot].max * 0.22)))
  ) {
    let empty = p.ammo[p.slot] === 0 && p.reserve[p.slot] === 0
    text(
      g,
      p.reload
        ? 'RELOADING'
        : empty
          ? s.touch
            ? 'SWAP WEAPON'
            : 'Q   SWAP WEAPON'
          : s.touch
            ? 'RELOAD'
            : 'R   RELOAD',
      X,
      Y + 58,
      '16px Cond',
      gold,
      'center',
    )
    if (p.reload) rect(g, X - 40, Y + 73, 80 * (1 - p.reload / s.weapons[p.slot].reload), 2, ice)
  }
  if (s.noticeTime > 0) {
    g.globalAlpha = clamp(s.noticeTime * 3)
    text(g, s.notice.toUpperCase(), X, small ? 118 : 104, '18px Cond', gold, 'center')
    g.globalAlpha = 1
  }
  const bottom = h - (small ? 26 : 43)
  if (s.level === 1 && s.phase === 2) {
    g.restore()
    return
  }
  if (!s.touch) {
    let hp = p.hp < 36 ? red : paper
    rect(g, l, bottom - 19, 19, 6, hp)
    rect(g, l + 6.5, bottom - 25, 6, 18, hp)
    text(g, ceil(p.hp), l + 28, bottom - 16, '30px Cond', hp)
    text(
      g,
      s.training
        ? 'PRACTICE'
        : s.protection > 0
          ? 'SHIELDED'
          : p.slide
            ? 'SLIDING'
            : p.cover
              ? p.peek > 0.4
                ? 'PEEKING'
                : 'IN COVER'
              : p.crouch > 0.4
                ? 'CROUCHED'
                : 'RAO  /  07',
      l + 82,
      bottom - 14,
      '13px Mono',
      paper,
    )
    for (let j = 0; j < 10; j++) {
      rect(g, l + 16 * j, bottom + 5, 14, 5, '#c3d4da45')
      rect(g, l + 16 * j, bottom + 5, 14 * clamp(p.hp / 10 - j), 5, hp)
    }
  } else {
    text(g, '+ ' + ceil(p.hp), l, bottom, '23px Cond', p.hp < 35 ? red : paper)
    rect(g, l + 58, bottom - 4, 110, 6, '#a6b4be63')
    rect(g, l + 58, bottom - 4, 1.1 * p.hp, 6, ice)
  }
  const reserve = s.range || (rules(s).rookie && !s.arcade) ? '∞' : p.reserve[p.slot]
  let x = w - l,
    y = bottom
  if (s.touch) {
    text(g, p.ammo[p.slot] + ' / ' + reserve, x, y, '24px Cond', paper, 'right')
  } else {
    let wpn = s.weapons[p.slot]
    text(g, wpn.name.toUpperCase(), x, y - 67, '19px Cond', paper, 'right')
    text(g, wpn.label, x - 125, y - 66, '13px Mono', ice, 'right')
    text(
      g,
      String(p.ammo[p.slot]).padStart(2, '0'),
      x - 61,
      y - 22,
      '53px Cond',
      p.ammo[p.slot] < 7 ? orange : paper,
      'right',
    )
    text(g, '/ ' + reserve, x, y - 15, '22px Cond', '#d5dce0', 'right')
    for (let i = 0; i < wpn.max; i++)
      rect(
        g,
        x - 112 + (i * 112) / wpn.max,
        y + 7,
        112 / wpn.max - 1.2,
        4.6,
        i < p.ammo[p.slot] ? paper : '#bccbdb5c',
      )
    if (!s.training && !s.range) {
      circle(g, x - 162, y - 15, 8, paper, 2.4)
      rect(g, x - 165, y - 29, 8, 5, paper)
      line(g, x - 162, y - 27, x - 150, y - 23, paper, 2.5)
      text(g, p.gren, x - 144, y - 14, '21px Cond')
      text(g, s.controller ? 'LB' : 'G', x - 161, y + 7, '12px Mono', paper, 'center')
    }
  }
  if (s.transition > 0 && !s.arcade && s.level !== 2 && !portrait) {
    g.globalAlpha = clamp(s.transition)
    text(
      g,
      extra[s.level]
        ? s.map.checks[s.phase - 1].toUpperCase()
        : s.level === 0
          ? 'SIGNAL TRACED'
          : 'EAST PUMP ONLINE',
      X,
      137,
      '14px Mono',
      ice,
      'center',
    )
    g.globalAlpha = 1
  }
  if (p.cover && p.peek < 0.19 && !s.radio && !s.prompt && !s.training && !s.range) {
    text(
      g,
      (s.touch ? 'Tap Aim' : s.controller ? 'LT' : 'Right click  /  Z') + '    Peek over cover',
      X,
      bottom,
      '16px Barlow',
      paper,
      'center',
    )
  } else if (!s.training && !s.touch && !small && !s.radio && s.time < 32) {
    let tips = [
      'W A S D    Move      •      Shift    Sprint      •      Mouse    Look',
      'Right click    Aim      •      Left click    Fire      •      R    Reload',
      'G    Grenade      •      Q    Swap weapon      •      E    Use',
      'C    Crouch or slide      •      V    Melee      •      P    Pause',
    ]
    text(
      g,
      s.controller ? 'LT    Aim      •      RT    Fire      •      RB    Use' : tips[floor(s.time / 5) % 4],
      X,
      bottom,
      '15px Barlow',
      paper,
      'center',
    )
  }
  g.restore()
}
function insertion(g, s, w, h, k) {
  const b = clamp(s.intro * 1.5) * 0.08 * h
  rect(g, 0, 0, w, b, '#030608')
  rect(g, 0, h - b, w, b, '#030608')
  g.save()
  g.scale(k, k)
  g.shadowBlur = 9
  g.shadowColor = '#051019'
  g.globalAlpha = clamp((4.5 - s.intro) * 3) * clamp((s.intro - 0.5) * 2)
  const x = (w / k) * 0.06,
    y = (h / k) * 0.49
  text(g, s.map.place?.toUpperCase() || 'NORTH ATLANTIC   /   02:13 UTC', x, y - 43, '15px Mono', gold)
  text(
    g,
    titles[s.level].toUpperCase(),
    x,
    y + 4,
    min(60, ((w / k) * 1.6) / titles[s.level].length) + 'px Anton',
  )
  text(g, 'MINA RAO   •   RESCUE SEVEN', x, y + 57, '18px Cond')
  text(
    g,
    s.touch ? 'TAP TO SKIP' : s.controller ? 'A   SKIP' : 'SPACE   SKIP',
    w / k - 19,
    h / k - 23,
    '13px Mono',
    paper,
    'right',
  )
  g.restore()
}
function chaseHud(g, s, w, h, k, project) {
  let p = s.p
  g.save()
  g.shadowColor = '#021317'
  g.shadowBlur = 4
  for (let b of [s.target, ...s.boats]) {
    if (b.dead) continue
    let isTarget = b === s.target,
      q = project(b.x, isTarget ? 4.3 : 3.8, b.z)
    let x = clamp(q?.[0] ?? (b.x < 0 ? 0 : w), 30, w - 30),
      y = clamp(q?.[1] ?? h / 2, h * 0.18, h * 0.81)
    let shade = isTarget ? ice : red
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    g.save()
    g.rotate(PI / 4)
    g.lineWidth = 2
    g.strokeStyle = shade
    g.strokeRect(-6, -6, 12, 12)
    g.restore()
    if (isTarget) text(g, 'NOOR', 0, -21, '16px Cond', ice, 'center')
    else {
      rect(g, -17, -18, 34, 3, ink)
      rect(g, -17, -18, (34 * b.hp) / b.maxHp, 3, red)
      if (b.flash > 0) glow(g, 0, 28, 29, '#ff7c20')
    }
    g.restore()
  }
  g.scale(k, k)
  let W = w / k,
    H = h / k,
    X = W / 2,
    Y = H / 2
  let left = 26
  text(g, 'AIR SUPPORT   /   ' + max(1, s.wave) + ' OF 3', left, 29, '14px Mono', gold)
  text(g, 'Protect the lifeboat', left, 55, '25px Cond')
  text(g, 'HULL   ' + ceil(p.hp) + '%', left, 82, '15px Mono', p.hurt ? red : ice)
  rect(g, left, 98, 167, 6, ink)
  rect(g, left, 98, (167 * p.hp) / 100, 6, p.hurt ? red : ice)
  g.save()
  g.translate(X, Y)
  circle(g, 0, 0, 19, p.hit ? gold : paper, 1.5)
  for (let i = 0; i < 4; i++) {
    g.rotate(PI / 2)
    line(g, 12, 0, 27, 0, paper, 1.8)
  }
  circle(g, 0, 0, 2, gold)
  if (p.hit) {
    g.rotate(PI / 4)
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2)
      line(g, 5, 0, 14, 0, s.hitKind ? red : gold, 3)
    }
  }
  let col = s.jam || p.heat > 0.75 ? red : gold
  text(
    g,
    s.jam ? 'OVERHEATED' : p.heat > 0.72 ? 'RELEASE TO COOL' : 'HEAT',
    0,
    50,
    '16px Cond',
    col,
    'center',
  )
  rect(g, -54, 66, 108, 4, ink)
  rect(g, -54, 66, 108 * p.heat, 4, col)
  g.restore()
  if (!s.touch) text(g, 'MOUNTED GUN    /    ∞', W - 30, H - 42, '21px Cond', paper, 'right')
  if (s.protection > 0) text(g, 'HULL PATCHED', left, 126, '16px Cond', ice)
  if (s.clearing) text(g, 'LIFEBOAT SECURE', X, H * 0.24, '26px Cond', ice, 'center')
  g.restore()
}
function helmHud(g, s, w, h, k, project) {
  const u = s.helm,
    gate = u.gates[u.index]
  g.save()
  g.shadowColor = '#021317'
  g.shadowBlur = 5
  if (gate) {
    const z = gate.z - u.travel
    for (let i of [-1, 1]) {
      const q = project(gate.x + i * (u.width + 1.08), 3, z)
      if (q) glow(g, q[0], q[1], clamp(q[2] * 2.92, 28, 116), '#35ffcd', 0.94)
    }
    const aim = project(gate.x, 4.65, z)
    const x = clamp(aim?.[0] ?? (gate.x > s.p.x ? w : 0), 34, w - 34)
    const y = clamp(aim?.[1] ?? h * 0.28, h * 0.23, h * 0.42)
    const error = gate.x - s.p.x - u.velocity * 0.43
    const dir = abs(error) < u.width * 0.69 ? 0 : Math.sign(error)
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    const col = dir ? gold : ice
    g.rotate(-dir * PI * 0.5)
    for (let i of [-1, 1]) line(g, 0, 0, i * 12, -9, col, 3)
    g.restore()
    text(g, round(z) + ' M', x, y - 26 * k, 15 * k + 'px Mono', paper, 'center')
  }
  if (s.opt.motion) {
    for (let i = 0; i < 74; i++) {
      const [a, b, f] = rain[i],
        v = (u.time * f + a) % 1,
        side = i % 2 ? -1 : 1
      const x = w * (0.5 + side * (0.25 + v * 0.31 + 0.12 * b)),
        y = h * (0.77 - (0.2 + 0.15 * b) * sin(v * PI) + 0.08 * b)
      line(g, x, y, x + v * 9 * side, y + v * v * 9, '#b6dbe77a', v * 2)
    }
  }
  if (u.hit) rect(g, 0, 0, w, h, 'rgba(199,49,23,' + u.hit * 0.24 + ')')
  g.scale(k, k)
  const W = w / k,
    H = h / k
  text(g, 'NOOR RAO    /    LIFEBOAT', 22, 25, '14px Mono', gold)
  text(
    g,
    'HULL  ' + ceil(s.p.hp) + '%     ' + round(1.944 * u.speed) + ' KT',
    22,
    53,
    '18px Cond',
    u.hit ? red : paper,
  )
  rect(g, 22, 69, 151, 5, ink)
  rect(g, 22, 69, (151 * s.p.hp) / 100, 5, ice)
  for (let i = 0; i < 9; i++) {
    const x = W / 2 - 88 + 20 * i
    if (u.flags[i] === false) {
      line(g, x + 4, 21, x + 12, 30, red, 2.5)
      line(g, x + 4, 30, x + 12, 21, red, 2.5)
    } else rect(g, x, 24, 16, 4, i < u.index ? ice : i === u.index ? gold : '#acc3d885')
  }
  const label = u.hit
    ? 'Hull impact'
    : u.clean
      ? '+150   Clear passage'
      : s.clearing
        ? 'Lifeboat secure'
        : u.time < 6.5
          ? 'Steer between the green lights'
          : 'Passage  ' + (u.index + 1) + '  /  9'
  text(g, label, W / 2, W < 724 ? 103 : 52, '23px Cond', u.hit ? red : u.clean ? ice : paper, 'center')
  if (u.time < 8.4) {
    const hint = s.touch
      ? 'Move the stick to steer'
      : s.controller
        ? 'Left stick to steer'
        : 'A / D    Steer       W / S    Speed'
    text(g, hint, W / 2, W < 724 ? 131 : 82, '16px Barlow', paper, 'center')
  }
  if (u.time < 1.71) {
    g.globalAlpha = clamp((1.71 - u.time) * 4)
    rect(g, 0, 0, W, H, 'rgba(7,18,27,' + clamp(0.91 - u.time * 1.5) + ')')
    g.globalAlpha = 1
  }
  g.restore()
}
