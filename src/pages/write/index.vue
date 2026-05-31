<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { addDaily, queryDailyById, updateDaily } from '@/api/daily'
import { TASK_TYPES, TASK_STATES, PROJECT_HISTORY_KEY } from '@/utils/constants'
import { getTodayStr, getWeekDayStr } from '@/utils/helpers'
import { validateWorkload } from '@/utils/workload'
import { useDraft } from '@/composables/useDraft'

const authStore = useAuthStore()
const isEdit = ref(false)
const editId = ref<number>(0)
const loading = ref(false)
const submitting = ref(false)
const errors = ref<Record<string, string>>({})
const showProjectSuggestions = ref(false)

// P1-1: 草稿管理
const userId = computed(() => authStore.getCurrentUserNo())
const {
  formData: draftFormData,
  hasDraft,
  setFormGetter,
  restoreDraft,
  checkDraft,
  startAutoSave,
  stopAutoSave,
  clearDraftOnSubmit,
  saveCurrentDraft,
  onBlurSave,
} = useDraft(userId)

// 主表单数据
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

// 将表单数据关联到草稿管理（自动保存会读取此函数返回的数据）
setFormGetter(() => ({
  task_name: form.value.task_name,
  execute_date: form.value.execute_date,
  task_type: form.value.task_type,
  task_state: form.value.task_state,
  project_name: form.value.project_name,
  plan_workload: form.value.plan_workload,
  actual_workload: form.value.actual_workload,
  task_desc: form.value.task_desc,
  finish_desc: form.value.finish_desc,
}))

const projectHistory = ref<string[]>([])

onLoad((query: any) => {
  // 加载项目历史
  loadProjectHistory()

  // 自动填充用户信息
  fillUserInfo()

  // 编辑模式
  if (query?.id) {
    isEdit.value = true
    editId.value = Number(query.id)
    loadTask(query.id)
  }
  else {
    // P1-1: 新建模式检查草稿
    checkDraft()
    if (hasDraft.value) {
      showDraftRestoreDialog()
    }
    // P1-1: 启动自动保存
    startAutoSave()
  }
})

/**
 * P1-1: 显示草稿恢复弹窗
 */
function showDraftRestoreDialog() {
  uni.showModal({
    title: '发现未完成的草稿',
    content: '您有上次未提交的日报草稿，是否恢复？',
    confirmText: '恢复草稿',
    cancelText: '放弃',
    success: (res) => {
      if (res.confirm) {
        const restored = restoreDraft()
        if (restored) {
          // 将草稿数据合并到表单
          form.value.task_name = draftFormData.value.task_name || form.value.task_name
          form.value.execute_date = draftFormData.value.execute_date || form.value.execute_date
          form.value.task_type = draftFormData.value.task_type || form.value.task_type
          form.value.task_state = draftFormData.value.task_state || form.value.task_state
          form.value.project_name = draftFormData.value.project_name || form.value.project_name
          form.value.plan_workload = draftFormData.value.plan_workload ?? form.value.plan_workload
          form.value.actual_workload = draftFormData.value.actual_workload ?? form.value.actual_workload
          form.value.task_desc = draftFormData.value.task_desc || form.value.task_desc
          form.value.finish_desc = draftFormData.value.finish_desc || form.value.finish_desc
          uni.showToast({ title: '草稿已恢复', icon: 'success' })
        }
      }
      else {
        clearDraftOnSubmit()
      }
    },
  })
}

function loadProjectHistory() {
  try {
    const stored = uni.getStorageSync(PROJECT_HISTORY_KEY)
    if (stored) projectHistory.value = JSON.parse(stored)
  }
  catch { /* ignore */ }
}

function fillUserInfo() {
  form.value.executor = authStore.getCurrentUserNo()
  form.value.rf_executor_real_name = authStore.getCurrentUserName()
}

/** HTML 实体转义，防止 XSS */
const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

/** 检测字符串是否看起来像 HTML（包含完整标签对或 br 标签） */
const looksLikeHtml = (str: string): boolean =>
  /<[a-zA-Z]+\b[^>]*>[\s\S]*?<\/[a-zA-Z]+>/.test(str) || /<br\s*\/?>/i.test(str)

