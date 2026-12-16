import { useCallback } from 'react'
import { Text, View } from '@tarojs/components'
import useSWRInfinite, { type SWRInfiniteKeyLoader } from 'swr/infinite'

import { PullList } from '../../components/PullList'
import { fetchPullListPage, PULL_LIST_TOTAL, type PullListData } from '../../mocks/api'

const PAGE_SIZE = 6
const INITIAL_COUNT = 8

type PullListKey = readonly ['pull-list', number, number]

const getKey: SWRInfiniteKeyLoader<PullListData, PullListKey | null> = (
  pageIndex,
  previousPage
) => {
  if (previousPage && !previousPage.hasMore) return null
  const offset = previousPage ? previousPage.nextOffset : 0
  const limit = pageIndex === 0 ? INITIAL_COUNT : PAGE_SIZE
  return ['pull-list', offset, limit] as const
}

export default function PullListPage() {
  const { data, isLoading, mutate, size, setSize } = useSWRInfinite<PullListData>(
    getKey,
    (key: PullListKey) => fetchPullListPage({ offset: key[1], limit: key[2] }),
    { revalidateFirstPage: false }
  )

  const pages = data ?? []
  const items = pages.flatMap((page) => page.items)
  const total = pages[0]?.total ?? PULL_LIST_TOTAL
  const refreshCount = pages[0]?.refreshCount ?? 0
  const refreshedAt = pages[0]?.refreshedAt ?? '尚未刷新'
  const lastPage = pages[pages.length - 1]
  const hasMore = lastPage ? lastPage.hasMore : true
  const count = items.length

  const handleRefresh = useCallback(async () => {
    const fresh = await fetchPullListPage({ offset: 0, limit: INITIAL_COUNT, refresh: true })
    await mutate([fresh], { revalidate: false })
    if (size !== 1) void setSize(1)
  }, [mutate, setSize, size])

  const handleLoadMore = useCallback(async () => {
    if (!hasMore) return
    await setSize(size + 1)
  }, [hasMore, setSize, size])

  return (
    <View className='flex flex-col overflow-hidden bg-slate-100' style={{ height: '100vh' }}>
      <PullList
        className='min-h-0 flex-1'
        onRefresh={handleRefresh}
        onLoadMore={handleLoadMore}
        hasMore={hasMore}
      >
        <View className='px-3 pb-6 pt-3'>
          <View className='rounded-[12px] bg-white p-4 shadow-sm'>
            <View className='flex items-center justify-between'>
              <Text className='text-lg font-semibold text-slate-800'>上拉加载 + 下拉刷新</Text>
              <Text className='rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-600'>
                PullList
              </Text>
            </View>
            <Text className='mt-2 block text-sm leading-normal text-slate-500'>
              上滑到列表底部自动加载下一页，回到顶部下拉可刷新并重置列表。
            </Text>
            <View className='mt-3 flex rounded-lg bg-slate-50 p-3'>
              <View className='flex-1'>
                <Text className='block text-xs text-slate-400'>已加载</Text>
                <Text className='mt-1 block text-xl font-semibold text-slate-800'>
                  {count}/{total}
                </Text>
              </View>
              <View className='flex-1'>
                <Text className='block text-xs text-slate-400'>刷新次数</Text>
                <Text className='mt-1 block text-xl font-semibold text-slate-800'>
                  {refreshCount}
                </Text>
              </View>
              <View className='flex-1'>
                <Text className='block text-xs text-slate-400'>最近刷新</Text>
                <Text className='mt-1 block text-base font-medium text-slate-700'>
                  {refreshedAt}
                </Text>
              </View>
            </View>
          </View>

          <Text className='mt-4 block text-sm font-medium text-slate-500'>
            当前列表（共 {count} 条）
          </Text>
          {isLoading ? (
            <View className='mt-4 flex items-center justify-center py-6'>
              <View className='refresh-spinner mr-2 h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent' />
              <Text className='text-sm text-slate-500'>加载中...</Text>
            </View>
          ) : (
            items.map((item) => (
              <View
                key={item.id}
                className='mt-2 flex items-center rounded-[10px] bg-white px-3 py-3 shadow-sm'
              >
                <View className='mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50'>
                  <Text className='text-xs font-semibold text-indigo-600'>{item.id}</Text>
                </View>
                <View className='min-w-0 flex-1'>
                  <Text className='block text-base leading-snug text-slate-800'>{item.title}</Text>
                  <Text className='mt-1 block text-xs text-slate-400'>{item.desc}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </PullList>
    </View>
  )
}
