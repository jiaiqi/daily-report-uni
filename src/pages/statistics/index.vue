<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useAuthStore } from '@/store/auth'
import { queryStatsData } from '@/api/daily'
import { STAT_RANGES, TASK_TYPE_COLORS, TASK_STATE_COLORS, CHART_COLORS } from '@/utils/constants'
import { getDateRangeArray } from '@/utils/helpers'
import type { TaskRecord } from '@/api/types'

const authStore = useAuthStore()
const data = ref<TaskRecord[]>([])
const loading = ref(true)
const errorMsg = ref('')
const currentRange = ref('本周')
const ringAnimated = ref(false) // 完成率环动画控制

// P1-2: 工时趋势天数切换
const TREND_RANGES = [
  { label: '7天', value: 7 },
  { label: '14天', value: 14 },
  { label: '30天', value: 30 },
]
const trendDays = ref(14)

const totalWorkload = computed(() =>
  data.value.reduce((sum, t) => sum + (t.actual_workload || t.plan_workload || 0), 0),
)
const totalTasks = computed(() => data.value.length)
const doneTasks = computed(() => data.value.filter((t) => t.task_state === '完成').length)
const doneRate = computed(() =>
  totalTasks.value > 0 ? Math.round((doneTasks.value / totalTasks.value) * 100) : 0,
)

// 日均工时：按不同日期计算
const uniqueDates = computed(() => new Set(data.value.map(t => t.execute_date)).size)
const avgDailyWorkload = computed(() => {
  if (uniqueDates.value === 0) return 0
  return Number((totalWorkload.value / uniqueDates.value).toFixed(1))
})

// P1-2: 任务类型分布 - ring 图数据
const typeRingData = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const tt = t.task_type || '其他'
    map[tt] = (map[tt] || 0) + 1
  }
  const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6)
  return {
    series: sorted.map(([name, count]) => ({
      name,
      data: count,
      color: TASK_TYPE_COLORS[name] || '#8B5CF6',
    })),
  }
})

// P1-2: 状态分布 - ring 图数据
const statusRingData = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const ts = t.task_state || '待接收'
    map[ts] = (map[ts] || 0) + 1
  }
  return {
    series: [
      { name: '完成', data: map['完成'] || 0, color: TASK_STATE_COLORS['完成'] },
      { name: '进行中', data: map['进行中'] || 0, color: TASK_STATE_COLORS['进行中'] },
      { name: '待接收', data: map['待接收'] || 0, color: TASK_STATE_COLORS['待接收'] },
    ],
  }
})

// P1-2: 工时趋势折线图数据 - 前端按 execute_date 聚合，缺失天补零
const trendLineData = computed(() => {
  const dateArray = getDateRangeArray(trendDays.value)

  // 按日期聚合实际工时
  const dateMap: Record<string, number> = {}
  for (const t of data.value) {
    const dateStr = t.execute_date || ''
    if (!dateStr) continue
    dateMap[dateStr] = (dateMap[dateStr] || 0) + (t.actual_workload || t.plan_workload || 0)
  }

  // 补零
  const categories: string[] = []
  const seriesData: number[] = []
  for (const dateStr of dateArray) {
    const parts = dateStr.split('-')
    categories.push(`${parseInt(parts[1])}/${parseInt(parts[2])}`)
    seriesData.push(Number((dateMap[dateStr] || 0).toFixed(1)))
  }

  return {
    categories,
    series: [{
      name: '实际工时',
      data: seriesData,
    }],
  }
})

// P1-2: 项目工时 Top10 - column 图数据
const projectColumnData = computed(() => {
  const map: Record<string, number> = {}
  for (const t of data.value) {
    const pn = t.project_name || '未分类'
    map[pn] = (map[pn] || 0) + (t.actual_workload || t.plan_workload || 0)
  }
  const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 10)
  return {
    categories: sorted.map(([name]) => name.length > 6 ? name.substring(0, 6) + '..' : name),
    series: [{
      name: '工时',
      data: sorted.map(([, val]) => Number(val.toFixed(1))),
    }],
  }
})

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  try {
    data.value = await queryStatsData(currentRange.value, authStore.getCurrentUserName())
  }
  catch (e: any) {
    if (e.message !== 'LOGIN_EXPIRED') {
      errorMsg.value = e.message || '加载失败'
    }
  }
  finally {
    loading.value = false
  }
}

function changeRange(value: string) {
  currentRange.value = value
  loadData()
}

function changeTrendDays(days: number) {
  trendDays.value = days
}

onShow(() => {
  ringAnimated.value = false
  if (authStore.isLoggedIn) {
    loadData()
  }
  else {
    loading.value = false
  }
})