// P2-3: 项目名称联想
const filteredProjects = computed(() => {
  const query = form.value.project_name.trim()
  if (!query) return projectHistory.value.slice(0, 10)
  return projectHistory.value.filter((p) => p.includes(query)).slice(0, 5)
})

function onProjectInputFocus() {
  showProjectSuggestions.value = true
}

function onProjectInputBlur() {
  // 延迟关闭，允许点击建议项
  setTimeout(() => {
    showProjectSuggestions.value = false
  }, 200)
  onBlurSave()
  showDraftSavingIndicator()
}

function selectProject(name: string) {
  form.value.project_name = name
  showProjectSuggestions.value = false
}

// 草稿保存视觉指示
const draftSaving = ref(false)
let draftSaveIndicatorTimer: ReturnType<typeof setTimeout> | null = null

function showDraftSavingIndicator() {
  draftSaving.value = true
  if (draftSaveIndicatorTimer) clearTimeout(draftSaveIndicatorTimer)
  draftSaveIndicatorTimer = setTimeout(() => {
    draftSaving.value = false
  }, 1500)
}

// 任务状态切换：切到"完成"时自动填充实际工时
function onTaskStateChange(newState: string) {
  const oldState = form.value.task_state
  form.value.task_state = newState
  // 首次切到"完成"且实际工时为0时，自动填充为计划工时
  if (newState === '完成' && oldState !== '完成' && form.value.actual_workload === 0 && form.value.plan_workload > 0) {
    form.value.actual_workload = form.value.plan_workload
  }
  showDraftSavingIndicator()
  onBlurSave()
}

function saveProjectHistory(name: string) {
  if (!name) return
  const history = projectHistory.value.filter((p) => p !== name)
  history.unshift(name)
  if (history.length > 20) history.pop()
  projectHistory.value = history
  uni.setStorageSync(PROJECT_HISTORY_KEY, JSON.stringify(history))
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

  // P0-3: 工时校验
  const planValidation = validateWorkload(form.value.plan_workload)
  if (!planValidation.valid) {
    errs.plan_workload = planValidation.message
  }

  if (form.value.task_state === '完成') {
    if (!form.value.actual_workload) {
      errs.actual_workload = '请填写实际工时'
    }
    else {
      const actualValidation = validateWorkload(form.value.actual_workload)
      if (!actualValidation.valid) {
        errs.actual_workload = actualValidation.message
      }
    }
  }

  errors.value = errs
  return Object.keys(errs).length === 0
}

async function handleSubmit() {
  // P0-3: 提交前二次校验
  if (!validate()) {
    uni.showToast({ title: '请检查表单信息', icon: 'none' })
    return
  }

  submitting.value = true
  try {
    const data: any = { ...form.value }
    // Convert newlines to HTML (escape HTML entities first to prevent XSS)
    if (data.task_desc && !looksLikeHtml(data.task_desc)) {
      data.task_desc = `<p>${escapeHtml(data.task_desc).replace(/\n/g, '</p><p>')}</p>`
    }
    if (data.finish_desc && !looksLikeHtml(data.finish_desc)) {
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
      // P1-1: 提交成功后清除草稿
      clearDraftOnSubmit()
      saveProjectHistory(form.value.project_name)

      // P2-3: 提交成功后通知列表页高亮新建卡片
      uni.$emit('daily_report_created', { task_name: form.value.task_name })

      uni.showToast({ title: '提交成功', icon: 'success' })

      // 清空表单准备下一条录入（保留日期、用户信息和项目名）
      const savedDate = form.value.execute_date
      const savedProject = form.value.project_name
      const savedState = form.value.task_state
      form.value = {
        task_name: '',
        execute_date: savedDate,
        task_type: '开发',
        task_state: savedState,
        project_name: savedProject,
        plan_workload: 2,
        actual_workload: 0,
        task_desc: '',
        finish_desc: '',
        confirm_user_name: '',
        executor: authStore.getCurrentUserNo(),
        rf_executor_real_name: authStore.getCurrentUserName(),
        data_status: '业务',
      }
      errors.value = {}

      // 延迟显示继续录入提示
      setTimeout(() => {
        uni.showToast({ title: '可继续录入下一条', icon: 'none', duration: 1500 })
      }, 1200)
    }
  }
  catch (e: any) {
    uni.showToast({ title: e.message || '提交失败', icon: 'error' })
  }
  finally {
    submitting.value = false
  }
}

