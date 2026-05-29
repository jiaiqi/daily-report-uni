import type { CustomRequestOptions } from '@/http/types'
import { useAuthStore } from '@/store/auth'
import { stringifyQuery } from './tools/queryString'

// 百想OA API 基准地址
const baseUrl = import.meta.env.VITE_SERVER_BASEURL || 'https://api.100xsys.cn'

// 拦截器配置
const httpInterceptor = {
  // 拦截前触发
  invoke(options: CustomRequestOptions) {
    // 接口请求支持通过 query 参数配置 queryString
    if (options.query) {
      const queryStr = stringifyQuery(options.query)
      if (options.url.includes('?')) {
        options.url += `&${queryStr}`
      }
      else {
        options.url += `?${queryStr}`
      }
    }
    // 非 http 开头需拼接地址
    if (!options.url.startsWith('http')) {
      options.url = baseUrl + options.url
    }
    // 1. 请求超时
    options.timeout = 30000 // 30s
    // 2. 添加请求头
    options.header = {
      ...options.header,
      'content-type': 'application/json',
    }
    // 3. 添加 bx_auth_ticket 请求头标识
    const authStore = useAuthStore()
    const ticket = authStore.getTicket()
    if (ticket) {
      options.header['bx_auth_ticket'] = ticket
    }
    return options
  },
}

export const requestInterceptor = {
  install() {
    // 拦截 request 请求
    uni.addInterceptor('request', httpInterceptor)
    // 拦截 uploadFile 文件上传
    uni.addInterceptor('uploadFile', httpInterceptor)
  },
}
