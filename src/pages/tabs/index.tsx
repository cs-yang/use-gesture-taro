import { useCallback, useState } from 'react'
import { Text, View } from '@tarojs/components'
import useSWR, { mutate } from 'swr'

import { SwipeTabs, type SwipeTabItem } from '../../components/SwipeTabs'
import { fetchTabFeed } from '../../mocks/api'

interface DemoTab extends SwipeTabItem {
  desc: string
  badgeClass: string
  dotClass: string
  titles: string[]
}

const LIST_COUNT = 24

function buildTitles(topics: string[]) {
  return Array.from({ length: LIST_COUNT }, (_, index) => {
    const topic = topics[index % topics.length]
    return `${topic} · 第 ${index + 1} 条`
  })
}

const TABS: DemoTab[] = [
  {
    key: 'recommend',
    title: '推荐',
    desc: '为你精选的今日内容',
    badgeClass: 'bg-indigo-50 text-indigo-600',
    dotClass: 'bg-indigo-500',
    titles: buildTitles([
      'Taro 4.3 手势适配实践',
      'use-gesture 轴锁定详解',
      'react-spring 轨道动画',
      'ScrollView 与下拉刷新冲突处理',
      '页面滚动坐标漂移排查',
      '小程序 touch 事件冒泡'
    ])
  },
  {
    key: 'follow',
    title: '关注',
    desc: '你关注的作者动态',
    badgeClass: 'bg-emerald-50 text-emerald-600',
    dotClass: 'bg-emerald-500',
    titles: buildTitles([
      '手写一个下拉刷新指示器',
      '小程序 touch 事件冒泡',
      'Taro 页面生命周期备忘',
      '组合式 Hook 设计思路',
      '弹簧动画参数调优记录',
      'ScrollView 滚动事件节流'
    ])
  },
  {
    key: 'mine',
    title: '我的',
    desc: '你的收藏与浏览记录',
    badgeClass: 'bg-amber-50 text-amber-600',
    dotClass: 'bg-amber-500',
    titles: buildTitles([
      '收藏：组合式手势 Hook',
      '浏览：React 18 并发渲染',
      '草稿：Tab 组件设计稿',
      '笔记：小程序的滚动容器',
      '灵感：下拉刷新的视觉反馈',
      '归档：手势冲突处理方案'
    ])
  }
]

interface TabFeedProps {
  tab: DemoTab
  index: number
}

function TabFeed({ tab, index }: TabFeedProps) {
  const { data } = useSWR(['tab-feed', tab.key], () =>
    fetchTabFeed({ key: tab.key, titles: tab.titles })
  )

  if (!data) {
    return (
      <View className='flex items-center justify-center py-10'>
        <View className='refresh-spinner mr-2 h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent' />
        <Text className='text-sm text-slate-500'>加载中...</Text>
      </View>
    )
  }

  const refreshCount = data.refreshCount
  const refreshedAt = data.refreshedAt
  const items = data.items

  return (
    <View className='px-3 pb-6 pt-3'>
      <View className='rounded-[12px] bg-white p-4 shadow-sm'>
        <View className='flex items-center justify-between'>
          <View className='flex items-center'>
            <View className={`mr-2 h-2 w-2 rounded-full ${tab.dotClass}`} />
            <Text className='text-lg font-semibold text-slate-800'>{tab.title}</Text>
          </View>
          <Text className={`rounded-full px-2.5 py-1 text-xs ${tab.badgeClass}`}>
            Tab {index + 1}/{TABS.length}
          </Text>
        </View>
        <Text className='mt-2 block text-sm leading-normal text-slate-500'>
          {tab.desc}。上滑列表可滚动，滚到顶部后下拉可刷新当前 Tab，左右滑动可切换 Tab。
        </Text>
        <View className='mt-3 flex rounded-lg bg-slate-50 p-3'>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>刷新次数</Text>
            <Text className='mt-1 block text-xl font-semibold text-slate-800'>{refreshCount}</Text>
          </View>
          <View className='flex-1'>
            <Text className='block text-xs text-slate-400'>最近刷新</Text>
            <Text className='mt-1 block text-base font-medium text-slate-700'>{refreshedAt}</Text>
          </View>
        </View>
      </View>

      <Text className='mt-4 block text-sm font-medium text-slate-500'>
        当前 Tab 内容（共 {items.length} 条，可上下滚动）
      </Text>
      {items.map((item, itemIndex) => (
        <View
          key={item.id}
          className='mt-2 flex items-center rounded-[10px] bg-white px-3 py-3 shadow-sm'
        >
          <View
            className={`mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${tab.badgeClass}`}
          >
            <Text className='text-xs font-semibold'>{itemIndex + 1}</Text>
          </View>
          <View className='min-w-0 flex-1'>
            <Text className='block text-base leading-snug text-slate-800'>{item.title}</Text>
            <Text className='mt-1 block text-xs text-slate-400'>
              第 {itemIndex + 1} 条 · 第 {refreshCount} 次刷新后的内容
            </Text>
          </View>
        </View>
      ))}
      <View className='mt-3 flex items-center justify-center py-3'>
        <Text className='text-xs text-slate-400'>已经到底啦 · 共 {items.length} 条</Text>
      </View>
    </View>
  )
}

export default function TabsPage() {
  const [activeIndex, setActiveIndex] = useState(0)

  const handleRefresh = useCallback(async (tab: DemoTab) => {
    const next = await fetchTabFeed({ key: tab.key, titles: tab.titles, refresh: true })
    await mutate(['tab-feed', tab.key], next, { revalidate: false })
  }, [])

  return (
    <View className='flex flex-col overflow-hidden bg-slate-100' style={{ height: '100vh' }}>
      <SwipeTabs<DemoTab>
        className='flex-1'
        tabs={TABS}
        onChange={setActiveIndex}
        onRefresh={handleRefresh}
        renderContent={(tab, index) => <TabFeed tab={tab} index={index} />}
      />

      <View
        className='flex shrink-0 items-center justify-between border-t border-slate-200 bg-white px-3 pt-2'
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 8px)' }}
      >
        <Text className='text-xs text-slate-500'>
          当前：{TABS[activeIndex].title} ({activeIndex + 1}/{TABS.length})
        </Text>
        <Text className='text-xs text-slate-500'>左右滑动切换 · 顶部下拉刷新</Text>
      </View>
    </View>
  )
}
