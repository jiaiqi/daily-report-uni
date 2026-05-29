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
    authStore.saveAuthInfo(res, rememberMe.value)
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
  <view
    v-if="visible"
    class="fixed inset-0 z-9999 flex-center"
    @tap="close"
  >
    <!-- backdrop -->
    <view class="absolute inset-0 bg-black/50" />

    <!-- Login form -->
    <view
      v-if="!isTenantSelectMode"
      class="relative w-90% max-w-630rpx bg-white rounded-32rpx p-48rpx z-10"
      @tap.stop
    >
      <!-- close button -->
      <view
        class="absolute top-24rpx right-24rpx w-60rpx h-60rpx flex-center"
        @tap="close"
      >
        <view class="i-carbon-close text-36rpx text-gray-400" />
      </view>

      <!-- header -->
      <view class="flex items-center gap-12rpx mb-40rpx">
        <view class="i-carbon-login text-40rpx text-primary" />
        <text class="text-36rpx font-600 text-gray-900">登录</text>
      </view>

      <!-- form fields -->
      <view class="flex flex-col gap-24rpx">
        <!-- username -->
        <view class="input-field flex items-center">
          <view class="i-carbon-user-avatar text-32rpx text-gray-400 mr-12rpx" />
          <input
            v-model="username"
            class="flex-1 h-80rpx text-28rpx"
            placeholder="用户名"
          />
        </view>

        <!-- password -->
        <view class="input-field flex items-center">
          <view class="i-carbon-password text-32rpx text-gray-400 mr-12rpx" />
          <input
            v-model="password"
            class="flex-1 h-80rpx text-28rpx"
            type="text"
            password
            placeholder="密码"
            @confirm="handleLogin"
          />
        </view>

        <!-- error -->
        <view v-if="errorMsg" class="flex items-center gap-8rpx text-danger text-24rpx">
          <view class="i-carbon-warning text-28rpx" />
          <text>{{ errorMsg }}</text>
        </view>

        <!-- remember me -->
        <view class="flex items-center gap-12rpx" @tap="rememberMe = !rememberMe">
          <view :class="rememberMe ? 'i-carbon-checkbox-checked text-36rpx text-primary' : 'i-carbon-checkbox text-36rpx text-gray-400'" />
          <text class="text-26rpx text-gray-500">记住账号</text>
        </view>

        <!-- submit -->
        <button
          class="btn-primary w-full h-88rpx flex-center text-white mt-16rpx"
          :disabled="loading"
          @tap="handleLogin"
        >
          <view v-if="loading" class="i-carbon-circle-dash animate-spin text-32rpx mr-12rpx" />
          <text>{{ loading ? '登录中...' : '登录' }}</text>
        </button>
      </view>
    </view>

    <!-- Tenant selector -->
    <view
      v-else
      class="relative w-90% max-w-630rpx max-h-80vh bg-white rounded-32rpx p-48rpx z-10 flex flex-col"
      @tap.stop
    >
      <!-- header -->
      <view class="flex items-center gap-12rpx mb-12rpx">
        <view class="i-carbon-office-building text-40rpx text-primary" />
        <text class="text-36rpx font-600 text-gray-900">选择租户</text>
      </view>
      <text class="text-26rpx text-gray-500 mb-32rpx">您拥有多个租户权限，请选择要进入的租户</text>

      <!-- tenant list -->
      <view class="flex flex-col gap-16rpx overflow-y-auto flex-1">
        <view
          v-for="tenant in tenantList"
          :key="tenant.tenant_no || tenant.tenant_id"
          class="flex items-center gap-16rpx p-24rpx rounded-16rpx border border-gray-200 bg-gray-50 active:bg-gray-100 transition-colors"
          @tap="selectTenant(tenant)"
        >
          <view class="w-72rpx h-72rpx rounded-16rpx bg-primary flex-center flex-shrink-0">
            <view class="i-carbon-office-building text-36rpx text-white" />
          </view>
          <view class="flex-1 min-w-0">
            <text class="text-30rpx font-500 text-gray-900 block">{{ tenant.tenant_name || '未命名租户' }}</text>
            <text class="text-24rpx text-gray-500 block mt-4rpx">{{ tenant.application_name || tenant.application || '默认应用' }}</text>
          </view>
          <view class="i-carbon-chevron-right text-28rpx text-gray-400" />
        </view>
      </view>

      <!-- error -->
      <view v-if="errorMsg" class="flex items-center gap-8rpx text-danger text-24rpx mt-16rpx">
        <view class="i-carbon-warning text-28rpx" />
        <text>{{ errorMsg }}</text>
      </view>

      <!-- skip -->
      <view
        class="mt-24rpx py-16rpx text-center rounded-12rpx border border-gray-200 text-26rpx text-gray-500 active:bg-gray-50 transition-colors"
        @tap="skipTenantSelect"
      >
        暂不选择，直接进入
      </view>
    </view>
  </view>
</template>
