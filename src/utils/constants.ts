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
