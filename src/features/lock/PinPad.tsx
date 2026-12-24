import { useEffect, useState } from 'react'

export const PIN_LENGTH = 4

/** Collects a 4-digit PIN; calls onComplete when full. Parent can reset by changing `resetKey`. */
export function PinPad({ title, error, onComplete, resetKey }: { title: string; error?: string; onComplete: (pin: string) => void; resetKey?: unknown }) {
  const [pin, setPin] = useState('')
  useEffect(() => {
    setPin('')
  }, [resetKey])

  const press = (k: string) => {
    if (k === '⌫') return setPin((p) => p.slice(0, -1))
    if (pin.length >= PIN_LENGTH) return
    const next = pin + k
    setPin(next)
    if (next.length === PIN_LENGTH) setTimeout(() => onComplete(next), 120)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('⌫')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="pinpad">
      <p className="pin-title">{title}</p>
      <div className={'pin-dots' + (error ? ' shake' : '')}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={'pin-dot' + (i < pin.length ? ' on' : '')} />
        ))}
      </div>
      <p className="form-error" role="alert">{error ?? '\u00a0'}</p>
      <div className="keypad pin-keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k ? (
            <button key={i} className="key round" onClick={() => press(k)} aria-label={k === '⌫' ? 'Xoá' : k}>
              {k}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
    </div>
  )
}
