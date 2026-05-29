/**
 * Centralized error handler for consistent error display
 */
export function handleError(error: any, fallbackMsg = '操作失败'): void {
  // Login expired — caller should handle redirect/dialog
  if (error?.message === 'LOGIN_EXPIRED') {
    return
  }

  const msg = error?.message || fallbackMsg
  uni.showToast({ title: msg, icon: 'none', duration: 2500 })
}

/**
 * Wrap an async function with error handling
 */
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  fallbackMsg?: string,
): Promise<T | undefined> {
  try {
    return await fn()
  }
  catch (e) {
    handleError(e, fallbackMsg)
    return undefined
  }
}
