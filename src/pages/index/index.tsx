import { useMemo, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { animated, useSpring } from '@react-spring/web'

import { useDrag, useGesture } from '@use-gesture/react'

const AnimatedView = animated(View as any)
const AnimatedText = animated(Text as any)

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function pxToRpx(px: number, windowWidth: number) {
  return (px * 750) / windowWidth
}

export default function Index() {
  const windowWidth = useMemo(() => Taro.getSystemInfoSync().windowWidth || 375, [])

  /* ---------- 1. useDrag：记录 movement，filterTaps 让轻点不算拖拽 ---------- */
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const bindDrag = useDrag(
    ({ movement: [mx, my], down, cancel }) => {
      setIsDragging(down && !cancel)
      setDrag({ x: mx, y: my })
    },
    { filterTaps: true }
  )

  /* ---------- 2. axis + filterTaps：只允许横向拖拽，轻点仍然触发 onClick ---------- */
  const [axisX, setAxisX] = useState(0)
  const [clicks, setClicks] = useState(0)
  const [dragCount, setDragCount] = useState(0)
  const bindAxis = useGesture(
    {
      onDrag: ({ movement: [mx], last, tap }) => {
        setAxisX(clamp(mx, -80, 80))
        if (last && !tap) setDragCount((count) => count + 1)
      },
      onClick: () => setClicks((count) => count + 1)
    },
    { drag: { axis: 'x', filterTaps: true } }
  )

  /* ---------- 3. usePinch：双指缩放 ---------- */
  const [scale, setScale] = useState(1)
  const bindPinch = useGesture(
    {
      onPinch: ({ offset: [value] }) => setScale(Number(value.toFixed(2)))
    },
    { pinch: { scaleBounds: { min: 0.5, max: 2.5 }, rubberband: true } }
  )

  /* ---------- 4. react-spring：animated 包装 Taro 组件，直接驱动样式 ---------- */
  const [springTarget, setSpringTarget] = useState(0)
  const springs = useSpring({
    n: springTarget,
    config: { tension: 220, friction: 24 }
  })

  const dragXRpx = pxToRpx(Math.abs(drag.x), windowWidth)

  return (
    <View className='box-border min-h-screen px-3 pb-[30px] pt-3'>
      <Text className='block text-2xl font-semibold text-slate-800'>@use-gesture/react Taro 适配验证</Text>
      <Text className='mt-1 block text-sm text-slate-400'>
        TARO_ENV = {process.env.TARO_ENV} · 设计宽度 {windowWidth}px
      </Text>

      <View
        className='mt-3 flex items-center justify-between rounded-[10px] bg-white p-3 shadow-sm'
        onClick={() => Taro.navigateTo({ url: '/pages/tabs/index' })}
      >
        <View className='min-w-0 flex-1'>
          <Text className='block text-lg font-semibold text-slate-800'>滑动 Tab + 下拉刷新</Text>
          <Text className='mt-1 block text-sm text-gray-500'>
            useSwipeTabs / usePullRefresh / PullList 组合示例
          </Text>
        </View>
        <Text className='ml-3 text-sm text-indigo-500'>进入 ›</Text>
      </View>

      <View
        className='mt-3 flex items-center justify-between rounded-[10px] bg-white p-3 shadow-sm'
        onClick={() => Taro.navigateTo({ url: '/pages/pull-list/index' })}
      >
        <View className='min-w-0 flex-1'>
          <Text className='block text-lg font-semibold text-slate-800'>上拉加载 + 下拉刷新</Text>
          <Text className='mt-1 block text-sm text-gray-500'>
            PullList 列表容器（依赖 usePullRefresh）
          </Text>
        </View>
        <Text className='ml-3 text-sm text-indigo-500'>进入 ›</Text>
      </View>

      {/* 1 */}
      <View className='mt-3 rounded-[10px] bg-white p-3 shadow-sm'>
        <Text className='block text-lg font-semibold text-slate-800'>1. useDrag + filterTaps</Text>
        <Text className='mt-1 block text-sm leading-normal text-gray-500'>拖动方块，数值来自 movement（px）。</Text>
        <View className='relative mt-3 flex h-[130px] items-center justify-center rounded-lg bg-slate-100'>
          <View
            className={`flex h-20 w-20 touch-none items-center justify-center rounded-[12px] bg-linear-to-br from-indigo-400 to-indigo-600 transition-shadow duration-150 ${isDragging ? 'shadow-lg' : ''}`}
            style={{
              transform: `translate3d(${drag.x}px, ${drag.y}px, 0)`
            }}
            catchMove
            {...(bindDrag() as any)}
          >
            <Text className='text-sm text-white'>drag me</Text>
          </View>
        </View>
        <Text className='mt-4 block text-sm text-gray-700'>
          movement: {drag.x.toFixed(1)}, {drag.y.toFixed(1)} px · {dragXRpx.toFixed(1)} rpx
        </Text>
        <Text className='mt-[3px] block text-xs text-slate-400'>
          换算 rpx = px × 750 / windowWidth
        </Text>
      </View>

      {/* 2 */}
      <View className='mt-3 rounded-[10px] bg-white p-3 shadow-sm'>
        <Text className='block text-lg font-semibold text-slate-800'>2. axis: 'x' + filterTaps + onClick</Text>
        <Text className='mt-1 block text-sm leading-normal text-gray-500'>
          拖动只取横向、限制在 ±80px；轻点触发 onClick，拖动后不会误触发点击。
        </Text>
        <View className='relative mt-3 flex h-[60px] touch-pan-y items-center justify-center' catchMove {...(bindAxis() as any)}>
          <View className='h-[6px] w-full rounded-full bg-slate-100' />
          <View
            className='absolute h-[88px] w-[88px] rounded-full bg-green-500'
            style={{ transform: `translate3d(${axisX}px, 0, 0)` }}
          />
        </View>
        <Text className='mt-4 block text-sm text-gray-700'>
          x: {axisX.toFixed(1)}px · 点击 {clicks} 次 · 完成拖拽 {dragCount} 次
        </Text>
      </View>

      {/* 3 */}
      <View className='mt-3 rounded-[10px] bg-white p-3 shadow-sm'>
        <Text className='block text-lg font-semibold text-slate-800'>3. usePinch</Text>
        <Text className='mt-1 block text-sm leading-normal text-gray-500'>双指缩放下面的方块（scaleBounds 0.5 ~ 2.5）。</Text>
        <View className='mt-3 flex h-[150px] touch-none items-center justify-center rounded-lg bg-slate-100' catchMove {...(bindPinch() as any)}>
          <View
            className='flex h-[90px] w-[90px] items-center justify-center rounded-[12px] bg-linear-to-br from-amber-500 to-red-500'
            style={{ transform: `scale(${scale})` }}
          >
            <Text className='text-base text-white'>{scale.toFixed(2)}x</Text>
          </View>
        </View>
        <Text className='mt-4 block text-sm text-gray-700'>scale: {scale.toFixed(2)}</Text>
      </View>

      {/* 4 */}
      <View className='mt-3 rounded-[10px] bg-white p-3 shadow-sm'>
        <Text className='block text-lg font-semibold text-slate-800'>4. react-spring</Text>
        <Text className='mt-1 block text-sm leading-normal text-gray-500'>
          useSpring 驱动数值，Tap 卡片在 0 / 100 之间切换目标值。
        </Text>
        <View
          className='mt-3 rounded-lg bg-slate-100 p-2.5'
          onClick={() => setSpringTarget((target) => (target === 0 ? 100 : 0))}
        >
          <View className='h-3 overflow-hidden rounded-full bg-slate-200'>
            <AnimatedView
              className='h-full rounded-full bg-linear-to-r from-sky-500 to-indigo-500'
              style={{ width: springs.n.to((value) => `${clamp(value, 0, 100)}%`) }}
            />
          </View>
          <AnimatedText className='mt-4 block text-sm text-gray-700'>
            {springs.n.to((value) => `spring n = ${value.toFixed(1)}`)}
          </AnimatedText>
        </View>
        <View
          className='mt-4 flex items-center justify-center rounded-md bg-slate-100 py-2'
          onClick={() => setSpringTarget(0)}
        >
          <Text className='text-sm text-gray-600'>reset to 0</Text>
        </View>
      </View>
      {/* 5 */}
      <View className='mt-3 rounded-[10px] bg-white p-3 shadow-sm'>
        <Text className='block text-lg font-semibold text-slate-800'>5. 独立 Hooks 示例页面</Text>
        <Text className='mt-1 block text-sm leading-normal text-gray-500'>
          每个页面只单独使用一个 hook，验证不依赖 PullList / SwipeTabs 组件也能工作。
        </Text>
        {[
          {
            title: 'useRefreshTask',
            desc: '只使用刷新任务状态机（phase / canRefresh / updatePull）',
            url: '/pages/refresh-task/index'
          },
          {
            title: 'usePullRefresh',
            desc: '自己绑定 DragHandlers 实现下拉刷新弹簧动画',
            url: '/pages/standalone-pull/index'
          },
          {
            title: 'useSwipeTabs',
            desc: '自己渲染轨道并绑定横向拖拽切换面板',
            url: '/pages/standalone-swipe/index'
          },
          {
            title: 'useNativeRefresher',
            desc: '直接绑定到 Taro ScrollView 原生 refresher',
            url: '/pages/native-refresher/index'
          }
        ].map((demo) => (
          <View
            key={demo.url}
            className='mt-2 rounded-lg bg-slate-50 px-3 py-2.5'
            onClick={() => Taro.navigateTo({ url: demo.url })}
          >
            <Text className='block text-sm font-medium text-indigo-600'>{demo.title}</Text>
            <Text className='mt-1 block text-xs text-slate-400'>{demo.desc}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
