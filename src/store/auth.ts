import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { UserInfo } from '@/api/types'

interface LoginResponse {
  ticket: string
  userInfo: UserInfo
  otherTenants?: Array<{ tenant_name: string; tenant_id: string }>
}

export const useAuthStore = defineStore('auth', () => {
  const ticket = ref(uni.getStorageSync('bx_auth_ticket_session') || uni.getStorageSync('bx_auth_ticket') || '')
  const userInfo = ref<UserInfo | null>(
    (() => {
      try {
        const stored = uni.getStorageSync('login_user_info')
        return stored ? JSON.parse(stored) : null
      }
      catch {
        return null
      }
    })(),
  )
  const rememberUsername = ref(uni.getStorageSync('remember_username') || '')

  const isLoggedIn = computed(() => !!ticket.value)

  function getTicket(): string {
    return uni.getStorageSync('bx_auth_ticket_session') || uni.getStorageSync('bx_auth_ticket') || ''
  }

  function getCurrentUserName(): string {
    return userInfo.value?.real_name
      || userInfo.value?.user_real_name
      || userInfo.value?.user_no
      || ''
  }

  function getCurrentUserNo(): string {
    return userInfo.value?.user_no
      || userInfo.value?.username
      || ''
  }

  function saveAuthInfo(res: LoginResponse, rememberMe: boolean) {
    ticket.value = res.ticket
    userInfo.value = res.userInfo

    uni.setStorageSync('login_user_info', JSON.stringify(res.userInfo))
    uni.setStorageSync('bx_auth_ticket_session', res.ticket)
    if (rememberMe) {
      uni.setStorageSync('bx_auth_ticket', res.ticket)
    }
  }

  function navigateToLogin() {
    // Avoid duplicate navigation
    const pages = getCurrentPages()
    const currentPage = pages[pages.length - 1]
    if (currentPage?.route === 'pages/login/index') return
    uni.navigateTo({ url: '/pages/login/index' })
  }

  function logout() {
    ticket.value = ''
    userInfo.value = null
    uni.removeStorageSync('bx_auth_ticket')
    uni.removeStorageSync('bx_auth_ticket_session')
    uni.removeStorageSync('login_user_info')
  }

  function saveRememberUsername(username: string) {
    rememberUsername.value = username
    uni.setStorageSync('remember_username', username)
  }

  return {
    ticket,
    userInfo,
    isLoggedIn,
    rememberUsername,
    getTicket,
    getCurrentUserName,
    getCurrentUserNo,
    saveAuthInfo,
    navigateToLogin,
    logout,
    saveRememberUsername,
  }
})
