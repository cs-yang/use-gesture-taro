import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { animated } from '@react-spring/web'
import { ScrollView, Text, View } from '@tarojs/components'

import { VerticalDragProvider } from '../../use-gesture'
import { USE_NATIVE_REFRESHER } from './platform'
import { useNativeRefresher } from './useNativeRefresher'
import { usePullListGesture } from './usePullListGesture'
import { usePullRefresh } from './usePullRefresh'
import type { PullRefreshState } from './useRefreshTask'

const AnimatedView = animated(View as any)

export interface PullListProps {
  children?: ReactNode
  className?: string
  /** Pull-down refresh callback; omit to disable pull-to-refresh. */
  onRefresh?: () => void | Promise<void>
  /** Pull-up load-more callback; omit to hide the footer. */
  onLoadMore?: () => void | Promise<void>
  /** Whether more data is available; false shows `noMoreText`. */
  hasMore?: boolean
  /** Distance (px) from the bottom that triggers load-more. */
  lowerThreshold?: number
  /** Pull distance (px) needed to trigger refresh. */
  threshold?: number
  /** Maximum damped pull distance (px). */
  maxDistance?: number
  /** Height (px) kept visible while refreshing. */
  refreshHeight?: number
  minRefreshDuration?: number
  doneDuration?: number
  disabled?: boolean
  loadMoreText?: string
  loadingText?: string
  noMoreText?: string
}

interface PlatformPullListProps {
  children?: ReactNode
  className: string
  onRefresh?: () => void | Promise<void>
  pullEnabled: boolean
  threshold: number
  maxDistance: number
  refreshHeight: number
  minRefreshDuration: number
  doneDuration: number
  onLoadMore?: () => void | Promise<void>
  hasMore: boolean
  lowerThreshold: number
  loadMoreText: string
  loadingText: string
  noMoreText: string
  disabled: boolean
}

function noop() {}

const NEVER_NATIVE_PULLING = () => false

export function PullList({
  children,
  className = '',
  onRefresh,
  onLoadMore,
  hasMore = true,
  lowerThreshold = 80,
  threshold = 56,
  maxDistance = 110,
  refreshHeight = 56,
  minRefreshDuration = 350,
  doneDuration = 350,
  disabled = false,
  loadMoreText = '上拉加载更多',
  loadingText = '正在加载...',
  noMoreText = '没有更多了'
}: PullListProps) {
  const props: PlatformPullListProps = {
    children,
    className,
    onRefresh,
    pullEnabled: !!onRefresh && !disabled,
    threshold,
    maxDistance,
    refreshHeight,
    minRefreshDuration,
    doneDuration,
    onLoadMore,
    hasMore,
    lowerThreshold,
    loadMoreText,
    loadingText,
    noMoreText,
    disabled
  }

  return USE_NATIVE_REFRESHER ? <NativePullList {...props} /> : <GesturePullList {...props} />
}

function GesturePullList({
  children,
  className,
  onRefresh,
  pullEnabled,
  threshold,
  maxDistance,
  refreshHeight,
  minRefreshDuration,
  doneDuration,
  onLoadMore,
  hasMore,
  lowerThreshold,
  loadMoreText,
  loadingText,
  noMoreText,
  disabled
}: PlatformPullListProps) {
  const pull = usePullRefresh({
    onRefresh: onRefresh ?? noop,
    threshold,
    maxDistance,
    refreshHeight,
    minRefreshDuration,
    doneDuration,
    disabled: !pullEnabled
  })

  return (
    <VerticalDragProvider {...pull.bindings}>
      <PullListView
        className={className}
        pull={pull.state}
        pullEnabled={pullEnabled}
        disabled={disabled}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        lowerThreshold={lowerThreshold}
        loadMoreText={loadMoreText}
        loadingText={loadingText}
        noMoreText={noMoreText}
      >
        {children}
      </PullListView>
    </VerticalDragProvider>
  )
}

function NativePullList({
  children,
  className,
  onRefresh,
  pullEnabled,
  threshold,
  maxDistance,
  refreshHeight,
  minRefreshDuration,
  doneDuration,
  onLoadMore,
  hasMore,
  lowerThreshold,
  loadMoreText,
  loadingText,
  noMoreText,
  disabled
}: PlatformPullListProps) {
  const refresher = useNativeRefresher({
    onRefresh: onRefresh ?? noop,
    threshold,
    maxDistance,
    refreshHeight,
    minRefreshDuration,
    doneDuration,
    disabled: !pullEnabled
  })

  return (
    <PullListView
      className={className}
      pull={refresher.state}
      pullEnabled={pullEnabled}
      disabled={disabled}
      refresherProps={refresher.bindings.props}
      onScrollTop={refresher.bindings.onScrollTop}
      isNativePulling={refresher.bindings.isNativePulling}
      onLoadMore={onLoadMore}
      hasMore={hasMore}
      lowerThreshold={lowerThreshold}
      loadMoreText={loadMoreText}
      loadingText={loadingText}
      noMoreText={noMoreText}
    >
      {children}
    </PullListView>
  )
}

