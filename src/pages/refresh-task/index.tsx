import { useCallback, useState } from 'react'
import { Text, View } from '@tarojs/components'

import { useRefreshTask } from '../../components/PullList'
import type { PullRefreshPhase } from '../../components/PullList'

const PHASE_LABEL: Record<PullRefreshPhase, string> = {
  idle: 'idle（空闲）',
  pulling: 'pulling（下拉中）',
  ready: 'ready（可释放）',
  refreshing: 'refreshing（刷新中）',
  done: 'done（刷新完成）'
}

const PRESETS = [
  { label: 'updatePull(20)', distance: 20 },
  { label: 'updatePull(40)', distance: 40 },
  { label: 'updatePull(80)', distance: 80 }
]

function formatTime(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default function RefreshTaskPage() {
  const [refreshCount, setRefreshCount] = useState(0)
  const [refreshedAt, setRefreshedAt] = useState('尚未刷新')
  const [events, setEvents] = useState<string[]>([])

  const appendEvent = useCallback((text: string) => {
    setEvents((list) => [text, ...list].slice(0, 6))
  }, [])

  const handleRefresh = useCallback(async () => {
    appendEvent('onRefresh 开始')
    await new Promise<void>((resolve) => setTimeout(resolve, 800))
    setRefreshCount((count) => count + 1)
    setRefreshedAt(formatTime(new Date()))
    appendEvent('onRefresh 完成')
  }, [appendEvent])

  const { state, actions } = useRefreshTask({
    onRefresh: handleRefresh,
    threshold: 56,
    minRefreshDuration: 350,
    doneDuration: 350
  })

  const simulatePull = (distance: number) => {
    actions.updatePull(distance)
    appendEvent(`updatePull(${distance})`)
  }

  return (
    <View className='min-h-screen bg-slate-100 p-3'>
      <View className='rounded-[12px] bg-white p-4 shadow-sm'>
        <View className='flex items-center justify-between'>
          <Text className='text-lg font-semibold text-slate-800'>useRefreshTask 独立使用</Text>
          <Text className='rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-600'>
            state + actions
          </Text>
        </View>
        <Text className='mt-2 block text-sm leading-normal text-slate-500'>
          不依赖 PullList、手势或动画，只用刷新任务状态机驱动任意界面。
        </Text>
        <View className='mt-3 rounded-lg bg-slate-50 p-3'>
          <View className='flex items-center justify-between'>
            <Text className='text-xs text-slate-400'>当前 phase</Text>
            <Text className='text-sm font-semibold text-slate-800'>{PHASE_LABEL[state.phase]}</Text>
          </View>
          <View className='mt-2 flex items-center justify-between'>
            <Text className='text-xs text-slate-400'>state.canRefresh</Text>
            <Text className='text-sm font-semibold text-indigo-600'>
              {String(state.canRefresh)}
            </Text>
          </View>
          <View className='mt-2 flex items-center justify-between'>
            <Text className='text-xs text-slate-400'>刷新次数</Text>
            <Text className='text-sm font-semibold text-slate-800'>{refreshCount}</Text>
          </View>
          <View className='mt-2 flex items-center justify-between'>
            <Text className='text-xs text-slate-400'>最近刷新</Text>
            <Text className='text-sm font-medium text-slate-700'>{refreshedAt}</Text>
          </View>
        </View>
      </View>

      <View className='mt-3 rounded-[12px] bg-white p-4 shadow-sm'>
        <Text className='text-sm font-medium text-slate-700'>actions.updatePull</Text>
        <View className='mt-2 flex flex-wrap'>
          {PRESETS.map((preset) => (
            <View
              key={preset.distance}
              className='mb-2 mr-2 rounded-lg bg-indigo-50 px-3 py-2'
              onClick={() => simulatePull(preset.distance)}
            >
              <Text className='text-xs text-indigo-600'>{preset.label}</Text>
            </View>
          ))}
        </View>
        <View className='mt-2 flex'>
          <View
            className='mr-2 flex-1 rounded-lg bg-indigo-500 py-2.5'
            onClick={() => {
              appendEvent('startRefresh()')
              void actions.startRefresh()
            }}
          >
            <Text className='block text-center text-sm font-medium text-white'>
              startRefresh()
            </Text>
          </View>
          <View
            className='flex-1 rounded-lg bg-slate-100 py-2.5'
            onClick={() => {
              actions.cancelPull()
              appendEvent('cancelPull()')
            }}
          >
            <Text className='block text-center text-sm font-medium text-slate-600'>
              cancelPull()
            </Text>
          </View>
        </View>
        <Text className='mt-3 block text-xs text-slate-400'>
          点击 startRefresh 后观察 refreshing → done → idle 自动流转。
        </Text>
      </View>

      <View className='mt-3 rounded-[12px] bg-white p-4 shadow-sm'>
        <Text className='text-sm font-medium text-slate-700'>调用记录</Text>
        {events.length === 0 ? (
          <Text className='mt-2 block text-xs text-slate-400'>暂无操作</Text>
        ) : (
          events.map((event, index) => (
            <Text key={`${event}-${index}`} className='mt-1 block text-xs text-slate-500'>
              {event}
            </Text>
          ))
        )}
      </View>
    </View>
  )
}
