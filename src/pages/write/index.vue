<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { addDaily, queryDailyById, updateDaily } from '@/api/daily'
import { TASK_TYPES, TASK_STATES } from '@/utils/constants'
import { getTodayStr } from '@/utils/helpers'

const authStore = useAuthStore()
const isEdit = ref(false)
const editId = ref<number>(0)
const loading = ref(false)
const submitting = ref(false)
const errors = ref<Record<string, string>>({})

const form = ref({
  task_name: '',
  execute_date: getTodayStr(),
  task_type: '开发' as string,
  task_state: '进行中' as string,
  project_name: '',
  plan_workload: 2,
  actual_workload: 0,
  task_desc: '',
  finish_desc: '',
  confirm_user_name: '',
  executor: '',
  rf_executor_real_name: '',
  data_status: '业务',
})

const projectHistory = ref<string[]>([])

onLoad((query: any) => {
  // Load project history
  try {
    const stored = uni.getStorageSync('project_history')
    if (stored) projectHistory.value = JSON.parse(stored)
  }
  catch { /* ignore */ }

  // Auto-fill user info
  fillUserInfo()

  // Edit mode
  if (query?.id) {
    isEdit.value = true
    editId.value = Number(query.id)
    loadTask(query.id)
  }
})

function fillUserInfo() {
  form.value.executor = authStore.getCurrentUserNo()
  form.value.rf_executor_real_name = authStore.getCurrentUserName()
}

function getProjectSuggestions(query: string): string[] {
  if (!query) return projectHistory.value.slice(0, 10)
  return projectHistory.value.filter((p) => p.includes(query)).slice(0, 5)
}

function saveProjectHistory(name: string) {
  if (!name) return
  const history = projectHistory.value.filter((p) => p !== name)
  history.unshift(name)
  if (history.length > 20) history.pop()
  projectHistory.value = history
  uni.setStorageSync('project_history', JSON.stringify(history))
}

async function loadTask(id: number) {
  loading.value = true
  try {
    const task = await queryDailyById(Number(id))
    if (task) {
      form.value = {
        task_name: task.task_name || '',
        execute_date: task.execute_date || getTodayStr(),
        task_type: task.task_type || '开发',
        task_state: task.task_state || '进行中',
        project_name: task.project_name || '',
        plan_workload: task.plan_workload || 2,
        actual_workload: task.actual_workload || 0,
        task_desc: task.task_desc || '',
        finish_desc: task.finish_desc || '',
        confirm_user_name: task.confirm_user_name || '',
        executor: task.executor || authStore.getCurrentUserNo(),
        rf_executor_real_name: task.rf_executor_real_name || authStore.getCurrentUserName(),
        data_status: '业务',
      }
    }
  }
  catch (e) {
    console.error('Load task failed:', e)
  }
  finally {
    loading.value = false
  }
}

function validate(): boolean {
  const errs: Record<string, string> = {}
  if (!form.value.task_name || form.value.task_name.length < 2) {
    errs.task_name = '任务名称至少2个字符'
  }
  if (form.value.task_name && form.value.task_name.length > 200) {
    errs.task_name = '任务名称不能超过200个字符'
  }
  if (!form.value.execute_date) {
    errs.execute_date = '请选择执行日期'
  }
  if (form.value.task_state === '完成' && !form.value.actual_workload) {
    errs.actual_workload = '请填写实际工时'
  }
  errors.value = errs
  return Object.keys(errs).length === 0
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true
  try {
    const data: any = { ...form.value }
    // Convert newlines to HTML (escape HTML entities first to prevent XSS)
    function escapeHtml(str: string): string {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
    }
    if (data.task_desc && !data.task_desc.startsWith('<')) {
      data.task_desc = `<p>${escapeHtml(data.task_desc).replace(/\n/g, '</p><p>')}</p>`
    }
    if (data.finish_desc && !data.finish_desc.startsWith('<')) {
      data.finish_desc = `<p>${escapeHtml(data.finish_desc).replace(/\n/g, '</p><p>')}</p>`
    }
    if (data.task_state === '完成') {
      data.task_result = '完成'
    }
    delete data.id

    if (isEdit.value) {
      await updateDaily(editId.value, data)
      uni.showToast({ title: '更新成功', icon: 'success' })
    }
    else {
      await addDaily(data)
      uni.showToast({ title: '提交成功', icon: 'success' })
    }

    saveProjectHistory(form.value.project_name)
    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 800)
  }
  catch (e: any) {
    uni.showToast({ title: e.message || '提交失败', icon: 'error' })
  }
  finally {
    submitting.value = false
  }
}

