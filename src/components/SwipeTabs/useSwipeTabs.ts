import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Taro from '@tarojs/taro'
import { useSpring } from '@react-spring/web'
import type { SpringValue } from '@react-spring/web'

import type { DragHandlers } from '../../use-gesture'

export interface UseSwipeTabsOptions {
  /** Total number of tabs. */
  count: number
  initialIndex?: number
  /** Viewport width in px. Defaults to the current window width. */
  width?: number
  /** Switch when dragged past this fraction of the viewport width. */
  threshold?: number
  /** Switch when release velocity (px/ms) exceeds this value. */
  velocityThreshold?: number
  onChange?: (index: number) => void
}

export interface SwipeTabsState {
  index: number
  width: number
  /** Animated x offset (px) of the tab track. */
  x: SpringValue<number>
}

export interface SwipeTabsActions {
  setIndex: (index: number) => void
}

export interface SwipeTabsController {
  state: SwipeTabsState
  actions: SwipeTabsActions
  /** Standard drag handlers; spread onto a drag provider or gesture binding. */
  bindings: DragHandlers
}

const SPRING_CONFIG = { tension: 300, friction: 36 }

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function useSwipeTabs(options: UseSwipeTabsOptions): SwipeTabsController {
  const {
    count,
    initialIndex = 0,
    width: widthOption,
    threshold = 0.25,
    velocityThreshold = 0.4,
    onChange
  } = options

  const detectedWidth = useMemo(
    () => widthOption ?? (Taro.getSystemInfoSync().windowWidth || 375),
    [widthOption]
  )
  const maxIndex = Math.max(0, count - 1)
  const safeInitial = clamp(initialIndex, 0, maxIndex)

  const [index, setIndexState] = useState(safeInitial)

  const indexRef = useRef(safeInitial)
  const widthRef = useRef(detectedWidth)
  const countRef = useRef(count)
  const thresholdRef = useRef(threshold)
  const velocityThresholdRef = useRef(velocityThreshold)
  const onChangeRef = useRef(onChange)
  widthRef.current = detectedWidth
  countRef.current = count
  thresholdRef.current = threshold
  velocityThresholdRef.current = velocityThreshold
  onChangeRef.current = onChange

  const [{ x }, api] = useSpring(() => ({
    x: -safeInitial * detectedWidth,
    config: SPRING_CONFIG
  }))

  const commitIndex = useCallback((next: number) => {
    const clamped = clamp(next, 0, Math.max(0, countRef.current - 1))
    if (clamped === indexRef.current) return clamped
    indexRef.current = clamped
    setIndexState(clamped)
    onChangeRef.current?.(clamped)
    return clamped
  }, [])

  const settle = useCallback(
    (targetIndex: number, immediate = false) => {
      const target = clamp(targetIndex, 0, Math.max(0, countRef.current - 1))
      const next = commitIndex(target)
      const to = -next * widthRef.current
      if (immediate) api.set({ x: to })
      else api.start({ x: to, config: SPRING_CONFIG })
    },
    [api, commitIndex]
  )

  // Keyboard/JS-driven tab change: animate the track to the new panel.
  const setIndex = useCallback(
    (next: number) => {
      const target = clamp(next, 0, Math.max(0, countRef.current - 1))
      if (target === indexRef.current) {
        // Make sure a settled click also snaps back if a drag was interrupted.
        api.start({ x: -target * widthRef.current, config: SPRING_CONFIG })
        return
      }
      commitIndex(target)
      api.start({ x: -target * widthRef.current, config: SPRING_CONFIG })
    },
    [api, commitIndex]
  )

  useEffect(() => {
    // Keep the track aligned when the viewport (or tab count) changes.
    const target = clamp(indexRef.current, 0, Math.max(0, count - 1))
    commitIndex(target)
    api.set({ x: -target * detectedWidth })
  }, [api, commitIndex, count, detectedWidth])

  const canSwipe = useCallback((offsetX: number) => {
    if (countRef.current <= 1) return false
    if (offsetX < 0) return indexRef.current < countRef.current - 1
    if (offsetX > 0) return indexRef.current > 0
    return false
  }, [])

  const onDragStart = useCallback(() => {}, [])

  const onDragMove = useCallback(
    (offsetX: number) => {
      const current = indexRef.current
      const width = widthRef.current
      const atStart = current <= 0 && offsetX > 0
      const atEnd = current >= countRef.current - 1 && offsetX < 0
      const constrained =
        atStart || atEnd
          ? clamp(offsetX * 0.3, -width * 0.25, width * 0.25)
          : clamp(offsetX, -width, width)
      api.set({ x: -current * width + constrained })
    },
    [api]
  )

  const onDragEnd = useCallback(
    (offsetX: number, direction: number, velocity: number, cancelled = false) => {
      const current = indexRef.current
      const width = widthRef.current
      const countNow = countRef.current
      let step = 0

      if (!cancelled && countNow > 1) {
        if (Math.abs(offsetX) > width * thresholdRef.current) {
          step = offsetX < 0 ? 1 : -1
        } else if (velocity >= velocityThresholdRef.current && direction !== 0) {
          step = direction < 0 ? 1 : -1
        }
      }

      settle(current + step)
    },
    [settle]
  )

  const state = useMemo<SwipeTabsState>(
    () => ({ index, width: detectedWidth, x }),
    [detectedWidth, index, x]
  )
  const actions = useMemo<SwipeTabsActions>(() => ({ setIndex }), [setIndex])
  const bindings = useMemo<DragHandlers>(
    () => ({
      canDrag: canSwipe,
      onDragStart,
      onDragMove,
      onDragEnd
    }),
    [canSwipe, onDragEnd, onDragMove, onDragStart]
  )

  return useMemo(() => ({ state, actions, bindings }), [actions, bindings, state])
}
