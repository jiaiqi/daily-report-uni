<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'

const COLORS = ['#2563EB', '#0D9488', '#D97706', '#DC2626', '#8B5CF6', '#EC4899']

const props = withDefaults(defineProps<{
  type: 'ring' | 'line' | 'column'
  chartData: object
  height?: number
  loading?: boolean
}>(), {
  height: 300,
  loading: false,
})

/** 是否使用 qiun-data-charts 渲染（默认 true，尝试渲染） */
const chartAvailable = ref(true)
/** 图表是否成功渲染完成 */
const chartRendered = ref(false)

/** 捕获组件不存在错误 */
function onChartError() {
  chartAvailable.value = false
}

/** 图表渲染成功 */
function onChartComplete() {
  chartRendered.value = true
}

/** 超时检测：2秒后如果图表未成功渲染，切换到 fallback */
onMounted(() => {
  setTimeout(() => {
    if (!chartRendered.value && chartAvailable.value) {
      chartAvailable.value = false
    }
  }, 2000)
})

/** uCharts 需要的格式 */
const uChartsData = computed(() => {
  if (!props.chartData || typeof props.chartData !== 'object') {
    return { categories: [], series: [] }
  }
  return props.chartData
})

/** uCharts 图表类型映射 */
const chartType = computed(() => {
  switch (props.type) {
    case 'ring': return 'ring'
    case 'line': return 'line'
    case 'column': return 'column'
    default: return 'column'
  }
})

/** 图表配置 */
const chartOpts = computed(() => {
  const base: Record<string, any> = {
    color: COLORS,
    padding: [15, 15, 0, 15],
    enableScroll: false,
    legend: {},
  }

  if (props.type === 'ring') {
    base.ring = { ringWidth: 30, activeOpacity: 0.5, activeRadius: 6, offsetAngle: 0, labelWidth: 15, border: true, borderWidth: 2, borderColor: '#FFFFFF' }
    base.legend = { position: 'bottom', lineHeight: 20 }
    base.title = { name: '' }
    base.subtitle = { name: '' }
    base.extra = { ring: { ringWidth: 30, activeOpacity: 0.5, activeRadius: 6, offsetAngle: 0, labelWidth: 15, border: true, borderWidth: 2, borderColor: '#FFFFFF' } }
  }
  else if (props.type === 'line') {
    base.dataLabel = false
    base.dataPointShape = true
    base.extra = {
      line: {
        type: 'curve',
        width: 2,
        activeType: 'hollow',
      },
    }
  }
  else if (props.type === 'column') {
    base.dataLabel = false
    base.extra = {
      column: {
        type: 'group',
        width: 20,
        activeBgColor: '#000000',
        activeBgOpacity: 0.08,
      },
    }
  }

  return base
})

// ==================== Fallback 数据计算 ====================

/** ring 图 fallback：图例列表 */
const ringItems = computed(() => {
  const d = props.chartData as { series?: Array<{ name: string; data: number; color?: string }> }
  if (!d?.series?.length) return []
  const total = d.series.reduce((s, item) => s + item.data, 0)
  return d.series.map((item, i) => ({
    name: item.name,
    value: item.data,
    color: item.color || COLORS[i % COLORS.length],
    percent: total > 0 ? Math.round((item.data / total) * 100) : 0,
  }))
})

/** column 图 fallback：横向柱条 */
const columnItems = computed(() => {
  const d = props.chartData as {
    categories?: string[]
    series?: Array<{ name: string; data: number[] }>
  }
  if (!d?.categories?.length || !d?.series?.length) return []
  const values = d.series[0].data
  const maxVal = Math.max(...values, 1)
  return d.categories.map((cat, i) => ({
    name: cat,
    value: values[i],
    width: Math.max(Math.round((values[i] / maxVal) * 100), 2),
    color: COLORS[i % COLORS.length],
  }))
})

/** line 图 fallback：数据点列表 */
const lineItems = computed(() => {
  const d = props.chartData as {
    categories?: string[]
    series?: Array<{ name: string; data: number[] }>
  }
  if (!d?.categories?.length || !d?.series?.length) return []
  const values = d.series[0].data
  const maxVal = Math.max(...values, 1)
  return d.categories.map((cat, i) => ({
    label: cat,
    value: values[i],
    height: Math.max(Math.round((values[i] / maxVal) * 100), 2),
  }))
})
</script>

