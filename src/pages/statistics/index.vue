<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryStatsData } from '@/api/daily'
import { STAT_RANGES } from '@/utils/constants'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const data = ref<TaskRecord[]>([])
const loading = ref(true)
const currentRange = ref('本周')

const totalWorkload = computed(() =>
  data.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)
const totalTasks = computed(() => data.value.length)
const doneTasks = computed(() => data.value.filter((t) => t.task_state === '完成').length)
const doneRate = computed(() =>
  totalTasks.value > 0 ? Math.round((doneTasks.value / totalTasks.value) * 100) : 0,
)

// Task type distribution
const typeDist = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const tt = t.task_type || '其他'
    map[tt] = (map[tt] || 0) + 1
  }
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
})

// Status distribution
const statusDist = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const ts = t.task_state || '待接收'
    map[ts] = (map[ts] || 0) + 1
  }
  return [
    { name: '完成', count: map['完成'] || 0, color: '#0D9488' },
    { name: '进行中', count: map['进行中'] || 0, color: '#2563EB' },
    { name: '待接收', count: map['待接收'] || 0, color: '#D97706' },
  ]
})

// Project top 10
const projectTop = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const pn = t.project_name || '未分类'
    map[pn] = (map[pn] || 0) + (t.actual_workload || t.plan_workload || 0)
  }
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
})

const maxProjectWorkload = computed(() =>
  projectTop.value.length > 0 ? projectTop.value[0][1] : 1,
)

async function loadData() {
  loading.value = true
  try {
    data.value = await queryStatsData(currentRange.value, authStore.getCurrentUserName())
  }
  catch (e) {
    console.error('Load stats failed:', e)
  }
  finally {
    loading.value = false
  }
}

function changeRange(value: string) {
  currentRange.value = value
  loadData()
}

onShow(() => {
  if (authStore.isLoggedIn) {
    loadData()
  }
  else {
    loading.value = false
  }
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- nav -->
    <view class="bg-white border-b border-gray-100">
      <view class="page-container flex items-center pt-lg pb-md">
        <text class="text-36rpx font-600 text-gray-900 flex-1">统计分析</text>
      </view>
    </view>

    <view class="page-container">
      <!-- range filters -->
      <view class="pt-lg pb-sm flex gap-sm">
        <view
          v-for="r in STAT_RANGES"
          :key="r.value"
          class="pill"
          :class="currentRange === r.value ? 'pill-active' : 'pill-inactive'"
          @tap="changeRange(r.value)"
        >
          {{ r.label }}
        </view>
      </view>

      <!-- summary cards -->
      <view class="responsive-grid-3 mt-lg">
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

      <!-- not logged in -->
      <empty-state
        v-if="!authStore.isLoggedIn"
        title="请先登录查看统计分析"
        action-text="去登录"
        @action="authStore.showLoginDialog()"
      />

      <!-- loading -->
      <view v-else-if="loading" class="mt-xl flex flex-col gap-md">
        <view v-for="i in 3" :key="i" class="card px-lg py-md animate-pulse">
          <view class="h-200rpx bg-gray-100 rounded" />
        </view>
      </view>

      <template v-else>
        <!-- task type distribution -->
        <view class="mt-xl">
          <text class="section-title block">任务类型分布</text>
          <view class="card px-lg py-lg">
            <view
              v-for="item in typeDist"
              :key="item[0]"
              class="flex items-center justify-between py-sm"
            >
              <text class="text-26rpx text-gray-700">{{ item[0] }}</text>
              <view class="flex items-center gap-sm flex-1 ml-lg">
                <view class="h-16rpx rounded-full bg-primary flex-1" style="max-width: 300rpx;">
                  <view
                    class="h-full rounded-full bg-primary"
                    :style="{ width: `${(item[1] / totalTasks) * 100}%` }"
                  />
                </view>
                <text class="text-24rpx text-gray-500 w-60rpx text-right">{{ item[1] }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- status distribution -->
        <view class="mt-xl">
          <text class="section-title block">任务状态分布</text>
          <view class="card px-lg py-lg">
            <view class="responsive-grid-3">
              <view
                v-for="item in statusDist"
                :key="item.name"
                class="flex flex-col items-center py-md"
              >
                <view
                  class="w-80rpx h-80rpx rounded-full flex-center mb-sm"
                  :style="{ backgroundColor: item.color + '20' }"
                >
                  <text class="text-36rpx font-700" :style="{ color: item.color }">{{ item.count }}</text>
                </view>
                <text class="text-24rpx text-gray-500">{{ item.name }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- project top 10 -->
        <view class="mt-xl mb-xl">
          <text class="section-title block">项目工时 Top10</text>
          <view class="card px-lg py-lg">
            <view
              v-for="(item, idx) in projectTop"
              :key="item[0]"
              class="flex items-center py-sm"
            >
              <text class="text-24rpx text-gray-400 w-40rpx">{{ idx + 1 }}</text>
              <text class="text-26rpx text-gray-700 flex-1 ml-sm truncate">{{ item[0] }}</text>
              <view class="flex-1 mx-md">
                <view class="h-16rpx rounded-full bg-primary/20">
                  <view
                    class="h-full rounded-full bg-primary"
                    :style="{ width: `${(item[1] / maxProjectWorkload) * 100}%` }"
                  />
                </view>
              </view>
              <text class="text-24rpx text-gray-500 w-80rpx text-right">{{ item[1].toFixed(1) }}h</text>
            </view>
          </view>
        </view>
      </template>
    </view>

    <!-- login dialog -->
    <login-dialog
      :visible="authStore.loginDialogVisible"
      @update:visible="authStore.hideLoginDialog()"
      @success="authStore.hideLoginDialog()"
    />
  </view>
</template>
