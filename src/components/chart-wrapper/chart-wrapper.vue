<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  type: 'ring' | 'line' | 'column'
  chartData: object
  height?: number
  loading?: boolean
}>(), {
  height: 300,
  loading: false,
})

/** 是否有 uCharts 组件可用 */
const chartAvailable = ref(true)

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
    color: ['#2563EB', '#0D9488', '#D97706', '#DC2626', '#8B5CF6', '#EC4899'],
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

/** 捕获组件不存在错误 */
function onChartError() {
  chartAvailable.value = false
}
</script>

<template>
  <view class="w-full">
    <!-- loading skeleton -->
    <skeleton-card v-if="loading" type="chart" :count="1" />

    <!-- chart content -->
    <view v-else class="w-full" :style="{ height: height + 'rpx' }">
      <!-- uCharts 渲染 -->
      <qiun-data-charts
        v-if="chartAvailable"
        :type="chartType"
        :chart-data="uChartsData"
        :opts="chartOpts"
        :style="{ height: height + 'rpx' }"
        @error="onChartError"
      />

      <!-- fallback: 简单文本提示 -->
      <view v-else class="w-full h-full flex flex-col items-center justify-center text-gray-400">
        <view class="i-carbon-chart-line text-64rpx mb-sm" />
        <text class="text-24rpx">图表渲染组件未安装</text>
        <text class="text-22rpx text-gray-300 mt-4rpx">请在 DCloud 插件市场安装 qiun-data-charts</text>
      </view>
    </view>
  </view>
</template>
