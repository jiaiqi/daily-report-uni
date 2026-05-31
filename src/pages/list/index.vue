<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { deleteDaily, queryDailyList, updateDaily } from '@/api/daily'
import { DATE_FILTERS } from '@/utils/constants'
import { handleError } from '@/utils/errorHandler'
import { formatDate, getTodayStr, getWeekDayStr } from '@/utils/helpers'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const tasks = ref<TaskRecord[]>([])
const currentFilter = ref('本周')
const searchKeyword = ref('')
const debouncedKeyword = ref('')
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null

// 搜索防抖：300ms 后才真正触发过滤
function onSearchInput(e: any) {
  searchKeyword.value = e.detail?.value ?? e.target?.value ?? ''
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    debouncedKeyword.value = searchKeyword.value
  }, 300)
}

function clearSearch() {
  searchKeyword.value = ''
  debouncedKeyword.value = ''
}
const errorMsg = ref('')
const total = ref(0)
const pageSize = 30
const paging = ref<any>(null)

// P1-4: 状态切换防重复
const statusChangingIds = ref<Set<number>>(new Set())

// P2-2: 多选模式
const multiSelectMode = ref(false)
const selectedIds = ref<Set<number>>(new Set())

// P2-3: 新建卡片高亮
const highlightTaskName = ref('')

const totalWorkload = computed(() =>
  tasks.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)

const doneCount = computed(() => tasks.value.filter(t => t.task_state === '完成').length)

const filteredTasks = computed(() => {
  if (!debouncedKeyword.value.trim()) return tasks.value
  const kw = debouncedKeyword.value.trim().toLowerCase()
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

function isToday(dateStr: string): boolean {
  return dateStr === getTodayStr()
}

/** 检查某个任务是否被选中 */
function isTaskSelected(task: TaskRecord): boolean {
  return selectedIds.value.has(task.id!)
}

/** P2-3: 检查任务是否高亮 */
function isTaskHighlighted(task: TaskRecord): boolean {
  return !!highlightTaskName.value && task.task_name === highlightTaskName.value
}

async function loadData(pageNo: number = 1) {
  if (!authStore.isLoggedIn) {
    paging.value?.complete(false)
    return
  }
  errorMsg.value = ''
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
  catch (e: any) {
    if (e.message !== 'LOGIN_EXPIRED') {
      errorMsg.value = e.message || '加载失败'
    }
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

function goDetail(task: TaskRecord) {
  if (multiSelectMode.value) return
  uni.navigateTo({ url: `/pages/detail/index?id=${task.id}` })
}

function goEdit(task: TaskRecord) {
  if (multiSelectMode.value) return
  uni.navigateTo({ url: `/pages/write/index?id=${task.id}` })
}

async function handleDelete(task: TaskRecord) {
  if (multiSelectMode.value) return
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
          handleError(e, '删除失败')
        }
      }
    },
  })
}

// P1-4: 状态切换加 loading 防重复 + toast 确认
async function handleStatusChangeRequest(task: TaskRecord) {
  if (statusChangingIds.value.has(task.id!)) return

  const statusOptions = ['待接收', '进行中', '完成'].filter(s => s !== task.task_state)

  uni.showActionSheet({
    itemList: statusOptions,
    success: async (res) => {
      const newStatus = statusOptions[res.tapIndex]
      statusChangingIds.value.add(task.id!)
      try {
        await updateDaily(task.id!, { task_state: newStatus })
        uni.showToast({ title: `已切换为${newStatus}`, icon: 'success' })
        paging.value?.refresh()
      }
      catch (e: any) {
        handleError(e, '状态切换失败')
      }
      finally {
        statusChangingIds.value.delete(task.id!)
      }
    },
  })
}

// P2-2: 长按进入多选模式
function handleLongPress(task: TaskRecord) {
  multiSelectMode.value = true
  selectedIds.value = new Set([task.id!])
}

// P2-2: checkbox 选择
function handleSelectChange(task: TaskRecord, selected: boolean) {
  if (selected) {
    selectedIds.value.add(task.id!)
  }
  else {
    selectedIds.value.delete(task.id!)
  }
  // 需要触发响应式更新
  selectedIds.value = new Set(selectedIds.value)
}

// P2-2: 取消多选
function cancelMultiSelect() {
  multiSelectMode.value = false
  selectedIds.value = new Set()
}

