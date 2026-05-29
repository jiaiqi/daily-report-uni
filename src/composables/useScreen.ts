import { computed, onMounted, onUnmounted, ref } from 'vue'

/**
 * 响应式屏幕断点 composable
 *
 * 断点定义：
 * - mobile: < 768px（手机竖屏）
 * - tablet: 768px ~ 1023px（平板 / 小程序宽屏）
 * - desktop: >= 1024px（PC 端 / 小程序桌面模式）
 *
 * 适配平台：H5 + 小程序（微信/支付宝等）
 */
export function useScreen() {
  const windowWidth = ref(375)
  const windowHeight = ref(667)

  function updateSize() {
    // #ifdef H5
    windowWidth.value = window.innerWidth
    windowHeight.value = window.innerHeight
    // #endif

    // #ifndef H5
    const sysInfo = uni.getSystemInfoSync()
    windowWidth.value = sysInfo.windowWidth || 375
    windowHeight.value = sysInfo.windowHeight || 667
    // #endif
  }

  const isMobile = computed(() => windowWidth.value < 768)
  const isTablet = computed(() => windowWidth.value >= 768 && windowWidth.value < 1024)
  const isDesktop = computed(() => windowWidth.value >= 1024)
  const isWideScreen = computed(() => windowWidth.value >= 960)

  const breakpoint = computed(() => {
    if (windowWidth.value >= 1024) return 'desktop'
    if (windowWidth.value >= 768) return 'tablet'
    return 'mobile'
  })

  // H5 端监听 resize
  // #ifdef H5
  let resizeObserver: (() => void) | null = null

  onMounted(() => {
    updateSize()
    const onResize = () => {
      updateSize()
    }
    window.addEventListener('resize', onResize)
    resizeObserver = () => window.removeEventListener('resize', onResize)
  })

  onUnmounted(() => {
    resizeObserver?.()
  })
  // #endif

  // 小程序端：onShow 时更新
  // #ifndef H5
  onMounted(() => {
    updateSize()
  })
  // #endif

  return {
    windowWidth,
    windowHeight,
    isMobile,
    isTablet,
    isDesktop,
    isWideScreen,
    breakpoint,
  }
}
