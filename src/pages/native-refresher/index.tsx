import { useCallback, useState } from 'react'
import { ScrollView, Text, View } from '@tarojs/components'

import { useNativeRefresher } from '../../components/PullList'
import type { PullRefreshPhase } from '../../components/PullList'
import { USE_NATIVE_REFRESHER } from '../../components/PullList/platform'

const PHASE_LABEL: Record<PullRefreshPhase, string> = {
  idle: 'idle',
  pulling: 'pulling',
  ready: 'ready',
  refreshing: 'refreshing',
  done: 'done'
}

const ITEMS = Array.from({ length: 16 }, (_, index) => ({
  id: index + 1,
  title: `原生 refresher 列表项 ${index + 1}`,
  desc: '由 useNativeRefresher 直接绑定到 ScrollView'
}))

function formatTime(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default function NativeRefresherPage() {
  const [refreshCount, setRefreshCount] = useState(0)
  const [refreshedAt, setRefreshedAt] = useState('尚未刷新')

  const handleRefresh = useCallback(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 800))
    setRefreshCount((count) => count + 1)
    setRefreshedAt(formatTime(new Date()))
  }, [])

  const refresher = useNativeRefresher({
    onRefresh: handleRefresh,
    threshold: 56,
    maxDistance: 110,
    refreshHeight: 56,
    minRefreshDuration: 350,
    doneDuration: 350
  })
  const { phase, refreshHeight } = refresher.state
  const { props, onScrollTop } = refresher.bindings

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

  return (
    <View className='flex flex-col overflow-hidden bg-slate-100' style={{ height: '100vh' }}>
      <View className='m-3 shrink-0 rounded-[12px] bg-white p-4 shadow-sm'>
        <View className='flex items-center justify-between'>
          <Text className='text-lg font-semibold text-slate-800'>useNativeRefresher 独立使用</Text>
          <Text className='rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-600'>
            原生 ScrollView
          </Text>
        </View>
        <Text className='mt-2 block text-sm leading-normal text-slate-500'>
          直接把 bindings.props 展开到 ScrollView，onScroll 时回调
          bindings.onScrollTop；{USE_NATIVE_REFRESHER ? '当前 weapp 环境下原生 refresher 生效，在顶部下拉体验。' : '当前非 weapp 环境下 refresher props 为空，页面向下滚动可查看布局。'}
        </Text>
        <View className='mt-3 flex rounded-lg bg-slate-50 p-3'>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>state.phase</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>
              {PHASE_LABEL[phase]}
            </Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>刷新次数</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>{refreshCount}</Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>最近刷新</Text>
            <Text className='mt-1 block text-base font-medium text-slate-700'>{refreshedAt}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        className='min-h-0 flex-1'
        scrollY
        enhanced
        bounces={false}
        showScrollbar={false}
        onScroll={(event: any) => onScrollTop(event?.detail?.scrollTop ?? 0)}
        {...props}
      >
        <View className='relative'>
          <View
            className='absolute left-0 right-0 top-0 flex items-center justify-center'
            style={{ top: `${-refreshHeight}px`, height: `${refreshHeight}px` }}
          >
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

          <View className='px-3 pb-6 pt-3'>
            {ITEMS.map((item) => (
              <View
                key={item.id}
                className='mb-2 flex items-center rounded-[10px] bg-white px-3 py-3 shadow-sm'
              >
                <View className='mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50'>
                  <Text className='text-xs font-semibold text-emerald-600'>{item.id}</Text>
                </View>
                <View className='min-w-0 flex-1'>
                  <Text className='block text-base leading-snug text-slate-800'>{item.title}</Text>
                  <Text className='mt-1 block text-xs text-slate-400'>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
