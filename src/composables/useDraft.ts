/**
 * 草稿自动保存组合式函数
 * 封装草稿自动保存、恢复、清除逻辑
 */

import { ref, watch, onMounted, onUnmounted, type Ref } from 'vue'
import { saveDraft, loadDraft, clearDraft as clearDraftUtil } from '@/utils/draft'
import type { DraftFormData } from '@/api/types'

export function useDraft(userId: Ref<string>) {
  /** 表单数据 */
  const formData = ref<DraftFormData>({
    task_name: '',
    execute_date: '',
    task_type: '开发',
    task_state: '进行中',
    project_name: '',
    plan_workload: 2,
    actual_workload: 0,
    task_desc: '',
    finish_desc: '',
  })

  /** 是否存在草稿 */
  const hasDraft = ref(false)

  /** 自动保存定时器 */
  let autoSaveTimer: ReturnType<typeof setInterval> | null = null

  /** 自动保存间隔（毫秒） */
  const AUTO_SAVE_INTERVAL = 10_000

  /**
   * 从 storage 恢复草稿
   * @returns 是否恢复了草稿
   */
  function restoreDraft(): boolean {
    if (!userId.value) return false
    const draft = loadDraft(userId.value)
    if (draft) {
      formData.value = { ...draft }
      hasDraft.value = false // 草稿已恢复，清除标记
      return true
    }
    return false
  }

  /**
   * 检查是否存在草稿（不恢复，仅标记）
   */
  function checkDraft() {
    if (!userId.value) {
      hasDraft.value = false
      return
    }
    const draft = loadDraft(userId.value)
    hasDraft.value = !!draft
  }

  /**
   * 保存当前表单数据为草稿
   */
  function saveCurrentDraft() {
    if (!userId.value) return
    // 只有在有实质内容时才保存草稿
    if (!formData.value.task_name && !formData.value.project_name && !formData.value.task_desc) {
      return
    }
    saveDraft(userId.value, { ...formData.value })
  }

  /**
   * 启动自动保存定时器
   */
  function startAutoSave() {
    stopAutoSave()
    autoSaveTimer = setInterval(() => {
      saveCurrentDraft()
    }, AUTO_SAVE_INTERVAL)
  }

  /**
   * 停止自动保存定时器
   */
  function stopAutoSave() {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
  }

  /**
   * 提交成功后清除草稿
   */
  function clearDraftOnSubmit() {
    if (!userId.value) return
    clearDraftUtil(userId.value)
    hasDraft.value = false
  }

  /**
   * 处理 blur 事件时保存草稿
   */
  function onBlurSave() {
    saveCurrentDraft()
  }

  // 组件卸载时停止自动保存
  onUnmounted(() => {
    stopAutoSave()
  })

  return {
    formData,
    hasDraft,
    restoreDraft,
    checkDraft,
    startAutoSave,
    stopAutoSave,
    clearDraftOnSubmit,
    saveCurrentDraft,
    onBlurSave,
  }
}
