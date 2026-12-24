const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

/** Money is stored as integer đồng. */
export function formatMoney(amount: number): string {
  return vnd.format(amount)
}

export function formatMonth(d: Date): string {
  return `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`
}
