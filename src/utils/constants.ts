export const TASK_TYPES = ['开发', '问题单', '需求', '测试', '其他'] as const

export const TASK_STATES = ['待接收', '进行中', '完成'] as const

export const DATE_FILTERS = [
  { label: '今天', value: '今天' },
  { label: '本周', value: '本周' },
  { label: '本月', value: '本月' },
  { label: '上月', value: '上月' },
  { label: '全部', value: '' },
] as const

export const STAT_RANGES = [
  { label: '本周', value: '本周' },
  { label: '本月', value: '本月' },
  { label: '近3月', value: '过去3月' },
] as const

export type TaskType = (typeof TASK_TYPES)[number]
export type TaskState = (typeof TASK_STATES)[number]

export const WORKLOAD_MIN = 0.5
export const WORKLOAD_MAX = 24
export const WORKLOAD_STEP = 0.5
export const WORKLOAD_GOAL_DEFAULT = 8
export const WORKLOAD_GOAL_KEY = 'daily_workload_goal'
export const DRAFT_KEY_PREFIX = 'draft_report_'
export const PROJECT_HISTORY_KEY = 'project_history'
export const CHART_COLORS = ['#2563EB', '#0D9488', '#D97706', '#DC2626', '#8B5CF6', '#EC4899']
export const TASK_TYPE_COLORS: Record<string, string> = {
  '开发': '#2563EB',
  '问题单': '#DC2626',
  '需求': '#0D9488',
  '测试': '#D97706',
  '其他': '#8B5CF6',
}
export const TASK_STATE_COLORS: Record<string, string> = {
  '待接收': '#D97706',
  '进行中': '#2563EB',
  '完成': '#0D9488',
}
