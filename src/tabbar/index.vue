<script setup lang="ts">
import { computed } from 'vue'
import { useScreen } from '@/composables/useScreen'
import { customTabbarEnable, needHideNativeTabbar, tabbarCacheEnable } from './config'
import { tabbarList, tabbarStore } from './store'
import TabbarItem from './TabbarItem.vue'

// #ifdef MP-WEIXIN
defineOptions({
  virtualHost: true,
})
// #endif

const { isWideScreen } = useScreen()

const activeColor = 'var(--wot-color-theme, #2563EB)'
const inactiveColor = '#94A3B8'
const sidebarActiveColor = '#2563EB'
const sidebarInactiveColor = '#64748B'

function getColorByIndex(index: number) {
  return tabbarStore.curIdx === index ? activeColor : inactiveColor
}

function getSidebarColor(index: number) {
  return tabbarStore.curIdx === index ? sidebarActiveColor : sidebarInactiveColor
}

function getSidebarBg(index: number) {
  return tabbarStore.curIdx === index ? 'rgba(37, 99, 235, 0.08)' : 'transparent'
}

function handleClick(index: number) {
  if (index === tabbarStore.curIdx && tabbarStore.isCurrentRouteTabbarItem(index)) {
    return
  }
  const list = tabbarList.value
  if (!list[index]) return

  const url = list[index].pagePath
  tabbarStore.setCurIdx(index)
  if (tabbarCacheEnable) {
    uni.switchTab({
      url,
      complete() {
        tabbarStore.syncCurIdxByCurrentPageAsync()
      },
    })
  }
  else {
    uni.navigateTo({
      url,
      complete() {
        tabbarStore.syncCurIdxByCurrentPageAsync()
      },
    })
  }
}

// #ifndef MP-WEIXIN || MP-ALIPAY
onLoad(() => {
  needHideNativeTabbar
  && uni.hideTabBar({ fail() {} })
})
// #endif

// #ifdef MP-ALIPAY
onMounted(() => {
  customTabbarEnable
  && uni.hideTabBar({ fail() {} })
})
// #endif
</script>

<template>
  <!-- 宽屏侧边栏模式 -->
  <view
    v-if="customTabbarEnable && isWideScreen"
    class="sidebar"
  >
    <!-- logo -->
    <view class="sidebar-logo">
      <view class="w-48rpx h-48rpx rounded-12rpx bg-primary flex-center">
        <view class="i-carbon-document text-24rpx text-white" />
      </view>
      <text class="text-24rpx font-600 text-gray-900 mt-sm">日报</text>
    </view>

    <!-- nav items -->
    <view class="sidebar-nav">
      <view
        v-for="(item, index) in tabbarList"
        :key="index"
        class="sidebar-item"
        :style="{
          color: getSidebarColor(index),
          backgroundColor: getSidebarBg(index),
        }"
        @click="handleClick(index)"
      >
        <view :class="[item.icon, 'text-36rpx']" />
        <text class="text-24rpx font-500">{{ item.text }}</text>
      </view>
    </view>

    <!-- user info -->
    <view class="sidebar-footer">
      <view class="w-40rpx h-40rpx rounded-full bg-gray-100 flex-center">
        <view class="i-carbon-user text-20rpx text-gray-500" />
      </view>
    </view>
  </view>

  <!-- 窄屏底部 tabbar 模式 -->
  <view v-else-if="customTabbarEnable" class="h-50px pb-safe">
    <view class="border-and-fixed bg-white" @touchmove.stop.prevent>
      <view class="h-50px flex items-center">
        <view
          v-for="(item, index) in tabbarList"
          :key="index"
          class="flex flex-1 flex-col items-center justify-center"
          :style="{ color: getColorByIndex(index) }"
          @click="handleClick(index)"
        >
          <TabbarItem :item="item" :index="index" class="relative px-3 text-center" />
        </view>
      </view>
      <view class="pb-safe" />
    </view>
  </view>
</template>

<style scoped lang="scss">
.border-and-fixed {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  border-top: 1px solid #eee;
  box-sizing: border-box;
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 200px;
  background: #fff;
  border-right: 1px solid #E2E8F0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  padding: 24px 12px;
  box-sizing: border-box;
}

.sidebar-logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 24px;
  margin-bottom: 16px;
  border-bottom: 1px solid #F1F5F9;
}

.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:active {
    opacity: 0.7;
  }
}

.sidebar-footer {
  padding-top: 16px;
  border-top: 1px solid #F1F5F9;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
