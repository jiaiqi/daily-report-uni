/**
 * 工时管理工具
 * 提供工时校验、目标管理、进度计算等功能
 */

import type { WorkloadProgress } from '@/api/types'
import {
  WORKLOAD_MIN,
  WORKLOAD_MAX,
  WORKLOAD_STEP,
  WORKLOAD_GOAL_DEFAULT,
  WORKLOAD_GOAL_KEY,
} from '@/utils/constants'

/**
 * 校验工时值是否合法
 * @param value - 工时数值
 * @returns 校验结果，包含是否合法和提示信息
 */
export function validateWorkload(value: number): { valid: boolean; message: string } {
  if (Number.isNaN(value) || value === null || value === undefined) {
    return { valid: false, message: '请输入有效的工时数值' }
  }
  if (value < WORKLOAD_MIN) {
    return { valid: false, message: `工时不能小于${WORKLOAD_MIN}小时` }
  }
  if (value > WORKLOAD_MAX) {
    return { valid: false, message: `工时不能超过${WORKLOAD_MAX}小时` }
  }
  // 检查步长：值必须是 0.5 的整数倍
  const remainder = value % WORKLOAD_STEP
  if (remainder > 0.001 && remainder < (WORKLOAD_STEP - 0.001)) {
    return { valid: false, message: `工时步长为${WORKLOAD_STEP}小时` }
  }
  return { valid: true, message: '' }
}

/**
 * 获取工时目标（从 storage 读取）
 * @returns 每日目标工时，默认 8
 */
export function getWorkloadGoal(): number {
  try {
    const stored = uni.getStorageSync(WORKLOAD_GOAL_KEY)
    if (stored) {
      const goal = Number(stored)
      if (!Number.isNaN(goal) && goal >= WORKLOAD_MIN && goal <= WORKLOAD_MAX) {
        return goal
      }
    }
  }
  catch {
    // ignore
  }
  return WORKLOAD_GOAL_DEFAULT
}

/**
 * 设置工时目标（存入 storage）
 * @param hours - 目标工时
 */
export function setWorkloadGoal(hours: number): void {
  const validation = validateWorkload(hours)
  if (!validation.valid) {
    console.warn('设置工时目标无效:', validation.message)
    return
  }
  try {
    uni.setStorageSync(WORKLOAD_GOAL_KEY, String(hours))
  }
  catch (e) {
    console.error('保存工时目标失败:', e)
  }
}

/**
 * 计算工时进度
 * @param current - 当前已填工时
 * @param goal - 目标工时
 * @returns 进度信息（百分比、状态、颜色）
 */
export function getWorkloadProgress(current: number, goal: number): WorkloadProgress {
  const percent = goal > 0 ? Math.round((current / goal) * 100) : 0

  let status: WorkloadProgress['status'] = 'primary'
  let color = '#2563EB'

  if (percent > 100) {
    // 超标：工时超过目标
    status = 'primary'
    color = '#2563EB'
  }
  else if (percent >= 100) {
    status = 'success'
    color = '#0D9488'
  }
  else if (percent < 80) {
    status = 'warning'
    color = '#D97706'
  }

  return { percent, status, color }
}
