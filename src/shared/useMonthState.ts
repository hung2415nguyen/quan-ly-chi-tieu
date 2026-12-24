import { useState } from 'react'
import { startOfMonth } from './format'

// Shared across tabs so switching tabs keeps the chosen month during a session.
let current = startOfMonth(new Date())

export function useMonthState(): [Date, (d: Date) => void] {
  const [month, setLocal] = useState(current)
  const set = (d: Date) => {
    current = startOfMonth(d)
    setLocal(current)
  }
  return [month, set]
}
