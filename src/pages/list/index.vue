<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryDailyList } from '@/api/daily'
import { DATE_FILTERS } from '@/utils/constants'
import { formatDate } from '@/utils/helpers'

const authStore = useAuthStore()
const tasks = ref<any[]>([])
const loading = ref(true)
const currentFilter = ref('今天')
const currentPage = ref(1)
const total = ref(0)
const pageSize = 30
const expandedIds = ref<Set<number>>(new Set())

const hasMore = computed(() => tasks.value.length < total.value)

const totalWorkload = computed(() => {
  let sum = 0
  tasks.value.forEach((t: any) => { sum += (t.actual_workload || t.plan_workload || 0) })
  return sum
})

const groupedTasks = computed(() => {
  const g: Record<string, any> = {}
  for (const t of tasks.value) {
    if (!g[t.execute_date]) g[t.execute_date] = { date: t.execute_date, tasks: [], tw: 0 }
    g[t.execute_date].tasks.push(t)
    g[t.execute_date].tw += (t.actual_workload || t.plan_workload || 0)
  }
  return Object.values(g).sort((a: any, b: any) => b.date.localeCompare(a.date))
})

function getDotColor(s: string) { return s === '完成' ? 'bg-success' : s === '进行中' ? 'bg-primary' : 'bg-warning' }
function getBadge(s: string) { return s === '完成' ? 'badge-done' : s === '进行中' ? 'badge-doing' : 'badge-pending' }

async function loadData(reset: boolean) {
  if (reset) { currentPage.value = 1; tasks.value = [] }
  loading.value = true
  try {
    const res = await queryDailyList({ dateCondition: currentFilter.value, executorName: authStore.getCurrentUserName(), pageNo: currentPage.value, pageSize })
    if (reset) tasks.value = res.list
    else tasks.value = [...tasks.value, ...res.list]
    total.value = res.total
  } catch (_) { /* ignore */ }
  loading.value = false
}

function changeFilter(v: string) { currentFilter.value = v; loadData(true) }
function loadMore() { currentPage.value++; loadData(false) }
function toggleExpand(id: number) {
  const ns = new Set(expandedIds.value)
  if (ns.has(id)) ns.delete(id); else ns.add(id)
  expandedIds.value = ns
}
function goEdit(task: any) { uni.navigateTo({ url: `/pages/write/index?id=${task.id}` }) }
function goLogin() { authStore.showLoginDialog() }

onShow(() => {
  if (authStore.isLoggedIn) loadData(true)
  else loading.value = false
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <view class="flex items-center px-lg pt-lg pb-md bg-white border-b border-gray-100">
      <text class="text-36rpx font-600 text-gray-900 flex-1">日报列表</text>
    </view>

    <scroll-view scroll-x class="px-lg pt-lg pb-sm">
      <view class="flex gap-sm whitespace-nowrap">
        <view v-for="f in DATE_FILTERS" :key="f.value" class="pill"
          :class="currentFilter === f.value ? 'pill-active' : 'pill-inactive'" @tap="changeFilter(f.value)">{{ f.label }}</view>
      </view>
    </scroll-view>

    <view class="flex items-center justify-between mx-lg mt-md mb-lg px-md py-sm bg-white rounded-12rpx border border-gray-100">
      <text class="text-26rpx text-gray-500">共 {{ total }} 条</text>
      <text class="text-26rpx text-gray-700 font-500">{{ totalWorkload.toFixed(1) }}h</text>
    </view>

    <view v-if="!authStore.isLoggedIn" class="flex flex-col items-center py-2xl">
      <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg">
        <view class="i-carbon-document-blank text-60rpx text-gray-300" />
      </view>
      <text class="text-28rpx text-gray-400">请先登录查看日报列表</text>
      <view class="btn-primary mt-xl px-2xl" @tap="goLogin">去登录</view>
    </view>

    <view v-else-if="loading && tasks.length === 0" class="mx-lg">
      <view v-for="i in 3" :key="i" class="card px-lg py-md mb-md animate-pulse">
        <view class="h-32rpx bg-gray-200 rounded mb-sm w-2/3" />
        <view class="h-24rpx bg-gray-100 rounded w-1/2" />
      </view>
    </view>

    <view v-else>
      <view v-for="g in groupedTasks" :key="g.date" class="mx-lg mb-lg">
        <view class="flex items-center justify-between py-sm mb-sm">
          <view class="flex items-center gap-sm">
            <view class="i-carbon-calendar text-28rpx text-primary" />
            <text class="text-28rpx font-500 text-gray-700">{{ formatDate(g.date) }}</text>
          </view>
          <text class="text-24rpx text-gray-500">{{ g.tw.toFixed(1) }}h</text>
        </view>
        <view v-for="task in g.tasks" :key="task.id" class="card px-lg py-md mb-md active:scale-98 transition-transform" @tap="toggleExpand(task.id!)">
          <view class="flex items-start gap-md">
            <view class="w-16rpx h-16rpx rounded-full flex-shrink-0 mt-[12rpx]" :class="getDotColor(task.task_state)" />
            <view class="flex-1 min-w-0">
              <view class="flex items-center justify-between">
                <text class="text-30rpx font-500 text-gray-900 truncate">{{ task.task_name }}</text>
                <view class="i-carbon-edit text-32rpx text-gray-400 ml-sm w-60rpx h-60rpx flex-center flex-shrink-0" @tap.stop="goEdit(task)" />
              </view>
              <view class="flex items-center gap-sm mt-8rpx">
                <text v-if="task.project_name" class="text-24rpx text-gray-500">{{ task.project_name }}</text>
                <text class="text-24rpx text-gray-400">{{ task.actual_workload || task.plan_workload || 0 }}h</text>
              </view>
              <view v-if="expandedIds.has(task.id!)" class="mt-sm pt-sm border-t border-gray-100">
                <text v-if="task.finish_desc" class="text-24rpx text-gray-500 line-clamp-2">{{ task.finish_desc }}</text>
                <view v-if="task.confirm_user_name" class="flex items-center gap-sm mt-8rpx">
                  <text class="text-22rpx text-gray-400">确认人: {{ task.confirm_user_name }}</text>
                </view>
              </view>
            </view>
          </view>
          <view class="flex items-center justify-between mt-md">
            <text :class="getBadge(task.task_state)">{{ task.task_state }}</text>
            <text class="text-22rpx text-gray-400">{{ task.execute_date }}</text>
          </view>
        </view>
      </view>

      <view v-if="hasMore" class="mx-lg mb-xl py-md text-center btn-ghost rounded-12rpx" @tap="loadMore">
        {{ loading ? '加载中...' : '加载更多' }}
      </view>
      <view v-if="tasks.length === 0" class="flex flex-col items-center py-2xl">
        <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg">
          <view class="i-carbon-document-blank text-60rpx text-gray-300" />
        </view>
        <text class="text-28rpx text-gray-400">暂无日报记录</text>
      </view>
    </view>
  </view>
</template>