interface PullListViewProps {
  className: string
  pull: PullRefreshState
  pullEnabled: boolean
  disabled: boolean
  refresherProps?: Record<string, any>
  onScrollTop?: (scrollTop: number) => void
  isNativePulling?: () => boolean
  onLoadMore?: () => void | Promise<void>
  hasMore: boolean
  lowerThreshold: number
  loadMoreText: string
  loadingText: string
  noMoreText: string
  children?: ReactNode
}

function PullListView({
  className,
  pull,
  pullEnabled,
  disabled,
  refresherProps = {},
  onScrollTop,
  isNativePulling,
  onLoadMore,
  hasMore,
  lowerThreshold,
  loadMoreText,
  loadingText,
  noMoreText,
  children
}: PullListViewProps) {
  const { phase, refreshHeight: indicatorHeight, y } = pull
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const gesture = usePullListGesture({
    phase,
    refreshEnabled: pullEnabled,
    disabled,
    isNativePulling: isNativePulling ?? NEVER_NATIVE_PULLING
  })

  const [loadingMore, setLoadingMore] = useState(false)
  const loadingMoreRef = useRef(false)
  const mountedRef = useRef(true)
  const hasMoreRef = useRef(hasMore)
  const onLoadMoreRef = useRef(onLoadMore)
  hasMoreRef.current = hasMore
  onLoadMoreRef.current = onLoadMore

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handleScroll = useCallback(
    (event: any) => {
      const top = event?.detail?.scrollTop ?? 0
      onScrollTop?.(top)
      gesture.handlers.onScroll(top)
    },
    [gesture.handlers.onScroll, onScrollTop]
  )

  const triggerLoadMore = useCallback(() => {
    const loader = onLoadMoreRef.current
    if (!loader || disabled || !hasMoreRef.current || loadingMoreRef.current) return
    if (phaseRef.current !== 'idle') return
    loadingMoreRef.current = true
    setLoadingMore(true)

    let result: void | Promise<void>
    try {
      result = loader()
    } catch (error) {
      result = Promise.reject(error)
    }
    Promise.resolve(result)
      .catch(() => undefined)
      .then(() => {
        if (!mountedRef.current) return
        loadingMoreRef.current = false
        setLoadingMore(false)
      })
  }, [disabled])

  const styles = useMemo(
    () =>
      y
        ? {
            indicator: {
              transform: y.to((value) => `translate3d(0, ${value - indicatorHeight}px, 0)`),
              opacity: y.to((value) => Math.min(value / 24, 1))
            },
            content: {
              transform: y.to((value) => `translate3d(0, ${value}px, 0)`)
            }
          }
        : null,
    [indicatorHeight, y]
  )

  const label =
    phase === 'pulling'
      ? '下拉刷新'
      : phase === 'ready'
        ? '释放立即刷新'
        : phase === 'refreshing'
          ? '正在刷新...'
          : phase === 'done'
            ? '刷新完成'
            : ''

  const indicatorStyle = !styles
    ? { top: `${-indicatorHeight}px`, height: `${indicatorHeight}px` }
    : { ...(styles.indicator as any), height: `${indicatorHeight}px` }

  const indicator = (
    <AnimatedView
      className='absolute left-0 right-0 top-0 flex items-center justify-center'
      style={indicatorStyle as any}
    >
      <View className='flex items-center justify-center' style={{ height: `${indicatorHeight}px` }}>
        {phase === 'refreshing' ? (
          <View className='refresh-spinner mr-2 h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent' />
        ) : phase === 'done' ? (
          <Text className='mr-2 text-lg font-semibold leading-none text-emerald-500'>✓</Text>
        ) : phase === 'pulling' || phase === 'ready' ? (
          <Text className='mr-2 text-lg leading-none text-indigo-500'>
            {phase === 'ready' ? '↑' : '↓'}
          </Text>
        ) : null}
        <Text className='text-sm text-slate-500'>{label}</Text>
      </View>
    </AnimatedView>
  )

  const footer = onLoadMore ? (
    <View className='flex items-center justify-center py-4'>
      {loadingMore ? (
        <View className='flex items-center justify-center'>
          <View className='refresh-spinner mr-2 h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent' />
          <Text className='text-sm text-slate-500'>{loadingText}</Text>
        </View>
      ) : hasMore ? (
        <Text className='text-sm text-slate-400'>{loadMoreText}</Text>
      ) : (
        <Text className='text-sm text-slate-400'>{noMoreText}</Text>
      )}
    </View>
  ) : null

  return (
    <View className={`relative flex h-full flex-col overflow-hidden ${className}`}>
      <View className='relative min-h-0 flex-1 overflow-hidden'>
        {!USE_NATIVE_REFRESHER ? indicator : null}

        <AnimatedView
          className='h-full'
          style={styles ? (styles.content as any) : undefined}
        >
          <ScrollView
            className='h-full touch-pan-y'
            style={{ overscrollBehavior: 'none' }}
            scrollY={gesture.state.scrollEnabled}
            enhanced
            bounces={false}
            showScrollbar={false}
            lowerThreshold={lowerThreshold}
            onScrollToLower={triggerLoadMore}
            onScroll={handleScroll}
            {...refresherProps}
            {...gesture.handlers.touch}
          >
            <View className='relative'>
              {USE_NATIVE_REFRESHER ? indicator : null}
              {children}
              {footer}
            </View>
          </ScrollView>
        </AnimatedView>
      </View>
    </View>
  )
}