// 数据加载完成后延迟启动环动画
onMounted(() => {
  setTimeout(() => { ringAnimated.value = true }, 100)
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
          class="pill active:scale-95 transition-all duration-150"
          :class="currentRange === r.value ? 'pill-active' : 'pill-inactive'"
          @tap="changeRange(r.value)"
        >
          {{ r.label }}
        </view>
      </view>

      <!-- summary cards -->
      <view class="responsive-grid-3 mt-lg">
        <stat-card
          icon="i-carbon-time"
          :value="totalWorkload.toFixed(1) + 'h'"
          label="总工时"
          variant="primary"
        />
        <stat-card
          icon="i-carbon-checkmark"
          :value="doneRate + '%'"
          label="完成率"
          variant="success"
        />
        <stat-card
          icon="i-carbon-document"
          :value="totalTasks"
          label="总任务"
          variant="warning"
        />
      </view>

      <!-- 日均工时 + 工作天数 -->
      <view v-if="totalTasks > 0" class="mt-lg bg-white rounded-16rpx px-lg py-lg shadow-sm border border-gray-100 flex items-center gap-lg">
        <view class="w-72rpx h-72rpx rounded-16rpx bg-primary/10 flex-center flex-shrink-0">
          <view class="i-carbon-chart-line text-36rpx text-primary" />
        </view>
        <view class="flex-1">
          <text class="text-26rpx text-gray-500 block">日均工时</text>
          <view class="flex items-baseline gap-sm">
            <text class="text-36rpx font-700 text-gray-900 stat-value">{{ avgDailyWorkload }}h</text>
            <text v-if="avgDailyWorkload >= 8" class="text-22rpx text-success">✓ 达标</text>
            <text v-else-if="avgDailyWorkload > 0" class="text-22rpx text-warning">未达标</text>
          </view>
        </view>
        <view class="h-48rpx w-1rpx bg-gray-100" />
        <view class="flex-1">
          <text class="text-26rpx text-gray-500 block">工作天数</text>
          <text class="text-36rpx font-700 text-gray-900">{{ uniqueDates }}<text class="text-24rpx text-gray-400 font-400">天</text></text>
        </view>
      </view>

      <!-- 完成率进度环 -->
      <view v-if="totalTasks > 0" class="mt-lg bg-white rounded-16rpx px-xl py-lg shadow-sm border border-gray-100 flex items-center gap-lg">
        <view class="w-120rpx h-120rpx rounded-full flex-center relative transition-all duration-700" :style="{ background: `conic-gradient(#0D9488 ${ringAnimated ? doneRate * 3.6 : 0}deg, #E2E8F0 ${ringAnimated ? doneRate * 3.6 : 0}deg)` }">
          <view class="w-88rpx h-88rpx rounded-full bg-white flex-center">
            <text class="text-28rpx font-700 text-success">{{ doneRate }}%</text>
          </view>
        </view>
        <view class="flex-1">
          <text class="text-28rpx font-600 text-gray-900 block">任务完成率</text>
          <text class="text-24rpx text-gray-500 mt-4rpx block">{{ doneTasks }}/{{ totalTasks }} 已完成</text>
          <text v-if="doneRate >= 80" class="text-22rpx text-success mt-4rpx block">表现优秀！</text>
          <text v-else-if="doneRate >= 50" class="text-22rpx text-warning mt-4rpx block">继续加油</text>
        </view>
      </view>

      <!-- not logged in -->
      <empty-state
        v-if="!authStore.isLoggedIn"
        title="请先登录查看统计分析"
        action-text="去登录"
        @action="authStore.navigateToLogin()"
      />

      <!-- P2-1: loading skeleton -->
      <skeleton-card v-else-if="loading" type="chart" :count="4" />

      <!-- error -->
      <view v-else-if="errorMsg" class="mt-xl bg-red-50 border border-red-200 rounded-16rpx px-lg py-xl text-center">
        <view class="i-carbon-warning text-48rpx text-danger mb-md" />
        <text class="text-28rpx text-red-700 block mb-lg">{{ errorMsg }}</text>
        <view
          class="inline-block bg-white border border-red-300 text-red-600 rounded-12rpx px-32rpx py-12rpx text-26rpx font-500 active:bg-red-50 transition-colors"
          @tap="loadData"
        >
          重新加载
        </view>
      </view>

      <!-- charts (only when data loaded) -->
      <template v-else-if="data.length > 0">
        <!-- P1-2: 任务类型分布 ring 图 -->
        <view class="mt-xl">
          <text class="section-title block">任务类型分布</text>
          <view class="card px-lg py-lg">
            <chart-wrapper
              type="ring"
              :chart-data="typeRingData"
              :height="350"
              :loading="false"
            />
          </view>
        </view>

        <!-- P1-2: 状态分布 ring 图 -->
        <view class="mt-xl">
          <text class="section-title block">任务状态分布</text>
          <view class="card px-lg py-lg">
            <chart-wrapper
              type="ring"
              :chart-data="statusRingData"
              :height="350"
              :loading="false"
            />
          </view>
        </view>

        <!-- P1-2: 工时趋势折线图 -->
        <view class="mt-xl">
          <view class="flex items-center justify-between">
            <text class="section-title">工时趋势</text>
            <view class="flex gap-xs">
              <view
                v-for="tr in TREND_RANGES"
                :key="tr.value"
                class="px-sm py-4rpx rounded-8rpx text-22rpx transition-colors"
                :class="trendDays === tr.value ? 'bg-primary/10 text-primary font-500' : 'text-gray-400'"
                @tap="changeTrendDays(tr.value)"
              >
                {{ tr.label }}
              </view>
            </view>
          </view>
          <view class="card px-lg py-lg">
            <chart-wrapper
              type="line"
              :chart-data="trendLineData"
              :height="300"
              :loading="false"
            />
          </view>
        </view>

        <!-- P1-2: 项目工时 Top10 column 图 -->
        <view class="mt-xl mb-xl">
          <text class="section-title block">项目工时 Top10</text>
          <view class="card px-lg py-lg">
            <chart-wrapper
              type="column"
              :chart-data="projectColumnData"
              :height="300"
              :loading="false"
            />
          </view>
        </view>
      </template>

      <!-- 空状态：有登录但无数据 -->
      <empty-state
        v-else
        icon="i-carbon-chart-bar"
        title="暂无统计数据"
      >
      </empty-state>

      <!-- 有数据时底部增加温馨提示 -->
      <view v-if="data.length > 0" class="mt-xl mb-xl text-center">
        <text class="text-22rpx text-gray-300">数据仅供参考，请以实际记录为准</text>
      </view>
    </view>
  </view>
</template>