function goBack() {
  uni.navigateBack()
}
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe">
    <!-- nav -->
    <view class="bg-white border-b border-gray-100">
      <view class="page-container-narrow flex items-center pt-lg pb-md">
        <view class="w-60rpx h-60rpx flex-center active:opacity-60" @tap="goBack">
          <view class="i-carbon-arrow-left text-36rpx text-gray-700" />
        </view>
        <text class="text-36rpx font-600 text-gray-900 flex-1 text-center mr-60rpx">
          {{ isEdit ? '编辑日报' : '写日报' }}
        </text>
      </view>
    </view>

    <!-- form -->
    <scroll-view scroll-y class="pt-lg pb-2xl" style="height: calc(100vh - 150rpx)">
      <view class="page-container-narrow">
      <!-- task name -->
      <view class="mb-lg">
        <text class="text-28rpx font-500 text-gray-700 mb-sm block">任务名称 *</text>
        <input
          v-model="form.task_name"
          class="input-field"
          placeholder="输入任务名称"
          maxlength="200"
        />
        <text v-if="errors.task_name" class="text-22rpx text-danger mt-8rpx">{{ errors.task_name }}</text>
      </view>

      <!-- row: date + project -->
      <view class="flex gap-md mb-lg">
        <view class="flex-1">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">执行日期</text>
          <picker mode="date" :value="form.execute_date" @change="(e: any) => form.execute_date = e.detail.value">
            <view class="input-field flex items-center">
              <view class="i-carbon-calendar text-28rpx text-gray-400 mr-sm" />
              <text>{{ form.execute_date }}</text>
            </view>
          </picker>
        </view>
        <view class="flex-1">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">项目名称</text>
          <input
            v-model="form.project_name"
            class="input-field"
            placeholder="输入项目名"
          />
        </view>
      </view>

      <!-- row: type + workload -->
      <view class="flex gap-md mb-lg">
        <view class="flex-1">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">任务类型</text>
          <picker :value="TASK_TYPES.indexOf(form.task_type as any)" :range="TASK_TYPES" @change="(e: any) => form.task_type = TASK_TYPES[e.detail.value]">
            <view class="input-field flex items-center justify-between">
              <text>{{ form.task_type }}</text>
              <view class="i-carbon-chevron-down text-28rpx text-gray-400" />
            </view>
          </picker>
        </view>
        <view class="flex-1">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">计划工时 (h)</text>
          <input
            v-model="form.plan_workload"
            class="input-field"
            type="digit"
          />
        </view>
      </view>

      <!-- task desc -->
      <view class="mb-lg">
        <text class="text-28rpx font-500 text-gray-700 mb-sm block">任务描述</text>
        <textarea
          v-model="form.task_desc"
          class="input-field h-200rpx"
          placeholder="描述今日工作内容..."
        />
      </view>

      <!-- task state -->
      <view class="mb-lg">
        <text class="text-28rpx font-500 text-gray-700 mb-sm block">任务状态 *</text>
        <view class="flex bg-gray-100 rounded-12rpx p-4rpx">
          <view
            v-for="s in TASK_STATES"
            :key="s"
            class="flex-1 py-sm text-center text-26rpx rounded-10rpx transition-all"
            :class="form.task_state === s ? 'bg-white text-primary font-500 shadow-sm' : 'text-gray-500'"
            @tap="form.task_state = s"
          >
            {{ s }}
          </view>
        </view>
      </view>

      <!-- conditional: done fields -->
      <template v-if="form.task_state === '完成'">
        <view class="mb-lg">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">实际工时 (h) *</text>
          <input
            v-model="form.actual_workload"
            class="input-field"
            type="digit"
          />
          <text v-if="errors.actual_workload" class="text-22rpx text-danger mt-8rpx">{{ errors.actual_workload }}</text>
        </view>
        <view class="mb-lg">
          <text class="text-28rpx font-500 text-gray-700 mb-sm block">完成描述</text>
          <textarea
            v-model="form.finish_desc"
            class="input-field h-150rpx"
            placeholder="描述完成情况和成果..."
          />
        </view>
      </template>

      <!-- confirm user -->
      <view class="mb-lg">
        <text class="text-28rpx font-500 text-gray-700 mb-sm block">确认人</text>
        <input
          v-model="form.confirm_user_name"
          class="input-field"
          placeholder="确认人姓名"
        />
      </view>

      <!-- submit -->
      <button
        class="btn-primary w-full h-88rpx flex-center text-white mt-xl mb-xl"
        :disabled="submitting"
        @tap="handleSubmit"
      >
        <view v-if="submitting" class="i-carbon-circle-dash animate-spin text-32rpx mr-sm" />
        <text>{{ submitting ? '提交中...' : '提交' }}</text>
      </button>
      </view><!-- /page-container-narrow -->
    </scroll-view>
  </view>
</template>
