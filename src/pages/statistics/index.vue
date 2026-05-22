<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryStatsData } from '@/api/daily'
import { STAT_RANGES } from '@/utils/constants'

const authStore = useAuthStore()
const dataArr = ref<any[]>([])
const loading = ref(true)
const currentRange = ref('本周')

const totalWorkload = computed(() => { let s = 0; dataArr.value.forEach((t: any) => { s += (t.actual_workload || t.plan_workload || 0) }); return s })
const totalTasks = computed(() => dataArr.value.length)
const doneTasks = computed(() => dataArr.value.filter((t: any) => t.task_state === '完成').length)
const doneRate = computed(() => totalTasks.value > 0 ? Math.round((doneTasks.value / totalTasks.value) * 100) : 0)

const typeDist = computed(() => {
  const m: Record<string, number> = {}
  for (const t of dataArr.value) { const tt = t.task_type || '其他'; m[tt] = (m[tt] || 0) + 1 }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6)
})

const statusDist = computed(() => {
  const m: Record<string, number> = {}
  for (const t of dataArr.value) { const ts = t.task_state || '待接收'; m[ts] = (m[ts] || 0) + 1 }
  return [
    { name: '完成', count: m['完成'] || 0, color: '#0D9488' },
    { name: '进行中', count: m['进行中'] || 0, color: '#2563EB' },
    { name: '待接收', count: m['待接收'] || 0, color: '#D97706' },
  ]
})

const projectTop = computed(() => {
  const m: Record<string, number> = {}
  for (const t of dataArr.value) { const pn = t.project_name || '未分类'; m[pn] = (m[pn] || 0) + (t.actual_workload || t.plan_workload || 0) }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10)
})

const maxProject = computed(() => projectTop.value.length > 0 ? projectTop.value[0][1] : 1)

async function loadData() {
  loading.value = true
  try { dataArr.value = await queryStatsData(currentRange.value, authStore.getCurrentUserName()) } catch (_) { /* ignore */ }
  loading.value = false
}

function changeRange(v: string) { currentRange.value = v; loadData() }
function goLogin() { authStore.showLoginDialog() }

onShow(() => { if (authStore.isLoggedIn) loadData(); else loading.value = false })
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <view class="flex items-center px-lg pt-lg pb-md bg-white border-b border-gray-100">
      <text class="text-36rpx font-600 text-gray-900 flex-1">统计分析</text>
    </view>

    <view class="px-lg pt-lg pb-sm flex gap-sm">
      <view v-for="r in STAT_RANGES" :key="r.value" class="pill"
        :class="currentRange === r.value ? 'pill-active' : 'pill-inactive'" @tap="changeRange(r.value)">{{ r.label }}</view>
    </view>

    <view class="mx-lg mt-lg grid grid-cols-3 gap-md">
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <text class="stat-value text-primary">{{ totalWorkload.toFixed(1) }}h</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">总工时</text>
      </view>
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <text class="stat-value text-success">{{ doneRate }}%</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">完成率</text>
      </view>
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <text class="stat-value text-warning">{{ totalTasks }}</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">总任务</text>
      </view>
    </view>

    <view v-if="!authStore.isLoggedIn" class="flex flex-col items-center py-2xl">
      <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg">
        <view class="i-carbon-document-blank text-60rpx text-gray-300" />
      </view>
      <text class="text-28rpx text-gray-400">请先登录查看统计分析</text>
      <view class="btn-primary mt-xl px-2xl" @tap="goLogin">去登录</view>
    </view>

    <view v-else-if="loading" class="mx-lg mt-xl">
      <view v-for="i in 3" :key="i" class="card px-lg py-md mb-md animate-pulse">
        <view class="h-100rpx bg-gray-100 rounded" />
      </view>
    </view>

    <view v-else>
      <!-- task type distribution -->
      <view class="mx-lg mt-xl">
        <text class="text-32rpx font-600 text-gray-900 mb-md block">任务类型分布</text>
        <view class="card px-lg py-lg">
          <view v-for="item in typeDist" :key="item[0]" class="flex items-center justify-between py-sm">
            <text class="text-26rpx text-gray-700">{{ item[0] }}</text>
            <view class="flex items-center gap-sm">
              <view class="h-16rpx rounded-full bg-primary" :style="{ width: (item[1] / totalTasks) * 300 + 'rpx', maxWidth: '300rpx' }" />
              <text class="text-24rpx text-gray-500 w-60rpx text-right">{{ item[1] }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- status distribution -->
      <view class="mx-lg mt-xl">
        <text class="text-32rpx font-600 text-gray-900 mb-md block">任务状态分布</text>
        <view class="card px-lg py-lg">
          <view class="grid grid-cols-3 gap-md">
            <view v-for="item in statusDist" :key="item.name" class="flex flex-col items-center py-md">
              <view class="w-80rpx h-80rpx rounded-full flex-center mb-sm" :style="{ backgroundColor: item.color + '20' }">
                <text class="text-36rpx font-700" :style="{ color: item.color }">{{ item.count }}</text>
              </view>
              <text class="text-24rpx text-gray-500">{{ item.name }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- project top 10 -->
      <view class="mx-lg mt-xl mb-xl">
        <text class="text-32rpx font-600 text-gray-900 mb-md block">项目工时 Top10</text>
        <view class="card px-lg py-lg">
          <view v-for="(item, idx) in projectTop" :key="item[0]" class="flex items-center py-sm">
            <text class="text-24rpx text-gray-400 w-40rpx">{{ idx + 1 }}</text>
            <text class="text-26rpx text-gray-700 flex-1 ml-sm truncate">{{ item[0] }}</text>
            <view class="flex-1 mx-md">
              <view class="h-16rpx rounded-full bg-primary/20">
                <view class="h-full rounded-full bg-primary" :style="{ width: (item[1] / maxProject) * 100 + '%' }" />
              </view>
            </view>
            <text class="text-24rpx text-gray-500 w-80rpx text-right">{{ item[1].toFixed(1) }}h</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>
