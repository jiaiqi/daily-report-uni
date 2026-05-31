/**
 * 工时目标与进度提醒组合式函数
 * 封装工时目标进度条 + 超时提醒逻辑
 */

import { computed, ref } from 'vue'
import { getWorkloadGoal, setWorkloadGoal, getWorkloadProgress } from '@/utils/workload'

export function useWorkloadGoal() {
  const goal = ref(getWorkloadGoal())
  const currentWorkload = ref(0)

  /** 进度信息 */
  const progress = computed(() => {
    return getWorkloadProgress(currentWorkload.value, goal.value)
  })

  /** 进度百分比文本 */
  const progressText = computed(() => {
    return `${progress.value.percent}%`
  })

  /**
   * 检查是否需要工时提醒
   * 条件：当前时间 >= 18:00 且 工时不足目标 80%
   */
  function checkReminder(): boolean {
    const now = new Date()
    const hour = now.getHours()
    const threshold = goal.value * 0.8

    if (hour >= 18 && currentWorkload.value < threshold) {
      const deficit = (goal.value - currentWorkload.value).toFixed(1)
      uni.showToast({
        title: `今日工时还差${deficit}h达标`,
        icon: 'none',
        duration: 3000,
      })
      return true
    }
    return false
  }

  /**
   * 更新工时目标
   * @param hours - 新的目标工时
   */
  function updateGoal(hours: number) {
    setWorkloadGoal(hours)
    goal.value = hours
  }

  /**
   * 设置当前工时值（用于计算进度）
   * @param workload - 当前已填工时
   */
  function setCurrentWorkload(workload: number) {
    currentWorkload.value = workload
  }

  return {
    goal,
    progress,
    progressText,
    checkReminder,
    updateGoal,
    setCurrentWorkload,
  }
}
