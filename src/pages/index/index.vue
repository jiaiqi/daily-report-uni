<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyList } from '@/api/daily'
import { handleError } from '@/utils/errorHandler'
import { formatDate, getTodayStr, getWeekDayStr } from '@/utils/helpers'
import { useWorkloadGoal } from '@/composables/useWorkloadGoal'

import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const tasks = ref<TaskRecord[]>([])
const loading = ref(true)
const errorMsg = ref('')
const today = getTodayStr()
const paging = ref<any>(null)

// 工时目标与进度
const { goal, progress, checkReminder, setCurrentWorkload, updateGoal } = useWorkloadGoal()

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)
const doneCount = computed(() => tasks.value.filter((t) => t.task_state === '完成').length)
const doingCount = computed(() => tasks.value.filter((t) => t.task_state === '进行中').length)
const pendingCount = computed(() => tasks.value.filter((t) => t.task_state === '待接收').length)
const todayWeekday = computed(() => getWeekDayStr(today))

// 时段问候语
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

// 工时状态提示
const workloadTip = computed(() => {
  if (!authStore.isLoggedIn || totalWorkload.value === 0) return ''
  const percent = progress.value.percent
  if (percent >= 100) return '今日工时已达标'
  if (percent >= 80) return '即将达标，加油'
  return '今日还需努力'
})

// 设置工时目标
function handleSetGoal() {
  const GOAL_OPTIONS = [6, 7, 8, 9, 10]
  uni.showActionSheet({
    itemList: GOAL_OPTIONS.map(h => `${h}小时/天`),
    success: (res) => {
      const newGoal = GOAL_OPTIONS[res.tapIndex]
      updateGoal(newGoal)
      uni.showToast({ title: `目标已设为${newGoal}h`, icon: 'success' })
    },
  })
}

async function loadData(pageNo: number = 1) {
  if (!authStore.isLoggedIn) {
    loading.value = false
    paging.value?.complete(false)
    return
  }
  errorMsg.value = ''
  try {
    // P0-1: 使用今日日期而非"本周"
    const res = await queryDailyList({
      dateCondition: today,
      executorName: authStore.getCurrentUserName(),
      pageNo,
      pageSize: 50,
    })
    tasks.value = res.list
    loading.value = false
    paging.value?.complete(res.list)

    // P1-3: 更新工时进度并检查提醒
    const currentWl = tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0)
    setCurrentWorkload(currentWl)
    checkReminder()
  }
  catch (e: any) {
    if (e.message !== 'LOGIN_EXPIRED') {
      errorMsg.value = e.message || '加载失败'
    }
    loading.value = false
    paging.value?.complete(false)
  }
}

function goWrite() {
  uni.navigateTo({ url: '/pages/write/index' })
}

function goDetail(task: any) {
  uni.navigateTo({ url: `/pages/detail/index?id=${task.id}` })
}

function goEdit(task: any) {
  uni.navigateTo({ url: `/pages/write/index?id=${task.id}` })
}

async function handleDelete(task: any) {
  uni.showModal({
    title: '确认删除',
    content: `确定要删除「${task.task_name}」吗？`,
    confirmColor: '#DC2626',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteDaily(task.id!)
          uni.showToast({ title: '删除成功', icon: 'success' })
          loadData()
        }
        catch (e: any) {
          handleError(e, '删除失败')
        }
      }
    },
  })
}

function handleLogin() {
  authStore.navigateToLogin()
}

function handleLogout() {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        authStore.logout()
        uni.reLaunch({ url: '/pages/index/index' })
      }
    },
  })
}

