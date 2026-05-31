# 百想OA日报管理移动端 — 系统设计文档

> 架构师：高见远 | 技术栈：unibest（uni-app + Vue3 + TypeScript + UnoCSS）

---

## 一、实现方案概述

### 1.1 核心技术挑战

| 挑战 | 说明 | 方案 |
|------|------|------|
| 首页数据口径错位 | `dateCondition: '本周'` 导致"今日概览"展示周数据 | 改用 `getTodayStr()` 构造精确日期条件，统计值从今日列表聚合 |
| 富文本 XSS 风险 | `task_desc` / `finish_desc` 含原始 HTML | 使用 `<rich-text>` 渲染 + `sanitizeHtml()` 过滤危险标签 |
| 图表跨端兼容 | ECharts 在小程序端体积大、兼容差 | 使用 `@qiun/uni-charts`（uCharts），轻量且全端兼容 |
| 草稿自动保存 | 表单中断丢失风险 | 10秒定时 + blur 事件双触发，`uni.setStorageSync` 持久化 |
| 工时步进精度 | 0.5 步长在 `<input type="digit">` 中难以控制 | 自定义 `WorkloadStepper` 组件，±0.5 按钮控制 |

### 1.2 框架与库选型

| 依赖 | 版本 | 用途 | 选型理由 |
|------|------|------|----------|
| `@qiun/uni-charts` | ^2.5 | 统计图表 | PRD 明确要求替代 lime-echart；uCharts 体积 ~80KB，原生支持 H5/微信小程序/App |
| `dayjs` | 已有 | 日期计算 | 项目已引入，用于生成日期范围字符串 |
| `z-paging` | 已有 | 列表分页 | 项目已引入，继续复用 |
| `pinia` | 已有 | 状态管理 | 继续复用，新增 draft store |

### 1.3 架构模式

沿用现有 **MVVM + Composition API** 模式：
- **Model**: `api/types.ts` 类型定义 + `api/daily.ts` 接口调用
- **ViewModel**: 各页面 `<script setup>` + `composables/` 组合式函数
- **View**: `<template>` + UnoCSS 原子样式

新增 `composables/` 层抽离复用逻辑（草稿、工时目标、骨架屏状态），避免页面组件膨胀。

---

## 二、新增/修改文件列表

### 新增文件

| 文件路径 | 职责 |
|----------|------|
| `src/utils/sanitize.ts` | HTML XSS 过滤工具函数 `sanitizeHtml()` |
| `src/utils/draft.ts` | 草稿自动保存/恢复/清除逻辑 |
| `src/utils/workload.ts` | 工时校验、格式化、目标管理工具函数 |
| `src/composables/useDraft.ts` | 草稿状态的组合式函数（定时保存 + 恢复提示） |
| `src/composables/useWorkloadGoal.ts` | 每日工时目标进度条 + 超时提醒的组合式函数 |
| `src/components/skeleton-card/skeleton-card.vue` | 全局骨架屏卡片组件 |
| `src/components/workload-stepper/workload-stepper.vue` | 工时步进器组件（±0.5） |
| `src/components/workload-progress/workload-progress.vue` | 工时进度条组件（用于首页） |
| `src/components/chart-wrapper/chart-wrapper.vue` | uCharts 图表统一封装组件 |
| `src/components/batch-action-bar/batch-action-bar.vue` | 批量操作浮动栏组件 |

### 修改文件

| 文件路径 | 修改内容 |
|----------|----------|
| `src/api/daily.ts` | 新增 `queryDailyListByDate()` 精确日期查询方法 |
| `src/api/types.ts` | 新增 `DraftFormData` 类型、`WorkloadGoalConfig` 类型 |
| `src/utils/constants.ts` | 新增工时常量、图表颜色常量、草稿 key 前缀 |
| `src/utils/helpers.ts` | 新增 `getDateRangeStr()` 日期范围生成函数 |
| `src/pages/index/index.vue` | P0-1 数据口径修正 + P1-3 工时进度条 + 提醒逻辑 |
| `src/pages/write/index.vue` | P0-3 工时校验 + P1-1 草稿保存 + P2-3 体验优化 |
| `src/pages/detail/index.vue` | P0-2 富文本渲染 + 状态切换 ActionSheet |
| `src/pages/list/index.vue` | P1-4 状态切换强化 + P2-2 批量操作 |
| `src/pages/statistics/index.vue` | P1-2 uCharts 图表升级 + 骨架屏 |
| `src/components/task-card/task-card.vue` | P1-4 状态切换改为 emit ActionSheet 事件 + 批量选择样式 |
| `package.json` | 新增 `@qiun/uni-charts` 依赖 |

