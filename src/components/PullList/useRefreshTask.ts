import type { SpringValue } from '@react-spring/web'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type PullRefreshPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'done'

/** Render-facing snapshot shared by the gesture and native refresh adapters. */
export interface PullRefreshState {
  phase: PullRefreshPhase
  refreshHeight: number
  y?: SpringValue<number>
}

export interface RefreshTaskOptions {
  onRefresh: () => void | Promise<void>
  /** Pull distance (px) needed to enter the ready state. */
  threshold?: number
  /** Minimum time (ms) the refreshing state stays visible. */
  minRefreshDuration?: number
  /** Time (ms) the done state stays visible before collapsing. */
  doneDuration?: number
  disabled?: boolean
}

export interface RefreshTaskState {
  phase: PullRefreshPhase
  /** Whether the current phase allows starting a new refresh. */
  canRefresh: boolean
}

export interface RefreshTaskActions {
  /** Updates the pulling/ready phase from the current pull distance. */
  updatePull: (distance: number) => void
  /** Runs the refresh task: refreshing -> done -> idle. */
  startRefresh: () => Promise<void>
  /** Cancels an uncommitted pull back to idle. */
  cancelPull: () => void
}

export interface RefreshTaskController {
  state: RefreshTaskState
  actions: RefreshTaskActions
}

/** Platform-agnostic pull refresh phase and refresh task lifecycle. */
export function useRefreshTask(options: RefreshTaskOptions): RefreshTaskController {
  const {
    onRefresh,
    threshold = 56,
    minRefreshDuration = 350,
    doneDuration = 350,
    disabled = false
  } = options

  const [phase, setPhaseState] = useState<PullRefreshPhase>('idle')
  const phaseRef = useRef<PullRefreshPhase>('idle')
  const mountedRef = useRef(true)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const disabledRef = useRef(disabled)
  const onRefreshRef = useRef(onRefresh)
  disabledRef.current = disabled
  onRefreshRef.current = onRefresh

  const setPhase = useCallback((next: PullRefreshPhase) => {
    if (phaseRef.current === next) return
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  const removeTimer = useCallback((timer: ReturnType<typeof setTimeout>) => {
    timersRef.current = timersRef.current.filter((item) => item !== timer)
  }, [])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer))
    timersRef.current = []
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearTimers()
    }
  }, [clearTimers])

  const cancelPull = useCallback(() => {
    const current = phaseRef.current
    if (current === 'idle' || current === 'refreshing' || current === 'done') return
    setPhase('idle')
  }, [setPhase])

  const updatePull = useCallback(
    (distance: number) => {
      if (disabledRef.current) return
      const current = phaseRef.current
      if (current === 'refreshing' || current === 'done') return
      const next = Math.max(0, distance)
      if (next >= threshold) setPhase('ready')
      else if (next > 0) setPhase('pulling')
      else setPhase('idle')
    },
    [setPhase, threshold]
  )

  const startRefresh = useCallback((): Promise<void> => {
    const current = phaseRef.current
    if (disabledRef.current || current === 'refreshing' || current === 'done') {
      return Promise.resolve()
    }
    clearTimers()
    setPhase('refreshing')

    const startedAt = Date.now()
    let result: void | Promise<void>
    try {
      result = onRefreshRef.current?.()
    } catch (error) {
      result = Promise.reject(error)
    }

    return Promise.resolve(result)
      .catch(() => undefined)
      .then(() => {
        if (!mountedRef.current) return
        const remain = Math.max(0, minRefreshDuration - (Date.now() - startedAt))
        if (remain <= 0) return
        return new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            removeTimer(timer)
            resolve()
          }, remain)
          timersRef.current.push(timer)
        })
      })
      .then(() => {
        if (!mountedRef.current) return
        setPhase('done')
        return new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            removeTimer(timer)
            if (!mountedRef.current) {
              resolve()
              return
            }
            setPhase('idle')
            resolve()
          }, doneDuration)
          timersRef.current.push(timer)
        })
      })
  }, [clearTimers, doneDuration, minRefreshDuration, removeTimer, setPhase])

  const phaseNow = phaseRef.current
  const canRefresh = !disabled && phaseNow !== 'refreshing' && phaseNow !== 'done'

  const state = useMemo<RefreshTaskState>(() => ({ phase, canRefresh }), [canRefresh, phase])
  const actions = useMemo<RefreshTaskActions>(
    () => ({ updatePull, startRefresh, cancelPull }),
    [cancelPull, startRefresh, updatePull]
  )
  return useMemo(() => ({ state, actions }), [actions, state])
}
