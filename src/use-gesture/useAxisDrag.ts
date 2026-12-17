import { useRef } from 'react'

import { useDrag } from '@use-gesture/react'
import type { DragController } from './gestureContext'
import { useGestureLock } from './useGestureLock'

export interface UseAxisDragOptions {
  vertical?: DragController
  /** Optional horizontal delegate; omit for a vertical-only gesture. */
  horizontal?: DragController
  /** Disable all drag handling. */
  enabled?: boolean
  /** Minimum movement (px) before locking a direction. */
  lockThreshold?: number
  /** Extra gate for downward dragging, e.g. only allow when the scroll container is at its top. */
  canStartVertical?: () => boolean
  /** Extra gate for horizontal dragging, e.g. block while a refresh is active. */
  canStartHorizontal?: () => boolean
}

/**
 * Composes an optional vertical drag controller with an optional horizontal
 * drag controller behind one axis-locked drag gesture (see `useGestureLock`):
 * - x: horizontal dragging (delegated to `horizontal`)
 * - y: downward dragging (delegated to `vertical`)
 * - scroll/none: ignored for this drag
 */
export function useAxisDrag(options: UseAxisDragOptions) {
  const {
    vertical,
    horizontal,
    enabled = true,
    lockThreshold = 6,
    canStartVertical,
    canStartHorizontal
  } = options

  const verticalRef = useRef(vertical)
  const horizontalRef = useRef(horizontal)
  const enabledRef = useRef(enabled)
  const canStartVerticalRef = useRef(canStartVertical)
  const canStartHorizontalRef = useRef(canStartHorizontal)
  verticalRef.current = vertical
  horizontalRef.current = horizontal
  enabledRef.current = enabled
  canStartVerticalRef.current = canStartVertical
  canStartHorizontalRef.current = canStartHorizontal

  const lastXRef = useRef({ direction: 0, velocity: 0 })
  const lastYRef = useRef(0)
  const verticalStartYRef = useRef(0)
  const axisStartedRef = useRef(false)

  const lock = useGestureLock({
    lockThreshold,
    resolveLock: (mx, my) => {
      const canHorizontalNow = canStartHorizontalRef.current
        ? canStartHorizontalRef.current()
        : true
      const canVerticalNow = canStartVerticalRef.current ? canStartVerticalRef.current() : true
      const horizontalDominant = Math.abs(mx) >= Math.abs(my)
      const verticalTarget = verticalRef.current
      const canVerticalDrag =
        my > 0 && !!verticalTarget && verticalTarget.canDrag(my) && canVerticalNow
      const horizontalTarget = horizontalRef.current

      if (horizontalDominant) {
        if (
          canHorizontalNow &&
          mx !== 0 &&
          horizontalTarget &&
          horizontalTarget.canDrag(mx)
        ) {
          return 'x'
        }
        if (canVerticalDrag) {
          // At the boundary, outward horizontal movement cannot drag further,
          // so a downward component should claim the gesture.
          return 'y'
        }
        return 'none'
      }
      if (canVerticalDrag) {
        return 'y'
      }
      // Vertical movement: let the native scroll container scroll. If it
      // reaches the top and the finger keeps pulling down during the same
      // touch, this can be upgraded to a vertical drag below.
      return 'scroll'
    }
  })

  const bind = useDrag(
    ({
      movement: [mx, my],
      first,
      last,
      tap,
      canceled,
      direction: [dx],
      velocity: [vx]
    }: any) => {
      if (!enabledRef.current || tap) return

      if (first) {
        lastXRef.current = { direction: 0, velocity: 0 }
        lastYRef.current = my
        axisStartedRef.current = false
        // If this touch first scrolled the container natively, start measuring
        // the vertical drag from the moment it reaches the top instead of jumping.
        verticalStartYRef.current = lock.begin() ? my : 0
      }
      const dy = my - lastYRef.current
      lastYRef.current = my

      const canHorizontalNow = canStartHorizontalRef.current
        ? canStartHorizontalRef.current()
        : true
      // A refresh/pull started during this drag: abort the horizontal drag and
      // keep ignoring horizontal movement for the rest of the touch.
      if (lock.axis === 'x' && !canHorizontalNow) {
        if (axisStartedRef.current) {
          horizontalRef.current?.onDrag({
            first: false,
            last: true,
            movement: 0,
            direction: 0,
            velocity: 0,
            canceled: true
          })
        }
        axisStartedRef.current = false
        lock.axis = 'scroll'
      }

      if (lock.move(mx, my) === 'pending') {
        if (last) lock.end()
        return
      }

      let current = lock.axis
      const canVerticalNow = canStartVerticalRef.current ? canStartVerticalRef.current() : true
      if (
        current === 'scroll' &&
        dy > 0 &&
        !!verticalRef.current &&
        verticalRef.current.canDrag(my) &&
        canVerticalNow
      ) {
        verticalStartYRef.current = my - dy
        lock.axis = 'y'
        current = 'y'
      }

      if (current === 'x') {
        if (dx !== 0) lastXRef.current = { direction: dx, velocity: vx }
        const horizontalTarget = horizontalRef.current
        if (horizontalTarget) {
          const isLast = !!last
          horizontalTarget.onDrag({
            first: !axisStartedRef.current,
            last: isLast,
            movement: mx,
            direction: isLast
              ? lastXRef.current.direction || Math.sign(mx)
              : lastXRef.current.direction,
            velocity: lastXRef.current.velocity,
            canceled: !!canceled
          })
          axisStartedRef.current = true
        }
        if (last) {
          axisStartedRef.current = false
          lock.end()
        }
      } else if (current === 'y') {
        const distance = my - verticalStartYRef.current
        const verticalTarget = verticalRef.current
        if (verticalTarget) {
          verticalTarget.onDrag({
            first: !axisStartedRef.current,
            last: !!last,
            movement: distance,
            direction: 0,
            velocity: 0,
            canceled: !!canceled
          })
          axisStartedRef.current = true
        }
        if (last) {
          axisStartedRef.current = false
          lock.end()
        }
      } else if (last) {
        axisStartedRef.current = false
        lock.end()
      }
    },
    { filterTaps: true }
  )

  const rawHandlers = bind() as Record<string, any>
  const handlers: Record<string, any> = {
    ...rawHandlers,
    onTouchStart: (event: any) => {
      lock.onTouchStart()
      rawHandlers.onTouchStart?.(event)
    }
  }

  return {
    handlers,
    onNativeScroll: lock.onNativeScroll
  }
}
