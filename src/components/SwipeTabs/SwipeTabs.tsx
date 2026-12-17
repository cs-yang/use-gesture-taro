import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { Text, View } from '@tarojs/components'
import { animated } from '@react-spring/web'

import { HorizontalDragProvider } from '../../use-gesture'
import { PullList } from '../PullList'
import { useSwipeTabs } from './useSwipeTabs'

const AnimatedView = animated(View as any)

export interface SwipeTabItem {
  key: string
  title: string
}

export interface SwipeTabsProps<T extends SwipeTabItem = SwipeTabItem> {
  tabs: T[]
  initialIndex?: number
  /** Called when a tab's pull-to-refresh is released past the threshold. */
  onRefresh: (tab: T, index: number) => void | Promise<void>
  renderContent: (tab: T, index: number) => ReactNode
  onChange?: (index: number) => void
  className?: string
  contentClassName?: string
}

interface TabPanelProps {
  width: number
  onRefresh: () => void | Promise<void>
  children: ReactNode
}

function TabPanel({ width, onRefresh, children }: TabPanelProps) {
  return (
    <View
      className='relative h-full shrink-0 touch-pan-y overflow-hidden'
      style={{ width: `${width}px` }}
    >
      <PullList onRefresh={onRefresh}>{children}</PullList>
    </View>
  )
}

export function SwipeTabs<T extends SwipeTabItem = SwipeTabItem>(props: SwipeTabsProps<T>) {
  const {
    tabs,
    initialIndex = 0,
    onRefresh,
    renderContent,
    onChange,
    className = '',
    contentClassName = 'bg-slate-100'
  } = props

  const swipe = useSwipeTabs({
    count: tabs.length,
    initialIndex,
    onChange
  })
  const { index, width, x } = swipe.state
  const { setIndex } = swipe.actions
  // Keep the animated style reference stable across re-renders (tab index and
  // parent state updates) so the spring animation is not re-bound mid-flight.
  const trackStyle = useMemo(
    () => ({
      width: `${tabs.length * width}px`,
      transform: x.to((value) => `translate3d(${value}px, 0, 0)`),
      willChange: 'transform'
    }),
    [tabs.length, width, x]
  )

  return (
    <HorizontalDragProvider {...swipe.bindings}>
      <View className={`flex h-full flex-col overflow-hidden ${className}`}>
        <View className='flex shrink-0 items-center border-b border-slate-200 bg-white'>
          {tabs.map((tab, i) => {
            const active = i === index
            return (
              <View
                key={tab.key}
                className='relative flex flex-1 flex-col items-center justify-center py-3'
                onClick={() => setIndex(i)}
              >
                <Text
                  className={`text-base ${
                    active ? 'font-semibold text-indigo-600' : 'text-slate-500'
                  }`}
                >
                  {tab.title}
                </Text>
                {active ? (
                  <View className='absolute bottom-0 h-[3px] w-6 rounded-full bg-indigo-500' />
                ) : null}
              </View>
            )
          })}
        </View>

        <View className={`relative flex-1 touch-pan-y overflow-hidden ${contentClassName}`}>
          <AnimatedView className='flex h-full' style={trackStyle as any}>
            {tabs.map((tab, i) => (
              <TabPanel key={tab.key} width={width} onRefresh={() => onRefresh(tab, i)}>
                {renderContent(tab, i)}
              </TabPanel>
            ))}
          </AnimatedView>
        </View>
      </View>
    </HorizontalDragProvider>
  )
}
