import { useCallback, useMemo, useState } from 'react'
import { animated } from '@react-spring/web'
import { Text, View } from '@tarojs/components'

import { usePullRefresh } from '../../components/PullList'
import type { PullRefreshPhase } from '../../components/PullList'
import { useAxisDrag, useVerticalDragController } from '../../use-gesture'

const AnimatedView = animated(View as any)

const PHASE_LABEL: Record<PullRefreshPhase, string> = {
  idle: 'idle',
  pulling: 'pulling',
  ready: 'ready',
  refreshing: 'refreshing',
  done: 'done'
}

const ITEMS = Array.from({ length: 8 }, (_, index) => ({
  id: index + 1,
  title: `独立列表项 ${index + 1}`,
  desc: '由 usePullRefresh + useAxisDrag 驱动'
}))

function formatTime(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default function StandalonePullPage() {
  const [refreshCount, setRefreshCount] = useState(0)
  const [refreshedAt, setRefreshedAt] = useState('尚未刷新')

  const handleRefresh = useCallback(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 800))
    setRefreshCount((count) => count + 1)
    setRefreshedAt(formatTime(new Date()))
  }, [])

  const pull = usePullRefresh({
    onRefresh: handleRefresh,
    threshold: 56,
    refreshHeight: 56
  })
  const vertical = useVerticalDragController(pull)
  const axis = useAxisDrag({ vertical })
  const { phase, refreshHeight, y } = pull

  const styles = useMemo(
    () => ({
      indicator: {
        transform: y.to((value) => `translate3d(0, ${value - refreshHeight}px, 0)`),
        opacity: y.to((value) => Math.min(value / 24, 1))
      },
      content: {
        transform: y.to((value) => `translate3d(0, ${value}px, 0)`)
      }
    }),
    [refreshHeight, y]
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
            : '继续向下拖动'

  return (
    <View className='flex flex-col overflow-hidden bg-slate-100' style={{ height: '100vh' }}>
      <View className='m-3 shrink-0 rounded-[12px] bg-white p-4 shadow-sm'>
        <View className='flex items-center justify-between'>
          <Text className='text-lg font-semibold text-slate-800'>usePullRefresh 独立使用</Text>
          <Text className='rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-600'>
            无 PullList
          </Text>
        </View>
        <Text className='mt-2 block text-sm leading-normal text-slate-500'>
          用 usePullRefresh 取 phase/refreshHeight/y 与 canDrag/onDrag，再交给 useVerticalDragController +
          useAxisDrag 直接绑定到普通 View；按住下方列表区域向下拖动。
        </Text>
        <View className='mt-3 flex rounded-lg bg-slate-50 p-3'>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>phase</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>
              {PHASE_LABEL[phase]}
            </Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>vertical.isDragging</Text>
            <Text className='mt-1 block text-base font-semibold text-indigo-600'>
              {String(vertical.isDragging)}
            </Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>刷新次数</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>{refreshCount}</Text>
          </View>
        </View>
        <Text className='mt-2 block text-xs text-slate-400'>最近刷新：{refreshedAt}</Text>
      </View>

      <View
        className='relative min-h-0 flex-1 touch-none overflow-hidden'
        {...axis.handlers}
      >
        <AnimatedView
          className='absolute left-0 right-0 top-0 flex items-center justify-center'
          style={{ ...(styles.indicator as any), height: `${refreshHeight}px` }}
        >
          {phase === 'refreshing' ? (
            <View className='refresh-spinner mr-2 h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent' />
          ) : phase === 'done' ? (
            <Text className='mr-2 text-lg font-semibold leading-none text-emerald-500'>✓</Text>
          ) : (
            <Text className='mr-2 text-lg leading-none text-indigo-500'>
              {phase === 'ready' ? '↑' : '↓'}
            </Text>
          )}
          <Text className='text-sm text-slate-500'>{label}</Text>
        </AnimatedView>

        <AnimatedView className='h-full' style={styles.content as any}>
          <View className='px-3 pb-6 pt-3'>
            {ITEMS.map((item) => (
              <View
                key={item.id}
                className='mb-2 flex items-center rounded-[10px] bg-white px-3 py-3 shadow-sm'
              >
                <View className='mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50'>
                  <Text className='text-xs font-semibold text-indigo-600'>{item.id}</Text>
                </View>
                <View className='min-w-0 flex-1'>
                  <Text className='block text-base leading-snug text-slate-800'>{item.title}</Text>
                  <Text className='mt-1 block text-xs text-slate-400'>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </AnimatedView>
      </View>
    </View>
  )
}