<template>
  <view class="w-full">
    <!-- loading skeleton -->
    <skeleton-card v-if="loading" type="chart" :count="1" />

    <!-- chart content -->
    <view v-else class="w-full">
      <!-- uCharts 渲染（组件已安装时） -->
      <qiun-data-charts
        v-if="chartAvailable"
        :type="chartType"
        :chart-data="uChartsData"
        :opts="chartOpts"
        :style="{ height: height + 'rpx' }"
        @complete="onChartComplete"
        @error="onChartError"
      />

      <!-- fallback: 纯 CSS 数据可视化 -->
      <view v-else class="w-full">
        <!-- Ring fallback：图例列表 -->
        <template v-if="type === 'ring'">
          <view class="flex flex-wrap gap-x-lg gap-y-sm py-sm">
            <view
              v-for="(item, idx) in ringItems"
              :key="idx"
              class="flex items-center gap-xs min-w-200rpx"
            >
              <view class="w-16rpx h-16rpx rounded-full flex-shrink-0" :style="{ backgroundColor: item.color }" />
              <text class="text-24rpx text-gray-700 flex-1">{{ item.name }}</text>
              <text class="text-24rpx font-500 text-gray-900">{{ item.value }}</text>
              <text class="text-22rpx text-gray-400 ml-4rpx">({{ item.percent }}%)</text>
            </view>
          </view>
          <!-- 简易环状占比条 -->
          <view class="w-full h-16rpx rounded-full overflow-hidden flex mt-sm">
            <view
              v-for="(item, idx) in ringItems"
              :key="idx"
              class="h-full"
              :style="{ width: item.percent + '%', backgroundColor: item.color }"
            />
          </view>
        </template>

        <!-- Column fallback：横向条形图 -->
        <template v-else-if="type === 'column'">
          <view class="flex flex-col gap-sm">
            <view
              v-for="(item, idx) in columnItems"
              :key="idx"
              class="flex items-center gap-sm"
            >
              <text class="text-22rpx text-gray-600 w-120rpx text-right truncate">{{ item.name }}</text>
              <view class="flex-1 h-24rpx rounded-full bg-gray-100 overflow-hidden">
                <view
                  class="h-full rounded-full transition-all duration-300"
                  :style="{ width: item.width + '%', backgroundColor: item.color }"
                />
              </view>
              <text class="text-22rpx font-500 text-gray-800 w-80rpx text-right">{{ item.value }}h</text>
            </view>
          </view>
        </template>

        <!-- Line fallback：面积图柱状 + 数值 -->
        <template v-else-if="type === 'line'">
          <view class="flex items-end gap-xs" style="height: 200rpx;">
            <view
              v-for="(item, idx) in lineItems"
              :key="idx"
              class="flex-1 flex flex-col items-center justify-end"
            >
              <text v-if="item.value > 0" class="text-18rpx text-primary font-500 mb-4rpx">{{ item.value }}</text>
              <view
                class="w-full rounded-t-4rpx"
                :style="{
                  height: Math.max(item.height, 4) + '%',
                  background: item.value > 0 ? 'linear-gradient(180deg, rgba(37,99,235,0.7), rgba(37,99,235,0.15))' : 'rgba(37,99,235,0.15)',
                  borderRadius: item.value > 0 ? '6rpx 6rpx 0 0' : '0',
                }"
              />
            </view>
          </view>
          <view class="flex gap-xs mt-sm">
            <view
              v-for="(item, idx) in lineItems"
              :key="idx"
              class="flex-1 text-center"
            >
              <text class="text-18rpx text-gray-400">{{ item.label }}</text>
            </view>
          </view>
        </template>

        <!-- 安装提示 -->
        <view class="mt-md flex items-center gap-xs text-gray-300">
          <view class="i-carbon-information text-24rpx" />
          <text class="text-20rpx">安装 qiun-data-charts 可查看交互式图表</text>
        </view>
      </view>
    </view>
  </view>
</template>
