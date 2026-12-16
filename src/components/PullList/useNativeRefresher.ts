import { useCallback, useMemo, useRef, useState } from 'react'

import { USE_NATIVE_REFRESHER } from './platform'
import { useRefreshTask } from './useRefreshTask'
import type { PullRefreshState, RefreshTaskOptions } from './useRefreshTask'

export interface UseNativeRefresherOptions extends RefreshTaskOptions {
  /** Maximum pull distance (px) used to clamp the threshold. */
  maxDistance?: number
  /** Height (px) kept visible while refreshing. */
  refreshHeight?: number
}

export interface NativeRefresherBindings {
  /** Props to spread onto the Taro ScrollView. */
  props: Record<string, any>
  /** Resets the refresher when the list scrolls away from the top. */
  onScrollTop: (scrollTop: number) => void
  /** Whether the native refresher currently owns the touch (sync). */
  isNativePulling: () => boolean
}

export interface NativeRefresherController {
  state: PullRefreshState
  bindings: NativeRefresherBindings
}

/**
 * Taro ScrollView native refresher adapter (weapp): maps refresher events to
 * the shared refresh task and provides the ScrollView refresher props.
 */
export function useNativeRefresher(options: UseNativeRefresherOptions): NativeRefresherController {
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
  const { phase } = task.state
  const { updatePull, startRefresh, cancelPull } = task.actions
  const enabled = !disabled
  const activeRef = useRef(false)
  const [triggered, setTriggered] = useState(false)

  const handlePulling = useCallback(
    (event: any) => {
      const dy = event?.detail?.dy ?? 0
      activeRef.current = dy > 0
      updatePull(dy)
    },
    [updatePull]
  )

  const handleRefresh = useCallback(() => {
    activeRef.current = true
    setTriggered(true)
    void startRefresh().then(() => {
      activeRef.current = false
      setTriggered(false)
    })
  }, [startRefresh])

  const handleAbort = useCallback(() => {
    activeRef.current = false
    cancelPull()
  }, [cancelPull])

  const handleRestore = useCallback(() => {
    activeRef.current = false
    setTriggered(false)
    cancelPull()
  }, [cancelPull])

  /** A list scrolling again means the native refresher has collapsed. */
  const onScrollTop = useCallback(
    (scrollTop: number) => {
      if (!enabled || scrollTop <= 0) return
      activeRef.current = false
      cancelPull()
    },
    [cancelPull, enabled]
  )

  const isNativePulling = useCallback(() => activeRef.current, [])

  const refresherProps = useMemo(
    () =>
      enabled && USE_NATIVE_REFRESHER
        ? {
            refresherEnabled: true,
            refresherThreshold: threshold,
            refresherDefaultStyle: 'none',
            refresherBackground: 'transparent',
            refresherTriggered: triggered,
            onRefresherPulling: handlePulling,
            onRefresherRefresh: handleRefresh,
            onRefresherAbort: handleAbort,
            onRefresherRestore: handleRestore
          }
        : {},
    [enabled, handleAbort, handlePulling, handleRefresh, handleRestore, threshold, triggered]
  )

  const state = useMemo<PullRefreshState>(
    () => ({ phase, refreshHeight }),
    [phase, refreshHeight]
  )
  const bindings = useMemo<NativeRefresherBindings>(
    () => ({ props: refresherProps, onScrollTop, isNativePulling }),
    [isNativePulling, onScrollTop, refresherProps]
  )

  return useMemo(() => ({ state, bindings }), [bindings, state])
}