---

## 三、共享知识（跨文件约定）

### 3.1 API 调用约定

```typescript
// 精确日期查询 — 用于今日概览等场景
// dateCondition 传入具体日期字符串如 "2026-05-22"
// 后端支持 "今天"/"本周" 等自然语言，但精确过滤用实际日期值更可靠
queryDailyList({ dateCondition: '2026-05-22', executorName: '张三' })
```

- 所有 API 响应通过 `checkAuth()` 检查登录过期
- 错误处理统一使用 `handleError()` 或 `withErrorHandling()`

### 3.2 Storage Key 约定

| Key | 类型 | 说明 |
|-----|------|------|
| `draft_report_{userId}` | JSON string | 草稿数据，userId 取 `authStore.getCurrentUserNo()` |
| `daily_workload_goal` | number | 每日工时目标（默认 8） |
| `project_history` | JSON string | 历史项目名列表（已有） |

### 3.3 新增工具函数签名

```typescript
// src/utils/sanitize.ts
export function sanitizeHtml(html: string): string
// 过滤 <script>, <iframe>, on* 事件属性等危险内容，保留安全 HTML 标签

// src/utils/draft.ts
export function saveDraft(userId: string, data: DraftFormData): void
export function loadDraft(userId: string): DraftFormData | null
export function clearDraft(userId: string): void

// src/utils/workload.ts
export function validateWorkload(value: number): { valid: boolean; message: string }
// 范围 0.5~24，步长 0.5
export function getWorkloadGoal(): number
export function setWorkloadGoal(hours: number): void
export function getWorkloadProgress(current: number, goal: number): {
  percent: number        // 0~100+
  status: 'warning' | 'success' | 'primary'  // <80% / 80-100% / >100%
  color: string          // #D97706 / #0D9488 / #2563EB
}

// src/utils/helpers.ts 新增
export function getDateRangeStr(days: number): string
// 返回后端 dateCondition 格式的日期字符串，如 "2026-05-22,2026-05-23,..."
```

### 3.4 组件接口约定

```typescript
// WorkloadStepper — 工时步进器
interface WorkloadStepperProps {
  modelValue: number    // v-model 双向绑定
  min?: number          // 默认 0.5
  max?: number          // 默认 24
  step?: number         // 默认 0.5
  disabled?: boolean
}
// emit: ('update:modelValue', value: number)

// WorkloadProgress — 工时进度条
interface WorkloadProgressProps {
  current: number       // 当前工时
  goal?: number         // 目标工时，默认取 storage
  showLabel?: boolean   // 是否显示文字标签
}

// SkeletonCard — 骨架屏卡片
interface SkeletonCardProps {
  type?: 'card' | 'chart' | 'list'  // 不同骨架样式
  count?: number       // 重复数量，默认 3
}

// ChartWrapper — 图表封装
interface ChartWrapperProps {
  type: 'ring' | 'line' | 'column'  // uCharts 图表类型
  chartData: object    // uCharts 数据格式
  height?: number      // 图表高度 rpx
  loading?: boolean    // 加载状态，显示骨架屏
}

// BatchActionBar — 批量操作栏
interface BatchActionBarProps {
  selectedCount: number
  visible: boolean
}
// emit: ('delete'), ('cancel')
```

### 3.5 设计系统色值

