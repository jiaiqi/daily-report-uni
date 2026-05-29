<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyList, updateDaily } from '@/api/daily'
import { DATE_FILTERS } from '@/utils/constants'
import { formatDate } from '@/utils/helpers'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const tasks = ref<TaskRecord[]>([])
const currentFilter = ref('本周')
const searchKeyword = ref('')
const total = ref(0)
const pageSize = 30
const expandedIds = ref<Set<number>>(new Set())
const paging = ref<any>(null)

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)

const doneCount = computed(() => tasks.value.filter(t => t.task_state === '完成').length)

const filteredTasks = computed(() => {
  if (!searchKeyword.value.trim()) return tasks.value
  const kw = searchKeyword.value.trim().toLowerCase()
  return tasks.value.filter(t =>
    t.task_name.toLowerCase().includes(kw)
    || (t.project_name && t.project_name.toLowerCase().includes(kw)),
  )
})

const groupedTasks = computed(() => {
  const groups: Record<string, { date: string; tasks: TaskRecord[]; totalWorkload: number }> = {}
  for (const t of filteredTasks.value) {
    if (!groups[t.execute_date]) {
      groups[t.execute_date] = { date: t.execute_date, tasks: [], totalWorkload: 0 }
    }
    groups[t.execute_date].tasks.push(t)
    groups[t.execute_date].totalWorkload += t.actual_workload || t.plan_workload || 0
  }
  return Object.values(groups).sort((a, b) => b.date.localeCompare(a.date))
})

function getWeekday(dateStr: string): string {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const parts = dateStr.split('-')
  if (parts.length !== 3) return ''
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  return weekdays[date.getDay()]
}

function isToday(dateStr: string): boolean {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return dateStr === `${y}-${m}-${d}`
}

async function loadData(pageNo: number = 1) {
  if (!authStore.isLoggedIn) {
    paging.value?.complete(false)
    return
  }
  try {
    const res = await queryDailyList({
      dateCondition: currentFilter.value,
      executorName: authStore.getCurrentUserName(),
      pageNo,
      pageSize,
    })
    total.value = res.total
    if (pageNo === 1) {
      tasks.value = res.list
    }
    else {
      tasks.value = [...tasks.value, ...res.list]
    }
    paging.value?.complete(res.list)
  }
  catch (e) {
    console.error('Load list failed:', e)
    paging.value?.complete(false)
  }
}

function onQuery(pageNo: number) {
  loadData(pageNo)
}

function changeFilter(value: string) {
  currentFilter.value = value
  tasks.value = []
  paging.value?.refresh()
}

function toggleExpand(id: number) {
  const newSet = new Set(expandedIds.value)
  if (newSet.has(id)) {
    newSet.delete(id)
  }
  else {
    newSet.add(id)
  }
  expandedIds.value = newSet
}

function goDetail(task: TaskRecord) {
  uni.navigateTo({ url: `/pages/detail/index?id=${task.id}` })
}

function goEdit(task: TaskRecord) {
  uni.navigateTo({ url: `/pages/write/index?id=${task.id}` })
}

