const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const plain = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

/** Money is stored as integer đồng. */
export function formatMoney(amount: number): string {
  return vnd.format(amount)
}

/** 1.250.000 (no currency sign) */
export function formatNumber(amount: number): string {
  return plain.format(amount)
}

/** Short form for charts: 1,2tr · 350k */
export function formatShort(amount: number): string {
  const a = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (a >= 1_000_000_000) return sign + trim(a / 1_000_000_000) + 'tỷ'
  if (a >= 1_000_000) return sign + trim(a / 1_000_000) + 'tr'
  if (a >= 1_000) return sign + trim(a / 1_000) + 'k'
  return sign + a
}
function trim(n: number) {
  return (Math.round(n * 10) / 10).toString().replace('.', ',')
}

export function formatMonth(d: Date): string {
  return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`
}

/** Local date → YYYY-MM-DD */
export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(): string {
  return toISODate(new Date())
}

/** First and last YYYY-MM-DD of the month containing d. */
export function monthRange(d: Date): [string, string] {
  const start = new Date(d.getFullYear(), d.getMonth(), 1)
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return [toISODate(start), toISODate(end)]
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']

/** "Hôm nay", "Hôm qua", or "Thứ 3, 22/12" */
export function formatDayLabel(iso: string): string {
  const t = today()
  if (iso === t) return 'Hôm nay'
  const y = new Date()
  y.setDate(y.getDate() - 1)
  if (iso === toISODate(y)) return 'Hôm qua'
  const d = parseISODate(iso)
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`
}

export function formatDateShort(iso: string): string {
  const d = parseISODate(iso)
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
}
