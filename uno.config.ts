import type { Preset } from 'unocss'
import { FileSystemIconLoader } from '@iconify/utils/lib/loader/node-loaders'
import { presetUni } from '@uni-helper/unocss-preset-uni'
import { presetLegacyCompat } from '@unocss/preset-legacy-compat'
import {
  defineConfig,
  presetIcons,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss'

export default defineConfig({
  presets: [
    presetUni({
      attributify: false,
    }),
    presetIcons({
      scale: 1.2,
      warn: true,
      extraProperties: {
        'display': 'inline-block',
        'vertical-align': 'middle',
      },
      collections: {
        'my-icons': FileSystemIconLoader(
          './src/static/my-icons',
          (svg) => {
            let svgStr = svg
            svgStr = svgStr.includes('fill="')
              ? svgStr
              : svgStr.replace(/^<svg /, '<svg fill="currentColor" ')
            svgStr = svgStr
              .replace(/(<svg.*?width=)"(.*?)"/, '$1"1em"')
              .replace(/(<svg.*?height=)"(.*?)"/, '$1"1em"')
            return svgStr
          },
        ),
      },
    }),
    presetLegacyCompat({
      commaStyleColorFunction: true,
      legacyColorSpace: true,
    }) as Preset,
  ],
  transformers: [
    transformerDirectives(),
    transformerVariantGroup(),
  ],
  shortcuts: [
    {
      'flex-center': 'flex justify-center items-center',
      'card': 'bg-white rounded-16rpx shadow-sm border border-gray-100',
      'btn-primary': 'bg-primary text-white rounded-12rpx px-32rpx py-16rpx font-500 text-28rpx active:opacity-70 transition-opacity',
      'btn-ghost': 'bg-transparent text-primary border border-primary rounded-12rpx px-32rpx py-16rpx font-500 text-28rpx active:opacity-70 transition-opacity',
      'text-title': 'text-36rpx font-600 text-gray-900',
      'text-body': 'text-28rpx font-400 text-gray-700',
      'text-caption': 'text-24rpx font-400 text-gray-500',
      'input-field': 'w-full bg-gray-50 border border-gray-200 rounded-12rpx px-24rpx py-16rpx text-28rpx text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary',
      'stat-value': 'text-40rpx font-700',
      'badge-done': 'bg-success/10 text-success text-22rpx px-sm py-4rpx rounded-8rpx font-500',
      'badge-doing': 'bg-primary/10 text-primary text-22rpx px-sm py-4rpx rounded-8rpx font-500',
      'badge-pending': 'bg-warning/10 text-warning text-22rpx px-sm py-4rpx rounded-8rpx font-500',
      'pill': 'px-32rpx py-8rpx rounded-full text-26rpx font-500 transition-all duration-200',
      'pill-active': 'bg-primary text-white',
      'pill-inactive': 'bg-gray-100 text-gray-600',
      'section-title': 'text-32rpx font-600 text-gray-900 mb-24rpx',
    },
  ],
  safelist: [
    'i-carbon-home',
    'i-carbon-edit',
    'i-carbon-list-boxes',
    'i-carbon-chart-line',
    'i-carbon-add',
    'i-carbon-login',
    'i-carbon-user-avatar',
    'i-carbon-password',
    'i-carbon-calendar',
    'i-carbon-time',
    'i-carbon-hourglass',
    'i-carbon-checkmark',
    'i-carbon-close',
    'i-carbon-search',
    'i-carbon-information',
    'i-carbon-warning',
    'i-carbon-arrow-left',
    'i-carbon-chevron-down',
    'i-carbon-chevron-right',
    'i-carbon-filter',
    'i-carbon-renew',
    'i-carbon-star',
    'i-carbon-star-filled',
    'i-carbon-document-blank',
    'i-carbon-trash-can',
    'i-carbon-logout',
    'i-carbon-settings-adjust',
    'i-carbon-circle-dash',
    'i-carbon-error-outline',
    'i-carbon-folder',
    'i-carbon-document',
    'i-carbon-tag',
    'i-carbon-text-font',
    'i-carbon-text-align-left',
    'i-carbon-arrow-right',
    'i-carbon-menu',
    'i-carbon-code',
    'i-carbon-user',
    'i-carbon-building',
    'i-carbon-save',
    'i-carbon-checkbox',
    'i-carbon-checkbox-checked',
  ],
  rules: [
    [
      'p-safe',
      {
        padding:
          'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',
      },
    ],
    ['pt-safe', { 'padding-top': 'env(safe-area-inset-top)' }],
    ['pb-safe', { 'padding-bottom': 'env(safe-area-inset-bottom)' }],
  ],
  theme: {
    colors: {
      primary: '#2563EB',
      'primary-light': '#DBEAFE',
      'primary-dark': '#1D4ED8',
      success: '#0D9488',
      warning: '#D97706',
      danger: '#DC2626',
      'gray-50': '#F8FAFC',
      'gray-100': '#F1F5F9',
      'gray-200': '#E2E8F0',
      'gray-300': '#CBD5E1',
      'gray-400': '#94A3B8',
      'gray-500': '#64748B',
      'gray-600': '#475569',
      'gray-700': '#334155',
      'gray-800': '#1E293B',
      'gray-900': '#0F172A',
    },
    fontSize: {
      '2xs': ['20rpx', '28rpx'],
      '3xs': ['18rpx', '26rpx'],
    },
  },
})
