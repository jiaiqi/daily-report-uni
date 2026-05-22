import type { TabBar } from '@uni-helper/vite-plugin-uni-pages'
import type { CustomTabBarItem, NativeTabBarItem } from './types'

export const TABBAR_STRATEGY_MAP = {
  NO_TABBAR: 0,
  NATIVE_TABBAR: 1,
  CUSTOM_TABBAR: 2,
}

export const selectedTabbarStrategy = TABBAR_STRATEGY_MAP.CUSTOM_TABBAR

export const nativeTabbarList: NativeTabBarItem[] = [
  {
    iconPath: 'static/tabbar/home.png',
    selectedIconPath: 'static/tabbar/homeHL.png',
    pagePath: 'pages/index/index',
    text: '今日',
  },
  {
    iconPath: 'static/tabbar/edit.png',
    selectedIconPath: 'static/tabbar/editHL.png',
    pagePath: 'pages/write/index',
    text: '写日报',
  },
  {
    iconPath: 'static/tabbar/list.png',
    selectedIconPath: 'static/tabbar/listHL.png',
    pagePath: 'pages/list/index',
    text: '列表',
  },
  {
    iconPath: 'static/tabbar/chart.png',
    selectedIconPath: 'static/tabbar/chartHL.png',
    pagePath: 'pages/statistics/index',
    text: '统计',
  },
]

export const customTabbarList: CustomTabBarItem[] = [
  {
    text: '今日',
    pagePath: 'pages/index/index',
    iconType: 'unocss',
    icon: 'i-carbon-home',
  },
  {
    text: '写日报',
    pagePath: 'pages/write/index',
    iconType: 'unocss',
    icon: 'i-carbon-edit',
  },
  {
    text: '列表',
    pagePath: 'pages/list/index',
    iconType: 'unocss',
    icon: 'i-carbon-list-boxes',
  },
  {
    text: '统计',
    pagePath: 'pages/statistics/index',
    iconType: 'unocss',
    icon: 'i-carbon-chart-line',
  },
]

export const tabbarCacheEnable
  = [TABBAR_STRATEGY_MAP.NATIVE_TABBAR, TABBAR_STRATEGY_MAP.CUSTOM_TABBAR].includes(selectedTabbarStrategy)

export const customTabbarEnable = [TABBAR_STRATEGY_MAP.CUSTOM_TABBAR].includes(selectedTabbarStrategy)

export const needHideNativeTabbar = selectedTabbarStrategy === TABBAR_STRATEGY_MAP.CUSTOM_TABBAR

const _tabbarList = customTabbarEnable ? customTabbarList.map(item => ({ text: item.text, pagePath: item.pagePath })) : nativeTabbarList
export const tabbarList = customTabbarEnable ? customTabbarList : nativeTabbarList

const _tabbar: TabBar = {
  custom: selectedTabbarStrategy === TABBAR_STRATEGY_MAP.CUSTOM_TABBAR,
  color: '#999999',
  selectedColor: '#2563EB',
  backgroundColor: '#FFFFFF',
  borderStyle: 'black',
  height: '50px',
  fontSize: '10px',
  iconWidth: '24px',
  spacing: '3px',
  list: _tabbarList as unknown as TabBar['list'],
}

export const tabBar = tabbarCacheEnable ? _tabbar : undefined
