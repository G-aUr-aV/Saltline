// The simulation never waits for a driver, a shader or the model decoder.
// One opaque canvas is visible at a time. The HUD and controls are shared.
let current,
  requested = -1,
  version = 0
const root = document.documentElement
function report(status) {
  root.dataset.renderer = status
  const label = document.getElementById('driver')
  if (label) label.textContent = status
}
function release() {
  const last = current
  current = null
  if (last) {
    last.canvas.remove()
    last.dispose()
  }
}
export function lostGraphics(error) {
  console.warn('Saltline is continuing in software.', error)
  version++
  release()
  report('Software')
}
async function adapter(choice) {
  // Auto avoids launching the graphics driver on top of another CPU rasterizer.
  if (choice !== 2 && navigator.gpu) {
    let gpu = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null)
    if (gpu && (choice === 1 || !gpu.info?.isFallbackAdapter)) return 'WebGPU'
  }
  if (!window.WebGL2RenderingContext) return null
  const test = document.createElement('canvas')
  const gl = test.getContext('webgl2', {
    failIfMajorPerformanceCaveat: choice === 0,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const name = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  if (choice === 0 && /swiftshader|llvmpipe|softpipe|software|microsoft basic/i.test(name)) return null
  return 'WebGL 2'
}
export async function selectGraphics(choice) {
  if (requested === choice) return
  requested = choice
  const serial = ++version
  release()
  report('Software')
  if (choice === 3) return
  try {
    report('Checking device')
    const driver = await adapter(choice)
    if (serial !== version) return
    if (!driver) {
      report('Software')
      return
    }
    report('Loading ' + driver)
    let canvas = document.createElement('canvas')
    canvas.id = 'enhanced'
    canvas.style.pointerEvents = 'none'
    canvas.setAttribute('aria-hidden', 'true')
    const { create } = await import('./enhanced')
    if (serial !== version) return
    const lost = (err) => {
      if (serial === version) lostGraphics(err)
    }
    let view
    try {
      view = await create(canvas, driver === 'WebGL 2', lost)
    } catch (error) {
      if (driver === 'WebGL 2' || serial !== version) throw error
      // A failed WebGPU canvas cannot be rebound to another context type.
      console.warn('WebGPU did not present a test frame. Trying WebGL 2.', error)
      canvas = canvas.cloneNode(false)
      view = await create(canvas, true, lost)
    }
    if (serial !== version) {
      view.dispose()
      return
    }
    current = view
    canvas.hidden = true
    document.getElementById('fx').before(canvas)
    report(view.name)
  } catch (err) {
    if (serial === version) lostGraphics(err)
  }
}
export function graphics() {
  return current
}
export function downgrade() {
  if (requested === 0 && current) {
    version++
    release()
    report('Software')
    return true
  }
  return false
}
