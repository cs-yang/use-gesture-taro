import './shim'

import {
  useDrag as useWebDrag,
  useGesture as useWebGesture,
  usePinch as useWebPinch
} from '@use-gesture/react'

/** Converts an actual viewport px value into rpx using the given window width. */
export function pxToRpx(px, windowWidth) {
  return (px * 750) / windowWidth
}

/** Returns a `transform` that makes core expose movement/offset/delta in rpx. */
export function rpxTransform(windowWidth) {
  const ratio = 750 / windowWidth
  return (v) => [v[0] * ratio, v[1] * ratio]
}

/** Creates a DOM-like PointerEvent from one Taro touch point. */
export function createTaroPointerEvent(event, type, touch) {
  const currentTarget = event.currentTarget || event.target || {}
  const target = {
    __useGestureTaroTarget: true,
    id: currentTarget.id,
    dataset: currentTarget.dataset || {},
    rawEvent: event,
    setPointerCapture() {},
    hasPointerCapture() {
      return true
    },
    releasePointerCapture() {}
  }

  return {
    type,
    pointerId: touch.identifier === undefined ? 1 : touch.identifier,
    pointerType: 'touch',
    isPrimary: true,
    // The adapter drives transforms in page coordinates, so use pageX/pageY.
    // While the page is scrolling, clientY stays stale relative to the finger
    // and the dragged element drifts behind it.
    clientX: touch.pageX !== undefined ? touch.pageX : touch.clientX || 0,
    clientY: touch.pageY !== undefined ? touch.pageY : touch.clientY || 0,
    buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
    target,
    currentTarget: target,
    timeStamp: event.timeStamp || Date.now(),
    cancelable: true,
    rawEvent: event,
    preventDefault() {},
    stopPropagation() {}
  }
}

function getTouches(event, type) {
  const changed = event.changedTouches || []
  if (type === 'pointerup' || type === 'pointercancel') return changed
  return changed.length ? changed : event.touches || []
}

/** Converts `bind()` props into Taro component event handlers. */
export function toTaroHandlers(props) {
  const call = (fn, event, type) => {
    if (typeof fn !== 'function') return
    getTouches(event, type).forEach((touch) => fn(createTaroPointerEvent(event, type, touch)))
  }

  const handlers = {
    onTouchStart(event) {
      call(props.onPointerDown, event, 'pointerdown')
    },
    onTouchMove(event) {
      call(props.onPointerMove, event, 'pointermove')
    },
    onTouchEnd(event) {
      call(props.onPointerUp, event, 'pointerup')
    },
    onTouchCancel(event) {
      call(props.onPointerCancel, event, 'pointercancel')
    }
  }

  // Compatibility shim: delete this bridge once Taro supports event capture
  // and forward core's onClickCapture/onClick props directly instead.
  //
  // Taro 4.3 still doesn't implement the capture phase: its runtime warns
  // "Taro 暂未实现 event 的 capture 特性" and ignores the `capture` option.
  // The mini-program has native `capture-bind:tap`, but Taro React doesn't
  // expose it yet (NervJS/taro#533). So core's `onClickCapture` cannot run
  // before the user's onClick. Instead, expose one Taro onClick that runs the
  // core click gate first and only forwards to core's native onClick when the
  // gate doesn't stop propagation. This requires the click handler to be part
  // of the core handlers, e.g. useGesture({ onDrag, onClick }).
  //
  // Only add this bridge when filterTaps is enabled (core provides
  // onClickCapture) and a native click handler exists. Without filterTaps
  // there is no gate to emulate.
  if (typeof props.onClickCapture === 'function' && typeof props.onClick === 'function') {
    handlers.onClick = (event) => {
      const stopped = { value: false }
      const clickEvent = Object.assign({}, event, {
        // Taro tap detail is usually an object; core checks `event.detail > 0`.
        detail: typeof event.detail === 'number' ? event.detail : 1,
        preventDefault() {
          if (event.preventDefault) event.preventDefault()
        },
        stopPropagation() {
          stopped.value = true
          if (event.stopPropagation) event.stopPropagation()
        }
      })

      props.onClickCapture(clickEvent)
      if (!stopped.value) props.onClick(clickEvent)
    }
  }

  return handlers
}

/** Keeps the web `bind()` call shape while exposing Taro-compatible handlers. */
function toTaroBind(bind) {
  if (bind === undefined) return undefined
  return (...args) => {
    const props = typeof bind === 'function' ? bind(...args) : bind
    return toTaroHandlers(props)
  }
}

/** Taro-compatible `useDrag`. Values are in px unless you pass `transform: rpxTransform(...)`. */
export function useDrag(handler, config = {}) {
  return toTaroBind(useWebDrag(handler, config))
}

/** Taro-compatible `usePinch`. Multi-touch points are forwarded by identifier. */
export function usePinch(handler, config = {}) {
  return toTaroBind(useWebPinch(handler, config))
}

/** Taro-compatible `useGesture`. Multi-touch points are forwarded by identifier. */
export function useGesture(handlers, config = {}) {
  return toTaroBind(useWebGesture(handlers, config))
}
