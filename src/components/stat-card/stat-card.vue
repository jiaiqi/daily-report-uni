<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  icon: string
  value: string | number
  label: string
  variant?: 'primary' | 'success' | 'warning'
  compact?: boolean
}>()

const colorClass = computed(() => {
  switch (props.variant) {
    case 'success':
      return 'text-success'
    case 'warning':
      return 'text-warning'
    default:
      return 'text-primary'
  }
})
</script>

<template>
  <view
    class="card flex flex-col items-center active:scale-95 transition-all duration-150 relative overflow-hidden"
    :class="compact ? 'px-sm py-md' : 'px-md py-lg'"
  >
    <!-- 装饰背景 -->
    <view class="absolute -right-16rpx -top-16rpx w-48rpx h-48rpx rounded-full" :class="variant === 'success' ? 'bg-success/5' : variant === 'warning' ? 'bg-warning/5' : 'bg-primary/5'" />
    <view :class="[icon, colorClass, compact ? 'text-32rpx' : 'text-40rpx', 'mb-sm', 'relative z-1']" />
    <text class="stat-value relative z-1" :class="[colorClass, compact ? 'text-28rpx' : '']">{{ value }}</text>
    <text class="text-24rpx text-gray-500 mt-4rpx relative z-1">{{ label }}</text>
  </view>
</template>
