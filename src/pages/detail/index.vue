<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyById, updateDaily } from '@/api/daily'
import { handleError } from '@/utils/errorHandler'
import { formatDate, getWeekDayStr } from '@/utils/helpers'
import { sanitizeHtml } from '@/utils/sanitize'
import { TASK_STATES } from '@/utils/constants'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const task = ref<TaskRecord | null>(null)
const loading = ref(true)
const statusChanging = ref(false)
const deleting = ref(false)
const copyFeedback = ref(false)
const initialized = ref(false)

function copyTaskName() {
  if (!task.value) return
  uni.setClipboardData({
    data: task.value.task_name,
    success: () => {
      copyFeedback.value = true
      setTimeout(() => { copyFeedback.value = false }, 2000)
    },
  })
}

const statusConfig: Record<string, { label: string, color: string, bg: string }> = {
  '完成': { label: '完成', color: '#0D9488', bg: 'rgba(13,148,136,0.1)' },
  '进行中': { label: '进行中', color: '#2563EB', bg: 'rgba(37,99,235,0.1)' },
  '待接收': { label: '待接收', color: '#D97706', bg: 'rgba(217,119,6,0.1)' },
}

function getStatus(state: string) {
  return statusConfig[state] || { label: state || '未知', color: '#64748B', bg: 'rgba(100,116,139,0.1)' }
}

// P0-2: 用 sanitizeHtml 过滤后通过 rich-text 渲染
const safeTaskDesc = computed(() => sanitizeHtml(task.value?.task_desc || ''))
const safeFinishDesc = computed(() => sanitizeHtml(task.value?.finish_desc || ''))

async function loadTask(id: number) {
  loading.value = true
  try {
    task.value = await queryDailyById(id)
  }
  catch (e) {
    handleError(e, '加载失败')
  }
  finally {
    loading.value = false
  }
}

function goBack() {
  uni.navigateBack()
}

function goEdit() {
  if (task.value) {
    uni.navigateTo({ url: `/pages/write/index?id=${task.value.id}` })
  }
}

function handleDelete() {
  if (!task.value || deleting.value) return
  uni.showModal({
    title: '确认删除',
    content: `确定要删除「${task.value.task_name}」吗？`,
    confirmColor: '#DC2626',
    success: async (res) => {
      if (res.confirm) {
        deleting.value = true
        try {
          await deleteDaily(task.value!.id!)
          uni.showToast({ title: '删除成功', icon: 'success' })
          setTimeout(() => uni.navigateBack(), 800)
        }
        catch (e: any) {
          handleError(e, '删除失败')
        }
        finally {
          deleting.value = false
        }
      }
    },
  })
}

// P1-4: 状态 Tag 点击显示 ActionSheet 选择新状态
function handleStatusTap() {
  if (!task.value || statusChanging.value) return

  const currentStatus = task.value.task_state
  const items = TASK_STATES.filter((s) => s !== currentStatus)

  uni.showActionSheet({
    itemList: items,
    success: async (res) => {
      const newStatus = items[res.tapIndex]
      await changeStatus(newStatus)
    },
  })
}

async function changeStatus(newStatus: string) {
  if (!task.value || statusChanging.value) return
  statusChanging.value = true
  try {
    await updateDaily(task.value.id!, { task_state: newStatus })
    task.value.task_state = newStatus
    uni.showToast({ title: `已切换为${newStatus}`, icon: 'success' })
  }
  catch (e: any) {
    handleError(e, '状态切换失败')
  }
  finally {
    statusChanging.value = false
  }
}

onLoad((query: any) => {
  if (query?.id) {
    loadTask(Number(query.id))
    initialized.value = true
  }
})

