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

  const scrollLocked = horizontal?.isDragging ?? false
  const scrollEnabled =
    !scrollLocked &&
    (USE_NATIVE_REFRESHER || (!isDragging && phase !== 'refreshing' && phase !== 'done'))

  return {
    state: { scrollEnabled },
    handlers: { touch: axisDrag.handlers, onScroll }
  }
}
