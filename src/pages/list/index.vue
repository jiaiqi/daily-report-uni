<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyList } from '@/api/daily'
import { DATE_FILTERS } from '@/utils/constants'
import { formatDate } from '@/utils/helpers'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const tasks = ref<TaskRecord[]>([])
const currentFilter = ref('本周')
const total = ref(0)
const pageSize = 30
const expandedIds = ref<Set<number>>(new Set())
const paging = ref<any>(null)

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)

const groupedTasks = computed(() => {
  const groups: Record<string, { date: string; tasks: TaskRecord[]; totalWorkload: number }> = {}
  for (const t of tasks.value) {
    if (!groups[t.execute_date]) {
      groups[t.execute_date] = { date: t.execute_date, tasks: [], totalWorkload: 0 }
    }
    groups[t.execute_date].tasks.push(t)
    groups[t.execute_date].totalWorkload += t.actual_workload || t.plan_workload || 0
  }
  return Object.values(groups).sort((a, b) => b.date.localeCompare(a.date))
})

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

onShow(() => {
  if (paging.value) {
    paging.value?.refresh()
  }
})
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- nav -->
    <view class="bg-white border-b border-gray-100">
      <view class="page-container flex items-center pt-lg pb-md">
        <text class="text-36rpx font-600 text-gray-900 flex-1">日报列表</text>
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
        <!-- date filter pills -->
        <scroll-view scroll-x class="pt-lg pb-sm whitespace-nowrap">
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

        <!-- summary -->
        <view class="flex items-center justify-between mt-md mb-lg px-md py-sm bg-white rounded-12rpx border border-gray-100">
          <text class="text-26rpx text-gray-500">共 {{ total }} 条</text>
          <text class="text-26rpx text-gray-700 font-500">{{ totalWorkload.toFixed(1) }}h</text>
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
          v-for="group in groupedTasks"
          :key="group.date"
          class="mb-lg"
        >
          <!-- date header -->
          <view class="flex items-center justify-between py-sm mb-sm">
            <view class="flex items-center gap-sm">
              <view class="i-carbon-calendar text-28rpx text-primary" />
              <text class="text-28rpx font-500 text-gray-700">{{ formatDate(group.date) }}</text>
            </view>
            <text class="text-24rpx text-gray-500">{{ group.totalWorkload.toFixed(1) }}h</text>
          </view>

          <!-- tasks -->
          <task-card
            v-for="task in group.tasks"
            :key="task.id"
            :task="task"
            :show-desc="expandedIds.has(task.id!)"
            @click="toggleExpand(task.id!)"
            @edit="goEdit(task)"
            @delete="handleDelete(task)"
          />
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
