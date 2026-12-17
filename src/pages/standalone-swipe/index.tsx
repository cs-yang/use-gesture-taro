import { useMemo, useState } from 'react'
import { animated } from '@react-spring/web'
import { Text, View } from '@tarojs/components'

import { useSwipeTabs } from '../../components/SwipeTabs'
import { useAxisDrag, useHorizontalDragController } from '../../use-gesture'

const AnimatedView = animated(View as any)

const PANELS = [
  {
    key: 'alpha',
    title: '面板 A',
    desc: '左右拖动切换面板，也可以点击顶部 Tab 或底部按钮。',
    badgeClass: 'bg-indigo-50 text-indigo-600',
    dotClass: 'bg-indigo-500'
  },
  {
    key: 'beta',
    title: '面板 B',
    desc: '当前面板由 useSwipeTabs 的 state.index 驱动。',
    badgeClass: 'bg-emerald-50 text-emerald-600',
    dotClass: 'bg-emerald-500'
  },
  {
    key: 'gamma',
    title: '面板 C',
    desc: '到达首尾边界后继续向外拖动会触发阻尼回弹。',
    badgeClass: 'bg-amber-50 text-amber-600',
    dotClass: 'bg-amber-500'
  }
]

export default function StandaloneSwipePage() {
  const [activeIndex, setActiveIndex] = useState(0)
  const swipe = useSwipeTabs({ count: PANELS.length, onChange: setActiveIndex })
  const horizontal = useHorizontalDragController(swipe.bindings)
  const axis = useAxisDrag({ horizontal })
  const { index, width, x } = swipe.state
  const { setIndex } = swipe.actions

  const trackStyle = useMemo(
    () => ({
      width: `${PANELS.length * width}px`,
      transform: x.to((value) => `translate3d(${value}px, 0, 0)`),
      willChange: 'transform'
    }),
    [PANELS.length, width, x]
  )

  return (
    <View className='flex flex-col overflow-hidden bg-slate-100' style={{ height: '100vh' }}>
      <View className='m-3 shrink-0 rounded-[12px] bg-white p-4 shadow-sm'>
        <View className='flex items-center justify-between'>
          <Text className='text-lg font-semibold text-slate-800'>useSwipeTabs 独立使用</Text>
          <Text className='rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-600'>
            无 SwipeTabs
          </Text>
        </View>
        <Text className='mt-2 block text-sm leading-normal text-slate-500'>
          直接用 swipe.state 渲染轨道，swipe.bindings 交给 useHorizontalDragController +
          useAxisDrag 绑定到容器，swipe.actions.setIndex 处理点击切换。
        </Text>
        <View className='mt-3 flex rounded-lg bg-slate-50 p-3'>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>state.index</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>{index}</Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>horizontal.isDragging</Text>
            <Text className='mt-1 block text-base font-semibold text-indigo-600'>
              {String(horizontal.isDragging)}
            </Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>state.width</Text>
            <Text className='mt-1 block text-base font-semibold text-slate-800'>{width}</Text>
          </View>
        </View>
      </View>

      <View className='flex shrink-0 items-center border-b border-slate-200 bg-white'>
        {PANELS.map((panel, panelIndex) => {
          const active = panelIndex === index
          return (
            <View
              key={panel.key}
              className='relative flex flex-1 flex-col items-center justify-center py-3'
              onClick={() => setIndex(panelIndex)}
            >
              <Text
                className={`text-base ${
                  active ? 'font-semibold text-indigo-600' : 'text-slate-500'
                }`}
              >
                {panel.title}
              </Text>
              {active ? (
                <View className='absolute bottom-0 h-[3px] w-6 rounded-full bg-indigo-500' />
              ) : null}
            </View>
          )
        })}
      </View>

      <View className='relative min-h-0 flex-1 touch-pan-y overflow-hidden' {...axis.handlers}>
        <AnimatedView className='flex h-full' style={trackStyle as any}>
          {PANELS.map((panel, panelIndex) => (
            <View
              key={panel.key}
              className='h-full shrink-0 p-3'
              style={{ width: `${width}px` }}
            >
              <View className='rounded-[12px] bg-white p-4 shadow-sm'>
                <View className='flex items-center justify-between'>
                  <View className='flex items-center'>
                    <View className={`mr-2 h-2 w-2 rounded-full ${panel.dotClass}`} />
                    <Text className='text-lg font-semibold text-slate-800'>{panel.title}</Text>
                  </View>
                  <Text className={`rounded-full px-2.5 py-1 text-xs ${panel.badgeClass}`}>
                    {panelIndex + 1}/{PANELS.length}
                  </Text>
                </View>
                <Text className='mt-2 block text-sm leading-normal text-slate-500'>
                  {panel.desc}
                </Text>
                <Text className='mt-3 block text-xs text-slate-400'>
                  当前选中：{PANELS[activeIndex].title}
                </Text>
              </View>
            </View>
          ))}
        </AnimatedView>
      </View>

      <View className='flex shrink-0 items-center justify-between border-t border-slate-200 bg-white px-3 pt-2 pb-2'>
        <View
          className='rounded-lg bg-slate-100 px-3 py-2'
          onClick={() => setIndex(index - 1)}
        >
          <Text className='text-xs text-slate-600'>setIndex(index - 1)</Text>
        </View>
        <Text className='text-xs text-slate-500'>左右拖动切换</Text>
        <View
          className='rounded-lg bg-indigo-50 px-3 py-2'
          onClick={() => setIndex(index + 1)}
        >
          <Text className='text-xs text-indigo-600'>setIndex(index + 1)</Text>
        </View>
      </View>
    </View>
  )
}
