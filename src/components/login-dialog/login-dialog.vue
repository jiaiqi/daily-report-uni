<script setup lang="ts">
import { ref, watch } from 'vue'
import { useAuthStore } from '@/store/auth'
import { login } from '@/api/daily'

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
const tenants = ref<Array<{ tenant_name: string; tenant_id: string }>>([])
const selectedTenant = ref('')
let loginResult: any = null

watch(() => props.visible, (v) => {
  if (v) {
    errorMsg.value = ''
    password.value = ''
    tenants.value = []
    selectedTenant.value = ''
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
    if (res.otherTenants && res.otherTenants.length > 0 && tenants.value.length === 0) {
      tenants.value = res.otherTenants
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

function handleKeydown(e: any) {
  if (e.key === 'Enter') handleLogin()
}
</script>

<template>
  <view
    v-if="visible"
    class="fixed inset-0 z-999 flex-center"
    @tap.self="close"
  >
    <!-- backdrop -->
    <view class="absolute inset-0 bg-black/40 backdrop-blur-sm" />
    <!-- card -->
    <view class="relative w-[630rpx] bg-white rounded-32rpx shadow-xl p-xl z-10">
      <!-- close button -->
      <view class="absolute top-lg right-lg w-60rpx h-60rpx flex-center active:opacity-60" @tap="close">
        <view class="i-carbon-close text-36rpx text-gray-400" />
      </view>
      <!-- header -->
      <view class="flex items-center gap-sm mb-xl">
        <view class="i-carbon-login text-40rpx text-primary" />
        <text class="text-36rpx font-600 text-gray-900">登录</text>
      </view>
      <!-- form -->
      <view class="flex flex-col gap-md">
        <!-- username -->
        <view>
          <view class="flex items-center input-field">
            <view class="i-carbon-user-avatar text-32rpx text-gray-400 mr-sm" />
            <input
              v-model="username"
              class="flex-1 h-80rpx text-28rpx"
              placeholder="用户名"
              @keydown="handleKeydown"
            />
          </view>
        </view>
        <!-- password -->
        <view>
          <view class="flex items-center input-field">
            <view class="i-carbon-password text-32rpx text-gray-400 mr-sm" />
            <input
              v-model="password"
              class="flex-1 h-80rpx text-28rpx"
              type="password"
              placeholder="密码"
              @keydown="handleKeydown"
            />
          </view>
        </view>
        <!-- tenant selector -->
        <view v-if="tenants.length > 0">
          <text class="text-caption mb-8rpx block">请选择租户</text>
          <view class="flex flex-wrap gap-sm">
            <view
              v-for="t in tenants"
              :key="t.tenant_id"
              class="px-md py-sm rounded-12rpx border text-26rpx"
              :class="selectedTenant === t.tenant_id ? 'border-primary bg-primary-light text-primary' : 'border-gray-200 text-gray-600'"
              @tap="selectedTenant = t.tenant_id"
            >
              {{ t.tenant_name }}
            </view>
          </view>
        </view>
        <!-- error -->
        <view v-if="errorMsg" class="flex items-center gap-8rpx text-danger text-24rpx">
          <view class="i-carbon-warning text-28rpx" />
          <text>{{ errorMsg }}</text>
        </view>
        <!-- remember -->
        <label class="flex items-center gap-sm">
          <checkbox :checked="rememberMe" @tap="rememberMe = !rememberMe" />
          <text class="text-26rpx text-gray-500">记住账号</text>
        </label>
        <!-- submit -->
        <button
          class="btn-primary w-full h-88rpx flex-center text-white mt-md"
          :disabled="loading"
          @tap="handleLogin"
        >
          <view v-if="loading" class="i-carbon-circle-dash animate-spin text-32rpx mr-sm" />
          <text>{{ loading ? '登录中...' : '登录' }}</text>
        </button>
      </view>
    </view>
  </view>
</template>
