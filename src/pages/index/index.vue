<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryDailyList } from '@/api/daily'
import { formatDate, getTodayStr } from '@/utils/helpers'

const authStore = useAuthStore()
const tasks = ref<any[]>([])
const loading = ref(true)

const totalWorkload = computed(() => {
  let sum = 0
  tasks.value.forEach((t: any) => { sum += (t.actual_workload || t.plan_workload || 0) })
  return sum
})
const doneCount = computed(() => tasks.value.filter((t: any) => t.task_state === '完成').length)
const doingCount = computed(() => tasks.value.filter((t: any) => t.task_state === '进行中').length)

function getDotColor(s: string) { return s === '完成' ? 'bg-success' : s === '进行中' ? 'bg-primary' : 'bg-warning' }
function getBadge(s: string) { return s === '完成' ? 'badge-done' : s === '进行中' ? 'badge-doing' : 'badge-pending' }

async function loadData() {
  if (!authStore.isLoggedIn) { loading.value = false; return }
  loading.value = true
  try {
    const res = await queryDailyList({ dateCondition: '今天', executorName: authStore.getCurrentUserName(), pageSize: 50 })
    tasks.value = res.list || []
  } catch (_) { /* ignore */ }
  loading.value = false
}

function goWrite() { uni.navigateTo({ url: '/pages/write/index' }) }
function goEdit(task: any) { uni.navigateTo({ url: `/pages/write/index?id=${task.id}` }) }
function goLogin() { authStore.showLoginDialog() }

onShow(() => loadData())
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- header -->
    <view class="flex items-center justify-between px-lg pt-lg pb-md">
      <text class="text-40rpx font-700 text-gray-900">日报管理</text>
      <view v-if="authStore.isLoggedIn" class="flex items-center gap-sm">
        <text class="text-26rpx text-gray-600">{{ authStore.getCurrentUserName() }}</text>
        <view class="w-64rpx h-64rpx rounded-full bg-primary/10 flex-center" @tap="goLogin">
          <view class="i-carbon-user-avatar text-32rpx text-primary" />
        </view>
      </view>
      <view v-else class="flex items-center gap-sm py-sm px-md rounded-full border border-primary" @tap="goLogin">
        <view class="i-carbon-login text-28rpx text-primary" />
        <text class="text-26rpx text-primary">登录</text>
      </view>
    </view>

    <!-- banner -->
    <view class="mx-lg mt-lg bg-gradient-to-br from-primary to-primary-dark rounded-24rpx px-xl py-xl">
      <text class="text-28rpx text-white/80">{{ formatDate(getTodayStr()) }}</text>
      <text class="text-44rpx font-700 text-white mt-sm block">今日概览</text>
    </view>

    <!-- stat cards -->
    <view class="mx-lg mt-lg grid grid-cols-3 gap-md">
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <view class="i-carbon-hourglass text-40rpx text-primary mb-sm" />
        <text class="stat-value text-primary">{{ totalWorkload.toFixed(1) }}h</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">今日工时</text>
      </view>
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <view class="i-carbon-checkmark text-40rpx text-success mb-sm" />
        <text class="stat-value text-success">{{ doneCount }}</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">已完成</text>
      </view>
      <view class="card px-md py-lg rounded-16rpx flex flex-col items-center">
        <view class="i-carbon-circle-dash text-40rpx text-warning mb-sm" />
        <text class="stat-value text-warning">{{ doingCount }}</text>
        <text class="text-24rpx text-gray-500 mt-4rpx">进行中</text>
      </view>
    </view>

    <!-- task list -->
    <view class="mx-lg mt-xl mb-xl">
      <text class="text-32rpx font-600 text-gray-900 mb-md block">今日任务</text>

      <view v-if="loading">
        <view v-for="i in 3" :key="i" class="card px-lg py-md mb-md animate-pulse">
          <view class="h-32rpx bg-gray-200 rounded mb-sm w-3/4" />
          <view class="h-24rpx bg-gray-100 rounded w-1/2" />
        </view>
      </view>

      <view v-else-if="!authStore.isLoggedIn" class="flex flex-col items-center py-2xl">
        <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg">
          <view class="i-carbon-document-blank text-60rpx text-gray-300" />
        </view>
        <text class="text-28rpx text-gray-400">请先登录查看今日任务</text>
        <view class="btn-primary mt-xl px-2xl" @tap="goLogin">立即登录</view>
      </view>

      <view v-else-if="tasks.length > 0">
        <view v-for="task in tasks" :key="task.id" class="card px-lg py-md mb-md active:scale-98 transition-transform" @tap="goEdit(task)">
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
            </view>
          </view>
          <view class="flex items-center justify-between mt-md">
            <text :class="getBadge(task.task_state)">{{ task.task_state }}</text>
            <text class="text-22rpx text-gray-400">{{ task.execute_date }}</text>
          </view>
        </view>
      </view>

      <view v-else class="flex flex-col items-center py-2xl">
        <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg">
          <view class="i-carbon-document-blank text-60rpx text-gray-300" />
        </view>
        <text class="text-28rpx text-gray-400">今日暂无任务记录</text>
        <view class="btn-primary mt-xl px-2xl" @tap="goWrite">写日报</view>
      </view>
    </view>

    <!-- FAB -->
    <view class="fixed bottom-120rpx right-lg w-100rpx h-100rpx rounded-full bg-primary shadow-lg flex-center z-50 active:scale-90 transition-transform" @tap="goWrite">
      <view class="i-carbon-add text-48rpx text-white" />
    </view>
  </view>
</template>
