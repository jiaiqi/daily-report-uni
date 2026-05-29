<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyById } from '@/api/daily'
import { formatDate } from '@/utils/helpers'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const task = ref<TaskRecord | null>(null)
const loading = ref(true)

const statusConfig: Record<string, { badge: string, label: string, color: string }> = {
  '完成': { badge: 'badge-done', label: '完成', color: '#0D9488' },
  '进行中': { badge: 'badge-doing', label: '进行中', color: '#2563EB' },
  '待接收': { badge: 'badge-pending', label: '待接收', color: '#D97706' },
}

function getStatus(state: string) {
  return statusConfig[state] || { badge: 'badge-done', label: state || '未知', color: '#64748B' }
}

function getWeekday(dateStr: string): string {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const parts = dateStr.split('-')
  if (parts.length !== 3) return ''
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  return weekdays[date.getDay()]
}

async function loadTask(id: number) {
  loading.value = true
  try {
    task.value = await queryDailyById(id)
  }
  catch (e) {
    console.error('Load task failed:', e)
  }
  finally {
    loading.value = false
  }
}

function goEdit() {
  if (task.value) {
    uni.navigateTo({ url: `/pages/write/index?id=${task.value.id}` })
  }
}

function handleDelete() {
  if (!task.value) return
  uni.showModal({
    title: '确认删除',
    content: `确定要删除「${task.value.task_name}」吗？`,
    confirmColor: '#DC2626',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteDaily(task.value!.id!)
          uni.showToast({ title: '删除成功', icon: 'success' })
          setTimeout(() => uni.navigateBack(), 800)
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

onLoad((query: any) => {
  if (query?.id) {
    loadTask(Number(query.id))
  }
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- nav -->
    <view class="bg-white border-b border-gray-100">
      <view class="page-container flex items-center pt-lg pb-md">
        <view class="w-60rpx h-60rpx flex-center active:opacity-60" @tap="uni.navigateBack()">
          <view class="i-carbon-arrow-left text-36rpx text-gray-700" />
        </view>
        <text class="text-36rpx font-600 text-gray-900 flex-1 text-center mr-60rpx">日报详情</text>
      </view>
    </view>

    <view class="page-container pt-lg">
      <!-- loading skeleton -->
      <view v-if="loading" class="flex flex-col gap-md">
        <view class="card px-lg py-xl animate-pulse">
          <view class="h-40rpx bg-gray-200 rounded w-3/4 mb-md" />
          <view class="h-24rpx bg-gray-100 rounded w-1/2 mb-sm" />
          <view class="h-24rpx bg-gray-100 rounded w-2/3" />
        </view>
      </view>

      <!-- task detail -->
      <template v-else-if="task">
        <!-- status header -->
        <view class="bg-white rounded-24rpx px-xl py-xl mb-lg shadow-sm border border-gray-100">
          <view class="flex items-center justify-between mb-lg">
            <text :class="getStatus(task.task_state).badge" class="text-24rpx">
              {{ getStatus(task.task_state).label }}
            </text>
            <text class="text-24rpx text-gray-400">{{ task.execute_date }} {{ getWeekday(task.execute_date) }}</text>
          </view>
          <text class="text-36rpx font-700 text-gray-900 block mb-sm">{{ task.task_name }}</text>
          <view v-if="task.project_name" class="flex items-center gap-sm mt-md">
            <view class="i-carbon-folder text-24rpx text-gray-400" />
            <text class="text-26rpx text-gray-600">{{ task.project_name }}</text>
          </view>
        </view>

        <!-- info card -->
        <view class="bg-white rounded-24rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <text class="text-30rpx font-600 text-gray-900 block mb-lg">基本信息</text>

          <view class="flex items-center py-md border-b border-gray-50">
            <text class="text-26rpx text-gray-500 w-160rpx">任务类型</text>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.task_type }}</text>
          </view>
          <view class="flex items-center py-md border-b border-gray-50">
            <text class="text-26rpx text-gray-500 w-160rpx">计划工时</text>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.plan_workload }}h</text>
          </view>
          <view v-if="task.actual_workload" class="flex items-center py-md border-b border-gray-50">
            <text class="text-26rpx text-gray-500 w-160rpx">实际工时</text>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.actual_workload }}h</text>
          </view>
          <view class="flex items-center py-md border-b border-gray-50">
            <text class="text-26rpx text-gray-500 w-160rpx">执行人</text>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.rf_executor_real_name || '-' }}</text>
          </view>
          <view v-if="task.confirm_user_name" class="flex items-center py-md">
            <text class="text-26rpx text-gray-500 w-160rpx">确认人</text>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.confirm_user_name }}</text>
          </view>
        </view>

        <!-- task description -->
        <view v-if="task.task_desc" class="bg-white rounded-24rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <text class="text-30rpx font-600 text-gray-900 block mb-lg">任务描述</text>
          <view class="text-26rpx text-gray-700 leading-relaxed" style="white-space: pre-wrap;">{{ task.task_desc }}</view>
        </view>

        <!-- finish description -->
        <view v-if="task.finish_desc" class="bg-white rounded-24rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <text class="text-30rpx font-600 text-gray-900 block mb-lg">完成描述</text>
          <view class="text-26rpx text-gray-700 leading-relaxed" style="white-space: pre-wrap;">{{ task.finish_desc }}</view>
        </view>

        <!-- actions -->
        <view class="flex gap-md mb-xl">
          <button
            class="flex-1 h-88rpx flex-center bg-primary text-white rounded-16rpx font-500 text-28rpx"
            @tap="goEdit"
          >
            <view class="i-carbon-edit text-28rpx mr-sm" />
            编辑
          </button>
          <button
            class="flex-1 h-88rpx flex-center bg-white text-danger border border-danger rounded-16rpx font-500 text-28rpx"
            @tap="handleDelete"
          >
            <view class="i-carbon-trash-can text-28rpx mr-sm" />
            删除
          </button>
        </view>
      </template>

      <!-- not found -->
      <empty-state
        v-else-if="!loading"
        title="日报不存在或已被删除"
        action-text="返回列表"
        @action="uni.navigateBack()"
      />
    </view>

    <!-- login dialog -->
    <login-dialog
      :visible="authStore.loginDialogVisible"
      @update:visible="authStore.hideLoginDialog()"
      @success="authStore.hideLoginDialog()"
    />
  </view>
</template>
