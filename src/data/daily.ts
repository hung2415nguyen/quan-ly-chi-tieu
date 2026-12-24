import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Transaction, type Wallet } from './db'
import { parseISODate, today } from '../shared/format'
import { computeBalances } from './repo'

/** Suggested spending for one wallet today: its money split evenly over the days left this month. */
export interface DailyStatus {
  wallet: Wallet
  /** Wallet money before today's spending; this is what gets split. */
  base: number
  /** Days left this month, today included. */
  daysLeft: number
  suggested: number
  spentToday: number
  remaining: number // suggested - spentToday, negative = over
  /** What each following day gets if nothing more is spent today; null on the last day of the month. */
  fromTomorrow: number | null
}

export function daysLeftInMonth(day: string): number {
  const d = parseISODate(day)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
}

export function computeDaily(wallet: Wallet, balance: number, txs: Transaction[], day: string): DailyStatus {
  let spentToday = 0
  for (const t of txs) if (t.type === 'expense' && t.walletId === wallet.id && t.date === day) spentToday += t.amount
  // Add today's spending back so the suggestion stays fixed during the day instead of shrinking with each purchase.
  const base = balance + spentToday
  const daysLeft = daysLeftInMonth(day)
  const suggested = Math.max(0, Math.floor(base / daysLeft))
  return {
    wallet,
    base,
    daysLeft,
    suggested,
    spentToday,
    remaining: suggested - spentToday,
    fromTomorrow: daysLeft > 1 ? Math.max(0, Math.floor(balance / (daysLeft - 1))) : null,
  }
}

/** Today's date, kept current when the app stays open or is resumed on another day. */
export function useToday(): string {
  const [day, setDay] = useState(today)
  useEffect(() => {
    const update = () => setDay(today())
    const timer = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return day
}

/** One entry per visible wallet that has the suggestion switched on. */
export function useDailyStatuses(): DailyStatus[] | undefined {
  const day = useToday()
  return useLiveQuery(async () => {
    const [wallets, txs] = await Promise.all([db.wallets.orderBy('order').toArray(), db.transactions.toArray()])
    const balances = computeBalances(wallets, txs)
    return wallets
      .filter((w) => !w.archived && !w.dailyOff)
      .map((w) => computeDaily(w, balances.get(w.id) ?? 0, txs, day))
  }, [day])
}