// 从编辑页返回后自动刷新（跳过首次加载）
onShow(() => {
  if (initialized.value && task.value?.id) {
    loadTask(task.value.id)
  }
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- nav -->
    <view class="bg-white border-b border-gray-100">
      <view class="page-container flex items-center pt-lg pb-md">
        <view class="w-60rpx h-60rpx flex-center active:opacity-60" @tap="goBack">
          <view class="i-carbon-arrow-left text-36rpx text-gray-700" />
        </view>
        <text class="text-36rpx font-600 text-gray-900 flex-1 text-center mr-60rpx">日报详情</text>
      </view>
    </view>

    <view class="page-container pt-lg">
      <!-- loading skeleton -->
      <skeleton-card v-if="loading" type="card" :count="2" />

      <!-- task detail -->
      <template v-else-if="task">
        <!-- status header -->
        <view class="bg-white rounded-16rpx px-xl py-xl mb-lg shadow-sm border border-gray-100">
          <view class="flex items-center justify-between mb-lg">
            <!-- P1-4: 状态 Tag 可点击切换 -->
            <view
              class="flex items-center gap-4rpx active:opacity-60 transition-opacity"
              @tap="handleStatusTap"
            >
              <view
                class="px-lg py-4rpx rounded-full text-24rpx font-500 flex items-center gap-4rpx"
                :style="{ backgroundColor: getStatus(task.task_state).bg, color: getStatus(task.task_state).color }"
              >
                <view class="w-12rpx h-12rpx rounded-full" :style="{ backgroundColor: getStatus(task.task_state).color }" />
                <text>{{ getStatus(task.task_state).label }}</text>
              </view>
              <view v-if="!statusChanging" class="i-carbon-chevron-down text-20rpx text-gray-400" />
              <view v-else class="i-carbon-circle-dash animate-spin text-20rpx text-gray-400" />
            </view>
            <text class="text-24rpx text-gray-400">{{ task.execute_date }} {{ getWeekDayStr(task.execute_date) }}</text>
          </view>
          <text class="text-36rpx font-700 text-gray-900 block mb-sm" @longpress="copyTaskName">{{ task.task_name }}</text>
          <text v-if="copyFeedback" class="text-20rpx text-success block mb-sm fade-in">已复制到剪贴板</text>
          <view v-if="task.project_name" class="flex items-center gap-sm mt-md">
            <view class="i-carbon-folder text-24rpx text-gray-400" />
            <text class="text-26rpx text-gray-600">{{ task.project_name }}</text>
          </view>
        </view>

        <!-- info card -->
        <view class="bg-white rounded-16rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <view class="flex items-center gap-sm mb-lg">
            <view class="i-carbon-information text-28rpx text-primary" />
            <text class="text-30rpx font-600 text-gray-900">基本信息</text>
          </view>

          <view class="flex items-center py-md border-b border-gray-50">
            <view class="w-160rpx flex items-center gap-4rpx">
              <view class="i-carbon-category text-22rpx text-gray-400" />
              <text class="text-26rpx text-gray-500">任务类型</text>
            </view>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.task_type }}</text>
          </view>
          <view class="flex items-center py-md border-b border-gray-50">
            <view class="w-160rpx flex items-center gap-4rpx">
              <view class="i-carbon-time text-22rpx text-gray-400" />
              <text class="text-26rpx text-gray-500">计划工时</text>
            </view>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.plan_workload }}h</text>
          </view>
          <view v-if="task.actual_workload" class="py-md border-b border-gray-50">
            <view class="flex items-center mb-sm">
              <view class="w-160rpx flex items-center gap-4rpx">
                <view class="i-carbon-timer text-22rpx text-gray-400" />
                <text class="text-26rpx text-gray-500">实际工时</text>
              </view>
              <text class="text-26rpx font-500 flex-1" :style="{ color: task.actual_workload > task.plan_workload ? '#DC2626' : task.actual_workload >= task.plan_workload ? '#0D9488' : '#D97706' }">
                {{ task.actual_workload }}h
                <text v-if="task.actual_workload > task.plan_workload" class="text-22rpx text-danger ml-xs">超标 +{{ (task.actual_workload - task.plan_workload).toFixed(1) }}h</text>
                <text v-else-if="task.actual_workload === task.plan_workload" class="text-22rpx text-success ml-xs">准时</text>
              </text>
            </view>
            <!-- 工时对比进度条 -->
            <view class="ml-160rpx">
              <view class="h-12rpx bg-gray-100 rounded-full overflow-hidden">
                <view
                  class="h-full rounded-full transition-all duration-700"
                  :style="{
                    width: Math.min((task.actual_workload / Math.max(task.plan_workload, 0.5)) * 100, 100) + '%',
                    background: task.actual_workload > task.plan_workload
                      ? 'linear-gradient(90deg, #FCA5A5, #DC2626)'
                      : task.actual_workload >= task.plan_workload
                        ? 'linear-gradient(90deg, #5EEAD4, #0D9488)'
                        : 'linear-gradient(90deg, #FDE68A, #D97706)'
                  }"
                />
              </view>
            </view>
          </view>
          <view class="flex items-center py-md border-b border-gray-50">
            <view class="w-160rpx flex items-center gap-4rpx">
              <view class="i-carbon-user text-22rpx text-gray-400" />
              <text class="text-26rpx text-gray-500">执行人</text>
            </view>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.rf_executor_real_name || '-' }}</text>
          </view>
          <view v-if="task.confirm_user_name" class="flex items-center py-md">
            <view class="w-160rpx flex items-center gap-4rpx">
              <view class="i-carbon-identification text-22rpx text-gray-400" />
              <text class="text-26rpx text-gray-500">确认人</text>
            </view>
            <text class="text-26rpx text-gray-900 flex-1">{{ task.confirm_user_name }}</text>
          </view>
        </view>

        <!-- P0-2: task description with sanitizeHtml + rich-text -->
        <view class="bg-white rounded-16rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <view class="flex items-center gap-sm mb-lg">
            <view class="i-carbon-document text-28rpx text-primary" />
            <text class="text-30rpx font-600 text-gray-900">任务描述</text>
          </view>
          <rich-text v-if="task.task_desc" :nodes="safeTaskDesc" class="text-26rpx text-gray-700 leading-relaxed" />
          <text v-else class="text-26rpx text-gray-400 italic">暂无描述</text>
        </view>

        <!-- P0-2: finish description with sanitizeHtml + rich-text -->
        <view v-if="task.task_state === '完成'" class="bg-white rounded-16rpx px-xl py-lg mb-lg shadow-sm border border-gray-100">
          <view class="flex items-center gap-sm mb-lg">
            <view class="i-carbon-checkmark-outline text-28rpx text-success" />
            <text class="text-30rpx font-600 text-gray-900">完成描述</text>
          </view>
          <rich-text v-if="task.finish_desc" :nodes="safeFinishDesc" class="text-26rpx text-gray-700 leading-relaxed" />
          <text v-else class="text-26rpx text-gray-400 italic">暂无完成描述</text>
        </view>

        <!-- actions -->
        <view class="flex gap-md mb-xl">
          <button
            class="flex-1 h-88rpx flex-center bg-primary text-white rounded-16rpx font-500 text-28rpx active:opacity-70 transition-opacity"
            :disabled="deleting"
            @tap="goEdit"
          >
            <view class="i-carbon-edit text-28rpx mr-sm" />
            编辑
          </button>
          <button
            class="flex-1 h-88rpx flex-center bg-white text-danger border border-danger rounded-16rpx font-500 text-28rpx"
            :disabled="deleting"
            :class="deleting ? 'opacity-60' : 'active:opacity-70'"
            @tap="handleDelete"
          >
            <view v-if="deleting" class="i-carbon-circle-dash animate-spin text-28rpx mr-sm" />
            <view v-else class="i-carbon-trash-can text-28rpx mr-sm" />
            {{ deleting ? '删除中...' : '删除' }}
          </button>
        </view>

        <!-- 返回列表 -->
        <view class="text-center mb-xl">
          <view
            class="inline-flex items-center gap-sm text-26rpx text-gray-400 active:text-primary transition-colors py-md px-lg"
            @tap="goBack"
          >
            <view class="i-carbon-arrow-left text-24rpx" />
            <text>返回列表</text>
          </view>
        </view>
      </template>

      <!-- not found -->
      <empty-state
        v-else-if="!loading"
        title="日报不存在或已被删除"
        action-text="返回列表"
        @action="goBack"
      />
    </view>
  </view>
</template>
