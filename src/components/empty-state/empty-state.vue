<script setup lang="ts">
defineProps<{
  icon?: string
  title: string
  actionText?: string
}>()

const emit = defineEmits<{
  (e: 'action'): void
}>()

function handleAction() {
  emit('action')
}
</script>

<template>
  <view class="flex flex-col items-center py-2xl px-xl">
    <view class="w-120rpx h-120rpx rounded-full bg-gray-100 flex-center mb-lg empty-icon-float">
      <view :class="[icon || 'i-carbon-document-blank', 'text-60rpx text-gray-300']" />
    </view>
    <text class="text-28rpx text-gray-400 text-center">{{ title }}</text>
    <view
      v-if="actionText"
      class="btn-primary mt-xl px-2xl min-h-88rpx flex-center"
      @tap="handleAction"
    >
      {{ actionText }}
    </view>
  </view>
</template>
