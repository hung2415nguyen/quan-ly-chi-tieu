import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Category, Transaction, Wallet } from '../data/db'
import { formatMoney, formatMonth } from './format'

export function PageHeader({ title, back, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const navigate = useNavigate()
  if (!back) {
    return (
      <header className="page-header">
        <h1>{title}</h1>
        {right}
      </header>
    )
  }
  return (
    <header className="page-header row">
      <button className="link back" onClick={() => navigate(-1)} aria-label="Quay lại">‹ Trở lại</button>
      <h1 className="center">{title}</h1>
      <span className="spacer">{right}</span>
    </header>
  )
}

export function MonthPicker({ month, onChange }: { month: Date; onChange: (d: Date) => void }) {
  const shift = (n: number) => onChange(new Date(month.getFullYear(), month.getMonth() + n, 1))
  return (
    <div className="month-picker">
      <button aria-label="Tháng trước" onClick={() => shift(-1)}>‹</button>
      <span>{formatMonth(month)}</span>
      <button aria-label="Tháng sau" onClick={() => shift(1)}>›</button>
    </div>
  )
}

export function Icon({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <span
      className="icon-badge"
      style={{ width: size, height: size, fontSize: size * 0.5, background: color + '22' }}
      aria-hidden
    >
      {icon}
    </span>
  )
}

/**
 * Keep the sheet inside the part of the screen the iOS keyboard leaves visible.
 * On iPhone the keyboard doesn't shrink the layout viewport, so a bottom-anchored
 * fixed element ends up behind it; visualViewport tells us the real visible area.
 */
function useVisibleViewport(active: boolean) {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const update = () => setBox({ top: vv.offsetTop, height: vv.height })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [active])
  return box
}

export function Sheet({
  open,
  onClose,
  title,
  onSave,
  saveLabel = 'Lưu',
  error,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  /** When given, a Save button sits in the pinned header so the keyboard can never hide it. */
  onSave?: () => void
  saveLabel?: string
  /** Shown under the pinned header, so it stays visible above the keyboard. */
  error?: string
  children: ReactNode
}) {
  const box = useVisibleViewport(open)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    // Stop the page behind from scrolling while the sheet is open
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      className="sheet-backdrop"
      style={box ? { top: box.top, height: box.height, bottom: 'auto' } : undefined}
      onClick={onClose}
    >
      <div className="sheet" role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div className="sheet-handle" />
          <div className="sheet-head-row">
            <button className="link" onClick={onClose}>{onSave ? 'Huỷ' : 'Đóng'}</button>
            <h2>{title}</h2>
            {onSave ? (
              <button className="link strong" onClick={onSave}>{saveLabel}</button>
            ) : (
              <span className="sheet-head-spacer" />
            )}
          </div>
          {error && <p className="form-error sheet-error" role="alert">{error}</p>}
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function TxRow({
  tx,
  cats,
  wallets,
  onClick,
}: {
  tx: Transaction
  cats: Map<number, Category>
  wallets: Map<number, Wallet>
  onClick?: () => void
}) {
  const w = wallets.get(tx.walletId)
  let icon = '🔁'
  let color = '#868e96'
  let title = 'Chuyển tiền'
  let sub = ''
  if (tx.type === 'transfer') {
    sub = `${w?.name ?? '?'} → ${wallets.get(tx.toWalletId ?? -1)?.name ?? '?'}`
  } else {
    const c = cats.get(tx.categoryId ?? -1)
    icon = c?.icon ?? '❔'
    color = c?.color ?? color
    title = c?.name ?? 'Không rõ'
    sub = w?.name ?? ''
  }
  if (tx.note) sub = sub ? `${tx.note} · ${sub}` : tx.note
  const sign = tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''
  return (
    <button className="tx-row" onClick={onClick}>
      <Icon icon={icon} color={color} />
      <span className="tx-main">
        <span className="tx-title">{title}</span>
        {sub && <span className="tx-sub">{sub}</span>}
      </span>
      <span className={'tx-amount ' + tx.type}>
        {sign}
        {formatMoney(tx.amount)}
      </span>
    </button>
  )
}

export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const level = value > max ? 'over' : pct >= 80 ? 'warn' : 'ok'
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={'progress-fill ' + level} style={{ width: pct + '%' }} />
    </div>
  )
}

export const COLORS = [
  '#e03131', '#e64980', '#ae3ec9', '#7950f2', '#4263eb', '#1c7ed6', '#1098ad',
  '#0ca678', '#12a150', '#74b816', '#f59f00', '#f76707', '#8d5a3b', '#868e96',
]

export const EMOJIS = [
  '🍜', '🍚', '🍔', '🍕', '☕', '🧋', '🍺', '🛒', '🛍️', '👕', '💄', '🏠', '💡', '💧', '🔥', '📶',
  '📱', '💻', '🛵', '🚗', '⛽', '🚌', '✈️', '🏨', '🎮', '🎬', '🎵', '⚽', '🏋️', '💊', '🏥', '📚',
  '🎓', '🎁', '🎉', '👶', '🐶', '👨‍👩‍👧', '❤️', '💰', '💵', '🏦', '💳', '💼', '🏆', '📈', '🔁', '📦',
  '🧾', '🛠️', '✂️', '🚿', '🌱', '➕',
]

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="swatches">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          className={'swatch' + (c === value ? ' on' : '')}
          style={{ background: c }}
          aria-label={c}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  )
}

export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <div className="emoji-grid">
      {EMOJIS.map((e) => (
        <button key={e} type="button" className={'emoji' + (e === value ? ' on' : '')} onClick={() => onChange(e)}>
          {e}
        </button>
      ))}
    </div>
  )
}
