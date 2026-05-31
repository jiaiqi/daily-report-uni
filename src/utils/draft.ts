/**
 * 草稿管理工具
 * 使用 uni.setStorageSync 实现草稿的保存/恢复/清除
 */

import type { DraftFormData } from '@/api/types'
import { DRAFT_KEY_PREFIX } from '@/utils/constants'

/**
 * 保存草稿数据
 * @param userId - 用户标识
 * @param data - 表单数据
 */
export function saveDraft(userId: string, data: DraftFormData): void {
  if (!userId) return
  const key = `${DRAFT_KEY_PREFIX}${userId}`
  try {
    uni.setStorageSync(key, JSON.stringify(data))
  }
  catch (e) {
    console.error('保存草稿失败:', e)
  }
}

/**
 * 加载草稿数据
 * @param userId - 用户标识
 * @returns 草稿数据，不存在则返回 null
 */
export function loadDraft(userId: string): DraftFormData | null {
  if (!userId) return null
  const key = `${DRAFT_KEY_PREFIX}${userId}`
  try {
    const stored = uni.getStorageSync(key)
    if (!stored) return null
    return JSON.parse(stored) as DraftFormData
  }
  catch (e) {
    console.error('加载草稿失败:', e)
    return null
  }
}

/**
 * 清除草稿数据
 * @param userId - 用户标识
 */
export function clearDraft(userId: string): void {
  if (!userId) return
  const key = `${DRAFT_KEY_PREFIX}${userId}`
  try {
    uni.removeStorageSync(key)
  }
  catch (e) {
    console.error('清除草稿失败:', e)
  }
}
