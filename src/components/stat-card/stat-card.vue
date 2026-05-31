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
    class="card flex flex-col items-center active:scale-95 transition-all duration-150"
    :class="compact ? 'px-sm py-md' : 'px-md py-lg'"
  >
    <view :class="[icon, colorClass, compact ? 'text-32rpx' : 'text-40rpx', 'mb-sm']" />
    <text class="stat-value" :class="[colorClass, compact ? 'text-28rpx' : '']">{{ value }}</text>
    <text class="text-24rpx text-gray-500 mt-4rpx">{{ label }}</text>
  </view>
</template>
