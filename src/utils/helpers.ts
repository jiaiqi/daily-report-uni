const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  const month = parseInt(parts[1], 10)
  const day = parseInt(parts[2], 10)
  const date = new Date(parseInt(parts[0], 10), month - 1, day)
  const weekday = WEEKDAYS[date.getDay()]
  return `${month}月${day}日 ${weekday}`
}

export function getTodayStr(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getWeekDayStr(dateStr: string): string {
  const parts = dateStr.split('-')
  if (parts.length !== 3) return ''
  const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))
  return WEEKDAYS[date.getDay()]
}

export function formatNumber(n: number, decimals = 1): string {
  if (Number.isInteger(n)) return String(n)
  return n.toFixed(decimals)
}
