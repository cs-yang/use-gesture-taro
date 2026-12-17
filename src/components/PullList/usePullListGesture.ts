import { useCallback, useRef } from 'react'

import {
  useAxisDrag,
  useHorizontalDrag,
  useVerticalDrag,
  type DragController
} from '../../use-gesture'
import { USE_NATIVE_REFRESHER } from './platform'
import type { PullRefreshPhase } from './useRefreshTask'

const NOOP_VERTICAL_DRAG: DragController = {
  isDragging: false,
  canDrag: () => false,
  onDragStart() {},
  onDragMove() {},
  onDragEnd() {}
}

export interface UsePullListGestureOptions {
  phase: PullRefreshPhase
  /** Whether pull-to-refresh is available (onRefresh set and list not disabled). */
  refreshEnabled: boolean
  /** Disables all drag handling on the list. */
  disabled: boolean
  /** Whether the native refresher currently owns the touch (weapp). */
  isNativePulling: () => boolean
}

export interface PullListGestureState {
  scrollEnabled: boolean
}

export interface PullListGestureHandlers {
  /** Touch handlers to spread onto the ScrollView. */
  touch: Record<string, any>
  /** Feeds the ScrollView scrollTop into gesture tracking. */
  onScroll: (scrollTop: number) => void
}

export interface PullListGestureController {
  state: PullListGestureState
  handlers: PullListGestureHandlers
}

/**
 * ScrollView gesture wiring: reads the surrounding horizontal/vertical drag
 * contexts, binds the axis-locked drag and derives its scroll-lock state.
 */
export function usePullListGesture({
  phase,
  refreshEnabled,
  disabled,
  isNativePulling
}: UsePullListGestureOptions): PullListGestureController {
  const horizontal = useHorizontalDrag()
  const vertical = useVerticalDrag()
  const isDragging = vertical?.isDragging ?? false
  const scrollTopRef = useRef(0)
  const canPullRef = useRef(false)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const touchClaimedRef = useRef(false)
  canPullRef.current =
    refreshEnabled && !disabled && phase !== 'refreshing' && phase !== 'done'

  const axisDrag = useAxisDrag({
    vertical: vertical ?? NOOP_VERTICAL_DRAG,
    horizontal: horizontal ?? undefined,
    enabled: !disabled && (!!horizontal || !USE_NATIVE_REFRESHER),
    canStartVertical: () => !USE_NATIVE_REFRESHER && refreshEnabled && scrollTopRef.current <= 0.5,
    canStartHorizontal: () => phase === 'idle' && !isNativePulling()
  })
  const onScroll = useCallback(
    (scrollTop: number) => {
      scrollTopRef.current = scrollTop
      axisDrag.onNativeScroll()
    },
    [axisDrag.onNativeScroll]
  )

  // The ScrollView is a native scroller. When the touch is claimed for a
  // vertical pull at the top, keep the browser from turning it into a native
  // pan / overscroll / pull-to-refresh instead of our custom gesture.
  const baseHandlers = axisDrag.handlers
  const touchHandlers: Record<string, any> = {
    ...baseHandlers,
    onTouchStart: (event: any) => {
      const touch = event?.touches?.[0]
      touchStartRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null
      touchClaimedRef.current = false
      baseHandlers.onTouchStart?.(event)
    },
    onTouchMove: (event: any) => {
      const start = touchStartRef.current
      if (start && event?.touches?.length === 1) {
        const touch = event.touches[0]
        const dx = touch.clientX - start.x
        const dy = touch.clientY - start.y
        if (!touchClaimedRef.current) {
          const atTop = scrollTopRef.current <= 0.5
          if (
            canPullRef.current &&
            atTop &&
            dy >= 6 &&
            dy > Math.abs(dx) &&
            vertical &&
            vertical.canDrag(dy)
          ) {
            touchClaimedRef.current = true
          }
        }
        if (
          touchClaimedRef.current &&
          event.cancelable !== false &&
          typeof event.preventDefault === 'function'
        ) {
          event.preventDefault()
        }
      }
      baseHandlers.onTouchMove?.(event)
    },
    onTouchEnd: (event: any) => {
      touchStartRef.current = null
      touchClaimedRef.current = false
      baseHandlers.onTouchEnd?.(event)
    },
    onTouchCancel: (event: any) => {
      touchStartRef.current = null
      touchClaimedRef.current = false
      baseHandlers.onTouchCancel?.(event)
    }
  }

  const scrollLocked = horizontal?.isDragging ?? false
  const scrollEnabled =
    !scrollLocked &&
    (USE_NATIVE_REFRESHER || (!isDragging && phase !== 'refreshing' && phase !== 'done'))

  return {
    state: { scrollEnabled },
    handlers: { touch: touchHandlers, onScroll }
  }
}
