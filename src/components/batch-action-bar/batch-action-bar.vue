<script setup lang="ts">
const props = defineProps<{
  selectedCount: number
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'delete'): void
  (e: 'cancel'): void
}>()
</script>

<template>
  <view
    v-if="visible"
    class="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg safe-area-bottom slide-up"
  >
    <view class="flex items-center justify-between px-xl py-lg">
      <view class="flex items-center gap-md">
        <view class="w-40rpx h-40rpx rounded-full bg-primary/10 flex-center">
          <view class="i-carbon-checkmark text-24rpx text-primary" />
        </view>
        <text class="text-28rpx text-gray-700">
          已选择 <text class="font-600 text-primary">{{ selectedCount }}</text> 项
        </text>
      </view>

      <view class="flex items-center gap-md">
        <view
          class="px-xl py-sm rounded-12rpx bg-gray-100 text-28rpx text-gray-600 font-500 active:bg-gray-200 transition-colors"
          @tap="emit('cancel')"
        >
          取消
        </view>
        <view
          class="px-xl py-sm rounded-12rpx bg-danger text-28rpx text-white font-500 active:bg-red-700 transition-colors"
          @tap="emit('delete')"
        >
          删除
        </view>
      </view>
    </view>
  </view>
</template>
