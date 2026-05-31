<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  type?: 'card' | 'chart' | 'list'
  count?: number
}>(), {
  type: 'card',
  count: 3,
})

const items = computed(() => Array.from({ length: props.count }, (_, i) => i))
</script>

<template>
  <view class="w-full">
    <!-- card skeleton -->
    <template v-if="type === 'card'">
      <view
        v-for="i in items"
        :key="i"
        class="bg-white rounded-16rpx px-lg py-lg mb-md border border-gray-100 shadow-sm animate-pulse"
      >
        <!-- 状态点 + 任务名 + 操作 -->
        <view class="flex items-start gap-md">
          <view class="w-20rpx h-20rpx rounded-full bg-gray-200 mt-8rpx" />
          <view class="flex-1">
            <view class="h-30rpx bg-gray-200 rounded w-3/4 mb-8rpx" />
            <view class="flex items-center gap-sm">
              <view class="h-24rpx bg-gray-100 rounded w-60rpx" />
              <view class="h-24rpx bg-gray-100 rounded w-80rpx" />
            </view>
            <view class="flex items-center gap-sm mt-8rpx">
              <view class="h-22rpx bg-gray-100 rounded w-50rpx" />
              <view class="h-22rpx bg-gray-100 rounded w-100rpx" />
            </view>
          </view>
          <view class="flex gap-4rpx">
            <view class="w-40rpx h-40rpx rounded-8rpx bg-gray-100" />
            <view class="w-40rpx h-40rpx rounded-8rpx bg-gray-100" />
          </view>
        </view>
        <!-- 底部状态行 -->
        <view class="flex items-center justify-between mt-md pt-md border-t border-gray-50">
          <view class="h-22rpx bg-gray-100 rounded w-80rpx" />
          <view class="h-22rpx bg-gray-100 rounded w-100rpx" />
        </view>
      </view>
    </template>

    <!-- chart skeleton -->
    <template v-else-if="type === 'chart'">
      <view
        v-for="i in items"
        :key="i"
        class="bg-white rounded-16rpx px-lg py-lg mb-md border border-gray-100 shadow-sm animate-pulse"
      >
        <view class="h-28rpx bg-gray-200 rounded w-1/3 mb-lg" />
        <view class="flex items-center justify-center" style="height: 300rpx;">
          <view class="w-200rpx h-200rpx rounded-full bg-gray-100" />
        </view>
      </view>
    </template>

    <!-- list skeleton -->
    <template v-else-if="type === 'list'">
      <view
        v-for="i in items"
        :key="i"
        class="bg-white rounded-16rpx px-lg py-lg mb-md border border-gray-100 shadow-sm animate-pulse"
      >
        <view class="flex items-center gap-md mb-sm">
          <view class="w-40rpx h-40rpx rounded-full bg-gray-200" />
          <view class="flex-1">
            <view class="h-28rpx bg-gray-200 rounded w-2/3 mb-8rpx" />
            <view class="h-22rpx bg-gray-100 rounded w-1/2 mb-4rpx" />
            <view class="h-22rpx bg-gray-100 rounded w-3/5" />
          </view>
        </view>
        <view class="flex items-center justify-between mt-sm">
          <view class="h-20rpx bg-gray-100 rounded w-80rpx" />
          <view class="h-20rpx bg-gray-100 rounded w-120rpx" />
        </view>
      </view>
    </template>
  </view>
</template>
