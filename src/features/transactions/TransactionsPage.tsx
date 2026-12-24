import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TxType } from '../../data/db'
import { totals, useCategories, useMap, useMonthTransactions, useWallets } from '../../data/repo'
import { EmptyState } from '../../shared/EmptyState'
import { formatDayLabel, formatMoney } from '../../shared/format'
import { MonthPicker, PageHeader, TxRow } from '../../shared/ui'
import { useMonthState } from '../../shared/useMonthState'

const filters: { id: TxType | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'expense', label: 'Chi' },
  { id: 'income', label: 'Thu' },
  { id: 'transfer', label: 'Chuyển' },
]

export function TransactionsPage() {
  const navigate = useNavigate()
  const [month, setMonth] = useMonthState()
  const [type, setType] = useState<TxType | 'all'>('all')
  const [catId, setCatId] = useState<number | 'all'>('all')
  const [walletId, setWalletId] = useState<number | 'all'>('all')
  const [q, setQ] = useState('')

  const txs = useMonthTransactions(month)
  const categories = useCategories(true)
  const wallets = useWallets(true)
  const catMap = useMap(categories)
  const walletMap = useMap(wallets)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return (txs ?? []).filter((t) => {
      if (type !== 'all' && t.type !== type) return false
      if (catId !== 'all' && t.categoryId !== catId) return false
      if (walletId !== 'all' && t.walletId !== walletId && t.toWalletId !== walletId) return false
      if (query) {
        const hay = [t.note, catMap.get(t.categoryId ?? -1)?.name ?? '', String(t.amount)].join(' ').toLowerCase()
        if (!hay.includes(query)) return false
      }
      return true
    })
  }, [txs, type, catId, walletId, q, catMap])

  const groups = useMemo(() => {
    const m = new Map<string, typeof filtered>()
    for (const t of filtered) {
      if (!m.has(t.date)) m.set(t.date, [])
      m.get(t.date)!.push(t)
    }
    return [...m.entries()]
  }, [filtered])

  const sum = totals(filtered)
  const anyFilter = type !== 'all' || catId !== 'all' || walletId !== 'all' || q.trim() !== ''

  return (
    <main className="page">
      <PageHeader title="Giao dịch" />
      <MonthPicker month={month} onChange={setMonth} />

      <div className="search">
        <input type="search" placeholder="Tìm theo ghi chú, danh mục, số tiền" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="chips scroll-x">
        {filters.map((f) => (
          <button key={f.id} className={'chip' + (type === f.id ? ' on' : '')} onClick={() => setType(f.id)}>
            {f.label}
          </button>
        ))}
        <select
          className="chip select"
          value={catId}
          aria-label="Lọc danh mục"
          onChange={(e) => setCatId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
        >
          <option value="all">Mọi danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        <select
          className="chip select"
          value={walletId}
          aria-label="Lọc ví"
          onChange={(e) => setWalletId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
        >
          <option value="all">Mọi ví</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.icon} {w.name}
            </option>
          ))}
        </select>
      </div>

      <section className="card stat-row compact">
        <div>
          <p className="muted">Thu</p>
          <p className="amount income">{formatMoney(sum.income)}</p>
        </div>
        <div>
          <p className="muted">Chi</p>
          <p className="amount expense">{formatMoney(sum.expense)}</p>
        </div>
        <div>
          <p className="muted">Chênh lệch</p>
          <p className="amount">{formatMoney(sum.net)}</p>
        </div>
      </section>

      {txs && groups.length === 0 && (
        <section className="card">
          <EmptyState
            icon={anyFilter ? '🔍' : '📒'}
            title={anyFilter ? 'Không có giao dịch phù hợp' : 'Tháng này chưa có giao dịch'}
            hint={anyFilter ? undefined : 'Bấm nút + để thêm'}
          />
        </section>
      )}

      {groups.map(([date, list]) => {
        const s = totals(list)
        return (
          <section key={date} className="card day-group">
            <div className="day-head">
              <span>{formatDayLabel(date)}</span>
              <span className="muted">
                {s.income > 0 && <span className="income">+{formatMoney(s.income)} </span>}
                {s.expense > 0 && <span className="expense">-{formatMoney(s.expense)}</span>}
              </span>
            </div>
            {list.map((t) => (
              <TxRow key={t.id} tx={t} cats={catMap} wallets={walletMap} onClick={() => navigate(`/giao-dich/${t.id}`)} />
            ))}
          </section>
        )
      })}
    </main>
  )
}
