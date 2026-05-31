<script setup lang="ts">
import { computed } from 'vue'
import type { TaskRecord } from '@/api/types'

const props = withDefaults(defineProps<{
  task: TaskRecord
  showActions?: boolean
  showDesc?: boolean
  selectable?: boolean
  selected?: boolean
}>(), {
  showActions: true,
  showDesc: false,
  selectable: false,
  selected: false,
})

const emit = defineEmits<{
  (e: 'click', task: TaskRecord): void
  (e: 'edit', task: TaskRecord): void
  (e: 'delete', task: TaskRecord): void
  (e: 'statusChangeRequest', task: TaskRecord): void
  (e: 'update:selected', value: boolean): void
}>()

const statusCycle = ['待接收', '进行中', '完成']

/** P1-4: 状态切换改为 emit statusChangeRequest 事件（而非直接调用API） */
function toggleStatus() {
  emit('statusChangeRequest', props.task)
}

function onCheckboxTap() {
  emit('update:selected', !props.selected)
}

const statusConfig = computed(() => {
  switch (props.task.task_state) {
    case '完成':
      return { dot: 'bg-success', color: '#0D9488', bg: 'rgba(13,148,136,0.1)', label: '完成' }
    case '进行中':
      return { dot: 'bg-primary', color: '#2563EB', bg: 'rgba(37,99,235,0.1)', label: '进行中' }
    case '待接收':
      return { dot: 'bg-warning', color: '#D97706', bg: 'rgba(217,119,6,0.1)', label: '待接收' }
    default:
      return { dot: 'bg-gray-400', color: '#64748B', bg: 'rgba(100,116,139,0.1)', label: props.task.task_state || '未知' }
  }
})

const workload = computed(() => {
  return props.task.actual_workload || props.task.plan_workload || 0
})

const taskTypeIcon = computed(() => {
  switch (props.task.task_type) {
    case '开发': return 'i-carbon-code'
    case '测试': return 'i-carbon-search'
    case '需求': return 'i-carbon-document'
    case '问题单': return 'i-carbon-warning'
    default: return 'i-carbon-folder'
  }
})
</script>

<template>
  <view
    class="bg-white rounded-16rpx px-lg py-lg mb-md border border-gray-100 shadow-sm active:scale-98 transition-all duration-150"
    :class="{ 'border-primary bg-primary/5': selectable && selected }"
    @tap="selectable ? onCheckboxTap() : emit('click', task)"
  >
    <!-- top row: checkbox + task name + actions -->
    <view class="flex items-start gap-md">
      <!-- P2-2: 多选 checkbox -->
      <view v-if="selectable" class="mt-4rpx flex-shrink-0" @tap.stop="onCheckboxTap">
        <view
          class="w-40rpx h-40rpx rounded-8rpx border-2rpx flex-center transition-colors"
          :class="selected ? 'bg-primary border-primary' : 'bg-white border-gray-300'"
        >
          <view v-if="selected" class="i-carbon-checkmark text-24rpx text-white" />
        </view>
      </view>

      <!-- status indicator -->
      <view v-else class="mt-4rpx flex-shrink-0">
        <view
          class="w-20rpx h-20rpx rounded-full flex-center"
          :style="{ backgroundColor: statusConfig.color + '15' }"
        >
          <view class="w-10rpx h-10rpx rounded-full" :class="[statusConfig.dot, task.task_state === '进行中' ? 'animate-pulse' : '']" />
        </view>
      </view>

      <!-- content -->
      <view class="flex-1 min-w-0">
        <view class="flex items-center justify-between gap-sm">
          <text class="text-30rpx font-600 text-gray-900 truncate flex-1">{{ task.task_name }}</text>
          <view v-if="showActions && !selectable" class="flex items-center flex-shrink-0 gap-4rpx">
            <view
              class="w-56rpx h-56rpx rounded-12rpx flex-center active:bg-gray-100 transition-colors"
              @tap.stop="emit('edit', task)"
            >
              <view class="i-carbon-edit text-28rpx text-gray-400" />
            </view>
            <view
              class="w-56rpx h-56rpx rounded-12rpx flex-center active:bg-red-50 transition-colors"
              @tap.stop="emit('delete', task)"
            >
              <view class="i-carbon-trash-can text-28rpx text-gray-400" />
            </view>
          </view>
        </view>

        <!-- meta row: task type -->
        <view class="flex items-center gap-sm mt-8rpx">
          <view class="flex items-center gap-4rpx">
            <view :class="[taskTypeIcon, 'text-20rpx text-gray-400']" />
            <text class="text-24rpx text-gray-400">{{ task.task_type }}</text>
          </view>
        </view>

        <!-- workload + type -->
        <view class="flex items-center gap-sm mt-8rpx">
          <view class="flex items-center gap-4rpx bg-gray-50 rounded-full px-sm py-2rpx">
            <view class="i-carbon-time text-20rpx text-gray-500" />
            <text class="text-24rpx font-500 text-gray-600">{{ workload }}h</text>
          </view>
          <view v-if="task.project_name" class="flex items-center gap-4rpx bg-primary/5 rounded-full px-sm py-2rpx">
            <view class="i-carbon-folder text-18rpx text-primary/60" />
            <text class="text-22rpx text-primary/70 truncate max-w-180rpx">{{ task.project_name }}</text>
          </view>
        </view>

        <!-- description preview -->
        <view v-if="showDesc && (task.finish_desc || task.task_desc)" class="mt-sm bg-gray-50 rounded-8rpx px-md py-sm">
          <text class="text-24rpx text-gray-500 line-clamp-2">{{ task.finish_desc || task.task_desc }}</text>
        </view>
      </view>
    </view>

    <!-- bottom row: status badge + date -->
    <view class="flex items-center justify-between mt-md pt-md border-t border-gray-50">
      <view
        class="flex items-center gap-4rpx active:opacity-60 transition-opacity"
        @tap.stop="toggleStatus"
      >
        <view
          class="px-md py-2rpx rounded-full text-22rpx font-500 flex items-center gap-4rpx"
          :style="{ backgroundColor: statusConfig.bg, color: statusConfig.color }"
        >
          <view class="w-10rpx h-10rpx rounded-full" :class="statusConfig.dot" />
          <text>{{ statusConfig.label }}</text>
        </view>
        <view class="i-carbon-chevron-right text-18rpx text-gray-300" />
      </view>
      <text class="text-22rpx text-gray-400">{{ task.execute_date }}</text>
    </view>
  </view>
</template>
