import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Category, type Fund, type Recurring, type Transaction, type Wallet } from './db'
import { monthRange, parseISODate, toISODate, today } from '../shared/format'

// ---------- Queries (React hooks) ----------

export function useWallets(includeArchived = false): Wallet[] {
  return (
    useLiveQuery(async () => {
      const all = await db.wallets.orderBy('order').toArray()
      return includeArchived ? all : all.filter((w) => !w.archived)
    }, [includeArchived]) ?? []
  )
}

export function useCategories(includeArchived = false): Category[] {
  return (
    useLiveQuery(async () => {
      const all = await db.categories.orderBy('order').toArray()
      return includeArchived ? all : all.filter((c) => !c.archived)
    }, [includeArchived]) ?? []
  )
}

export function useMap<T extends { id: number }>(items: T[]): Map<number, T> {
  const m = new Map<number, T>()
  for (const i of items) m.set(i.id, i)
  return m
}

export function useMonthTransactions(month: Date): Transaction[] | undefined {
  const [from, to] = monthRange(month)
  return useLiveQuery(
    () => db.transactions.where('date').between(from, to, true, true).toArray().then(sortTx),
    [from, to],
  )
}

export function useRangeTransactions(from: string, to: string): Transaction[] | undefined {
  return useLiveQuery(() => db.transactions.where('date').between(from, to, true, true).toArray(), [from, to])
}

export function useRecentTransactions(limit: number): Transaction[] | undefined {
  return useLiveQuery(async () => {
    const list = await db.transactions.orderBy('date').reverse().limit(limit * 3).toArray()
    return sortTx(list).slice(0, limit)
  }, [limit])
}

/** Newest first: date desc, then createdAt desc. */
export function sortTx(list: Transaction[]): Transaction[] {
  return list.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1))
}

/** Current balance of every wallet (id → amount). */
export function useBalances(): Map<number, number> | undefined {
  return useLiveQuery(async () => {
    const [wallets, txs] = await Promise.all([db.wallets.toArray(), db.transactions.toArray()])
    return computeBalances(wallets, txs)
  })
}

export function computeBalances(wallets: Wallet[], txs: Transaction[]): Map<number, number> {
  const m = new Map<number, number>()
  for (const w of wallets) m.set(w.id, w.initialBalance)
  for (const t of txs) {
    const add = (id: number | undefined, v: number) => {
      if (id != null && m.has(id)) m.set(id, m.get(id)! + v)
    }
    if (t.type === 'income') add(t.walletId, t.amount)
    else if (t.type === 'expense') add(t.walletId, -t.amount)
    else {
      add(t.walletId, -t.amount)
      add(t.toWalletId, t.amount)
    }
  }
  return m
}

export function totals(txs: Transaction[]) {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export function useSetting<T>(key: string, fallback: T): T {
  return useLiveQuery(async () => ((await db.settings.get(key))?.value as T) ?? fallback, [key]) ?? fallback
}

export function setSetting(key: string, value: unknown) {
  return db.settings.put({ key, value })
}

// ---------- Mutations ----------

export type TxInput = Omit<Transaction, 'id' | 'createdAt'> & { id?: number }

export async function saveTransaction(input: TxInput): Promise<number> {
  const clean: Omit<Transaction, 'id'> & { id?: number } = {
    ...input,
    amount: Math.round(Math.abs(input.amount)),
    note: input.note.trim(),
    createdAt: Date.now(),
  }
  if (clean.type === 'transfer') delete clean.categoryId
  else delete clean.toWalletId
  if (input.id != null) {
    const old = await db.transactions.get(input.id)
    clean.createdAt = old?.createdAt ?? clean.createdAt
    await db.transactions.put(clean as Transaction)
    return input.id
  }
  delete clean.id
  return db.transactions.add(clean as Transaction)
}

export function deleteTransaction(id: number) {
  return db.transactions.delete(id)
}

// ---------- Recurring ----------

export function advanceDate(iso: string, freq: Recurring['frequency'], anchorDay?: number): string {
  const d = parseISODate(iso)
  if (freq === 'weekly') {
    d.setDate(d.getDate() + 7)
    return toISODate(d)
  }
  // monthly: aim for the anchor day, clamped to month length (31 → 30/28)
  const day = anchorDay ?? d.getDate()
  const target = new Date(d.getFullYear(), d.getMonth() + 1, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, last))
  return toISODate(target)
}

/** Create transactions for every recurring item that is due. Returns how many were created. */
export async function processRecurring(): Promise<number> {
  const t = today()
  let created = 0
  await db.transaction('rw', db.recurring, db.transactions, async () => {
    const due = await db.recurring.where('nextDate').belowOrEqual(t).toArray()
    for (const r of due) {
      if (!r.active) continue
      let next = r.nextDate
      let guard = 0
      while (next <= t && guard++ < 400) {
        await db.transactions.add({
          type: r.type,
          amount: r.amount,
          walletId: r.walletId,
          toWalletId: r.type === 'transfer' ? r.toWalletId : undefined,
          categoryId: r.type === 'transfer' ? undefined : r.categoryId,
          date: next,
          note: r.note,
          createdAt: Date.now(),
          recurringId: r.id,
        } as Transaction)
        created++
        next = advanceDate(next, r.frequency, r.anchorDay)
      }
      await db.recurring.update(r.id, { nextDate: next })
    }
  })
  return created
}