| 用途 | 色值 | UnoCSS Token |
|------|------|-------------|
| 主色 | #2563EB | `bg-primary` / `text-primary` |
| 成功 | #0D9488 | `bg-success` / `text-success` |
| 警告 | #D97706 | `bg-warning` / `text-warning` |
| 危险 | #DC2626 | `bg-danger` / `text-danger` |
| 图表色板 | ['#2563EB', '#0D9488', '#D97706', '#DC2626', '#8B5CF6', '#EC4899'] | 常量 `CHART_COLORS` |

### 3.6 XSS 过滤策略

`sanitizeHtml()` 采用白名单方式：
- **允许的标签**: `p, br, b, i, u, strong, em, span, div, h1-h6, ul, ol, li, a, img, table, tr, td, th`
- **允许的属性**: `href`(仅 http/https), `src`(仅 http/https), `style`(仅 color/background/font 相关)
- **强制过滤**: `<script>`, `<iframe>`, `<object>`, `<embed>`, `on*` 事件属性, `javascript:` 协议

---

## 四、程序调用流程

### 4.1 首页今日数据加载（P0-1 修正后）

```mermaid
sequenceDiagram
    participant User as 用户
    participant Index as pages/index
    participant API as api/daily
    participant Backend as 后端API

    User->>Index: 进入首页 onShow
    Index->>Index: getTodayStr() 获取今日日期
    Index->>API: queryDailyList({ dateCondition: todayStr })
    API->>Backend: POST /oa/select/... condition: execute_date = todayStr
    Backend-->>API: 返回今日任务列表
    API-->>Index: { list, total }
    Index->>Index: 从列表聚合 totalWorkload / doneCount / doingCount
    Index->>Index: 计算工时进度 getWorkloadProgress(totalWorkload, goal)
    Index->>Index: 若 >=18:00 且工时不足 → toast 提醒
```

### 4.2 写日报草稿自动保存（P1-1）

```mermaid
sequenceDiagram
    participant User as 用户
    participant Write as pages/write
    participant Draft as composables/useDraft
    participant Storage as uni.setStorageSync

    User->>Write: 进入新建页
    Write->>Draft: checkDraft(userId)
    Draft->>Storage: loadDraft(userId)
    alt 存在草稿
        Storage-->>Draft: DraftFormData
        Draft-->>Write: 返回草稿数据
        Write->>User: 弹窗提示"是否恢复草稿？"
        User->>Write: 确认恢复
        Write->>Write: form.value = draftData
    end

    User->>Write: 编辑表单内容
    Note over Write,Draft: 每10秒 / blur 事件触发
    Write->>Draft: saveDraft(userId, form.value)
    Draft->>Storage: setStorageSync(draft_report_{userId})

    User->>Write: 提交成功
    Write->>Draft: clearDraft(userId)
    Draft->>Storage: removeStorageSync(draft_report_{userId})
```

### 4.3 详情页富文本渲染（P0-2）

```mermaid
sequenceDiagram
    participant User as 用户
    participant Detail as pages/detail
    participant API as api/daily
    participant Sanitize as utils/sanitize

    User->>Detail: 进入详情页 ?id=xxx
    Detail->>API: queryDailyById(id)
    API-->>Detail: TaskRecord
    Detail->>Sanitize: sanitizeHtml(task.task_desc)
    Sanitize-->>Detail: 安全 HTML 字符串
    Detail->>Sanitize: sanitizeHtml(task.finish_desc)
    Sanitize-->>Detail: 安全 HTML 字符串
    Detail->>User: <rich-text :nodes="safeHtml" /> 渲染
```

### 4.4 统计页图表渲染（P1-2）

```mermaid
sequenceDiagram
    participant User as 用户
    participant Stats as pages/statistics
    participant API as api/daily
    participant Chart as chart-wrapper

    User->>Stats: 切换时间范围
    Stats->>API: queryStatsData(range, userName)
    API-->>Stats: TaskRecord[]
    Stats->>Stats: 聚合计算 typeDist / statusDist / workloadTrend / projectTop
    Stats->>Chart: :chart-data="ringChartData" type="ring"
    Chart->>Chart: uCharts 渲染环形图
    Stats->>Chart: :chart-data="lineChartData" type="line"
    Chart->>Chart: uCharts 渲染工时趋势折线图
```

