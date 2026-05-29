import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

interface UserInfo {
  real_name?: string
  user_real_name?: string
  user_no?: string
  username?: string
  otherTenantInfos?: Array<{ tenant_no?: string; tenant_id?: string; tenant_name: string; application?: string; application_name?: string }>
  [key: string]: any
}

interface TenantInfo {
  tenant_name: string
  tenant_id: string
}

interface LoginResponse {
  ticket: string
  userInfo: UserInfo
  otherTenants?: TenantInfo[]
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
  const loginDialogVisible = ref(false)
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

  function showLoginDialog() {
    loginDialogVisible.value = true
  }

  function hideLoginDialog() {
    loginDialogVisible.value = false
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
    loginDialogVisible,
    rememberUsername,
    getTicket,
    getCurrentUserName,
    getCurrentUserNo,
    saveAuthInfo,
    showLoginDialog,
    hideLoginDialog,
    logout,
    saveRememberUsername,
  }
})
