export const PULL_LIST_TOTAL = 24

export interface PullItem {
  id: number
  title: string
  desc: string
}

export interface PullListData {
  items: PullItem[]
  total: number
  nextOffset: number
  hasMore: boolean
  refreshCount: number
  refreshedAt: string
}

export interface TabFeedItem {
  id: number
  title: string
}

export interface TabFeedData {
  key: string
  items: TabFeedItem[]
  refreshCount: number
  refreshedAt: string
}

const ALL_ITEMS: PullItem[] = Array.from({ length: PULL_LIST_TOTAL }, (_, index) => ({
  id: index + 1,
  title: `第 ${index + 1} 条演示数据`,
  desc: `支持下拉刷新与上拉加载 · 第 ${index + 1} 条`
}))

const pullState = {
  refreshCount: 0,
  refreshedAt: '尚未刷新'
}

const tabStates = new Map<string, { refreshCount: number; refreshedAt: string }>()

function getTabState(key: string) {
  let state = tabStates.get(key)
  if (!state) {
    state = { refreshCount: 0, refreshedAt: '尚未刷新' }
    tabStates.set(key, state)
  }
  return state
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function formatTime(date: Date) {
  const pad = (value: number) => `${value}`.padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** Simulated paginated request that returns one page of the list. */
export async function fetchPullListPage(params: {
  offset: number
  limit: number
  refresh?: boolean
}): Promise<PullListData> {
  await delay(600)
  if (params.refresh) {
    pullState.refreshCount += 1
    pullState.refreshedAt = formatTime(new Date())
  }
  const start = Math.max(0, Math.min(params.offset, ALL_ITEMS.length))
  const end = Math.min(start + Math.max(0, params.limit), ALL_ITEMS.length)
  return {
    items: ALL_ITEMS.slice(start, end),
    total: ALL_ITEMS.length,
    nextOffset: end,
    hasMore: end < ALL_ITEMS.length,
    refreshCount: pullState.refreshCount,
    refreshedAt: pullState.refreshedAt
  }
}

/** Simulated tab feed request; `refresh` bumps the mock server refresh counter. */
export async function fetchTabFeed(params: {
  key: string
  titles: string[]
  refresh?: boolean
}): Promise<TabFeedData> {
  await delay(800)
  const state = getTabState(params.key)
  if (params.refresh) {
    state.refreshCount += 1
    state.refreshedAt = formatTime(new Date())
  }
  return {
    key: params.key,
    items: params.titles.map((title, index) => ({ id: index + 1, title })),
    refreshCount: state.refreshCount,
    refreshedAt: state.refreshedAt
  }
}
