<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryDailyList } from '@/api/daily'
import { formatDate, getTodayStr } from '@/utils/helpers'

const authStore = useAuthStore()
const tasks = ref<any[]>([])
const loading = ref(true)
const today = getTodayStr()

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)
const doneCount = computed(() => tasks.value.filter((t) => t.task_state === '完成').length)
const doingCount = computed(() => tasks.value.filter((t) => t.task_state === '进行中').length)
const pendingCount = computed(() => tasks.value.filter((t) => t.task_state === '待接收').length)

async function loadData() {
  if (!authStore.isLoggedIn) {
    loading.value = false
    return
  }
  loading.value = true
  try {
    const res = await queryDailyList({
      dateCondition: '本周',
      executorName: authStore.getCurrentUserName(),
      pageSize: 50,
    })
    tasks.value = res.list
  }
  catch (e) {
    console.error('Load failed:', e)
  }
  finally {
    loading.value = false
  }
}

function goWrite() {
  uni.navigateTo({ url: '/pages/write/index' })
}

function goEdit(task: any) {
  uni.navigateTo({ url: `/pages/write/index?id=${task.id}` })
}

function handleLogin() {
  authStore.showLoginDialog()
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
  loadData()
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <view class="page-container">
    <!-- header -->
    <view class="flex items-center justify-between pt-lg pb-md">
      <text class="text-40rpx font-700 text-gray-900">日报管理</text>
      <view
        v-if="authStore.isLoggedIn"
        class="flex items-center gap-sm"
      >
        <text class="text-26rpx text-gray-600">{{ authStore.getCurrentUserName() }}</text>
        <view
          class="w-64rpx h-64rpx rounded-full bg-primary-light flex-center"
          @tap="handleLogin"
        >
          <view class="i-carbon-user-avatar text-32rpx text-primary" />
        </view>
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
    <view class="mt-lg bg-gradient-to-br from-primary to-primary-dark rounded-24rpx px-xl py-xl">
      <text class="text-28rpx text-white/80">{{ formatDate(today) }}</text>
      <text class="text-44rpx font-700 text-white mt-sm block">今日概览</text>
    </view>

    <!-- stat cards -->
    <view class="responsive-grid-3 mt-lg">
      <stat-card
        icon="i-carbon-hourglass"
        :value="totalWorkload.toFixed(1) + 'h'"
        label="今日工时"
        variant="primary"
      />
      <stat-card
        icon="i-carbon-checkmark"
        :value="doneCount"
        label="已完成"
        variant="success"
      />
      <stat-card
        icon="i-carbon-circle-dash"
        :value="doingCount"
        label="进行中"
        variant="warning"
      />
    </view>

    <!-- task list -->
    <view class="mt-xl mb-xl">
      <text class="section-title block">今日任务</text>

      <!-- loading skeleton -->
      <view v-if="loading && authStore.isLoggedIn" class="flex flex-col gap-md">
        <view v-for="i in 3" :key="i" class="card px-lg py-md animate-pulse">
          <view class="h-32rpx bg-gray-200 rounded w-3/4 mb-sm" />
          <view class="h-24rpx bg-gray-100 rounded w-1/2" />
        </view>
      </view>

      <!-- not logged in -->
      <empty-state
        v-else-if="!authStore.isLoggedIn"
        title="请先登录查看今日任务"
        action-text="立即登录"
        @action="handleLogin"
      />

      <!-- tasks -->
      <template v-else-if="tasks.length > 0">
        <task-card
          v-for="task in tasks"
          :key="task.id"
          :task="task"
          @click="goEdit(task)"
          @edit="goEdit(task)"
        />
      </template>

      <!-- empty -->
      <empty-state
        v-else
        title="今日暂无任务记录"
        action-text="写日报"
        @action="goWrite"
      />
    </view>
    </view><!-- /page-container -->

    <!-- FAB -->
    <view
      class="fixed bottom-120rpx right-lg w-100rpx h-100rpx rounded-full bg-primary shadow-lg flex-center active:scale-90 transition-transform z-50"
      @tap="goWrite"
    >
      <view class="i-carbon-add text-48rpx text-white" />
    </view>

    <!-- login dialog -->
    <login-dialog
      :visible="authStore.loginDialogVisible"
      @update:visible="authStore.hideLoginDialog()"
      @success="authStore.hideLoginDialog()"
    />
  </view>
</template>
