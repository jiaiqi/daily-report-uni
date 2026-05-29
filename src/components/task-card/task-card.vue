<script setup lang="ts">
import { computed } from 'vue'
import type { TaskRecord } from '@/api/types'

const props = withDefaults(defineProps<{
  task: TaskRecord
  showActions?: boolean
  showDesc?: boolean
}>(), {
  showActions: true,
  showDesc: false,
})

const emit = defineEmits<{
  (e: 'click', task: TaskRecord): void
  (e: 'edit', task: TaskRecord): void
  (e: 'delete', task: TaskRecord): void
}>()

const statusDotClass = computed(() => {
  switch (props.task.task_state) {
    case '完成':
      return 'bg-success'
    case '进行中':
      return 'bg-primary'
    case '待接收':
      return 'bg-warning'
    default:
      return 'bg-gray-400'
  }
})

const statusBadgeClass = computed(() => {
  switch (props.task.task_state) {
    case '完成':
      return 'badge-done'
    case '进行中':
      return 'badge-doing'
    case '待接收':
      return 'badge-pending'
    default:
      return 'badge-done'
  }
})

const workload = computed(() => {
  return props.task.actual_workload || props.task.plan_workload || 0
})
</script>

<template>
  <view
    class="card px-lg py-md mb-md active:scale-[0.98] transition-transform"
    @tap="emit('click', task)"
  >
    <view class="flex items-start gap-md">
      <!-- status dot -->
      <view class="w-16rpx h-16rpx rounded-full mt-12rpx flex-shrink-0" :class="statusDotClass" />
      <!-- content -->
      <view class="flex-1 min-w-0">
        <view class="flex items-center justify-between">
          <text class="text-30rpx font-500 text-gray-900 truncate">{{ task.task_name }}</text>
          <view v-if="showActions" class="flex items-center flex-shrink-0">
            <view
              class="i-carbon-edit text-32rpx text-gray-400 active:text-primary w-60rpx h-60rpx flex-center"
              @tap.stop="emit('edit', task)"
            />
            <view
              class="i-carbon-trash-can text-32rpx text-gray-400 active:text-danger w-60rpx h-60rpx flex-center"
              @tap.stop="emit('delete', task)"
            />
          </view>
        </view>
        <view class="flex items-center gap-sm mt-8rpx">
          <text v-if="task.project_name" class="text-24rpx text-gray-500">{{ task.project_name }}</text>
          <text class="text-24rpx text-gray-400">{{ workload }}h</text>
        </view>
        <view v-if="showDesc && task.finish_desc" class="mt-sm">
          <text class="text-24rpx text-gray-500 line-clamp-2">{{ task.finish_desc }}</text>
        </view>
      </view>
    </view>
    <!-- bottom status -->
    <view class="flex items-center justify-between mt-md">
      <text :class="statusBadgeClass">{{ task.task_state }}</text>
      <text class="text-22rpx text-gray-400">{{ task.execute_date }}</text>
    </view>
  </view>
</template>
