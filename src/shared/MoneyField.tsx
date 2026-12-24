import { formatNumber } from './format'

/** Text input that shows 1.250.000 while typing; value is integer đồng. Supports "50k" / "2tr". */
export function MoneyField({
  value,
  onChange,
  placeholder = '0',
  allowNegative = false,
  id,
}: {
  value: number
  onChange: (v: number) => void
  placeholder?: string
  allowNegative?: boolean
  id?: string
}) {
  return (
    <div className="money-field">
      <input
        id={id}
        inputMode={allowNegative ? 'text' : 'numeric'}
        value={value ? formatNumber(value) : ''}
        placeholder={placeholder}
        onChange={(e) => onChange(parseMoney(e.target.value, allowNegative))}
      />
      <span className="money-suffix">₫</span>
    </div>
  )
}

export function parseMoney(raw: string, allowNegative = false): number {
  const s = raw.trim().toLowerCase().replace(/\s/g, '')
  const neg = allowNegative && s.startsWith('-')
  const m = s.match(/^-?([\d.,]*)(k|tr|m)?$/)
  let n: number
  if (m && m[2] && m[1]) {
    const base = parseFloat(m[1].replace(/\./g, '').replace(',', '.')) || 0
    n = Math.round(base * (m[2] === 'k' ? 1_000 : 1_000_000))
  } else {
    n = parseInt(s.replace(/\D/g, '') || '0', 10)
  }
  n = Math.min(n, 999_999_999_999)
  return neg ? -n : n
}
