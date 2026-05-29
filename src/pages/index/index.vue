<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyList } from '@/api/daily'
import { formatDate, getTodayStr } from '@/utils/helpers'

const authStore = useAuthStore()
const tasks = ref<any[]>([])
const loading = ref(true)
const today = getTodayStr()
const paging = ref<any>(null)

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)
const doneCount = computed(() => tasks.value.filter((t) => t.task_state === '完成').length)
const doingCount = computed(() => tasks.value.filter((t) => t.task_state === '进行中').length)
const pendingCount = computed(() => tasks.value.filter((t) => t.task_state === '待接收').length)

async function loadData(pageNo: number = 1) {
  if (!authStore.isLoggedIn) {
    paging.value?.complete(false)
    return
  }
  try {
    const res = await queryDailyList({
      dateCondition: '本周',
      executorName: authStore.getCurrentUserName(),
      pageNo,
      pageSize: 50,
    })
    tasks.value = res.list
    paging.value?.complete(res.list)
  }
  catch (e) {
    console.error('Load failed:', e)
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
          if (e.message !== 'LOGIN_EXPIRED') {
            uni.showToast({ title: e.message || '删除失败', icon: 'none' })
          }
        }
      }
    },
  })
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
      </template>

      <!-- task list -->
      <view class="mt-xl mb-xl">
        <text class="section-title block">今日任务</text>

        <!-- not logged in -->
        <empty-state
          v-if="!authStore.isLoggedIn"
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
            @click="goDetail(task)"
            @edit="goEdit(task)"
            @delete="handleDelete(task)"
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
    </z-paging>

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
