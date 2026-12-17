import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSpring } from '@react-spring/web'
import type { SpringValue } from '@react-spring/web'

import type { DragHandlers } from '../../use-gesture'
import { useRefreshTask } from './useRefreshTask'
import type { PullRefreshPhase, PullRefreshState, RefreshTaskOptions } from './useRefreshTask'

export type { PullRefreshPhase, PullRefreshState }

export interface UsePullRefreshOptions extends RefreshTaskOptions {
  /** Maximum damped pull distance (px). */
  maxDistance?: number
  /** Height (px) kept visible while refreshing. */
  refreshHeight?: number
}

export interface PullRefreshGestureState extends PullRefreshState {
  y: SpringValue<number>
}

export interface PullRefreshController {
  /** Render-facing state for the indicator and content offset. */
  state: PullRefreshGestureState
  /** Standard drag handlers; spread onto a drag provider or gesture binding. */
  bindings: DragHandlers
}

const PULL_SPRING_CONFIG = { tension: 260, friction: 28 }
const COLLAPSE_SPRING_CONFIG = { tension: 260, friction: 30 }

function dampRawDistance(raw: number, maxDistance: number) {
  if (raw <= 0) return 0
  // Move 1:1 near the start, then slow down smoothly and asymptote to maxDistance.
  const damped = (raw * maxDistance) / (raw + maxDistance * 0.55)
  return Math.min(damped, maxDistance)
}

/** Gesture-driven pull-to-refresh (non-native): spring offset + drag handlers. */
export function usePullRefresh(options: UsePullRefreshOptions): PullRefreshController {
  const {
    onRefresh,
    threshold: thresholdOption = 56,
    maxDistance = 110,
    refreshHeight = 56,
    minRefreshDuration = 350,
    doneDuration = 350,
    disabled = false
  } = options

  const threshold = Math.min(thresholdOption, maxDistance)
  const task = useRefreshTask({
    onRefresh,
    threshold,
    minRefreshDuration,
    doneDuration,
    disabled
  })
  const { phase: taskPhase, canRefresh } = task.state
  const { updatePull, startRefresh, cancelPull } = task.actions

  const activeRef = useRef(false)
  const pulledRawRef = useRef(0)
  const lastRawRef = useRef(0)
  const mountedRef = useRef(true)
  // Whether the done indicator is still collapsing back to the top after the
  // refresh task already moved to idle.
  const [settling, setSettling] = useState(false)
  const phase: PullRefreshPhase = taskPhase === 'idle' && settling ? 'done' : taskPhase

  const [{ y }, api] = useSpring(() => ({ y: 0, config: PULL_SPRING_CONFIG }))

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const onDragStart = useCallback(() => {
    if (!canRefresh) return
    activeRef.current = true
    pulledRawRef.current = 0
    lastRawRef.current = 0
    setSettling(false)
    api.set({ y: 0 })
  }, [api, canRefresh])

  const onDragMove = useCallback(
    (rawDistance: number) => {
      if (!activeRef.current) return
      // Only accumulate downward deltas during this touch. Upward movement is
      // ignored instead of rewinding, but pulling down again starts adding
      // immediately from the current position without a dead zone.
      const delta = rawDistance - lastRawRef.current
      lastRawRef.current = rawDistance
      if (delta <= 0) return
      pulledRawRef.current += delta
      const distance = dampRawDistance(pulledRawRef.current, maxDistance)
      api.set({ y: distance })
      updatePull(distance)
    },
    [api, maxDistance, updatePull]
  )

  const onDragEnd = useCallback(
    (_offset: number, _direction: number, _velocity: number, cancelled = false) => {
      if (!activeRef.current) return
      activeRef.current = false
      const distance = dampRawDistance(pulledRawRef.current, maxDistance)
      pulledRawRef.current = 0
      lastRawRef.current = 0
      if (!cancelled && distance >= threshold) {
        setSettling(true)
        api.start({ y: refreshHeight, config: PULL_SPRING_CONFIG })
        void startRefresh().then(() => {
          if (!mountedRef.current) return
          api.start({
            y: 0,
            config: COLLAPSE_SPRING_CONFIG,
            onRest: () => {
              if (mountedRef.current) setSettling(false)
            }
          })
        })
      } else {
        cancelPull()
        api.start({ y: 0, config: COLLAPSE_SPRING_CONFIG })
      }
    },
    [api, cancelPull, maxDistance, refreshHeight, startRefresh, threshold]
  )

  const state = useMemo<PullRefreshGestureState>(
    () => ({ phase, refreshHeight, y }),
    [phase, refreshHeight, y]
  )
  const bindings = useMemo<DragHandlers>(
    () => ({
      canDrag: () => canRefresh && !settling,
      onDragStart,
      onDragMove,
      onDragEnd
    }),
    [canRefresh, onDragEnd, onDragMove, onDragStart, settling]
  )

  return useMemo(() => ({ state, bindings }), [bindings, state])
}
