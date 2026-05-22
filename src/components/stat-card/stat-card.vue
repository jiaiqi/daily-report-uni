<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  icon: string
  value: string | number
  label: string
  variant?: 'primary' | 'success' | 'warning'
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
  <view class="card px-md py-lg rounded-16rpx flex flex-col items-center active:scale-[0.97] transition-transform">
    <view :class="[icon, colorClass, 'text-40rpx mb-sm']" />
    <text class="stat-value" :class="colorClass">{{ value }}</text>
    <text class="text-24rpx text-gray-500 mt-4rpx">{{ label }}</text>
  </view>
</template>
