import { useSyncExternalStore } from 'react'

/**
 * Balances are hidden until the user taps the eye. Deliberately not persisted, and
 * hidden again when the app goes to the background, so reopening it never shows them.
 */
let visible = false
const listeners = new Set<() => void>()

function setVisible(next: boolean) {
  if (visible === next) return
  visible = next
  listeners.forEach((l) => l())
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) setVisible(false)
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const HIDDEN_BALANCE = '****'

export function useBalanceVisible(): boolean {
  return useSyncExternalStore(subscribe, () => visible)
}

export function BalanceTitle() {
  const shown = useBalanceVisible()
  return (
    <div className="balance-title">
      <p className="muted-on-brand">Tổng số dư</p>
      <button type="button" className="eye-btn" aria-label={shown ? 'Ẩn số dư' : 'Hiện số dư'} onClick={() => setVisible(!shown)}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {!shown && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  )
}