// ---------- Daily funds ----------

export interface FundStatus {
  fund: Fund
  started: boolean // false if startDate is in the future
  periodStart: string
  carry: number // rolled over from earlier days this period (negative = overspent)
  allowance: number // dailyAmount + carry
  spentToday: number
  remaining: number // allowance - spentToday
}

function daysBetween(a: string, b: string): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86_400_000)
}

export function fundPeriodStart(fund: Fund, day: string): string {
  if (!fund.resetMonthly) return fund.startDate
  const monthStart = day.slice(0, 8) + '01'
  return fund.startDate > monthStart ? fund.startDate : monthStart
}

/** Pure calculation so it can be tested; `txs` must cover [periodStart, day]. */
export function computeFundStatus(fund: Fund, txs: Transaction[], day: string): FundStatus {
  const periodStart = fundPeriodStart(fund, day)
  const started = periodStart <= day
  const cats = new Set(fund.categoryIds)
  let spentBefore = 0
  let spentToday = 0
  if (started) {
    for (const t of txs) {
      if (t.type !== 'expense' || t.categoryId == null || !cats.has(t.categoryId)) continue
      if (t.date < periodStart || t.date > day) continue
      if (t.date === day) spentToday += t.amount
      else spentBefore += t.amount
    }
  }
  const daysBefore = started ? daysBetween(periodStart, day) : 0
  const carry = fund.dailyAmount * daysBefore - spentBefore
  const allowance = started ? fund.dailyAmount + carry : 0
  return { fund, started, periodStart, carry, allowance, spentToday, remaining: allowance - spentToday }
}

export function useFunds(): Fund[] {
  return useLiveQuery(() => db.funds.orderBy('order').toArray()) ?? []
}

export function useFundStatuses(): FundStatus[] | undefined {
  return useLiveQuery(async () => {
    const funds = await db.funds.orderBy('order').toArray()
    if (!funds.length) return []
    const day = today()
    const from = funds.map((f) => fundPeriodStart(f, day)).reduce((a, b) => (a < b ? a : b))
    const txs = from <= day ? await db.transactions.where('date').between(from, day, true, true).toArray() : []
    return funds.map((f) => computeFundStatus(f, txs, day))
  })
}

// ---------- Backup ----------

const TABLES = ['wallets', 'categories', 'transactions', 'budgets', 'recurring', 'settings', 'funds'] as const

export interface BackupFile {
  app: 'quan-ly-chi-tieu'
  version: 1
  exportedAt: string
  data: Record<(typeof TABLES)[number], unknown[]>
}

export async function exportBackup(): Promise<BackupFile> {
  const data = {} as BackupFile['data']
  for (const t of TABLES) {
    let rows = await db.table(t).toArray()
    if (t === 'settings') rows = rows.filter((r: { key: string }) => r.key !== 'pinHash')
    data[t] = rows
  }
  return { app: 'quan-ly-chi-tieu', version: 1, exportedAt: new Date().toISOString(), data }
}

export async function importBackup(file: BackupFile): Promise<void> {
  if (file?.app !== 'quan-ly-chi-tieu' || !file.data) throw new Error('File không phải bản sao lưu của app này')
  const pin = await db.settings.get('pinHash')
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear()
      const rows = file.data[t] ?? []
      if (rows.length) await db.table(t).bulkAdd(rows)
    }
    if (pin) await db.settings.put(pin)
  })
}

export async function exportCsv(): Promise<string> {
  const [txs, wallets, cats] = await Promise.all([
    db.transactions.orderBy('date').toArray(),
    db.wallets.toArray(),
    db.categories.toArray(),
  ])
  const w = new Map(wallets.map((x) => [x.id, x.name]))
  const c = new Map(cats.map((x) => [x.id, x.name]))
  const label = { expense: 'Chi', income: 'Thu', transfer: 'Chuyển' }
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  const rows = [['Ngày', 'Loại', 'Số tiền', 'Danh mục', 'Ví', 'Đến ví', 'Ghi chú']]
  for (const t of txs) {
    rows.push([
      t.date,
      label[t.type],
      String(t.type === 'expense' ? -t.amount : t.amount),
      t.categoryId != null ? (c.get(t.categoryId) ?? '') : '',
      w.get(t.walletId) ?? '',
      t.toWalletId != null ? (w.get(t.toWalletId) ?? '') : '',
      t.note,
    ])
  }
  // BOM so Excel opens UTF-8 Vietnamese correctly
  return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n')
}
