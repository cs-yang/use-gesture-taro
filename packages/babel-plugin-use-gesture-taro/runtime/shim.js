/**
 * Minimal BOM shim for Taro / mini-program runtimes.
 *
 * This must be evaluated before @use-gesture/core is imported, because
 * `SUPPORT` is computed at module evaluation time.
 */
const g = typeof globalThis !== 'undefined' ? globalThis : {}

export const isTaroRuntime = !!(g.wx || !g.HTMLElement)

function trySet(target, key, value) {
  try {
    target[key] = value
  } catch (error) {
    // Some mini-program globals (e.g. TaroWindow#document) are getter-only.
  }
}

if (isTaroRuntime) {
  // Taro's webpack setup rewrites a bare `window` reference to the
  // `window` exported by @tarojs/runtime (a TaroWindow instance), NOT the
  // host's globalThis.window. @use-gesture/core detects touch/pointer
  // support from that same object at module evaluation time, so referencing
  // `window` here patches the exact object core will read.
  const runtimeWindow = typeof window !== 'undefined' ? window : undefined
  const w =
    runtimeWindow ||
    g.window || {
      setTimeout,
      clearTimeout,
      addEventListener() {},
      removeEventListener() {},
      navigator: { maxTouchPoints: 5, userAgent: '' }
    }
  if (!g.window) trySet(g, 'window', w)

  let doc = w.document || g.document
  if (!doc) {
    doc = {
      createElement: () => ({}),
      pointerLockElement: null
    }
    trySet(w, 'document', doc)
    trySet(g, 'document', doc)
  }

  if (!doc.createElement) trySet(doc, 'createElement', () => ({}))
  if (!('pointerLockElement' in doc)) trySet(doc, 'pointerLockElement', null)

  // Force core to resolve device: 'pointer' with pointerCapture enabled.
  if (!('onpointerdown' in w)) trySet(w, 'onpointerdown', null)
  if (!('ontouchstart' in w)) trySet(w, 'ontouchstart', null)

  // DragEngine warns in dev when touchAction is 'auto'. The target we hand to
  // core is synthetic, so report a safe value for it only.
  const originalGetComputedStyle = w.getComputedStyle
  if (!originalGetComputedStyle || !originalGetComputedStyle.__useGestureTaroPatched) {
    const patchedGetComputedStyle = (element) => {
      if (element && element.__useGestureTaroTarget) {
        return { touchAction: 'none' }
      }
      return typeof originalGetComputedStyle === 'function'
        ? originalGetComputedStyle.call(w, element)
        : { touchAction: 'none' }
    }
    patchedGetComputedStyle.__useGestureTaroPatched = true
    trySet(w, 'getComputedStyle', patchedGetComputedStyle)
  }

  if (!g.HTMLElement) {
    trySet(g, 'HTMLElement', function HTMLElement() {})
  }
}