---

## 五、数据结构定义

```mermaid
classDiagram
    class TaskRecord {
        +number id
        +string task_name
        +string task_desc
        +string execute_date
        +string task_type
        +string task_state
        +string project_name
        +string project_no
        +number plan_workload
        +number actual_workload
        +string finish_desc
        +string task_result
        +string executor
        +string rf_executor_real_name
        +string confirm_user_name
        +string data_status
    }

    class DraftFormData {
        +string task_name
        +string execute_date
        +string task_type
        +string task_state
        +string project_name
        +number plan_workload
        +number actual_workload
        +string task_desc
        +string finish_desc
        +number savedAt
    }

    class WorkloadGoalConfig {
        +number goalHours
        +string userId
    }

    class ChartDataRing {
        +SeriesItem[] series
    }

    class ChartDataLine {
        +CategoryItem[] categories
        +SeriesItem[] series
    }

    class SeriesItem {
        +string name
        +number data
        +string color
    }

    class CategoryItem {
        +string date
        +number value
    }

    DraftFormData --> TaskRecord : 表单映射
    WorkloadGoalConfig --> DraftFormData : 同用户关联
```

---

## 六、所需依赖包

```
- @qiun/uni-charts@^2.5: uCharts 图表库，轻量全端兼容（替代 lime-echart）
```

> `dayjs`, `pinia`, `z-paging`, `@iconify-json/carbon` 等已有依赖继续沿用，无需新增。

---

## 七、有序任务列表

### T01: 项目基础设施与工具层

**说明**: 安装新依赖，新增所有工具函数和类型定义，为后续任务提供基础设施。

**源文件**:
- `package.json` — 新增 `@qiun/uni-charts` 依赖
- `src/api/types.ts` — 新增 `DraftFormData`, `WorkloadGoalConfig` 类型
- `src/api/daily.ts` — 新增 `queryDailyListByDate()` 方法（精确日期查询）
- `src/utils/constants.ts` — 新增工时常量 `WORKLOAD_MIN/MAX/STEP`、草稿 key 前缀、图表色板 `CHART_COLORS`
- `src/utils/helpers.ts` — 新增 `getDateRangeStr()` 日期范围生成
- `src/utils/sanitize.ts` — 新增 `sanitizeHtml()` XSS 过滤（新建）
- `src/utils/draft.ts` — 新增 `saveDraft()`, `loadDraft()`, `clearDraft()` 草稿管理（新建）
- `src/utils/workload.ts` — 新增 `validateWorkload()`, `getWorkloadGoal()`, `setWorkloadGoal()`, `getWorkloadProgress()`（新建）

**依赖**: 无
**优先级**: P0

---

### T02: 基础组件层

**说明**: 新增所有新增 UI 组件，供页面任务直接引用。

**源文件**:
- `src/components/workload-stepper/workload-stepper.vue` — 工时步进器（±0.5 按钮 + 显示值）
- `src/components/workload-progress/workload-progress.vue` — 工时进度条（颜色分段 + 百分比）
- `src/components/skeleton-card/skeleton-card.vue` — 骨架屏卡片（card/chart/list 三种形态）
- `src/components/chart-wrapper/chart-wrapper.vue` — uCharts 封装（ring/line/column + loading 骨架屏）
- `src/components/batch-action-bar/batch-action-bar.vue` — 批量操作浮动栏

**依赖**: T01（需要常量和工具函数）
**优先级**: P0

---

### T03: 首页 + 详情页核心修正（P0 全部 + P1-3 + P1-4 部分）

**说明**: 修复首页数据口径（P0-1）、详情页富文本渲染（P0-2）、新增工时进度条和提醒（P1-3）、状态切换 ActionSheet（P1-4 详情页侧）。