function goBack() {
  // 未提交且非编辑模式时，检查是否有未保存内容
  if (!isEdit.value && !submitting.value) {
    const hasContent = form.value.task_name.trim()
      || form.value.task_desc.trim()
      || form.value.project_name.trim()
    if (hasContent) {
      uni.showModal({
        title: '离开页面',
        content: '您有未提交的内容，草稿已自动保存，确定离开吗？',
        success: (res) => {
          if (res.confirm) {
            stopAutoSave()
            uni.navigateBack()
          }
        },
      })
      return
    }
  }
  uni.navigateBack()
}
</script>

<template>
  <view class="min-h-screen bg-gray-50 pb-safe flex flex-col">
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
    <skeleton-card v-if="loading" type="card" :count="3" class="page-container-narrow pt-lg" />
    <scroll-view v-else scroll-y class="flex-1 pt-lg pb-2xl">
      <view class="page-container-narrow">
      <!-- task name -->
      <view class="mb-lg">
        <view class="flex items-center justify-between mb-sm">
          <text class="text-26rpx font-500 text-gray-700">任务名称 *</text>
          <text class="text-22rpx" :class="form.task_name.length > 180 ? 'text-danger' : 'text-gray-300'">{{ form.task_name.length }}/200</text>
        </view>
        <input
          v-model="form.task_name"
          class="input-field"
          placeholder="输入任务名称"
          :maxlength="200"
          @blur="onBlurSave(); showDraftSavingIndicator()"
        />
        <text v-if="errors.task_name" class="text-24rpx text-danger mt-8rpx">{{ errors.task_name }}</text>
      </view>

      <!-- row: date + project -->
      <view class="flex gap-md mb-lg">
        <view class="flex-1">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">执行日期</text>
          <picker mode="date" :value="form.execute_date" @change="(e: any) => form.execute_date = e.detail.value">
            <view class="input-field flex items-center">
              <view class="i-carbon-calendar text-28rpx text-gray-400 mr-sm" />
              <text class="flex-1">{{ form.execute_date }}</text>
              <text class="text-24rpx text-gray-400 ml-sm">{{ getWeekDayStr(form.execute_date) }}</text>
              <view v-if="form.execute_date !== getTodayStr()" class="ml-xs px-sm py-2rpx rounded-6rpx bg-primary/10 text-20rpx text-primary active:bg-primary/20" @tap.stop="form.execute_date = getTodayStr()">
                今天
              </view>
            </view>
          </picker>
        </view>
        <view class="flex-1 relative">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">项目名称</text>
          <input
            v-model="form.project_name"
            class="input-field"
            placeholder="输入项目名"
            @focus="onProjectInputFocus"
            @blur="onProjectInputBlur"
          />
          <!-- P2-3: 项目历史下拉联想 -->
          <view
            v-if="showProjectSuggestions && filteredProjects.length > 0"
            class="absolute left-0 right-0 top-full mt-4rpx bg-white border border-gray-200 rounded-12rpx shadow-lg z-10 max-h-300rpx overflow-y-auto"
          >
            <view class="px-md py-sm border-b border-gray-50">
              <text class="text-22rpx text-gray-400">历史项目</text>
            </view>
            <view
              v-for="name in filteredProjects"
              :key="name"
              class="px-lg py-md text-26rpx text-gray-700 active:bg-primary/5 border-b border-gray-50 last:border-0 flex items-center gap-sm"
              @tap="selectProject(name)"
            >
              <view class="i-carbon-folder text-22rpx text-gray-400" />
              <text>{{ name }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- row: type + workload -->
      <view class="flex gap-md mb-lg">
        <view class="flex-1">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">任务类型</text>
          <picker :value="TASK_TYPES.indexOf(form.task_type as any)" :range="TASK_TYPES" @change="(e: any) => form.task_type = TASK_TYPES[e.detail.value]">
            <view class="input-field flex items-center justify-between">
              <text>{{ form.task_type }}</text>
              <view class="i-carbon-chevron-down text-28rpx text-gray-400" />
            </view>
          </picker>
        </view>
        <view class="flex-1">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">计划工时 (h) *</text>
          <!-- P0-3: 替换 input 为 WorkloadStepper -->
          <workload-stepper v-model="form.plan_workload" />
          <text v-if="errors.plan_workload" class="text-24rpx text-danger mt-8rpx">{{ errors.plan_workload }}</text>
        </view>
      </view>

      <!-- task desc -->
      <view class="mb-lg">
        <view class="flex items-center justify-between mb-sm">
          <text class="text-26rpx font-500 text-gray-700">任务描述</text>
          <text class="text-22rpx text-gray-300">{{ form.task_desc.length }}字</text>
        </view>
        <textarea
          v-model="form.task_desc"
          class="input-field h-200rpx"
          placeholder="描述今日工作内容..."
          @blur="onBlurSave(); showDraftSavingIndicator()"
        />
      </view>

      <!-- task state -->
      <view class="mb-lg">
        <text class="text-26rpx font-500 text-gray-700 mb-sm block">任务状态 *</text>
        <view class="flex bg-gray-100 rounded-12rpx p-4rpx">
          <view
            v-for="s in TASK_STATES"
            :key="s"
            class="flex-1 py-sm text-center text-26rpx rounded-10rpx transition-all duration-200"
            :class="form.task_state === s ? 'bg-white text-primary font-500 shadow-sm' : 'text-gray-500 active:bg-gray-200'"
            @tap="onTaskStateChange(s)"
          >
            {{ s }}
          </view>
        </view>
      </view>

      <!-- conditional: done fields -->
      <template v-if="form.task_state === '完成'">
        <view class="mb-lg">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">实际工时 (h) *</text>
          <!-- P0-3: 替换 input 为 WorkloadStepper -->
          <workload-stepper v-model="form.actual_workload" />
          <text v-if="errors.actual_workload" class="text-24rpx text-danger mt-8rpx">{{ errors.actual_workload }}</text>
        </view>
        <view class="mb-lg">
          <view class="flex items-center justify-between mb-sm">
            <text class="text-26rpx font-500 text-gray-700">完成描述</text>
            <text class="text-22rpx text-gray-300">{{ form.finish_desc.length }}字</text>
          </view>
          <textarea
            v-model="form.finish_desc"
            class="input-field h-150rpx"
            placeholder="描述完成情况和成果..."
            @blur="onBlurSave(); showDraftSavingIndicator()"
          />
        </view>
      </template>

      <!-- confirm user -->
      <view class="mb-lg">
        <text class="text-26rpx font-500 text-gray-700 mb-sm block">确认人</text>
        <input
          v-model="form.confirm_user_name"
          class="input-field"
          placeholder="确认人姓名"
          @blur="onBlurSave(); showDraftSavingIndicator()"
        />
      </view>

      <!-- submit -->
      <view class="mt-xl pt-xl border-t border-gray-100">
        <button
          class="btn-primary w-full h-96rpx flex-center text-white text-30rpx font-600 rounded-16rpx"
          :disabled="submitting"
          :class="submitting ? 'opacity-60' : 'active:opacity-80'"
          @tap="handleSubmit"
        >
          <view v-if="submitting" class="i-carbon-circle-dash animate-spin text-32rpx mr-sm" />
          <text>{{ submitting ? '提交中...' : isEdit ? '更新日报' : '提交日报' }}</text>
        </button>
        <text v-if="hasDraft && !isEdit" class="text-22rpx text-gray-400 text-center block mt-md flex items-center justify-center gap-4rpx">
          <view v-if="draftSaving" class="w-12rpx h-12rpx rounded-full bg-success animate-pulse" />
          <view v-else class="i-carbon-save text-20rpx" />
          <text>{{ draftSaving ? '草稿保存中...' : '草稿已自动保存' }}</text>
        </text>
      </view>
      </view><!-- /page-container-narrow -->
    </scroll-view>
  </view>
</template>
