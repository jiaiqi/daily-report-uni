<script setup lang="ts">
import { ref, watch } from 'vue'
import { useAuthStore } from '@/store/auth'
import { login, switchTenant } from '@/api/daily'
import type { TenantInfo } from '@/api/types'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'success'): void
}>()

const authStore = useAuthStore()
const username = ref(authStore.rememberUsername || '')
const password = ref('')
const rememberMe = ref(true)
const loading = ref(false)
const errorMsg = ref('')
const isTenantSelectMode = ref(false)
const tenantList = ref<TenantInfo[]>([])
let loginResult: any = null

watch(() => props.visible, (v) => {
  if (v) {
    errorMsg.value = ''
    password.value = ''
    isTenantSelectMode.value = false
    tenantList.value = []
    loginResult = null
    if (!username.value) {
      username.value = authStore.rememberUsername || ''
    }
  }
})

function close() {
  emit('update:visible', false)
}

async function handleLogin() {
  if (!username.value || !password.value) {
    errorMsg.value = '请输入用户名和密码'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await login(username.value, password.value)
    loginResult = res

    // Save ticket to storage immediately so subsequent API calls (e.g. switchTenant) can use it
    uni.setStorageSync('bx_auth_ticket_session', res.ticket)

    // Check otherTenantInfos from login_user_info
    const otherTenants = res.userInfo?.otherTenantInfos
    if (Array.isArray(otherTenants) && otherTenants.length > 0) {
      tenantList.value = otherTenants
      isTenantSelectMode.value = true
      loading.value = false
      return
    }

    completeLogin()
  }
  catch (e: any) {
    errorMsg.value = e.message || '登录失败，请重试'
    loading.value = false
  }
}

function completeLogin() {
  if (!loginResult) return
  authStore.saveAuthInfo(loginResult, rememberMe.value)
  if (rememberMe.value) {
    authStore.saveRememberUsername(username.value)
  }
  emit('success')
  emit('update:visible', false)
  loading.value = false
}

async function selectTenant(tenant: TenantInfo) {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await switchTenant(tenant)
    // Update store state
    authStore.saveAuthInfo(res, rememberMe.value)
    // Close dialog first, then reload
    emit('success')
    emit('update:visible', false)
    loading.value = false
    uni.reLaunch({ url: '/pages/index/index' })
  }
  catch (e: any) {
    errorMsg.value = e.message || '切换租户失败'
    loading.value = false
  }
}

function skipTenantSelect() {
  completeLogin()
}
</script>

<template>
  <view v-if="visible" style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 9999; display: flex; align-items: center; justify-content: center;" @tap="close">
    <view style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5);" />

    <!-- Login form -->
    <view v-if="!isTenantSelectMode" style="position: relative; width: 90%; max-width: 630rpx; background: #fff; border-radius: 32rpx; padding: 48rpx; z-index: 10;" @tap.stop>
      <view style="position: absolute; top: 24rpx; right: 24rpx; width: 60rpx; height: 60rpx; display: flex; align-items: center; justify-content: center;" @tap="close">
        <view class="i-carbon-close text-36rpx text-gray-400" />
      </view>

      <view style="display: flex; align-items: center; gap: 12rpx; margin-bottom: 40rpx;">
        <view class="i-carbon-login text-40rpx text-primary" />
        <text style="font-size: 36rpx; font-weight: 600; color: #0F172A;">登录</text>
      </view>

      <view style="display: flex; flex-direction: column; gap: 24rpx;">
        <view>
          <view class="input-field" style="display: flex; align-items: center;">
            <view class="i-carbon-user-avatar text-32rpx text-gray-400" style="margin-right: 12rpx;" />
            <input
              v-model="username"
              style="flex: 1; height: 80rpx; font-size: 28rpx;"
              placeholder="用户名"
            />
          </view>
        </view>
        <view>
          <view class="input-field" style="display: flex; align-items: center;">
            <view class="i-carbon-password text-32rpx text-gray-400" style="margin-right: 12rpx;" />
            <input
              v-model="password"
              style="flex: 1; height: 80rpx; font-size: 28rpx;"
              type="text"
              password
              placeholder="密码"
              @confirm="handleLogin"
            />
          </view>
        </view>

        <view v-if="errorMsg" style="display: flex; align-items: center; gap: 8rpx; color: #DC2626; font-size: 24rpx;">
          <view class="i-carbon-warning text-28rpx" />
          <text>{{ errorMsg }}</text>
        </view>

        <view style="display: flex; align-items: center; gap: 12rpx;" @tap="rememberMe = !rememberMe">
          <view :class="rememberMe ? 'i-carbon-checkbox-checked text-36rpx text-primary' : 'i-carbon-checkbox text-36rpx text-gray-400'" />
          <text style="font-size: 26rpx; color: #64748B;">记住账号</text>
        </view>

        <button
          class="btn-primary"
          style="width: 100%; height: 88rpx; display: flex; align-items: center; justify-content: center; color: #fff; margin-top: 16rpx;"
          :disabled="loading"
          @tap="handleLogin"
        >
          <view v-if="loading" class="i-carbon-circle-dash animate-spin text-32rpx" style="margin-right: 12rpx;" />
          <text>{{ loading ? '登录中...' : '登录' }}</text>
        </button>
      </view>
    </view>

    <!-- Tenant selector -->
    <view v-else style="position: relative; width: 90%; max-width: 630rpx; max-height: 80vh; background: #fff; border-radius: 32rpx; padding: 48rpx; z-index: 10; display: flex; flex-direction: column;" @tap.stop>
      <view style="display: flex; align-items: center; gap: 12rpx; margin-bottom: 12rpx;">
        <view class="i-carbon-office-building text-40rpx text-primary" />
        <text style="font-size: 36rpx; font-weight: 600; color: #0F172A;">选择租户</text>
      </view>
      <text style="font-size: 26rpx; color: #64748B; margin-bottom: 32rpx;">您拥有多个租户权限，请选择要进入的租户</text>

      <view style="display: flex; flex-direction: column; gap: 16rpx; overflow-y: auto; flex: 1;">
        <view
          v-for="tenant in tenantList"
          :key="tenant.tenant_no || tenant.tenant_id"
          style="display: flex; align-items: center; gap: 16rpx; padding: 24rpx; border-radius: 16rpx; border: 1px solid #E2E8F0; background: #F8FAFC;"
          @tap="selectTenant(tenant)"
        >
          <view style="width: 72rpx; height: 72rpx; border-radius: 16rpx; background: #2563EB; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            <view class="i-carbon-office-building text-36rpx text-white" />
          </view>
          <view style="flex: 1; min-width: 0;">
            <text style="font-size: 30rpx; font-weight: 500; color: #0F172A; display: block;">{{ tenant.tenant_name || '未命名租户' }}</text>
            <text style="font-size: 24rpx; color: #64748B; display: block; margin-top: 4rpx;">{{ tenant.application_name || tenant.application || '默认应用' }}</text>
          </view>
          <view class="i-carbon-chevron-right text-28rpx text-gray-400" />
        </view>
      </view>

      <view v-if="errorMsg" style="display: flex; align-items: center; gap: 8rpx; color: #DC2626; font-size: 24rpx; margin-top: 16rpx;">
        <view class="i-carbon-warning text-28rpx" />
        <text>{{ errorMsg }}</text>
      </view>

      <view
        style="margin-top: 24rpx; padding: 16rpx; text-align: center; border-radius: 12rpx; border: 1px solid #E2E8F0; font-size: 26rpx; color: #64748B;"
        @tap="skipTenantSelect"
      >
        暂不选择，直接进入
      </view>
    </view>
  </view>
</template>