// P2-2: 批量删除 — 使用 Promise.allSettled 并汇报结果
async function batchDelete() {
  if (selectedIds.value.size === 0) return

  uni.showModal({
    title: '确认批量删除',
    content: `确定要删除选中的 ${selectedIds.value.size} 条记录吗？`,
    confirmColor: '#DC2626',
    success: async (res) => {
      if (res.confirm) {
        try {
          const ids = Array.from(selectedIds.value)
          const results = await Promise.allSettled(ids.map(id => deleteDaily(id)))
          const failed = results.filter(r => r.status === 'rejected').length
          if (failed > 0) {
            uni.showToast({ title: `${ids.length - failed}条删除成功，${failed}条失败`, icon: 'none' })
          }
          else {
            uni.showToast({ title: '批量删除成功', icon: 'success' })
          }
          cancelMultiSelect()
          paging.value?.refresh()
        }
        catch (e: any) {
          handleError(e, '批量删除失败')
          paging.value?.refresh()
        }
      }
    },
  })
}

// P2-3: 接收 write 页的 $emit 事件，高亮1.5秒
function onReportCreated(data: any) {
  if (data?.task_name) {
    highlightTaskName.value = data.task_name
    setTimeout(() => {
      highlightTaskName.value = ''
    }, 1500)
  }
}

function setupHighlightListener() {
  uni.$on('daily_report_created', onReportCreated)
}

onShow(() => {
  if (paging.value) {
    paging.value?.refresh()
  }
  setupHighlightListener()
})

onHide(() => {
  uni.$off('daily_report_created', onReportCreated)
})
</script>

<template>
  <view class="min-h-screen pb-safe" :class="multiSelectMode ? 'pb-180rpx' : ''" style="background: linear-gradient(180deg, #2563EB 0%, #EFF6FF 40%, #F8FAFC 40%);">
    <!-- nav -->
    <view class="page-container">
      <view class="flex items-center justify-between pt-lg pb-md">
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
          <view class="flex items-center bg-gray-50 rounded-12rpx px-md py-sm mb-lg border border-gray-100 focus-within:border-primary/40 transition-colors">
            <view class="i-carbon-search text-28rpx text-gray-400 mr-sm" />
            <input
              :value="searchKeyword"
              class="flex-1 text-26rpx text-gray-900"
              placeholder="搜索任务名或项目名..."
              confirm-type="search"
              @input="onSearchInput"
            />
            <view
              v-if="searchKeyword"
              class="w-36rpx h-36rpx rounded-full bg-gray-200 flex-center active:bg-gray-300 transition-colors ml-sm"
              @tap="clearSearch"
            >
              <view class="i-carbon-close text-20rpx text-gray-500" />
            </view>
          </view>
          <!-- filter pills -->
          <scroll-view scroll-x class="whitespace-nowrap mb-lg">
            <view class="flex gap-sm">
              <view
                v-for="f in DATE_FILTERS"
                :key="f.value"
                class="pill inline-block active:scale-95 transition-all duration-150"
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
          @action="authStore.navigateToLogin()"
        />
      </template>

      <!-- not logged in -->
      <template v-if="!authStore.isLoggedIn">
        <view />
      </template>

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
              <text v-else class="text-22rpx text-gray-400">{{ getWeekDayStr(group.date) }}</text>
            </view>
            <!-- group stats -->
            <view class="flex items-center gap-xs">
              <text class="text-24rpx text-gray-400">{{ group.tasks.length }}条</text>
              <text class="text-24rpx font-500 text-gray-600">{{ group.totalWorkload.toFixed(1) }}h</text>
            </view>
          </view>

          <!-- tasks -->
          <view class="ml-20rpx pl-lg border-l-2rpx border-primary/20">
            <task-card
              v-for="(task, taskIdx) in group.tasks"
              :key="task.id"
              :task="task"
              :selectable="multiSelectMode"
              :selected="isTaskSelected(task)"
              class="fade-in"
              :class="{ 'ring-2rpx ring-primary/50 bg-primary/5': isTaskHighlighted(task) }"
              :style="{ animationDelay: `${groupIdx * 50 + taskIdx * 30}ms` }"
              @click="goDetail(task)"
              @edit="goEdit(task)"
              @delete="handleDelete(task)"
              @status-change-request="handleStatusChangeRequest(task)"
              @update:selected="(val: boolean) => handleSelectChange(task, val)"
              @longpress="handleLongPress(task)"
            />
          </view>
        </view>

        <empty-state
          v-if="tasks.length === 0"
          icon="i-carbon-document-blank"
          title="暂无日报记录"
        />

        <!-- 搜索无结果 -->
        <empty-state
          v-else-if="filteredTasks.length === 0 && debouncedKeyword"
          icon="i-carbon-search"
          title="未找到匹配的日报"
        />

        <!-- 底部提示 -->
        <view v-if="tasks.length > 0 && !errorMsg" class="text-center py-xl">
          <text class="text-22rpx text-gray-300">共 {{ total }} 条记录</text>
        </view>
      </template>
    </z-paging>

    <!-- P2-2: 批量操作浮动栏 -->
    <batch-action-bar
      :selected-count="selectedIds.size"
      :visible="multiSelectMode"
      @delete="batchDelete"
      @cancel="cancelMultiSelect"
    />
  </view>
</template>
