import { useRef } from 'react'

export type GestureLockAxis = 'x' | 'y' | 'none' | 'scroll' | null

export interface UseGestureLockOptions {
  /** Minimum movement (px) before an axis is locked. */
  lockThreshold?: number
  /** Picks the axis once the lock threshold is exceeded. */
  resolveLock: (movementX: number, movementY: number) => Exclude<GestureLockAxis, null>
}

/**
 * Axis lock state machine for drag gestures:
 * - x / y: that axis owns the drag until release
 * - scroll: native scrolling owns the touch (can upgrade to y)
 * - none: ignore the rest of this touch
 * - null: not decided yet
 */
export function useGestureLock(options: UseGestureLockOptions) {
  const optionsRef = useRef(options)
  optionsRef.current = options

  const stateRef = useRef({
    axis: null as GestureLockAxis,
    active: false,
    nativeScrolled: false
  })

  return useRef({
    get axis() {
      return stateRef.current.axis
    },
    set axis(axis: GestureLockAxis) {
      stateRef.current.axis = axis
    },

    /** Clears per-touch scroll tracking. */
    onTouchStart() {
      stateRef.current.nativeScrolled = false
    },

    /** Native scroll locks an undecided active drag so it cannot turn sideways. */
    onNativeScroll() {
      const state = stateRef.current
      state.nativeScrolled = true
      if (state.active && state.axis === null) state.axis = 'scroll'
    },

    /** Starts a drag; returns whether the container scrolled natively before it. */
    begin() {
      const state = stateRef.current
      const { nativeScrolled } = state
      state.axis = null
      state.active = true
      state.nativeScrolled = false
      return nativeScrolled
    },

    end() {
      const state = stateRef.current
      state.axis = null
      state.active = false
      state.nativeScrolled = false
    },

    /** Locks the axis once past the threshold; returns 'pending' before that. */
    move(mx: number, my: number): GestureLockAxis | 'pending' {
      const state = stateRef.current
      if (state.axis !== null) return state.axis
      const { lockThreshold = 6, resolveLock } = optionsRef.current
      if (Math.abs(mx) < lockThreshold && Math.abs(my) < lockThreshold) return 'pending'
      state.axis = resolveLock(mx, my)
      return state.axis
    }
  }).current
}
