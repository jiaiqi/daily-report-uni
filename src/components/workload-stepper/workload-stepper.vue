<script setup lang="ts">
import { computed } from 'vue'
import { WORKLOAD_MIN, WORKLOAD_MAX, WORKLOAD_STEP } from '@/utils/constants'
import { validateWorkload } from '@/utils/workload'

const props = withDefaults(defineProps<{
  modelValue: number
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}>(), {
  min: WORKLOAD_MIN,
  max: WORKLOAD_MAX,
  step: WORKLOAD_STEP,
  disabled: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const displayValue = computed(() => {
  const v = props.modelValue
  if (Number.isNaN(v) || v === null || v === undefined) return '0'
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
})

const canDecrease = computed(() => !props.disabled && props.modelValue > props.min)
const canIncrease = computed(() => !props.disabled && props.modelValue < props.max)

function clampValue(val: number): number {
  const rounded = Math.round(val / props.step) * props.step
  const fixed = Number(rounded.toFixed(1))
  return Math.max(props.min, Math.min(props.max, fixed))
}

function decrease() {
  if (!canDecrease.value) return
  const newVal = clampValue(props.modelValue - props.step)
  emit('update:modelValue', newVal)
}

function increase() {
  if (!canIncrease.value) return
  const newVal = clampValue(props.modelValue + props.step)
  emit('update:modelValue', newVal)
}

function onInput(e: any) {
  const raw = e.detail?.value ?? e.target?.value ?? ''
  const num = parseFloat(raw)
  if (Number.isNaN(num)) return
  const validation = validateWorkload(num)
  if (validation.valid) {
    emit('update:modelValue', clampValue(num))
  }
}

function onBlur(e: any) {
  const raw = e.detail?.value ?? e.target?.value ?? ''
  const num = parseFloat(raw)
  if (Number.isNaN(num) || !validateWorkload(num).valid) {
    // 回退到上一个有效值
    emit('update:modelValue', clampValue(props.modelValue))
    return
  }
  emit('update:modelValue', clampValue(num))
}
</script>

<template>
  <view class="flex items-center gap-sm">
    <view
      class="w-56rpx h-56rpx rounded-12rpx flex-center transition-all duration-150 active:scale-90"
      :class="canDecrease ? 'bg-gray-100 active:bg-gray-200' : 'bg-gray-50'"
      @tap="decrease"
    >
      <view
        class="text-32rpx font-700"
        :class="canDecrease ? 'text-gray-700' : 'text-gray-300'"
      >
        −
      </view>
    </view>

    <input
      :value="displayValue"
      type="digit"
      class="w-100rpx h-56rpx text-center text-28rpx font-500 text-gray-900 bg-gray-50 rounded-12rpx border border-gray-200 focus:border-primary/40 transition-colors"
      :disabled="disabled"
      @input="onInput"
      @blur="onBlur"
    />

    <view
      class="w-56rpx h-56rpx rounded-12rpx flex-center transition-all duration-150 active:scale-90"
      :class="canIncrease ? 'bg-gray-100 active:bg-gray-200' : 'bg-gray-50'"
      @tap="increase"
    >
      <view
        class="text-32rpx font-700"
        :class="canIncrease ? 'text-gray-700' : 'text-gray-300'"
      >
        +
      </view>
    </view>

    <text class="text-24rpx text-gray-400 ml-4rpx">h</text>
  </view>
</template>