async function handleDelete(task: TaskRecord) {
  uni.showModal({
    title: '确认删除',
    content: `确定要删除「${task.task_name}」吗？`,
    confirmColor: '#DC2626',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteDaily(task.id!)
          uni.showToast({ title: '删除成功', icon: 'success' })
          paging.value?.refresh()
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

async function handleStatusChange(task: TaskRecord, newStatus: string) {
  try {
    await updateDaily(task.id!, { task_state: newStatus })
    uni.showToast({ title: `已切换为${newStatus}`, icon: 'success' })
    paging.value?.refresh()
  }
  catch (e: any) {
    if (e.message !== 'LOGIN_EXPIRED') {
      uni.showToast({ title: e.message || '操作失败', icon: 'none' })
    }
  }
}

onShow(() => {
  if (paging.value) {
    paging.value?.refresh()
  }
})
</script>

<template>
  <view class="min-h-screen pb-safe" style="background: linear-gradient(180deg, #2563EB 0%, #EFF6FF 40%, #F8FAFC 40%);">
    <!-- nav -->
    <view class="page-container">
      <view class="flex items-center justify-between pt-lg pb-32rpx">
        <text class="text-40rpx font-700 text-white">日报列表</text>
        <view v-if="authStore.isLoggedIn" class="flex items-center gap-sm">
          <text class="text-26rpx text-white/80">{{ authStore.getCurrentUserName() }}</text>
        </view>
      </view>
    </view>

    <z-paging
      ref="paging"
      class="page-container"
      :auto-show-back-to-top="true"
      refresher-enabled
      @query="onQuery"
    >
      <!-- top area: filters + summary -->
      <template #top>
        <!-- filter + summary card -->
        <view class="bg-white rounded-24rpx shadow-sm border border-gray-100 px-lg py-lg mb-lg -mt-16rpx">
          <!-- search input -->
          <view class="flex items-center bg-gray-50 rounded-12rpx px-md py-sm mb-lg border border-gray-100">
            <view class="i-carbon-search text-28rpx text-gray-400 mr-sm" />
            <input
              v-model="searchKeyword"
              class="flex-1 text-26rpx text-gray-900"
              placeholder="搜索任务名或项目名..."
              confirm-type="search"
            />
            <view
              v-if="searchKeyword"
              class="i-carbon-close text-24rpx text-gray-400 ml-sm"
              @tap="searchKeyword = ''"
            />
          </view>
          <!-- filter pills -->
          <scroll-view scroll-x class="whitespace-nowrap mb-lg">
            <view class="flex gap-sm">
              <view
                v-for="f in DATE_FILTERS"
                :key="f.value"
                class="pill inline-block"
                :class="currentFilter === f.value ? 'pill-active' : 'pill-inactive'"
                @tap="changeFilter(f.value)"
              >
                {{ f.label }}
              </view>
            </view>
          </scroll-view>

          <!-- summary stats -->
          <view class="flex items-center gap-lg">
            <view class="flex items-center gap-sm flex-1">
              <view class="w-48rpx h-48rpx rounded-12rpx bg-primary/10 flex-center">
                <view class="i-carbon-document text-24rpx text-primary" />
              </view>
              <view>
                <text class="text-24rpx text-gray-400 block">共</text>
                <text class="text-30rpx font-600 text-gray-900">{{ total }}</text>
              </view>
            </view>
            <view class="w-1rpx h-48rpx bg-gray-100" />
            <view class="flex items-center gap-sm flex-1">
              <view class="w-48rpx h-48rpx rounded-12rpx bg-success/10 flex-center">
                <view class="i-carbon-checkmark text-24rpx text-success" />
              </view>
              <view>
                <text class="text-24rpx text-gray-400 block">完成</text>
                <text class="text-30rpx font-600 text-gray-900">{{ doneCount }}</text>
              </view>
            </view>
            <view class="w-1rpx h-48rpx bg-gray-100" />
            <view class="flex items-center gap-sm flex-1">
              <view class="w-48rpx h-48rpx rounded-12rpx bg-warning/10 flex-center">
                <view class="i-carbon-time text-24rpx text-warning" />
              </view>
              <view>
                <text class="text-24rpx text-gray-400 block">工时</text>
                <text class="text-30rpx font-600 text-gray-900">{{ totalWorkload.toFixed(1) }}h</text>
              </view>
            </view>
          </view>
        </view>

        <!-- not logged in -->
        <empty-state
          v-if="!authStore.isLoggedIn"
          title="请先登录查看日报列表"
          action-text="去登录"
          @action="authStore.showLoginDialog()"
        />
      </template>

      <!-- not logged in -->
      <template v-if="!authStore.isLoggedIn">
        <view />
      </template>

      <!-- grouped list -->
      <template v-else>
        <view
          v-for="(group, groupIdx) in groupedTasks"
          :key="group.date"
          class="mb-lg fade-in"
          :style="{ animationDelay: `${groupIdx * 50}ms` }"
        >
          <!-- date header with timeline -->
          <view class="flex items-center gap-sm mb-sm">
            <!-- timeline dot -->
            <view class="relative flex flex-col items-center">
              <view
                class="w-16rpx h-16rpx rounded-full border-4rpx flex-shrink-0"
                :class="isToday(group.date) ? 'border-primary bg-primary/20' : 'border-gray-300 bg-white'"
              />
            </view>
            <!-- date info -->
            <view class="flex items-baseline gap-sm flex-1">
              <text class="text-30rpx font-600 text-gray-900">{{ formatDate(group.date) }}</text>
              <text
                v-if="isToday(group.date)"
                class="text-20rpx font-500 text-primary bg-primary/10 px-sm py-2rpx rounded-full"
              >
                今天
              </text>
            </view>
            <!-- group stats -->
            <view class="flex items-center gap-xs">
              <text class="text-24rpx text-gray-400">{{ group.tasks.length }}条</text>
              <text class="text-24rpx font-500 text-gray-600">{{ group.totalWorkload.toFixed(1) }}h</text>
            </view>
          </view>

          <!-- tasks -->
          <view class="ml-20rpx pl-lg border-l-2rpx border-gray-100">
            <task-card
              v-for="(task, taskIdx) in group.tasks"
              :key="task.id"
              :task="task"
              class="fade-in"
              :style="{ animationDelay: `${groupIdx * 50 + taskIdx * 30}ms` }"
              @click="goDetail(task)"
              @edit="goEdit(task)"
              @delete="handleDelete(task)"
              @status-change="handleStatusChange(task, $event)"
            />
          </view>
        </view>

        <empty-state
          v-if="tasks.length === 0"
          title="暂无日报记录"
        />
      </template>
    </z-paging>

    <!-- login dialog -->
    <login-dialog
      :visible="authStore.loginDialogVisible"
      @update:visible="authStore.hideLoginDialog()"
      @success="authStore.hideLoginDialog()"
    />
  </view>
</template>