onShow(() => {
  if (paging.value) {
    paging.value.refresh()
  }
  else {
    loadData()
  }
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <z-paging
      ref="paging"
      class="page-container"
      refresher-enabled
      @query="loadData"
    >
      <!-- top area: header + banner + stat cards -->
      <template #top>
        <!-- header -->
        <view class="flex items-center justify-between pt-lg pb-md">
          <text class="text-40rpx font-700 text-gray-900">日报管理</text>
          <view
            v-if="authStore.isLoggedIn"
            class="flex items-center gap-sm"
          >
            <view
              class="w-56rpx h-56rpx rounded-full flex-center active:opacity-60"
              @tap="handleLogout"
            >
              <view class="i-carbon-logout text-28rpx text-gray-500" />
            </view>
          </view>
          <view
            v-else
            class="flex items-center gap-sm btn-ghost px-lg !py-16rpx !rounded-full"
            @tap="handleLogin"
          >
            <view class="i-carbon-login text-28rpx" />
            <text class="text-26rpx">登录</text>
          </view>
        </view>

        <!-- banner -->
        <view class="mt-lg bg-gradient-to-br from-primary to-primary-dark rounded-24rpx px-xl py-xl relative overflow-hidden">
          <!-- 装饰圆 -->
          <view class="absolute -right-40rpx -top-40rpx w-200rpx h-200rpx rounded-full bg-white/5" />
          <view class="absolute -right-20rpx -bottom-60rpx w-160rpx h-160rpx rounded-full bg-white/5" />
          <text class="text-28rpx text-white/80 relative z-1">{{ formatDate(today) }} {{ todayWeekday }}</text>
          <view class="flex items-end gap-sm mt-sm relative z-1">
            <text class="text-44rpx font-700 text-white">{{ greeting }}</text>
            <text v-if="authStore.isLoggedIn" class="text-26rpx text-white/60 pb-8rpx">{{ authStore.getCurrentUserName() }}</text>
          </view>
          <view v-if="workloadTip" class="flex items-center gap-4rpx mt-md relative z-1">
            <view class="w-12rpx h-12rpx rounded-full" :class="progress.percent >= 100 ? 'bg-success' : progress.percent >= 80 ? 'bg-blue-300' : 'bg-amber-300'" />
            <text class="text-24rpx text-white/70">{{ workloadTip }}</text>
          </view>
        </view>

        <!-- stat cards -->
        <view class="responsive-grid-4 mt-lg">
          <stat-card
            icon="i-carbon-hourglass"
            :value="totalWorkload.toFixed(1) + 'h'"
            label="今日工时"
            variant="primary"
            compact
          />
          <stat-card
            icon="i-carbon-checkmark"
            :value="doneCount"
            label="已完成"
            variant="success"
            compact
          />
          <stat-card
            icon="i-carbon-circle-dash"
            :value="doingCount"
            label="进行中"
            variant="warning"
            compact
          />
          <stat-card
            icon="i-carbon-time"
            :value="pendingCount"
            label="待接收"
            variant="warning"
            compact
          />
        </view>

        <!-- P1-3: 工时进度条（点击可设置目标） -->
        <view v-if="authStore.isLoggedIn && totalWorkload > 0" class="mt-lg bg-white rounded-16rpx px-lg py-md shadow-sm border border-gray-100 active:bg-gray-50 transition-colors" @tap="handleSetGoal">
          <view class="flex items-center justify-between mb-4rpx">
            <text class="text-24rpx text-gray-500">今日工时进度</text>
            <view class="flex items-center gap-4rpx">
              <view class="i-carbon-settings text-18rpx text-gray-300" />
              <text class="text-20rpx text-gray-300">设置目标</text>
            </view>
          </view>
          <workload-progress
            :current="totalWorkload"
            :goal="goal"
            :show-label="false"
          />
        </view>
      </template>

      <!-- task list -->
      <view class="mt-xl mb-xl">
        <text class="section-title block">今日任务</text>

        <!-- not logged in -->
        <empty-state
          v-if="!authStore.isLoggedIn"
          icon="i-carbon-locked"
          title="请先登录查看今日任务"
          action-text="立即登录"
          @action="handleLogin"
        />

        <!-- P2-1: loading skeleton -->
        <skeleton-card v-else-if="loading" type="card" :count="3" />

        <!-- error -->
        <view v-else-if="errorMsg" class="bg-red-50 border border-red-200 rounded-16rpx px-lg py-xl text-center">
          <view class="i-carbon-warning text-48rpx text-danger mb-md" />
          <text class="text-28rpx text-red-700 block mb-lg">{{ errorMsg }}</text>
          <view
            class="inline-block bg-white border border-red-300 text-red-600 rounded-12rpx px-32rpx py-12rpx text-26rpx font-500 active:bg-red-50 transition-colors"
            @tap="paging?.refresh()"
          >
            重新加载
          </view>
        </view>

        <!-- tasks -->
        <template v-else-if="tasks.length > 0">
          <task-card
            v-for="task in tasks"
            :key="task.id"
            :task="task"
            show-desc
            @click="goDetail(task)"
            @edit="goEdit(task)"
            @delete="handleDelete(task)"
          />
        </template>

        <!-- empty -->
        <empty-state
          v-else
          icon="i-carbon-calendar"
          title="今日暂无任务记录"
          action-text="开始写日报"
          @action="goWrite"
        />
      </view>
    </z-paging>

    <!-- FAB - 登录后可见，底部偏上避开 tabbar -->
    <view
      v-if="authStore.isLoggedIn"
      class="fixed right-lg w-100rpx h-100rpx rounded-full bg-primary shadow-lg flex-center active:opacity-70 transition-opacity z-50 scale-in"
      style="bottom: calc(env(safe-area-inset-bottom) + 130rpx)"
      @tap="goWrite"
    >
      <view class="i-carbon-add text-48rpx text-white" />
    </view>
  </view>
</template>
