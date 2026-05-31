<script setup lang="ts">
import { computed } from 'vue'
import { getWorkloadProgress } from '@/utils/workload'

const props = withDefaults(defineProps<{
  current: number
  goal?: number
  showLabel?: boolean
}>(), {
  goal: 0,
  showLabel: true,
})

const progress = computed(() => {
  const goalVal = props.goal > 0 ? props.goal : 8
  return getWorkloadProgress(props.current, goalVal)
})

const barWidth = computed(() => `${Math.min(progress.value.percent, 100)}%`)

const barGradient = computed(() => {
  const p = progress.value.percent
  if (p >= 100) return 'linear-gradient(90deg, #0D9488, #10B981)'
  if (p >= 80) return 'linear-gradient(90deg, #2563EB, #0D9488)'
  return 'linear-gradient(90deg, #D97706, #F59E0B)'
})
</script>

<template>
  <view class="w-full">
    <!-- label -->
    <view v-if="showLabel" class="flex items-center justify-between mb-sm">
      <text class="text-24rpx text-gray-500">今日工时进度</text>
      <text class="text-24rpx font-500" :style="{ color: progress.color }">
        {{ current.toFixed(1) }}h / {{ goal > 0 ? goal : 8 }}h
      </text>
    </view>

    <!-- progress bar -->
    <view class="w-full h-16rpx rounded-full bg-gray-100 overflow-hidden">
      <view
        class="h-full rounded-full transition-all duration-500"
        :style="{ width: barWidth, background: barGradient }"
      />
    </view>

    <!-- status text -->
    <view v-if="showLabel" class="flex items-center justify-between mt-8rpx">
      <text class="text-22rpx" :style="{ color: progress.color }">
        {{ progress.percent > 100 ? '已超标' : progress.percent >= 100 ? '已达标' : progress.percent >= 80 ? '接近达标' : '工时不足' }}
      </text>
      <text class="text-22rpx text-gray-400">{{ Math.min(progress.percent, 999) }}%</text>
    </view>
  </view>
</template>
