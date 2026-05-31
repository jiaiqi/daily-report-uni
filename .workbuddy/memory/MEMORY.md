# 项目记忆 - 百想OA日报管理移动端

## 技术栈
- uni-app + Vue3 + TypeScript + UnoCSS (unibest 框架)
- 后端 API: https://api.100xsys.cn，认证 Header: bx_auth_ticket
- 图表: qiun-data-charts (DCloud 插件市场，非 npm)，有 CSS fallback
- 设计系统: Primary #2563EB, Success #0D9488, Warning #D97706, Danger #DC2626

## 架构约定
- MVVM + Composition API，composables/ 层抽离复用逻辑
- XSS 防护: sanitizeHtml() 白名单过滤
- 草稿自动保存: 10秒定时 + blur 双触发，uni.setStorageSync 持久化
- 工时步进器: WorkloadStepper (±0.5)，范围 0.5~24
- 富文本: sanitizeHtml() + <rich-text :nodes>
- 工时进度: 允许 >100%（超标蓝色），100% 达标绿色，<80% 不足橙色

## 已知问题
- qiun-data-charts 需从 DCloud 插件市场安装到 uni_modules（npm 不可用）
- login-dialog 和 login 页面有 LoginResponse 类型不兼容问题（原有）
- tabbar/types.ts 引用不存在的 @/api/types/login（原有）
- uni 全局变量在 vue-tsc 中报类型错误（需 @dcloudio/uni-types）

## 迭代打磨里程碑
- 第1-5轮: 核心功能+QA修复 (24次commit)
- 第6-9轮: 交互增强+视觉打磨+细节优化 (9次commit)
- 第10-14轮: 体验优化+交互逻辑+视觉细节+可访问性+健壮性 (5次commit)
- 累计68次commit，14轮迭代，构建零警告
- 关键踩坑: uno.config.ts safelist中残留不存在的图标名会导致构建警告

## 微交互动画库
- scale-in: 缩放入场(0.25s)
- slide-up: 上滑入场(0.3s)
- active:scale-98/95/90: 按压缩放
- fade-in: 淡入+上滑(0.3s, 带stagger delay)
- emptyFloat: 空状态浮动(3s)
- animate-pulse: 呼吸闪烁(1.5s)
- focus-within: 输入框聚焦父容器高亮
