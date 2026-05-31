<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { login, switchTenant } from '@/api/daily'
import type { TenantInfo } from '@/api/types'

const authStore = useAuthStore()
const username = ref(authStore.rememberUsername || '')
const password = ref('')
const showPassword = ref(false)
const rememberMe = ref(true)
const loading = ref(false)
const errorMsg = ref('')
const isTenantSelectMode = ref(false)
const tenantList = ref<TenantInfo[]>([])
let loginResult: any = null

const canGoBack = computed(() => {
  const pages = getCurrentPages()
  return pages.length > 1
})

async function handleLogin() {
  if (!username.value.trim()) {
    errorMsg.value = '请输入用户名'
    return
  }
  if (!password.value) {
    errorMsg.value = '请输入密码'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await login(username.value, password.value)
    loginResult = res

    // Save ticket immediately for subsequent API calls
    uni.setStorageSync('bx_auth_ticket_session', res.ticket)

    // Check if tenant selection is needed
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
  loading.value = false
  navigateToHome()
}

async function selectTenant(tenant: TenantInfo) {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await switchTenant(tenant)
    authStore.saveAuthInfo(res, rememberMe.value)
    loading.value = false
    navigateToHome()
  }
  catch (e: any) {
    errorMsg.value = e.message || '切换租户失败'
    loading.value = false
  }
}

function skipTenantSelect() {
  completeLogin()
}

function navigateToHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}

function goBack() {
  uni.navigateBack({ delta: 1 })
}
</script>

<template>
  <view class="min-h-screen flex flex-col" style="background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 50%, #1E40AF 100%);">
    <!-- header -->
    <view class="px-lg pt-xl pb-32rpx">
      <view v-if="canGoBack" class="w-60rpx h-60rpx rounded-full bg-white/20 flex-center mb-lg" @tap="goBack">
        <view class="i-carbon-arrow-left text-32rpx text-white" />
      </view>
      <view class="flex items-center gap-md mb-sm">
        <view class="w-80rpx h-80rpx rounded-20rpx bg-white/20 flex-center">
          <view class="i-carbon-document text-40rpx text-white" />
        </view>
      </view>
      <text class="text-44rpx font-700 text-white block">日报管理</text>
      <text class="text-28rpx text-white/70 mt-sm block">登录您的账号以继续</text>
    </view>

    <!-- login form card -->
    <view class="flex-1 bg-white rounded-t-40rpx px-xl pt-40rpx pb-4xl">
      <!-- login form -->
      <view v-if="!isTenantSelectMode">
        <!-- username -->
        <view class="mb-lg">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">用户名</text>
          <view class="input-field flex items-center focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20">
            <view class="i-carbon-user text-28rpx text-gray-400 mr-sm" />
            <input
              v-model="username"
              class="flex-1 h-88rpx text-28rpx"
              placeholder="请输入用户名"
            />
          </view>
        </view>

        <!-- password -->
        <view class="mb-lg">
          <text class="text-26rpx font-500 text-gray-700 mb-sm block">密码</text>
          <view class="input-field flex items-center focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20">
            <view class="i-carbon-password text-28rpx text-gray-400 mr-sm" />
            <input
              v-model="password"
              class="flex-1 h-88rpx text-28rpx"
              :type="showPassword ? 'text' : 'text'"
              :password="!showPassword"
              placeholder="请输入密码"
              @confirm="handleLogin"
            />
            <view
              class="w-56rpx h-56rpx flex-center rounded-full active:bg-gray-100 transition-colors"
              @tap="showPassword = !showPassword"
            >
              <view v-if="showPassword" class="i-carbon-view text-28rpx text-gray-500" />
              <view v-else class="i-carbon-view-off text-28rpx text-gray-400" />
            </view>
          </view>
        </view>

        <!-- error -->
        <view v-if="errorMsg" class="flex items-center gap-sm bg-red-50 border border-red-200 rounded-12rpx px-md py-sm mb-lg">
          <view class="i-carbon-warning text-24rpx text-danger" />
          <text class="text-24rpx text-red-600">{{ errorMsg }}</text>
        </view>

        <!-- remember me -->
        <view class="flex items-center gap-sm mb-40rpx" @tap="rememberMe = !rememberMe">
          <view :class="rememberMe ? 'i-carbon-checkbox-checked text-36rpx text-primary' : 'i-carbon-checkbox text-36rpx text-gray-400'" />
          <text class="text-26rpx text-gray-500">记住账号</text>
        </view>

        <!-- login button -->
        <button
          class="btn-primary w-full h-96rpx flex-center text-white text-30rpx font-600 rounded-20rpx"
          :disabled="loading"
          @tap="handleLogin"
        >
          <view v-if="loading" class="i-carbon-circle-dash animate-spin text-32rpx mr-sm" />
          <text>{{ loading ? '登录中...' : '登录' }}</text>
        </button>
      </view>

      <!-- tenant selection -->
      <view v-else>
        <view class="flex items-center gap-sm mb-sm">
          <view class="i-carbon-building text-36rpx text-primary" />
          <text class="text-32rpx font-600 text-gray-900">选择租户</text>
        </view>
        <text class="text-26rpx text-gray-500 mb-40rpx block">您拥有多个租户权限，请选择要进入的租户</text>

        <!-- tenant list -->
        <view class="flex flex-col gap-md">
          <view
            v-for="tenant in tenantList"
            :key="tenant.tenant_no || tenant.tenant_id"
            class="flex items-center gap-md p-lg rounded-20rpx border border-gray-200 bg-gray-50 active:bg-gray-100 transition-colors"
            @tap="selectTenant(tenant)"
          >
            <view class="w-80rpx h-80rpx rounded-16rpx bg-primary flex-center flex-shrink-0">
              <view class="i-carbon-building text-36rpx text-white" />
            </view>
            <view class="flex-1 min-w-0">
              <text class="text-30rpx font-500 text-gray-900 block">{{ tenant.tenant_name || '未命名租户' }}</text>
              <text class="text-24rpx text-gray-500 block mt-4rpx">{{ tenant.application_name || tenant.application || '默认应用' }}</text>
            </view>
            <view class="i-carbon-chevron-right text-28rpx text-gray-400" />
          </view>
        </view>

        <!-- error -->
        <view v-if="errorMsg" class="flex items-center gap-sm bg-red-50 border border-red-200 rounded-12rpx px-md py-sm mt-lg">
          <view class="i-carbon-warning text-24rpx text-danger" />
          <text class="text-24rpx text-red-600">{{ errorMsg }}</text>
        </view>

        <!-- skip -->
        <view
          class="mt-40rpx py-16rpx text-center rounded-16rpx border border-gray-200 text-26rpx text-gray-500 active:bg-gray-50 transition-colors"
          @tap="skipTenantSelect"
        >
          暂不选择，直接进入
        </view>
      </view>
    </view>
  </view>
</template>