**源文件**:
- `src/pages/index/index.vue` — dateCondition 改为今日精确日期；统计值从列表聚合；新增 WorkloadProgress 组件；≥18:00 提醒逻辑
- `src/pages/detail/index.vue` — `task_desc`/`finish_desc` 用 `<rich-text :nodes="sanitizeHtml(...)">` 渲染；状态 Tag 点击显示 ActionSheet
- `src/composables/useWorkloadGoal.ts` — 工时目标进度 + 提醒逻辑的组合式函数（新建）
- `src/components/task-card/task-card.vue` — 状态切换改为 emit `statusChangeRequest` 事件（父页面弹 ActionSheet），新增批量选择 checkbox 样式

**依赖**: T01, T02
**优先级**: P0

---

### T04: 写日报页增强（P0-3 + P1-1 + P2-3）

**说明**: 工时输入校验与步进器（P0-3）、草稿自动保存与恢复（P1-1）、默认日期/项目联想/高亮（P2-3）。

**源文件**:
- `src/pages/write/index.vue` — 替换工时 input 为 WorkloadStepper；增加 validateWorkload 前端校验 + 提交二次校验；草稿恢复弹窗；execute_date 默认今日；project_name 联想下拉；提交成功后 navigateBack 传参高亮
- `src/composables/useDraft.ts` — 草稿自动保存组合式函数（10s 定时 + blur 触发 + 恢复提示 + 清除）（新建）

**依赖**: T01, T02
**优先级**: P0

---

### T05: 列表页 + 统计页增强（P1-2 + P1-4 + P2-1 + P2-2）

**说明**: 统计图表 uCharts 升级（P1-2）、列表页状态切换强化和批量操作（P1-4 + P2-2）、全局骨架屏（P2-1）。

**源文件**:
- `src/pages/statistics/index.vue` — 任务类型/状态改为 ChartWrapper ring 图；新增工时趋势折线图（7/14/30天切换）；项目 Top10 改为 ChartWrapper column 图；loading 改用 SkeletonCard
- `src/pages/list/index.vue` — 状态切换加 loading 防重复 + toast；长按进入多选模式；批量删除逻辑；底部 BatchActionBar；loading 改用 SkeletonCard
- `src/components/task-card/task-card.vue` — 补充多选 checkbox 样式（T03 已改接口，此处补样式细节）

**依赖**: T01, T02, T03（task-card 接口已在 T03 定义）
**优先级**: P1

---

## 八、任务依赖图

```mermaid
graph TD
    T01["T01: 项目基础设施与工具层"]
    T02["T02: 基础组件层"]
    T03["T03: 首页+详情页核心修正<br/>(P0全部 + P1-3 + P1-4)"]
    T04["T04: 写日报页增强<br/>(P0-3 + P1-1 + P2-3)"]
    T05["T05: 列表页+统计页增强<br/>(P1-2 + P1-4 + P2-1 + P2-2)"]

    T01 --> T02
    T01 --> T03
    T02 --> T03
    T01 --> T04
    T02 --> T04
    T03 --> T05
```

**关键路径**: T01 → T02 → T03 → T05  
**可并行**: T03 与 T04 互不依赖，可并行开发

---

## 九、不明确事项与假设

| # | 事项 | 假设 |
|---|------|------|
| 1 | 后端 `dateCondition` 是否支持精确日期值（如 `"2026-05-22"`） | 假设支持；若不支持则需改为 `condition: [{ colName: 'execute_date', ruleType: 'eq', value: dateStr }]` 直接在 condition 中传精确日期 |
| 2 | `uni-number-box` 在 unibest 中是否可用 | 不可靠，设计为自定义 `WorkloadStepper` 组件，避免依赖 uni-ui |
| 3 | uCharts 在 App 端渲染是否需要 canvas 2d | 假设 `@qiun/uni-charts` 已处理跨端 canvas 适配 |
| 4 | 批量删除后端是否支持批量接口 | 假设不支持，前端串行调用 `deleteDaily(id)` |
| 5 | `<rich-text>` 对复杂 HTML（table 等）的渲染效果 | 假设 uni-app `<rich-text>` 可渲染基础 HTML 结构；若渲染不佳可降级为纯文本 |
| 6 | 草稿数据与用户 ID 的关联方式 | 使用 `authStore.getCurrentUserNo()` 作为 key 后缀 |
