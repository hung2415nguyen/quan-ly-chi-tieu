import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../../data/db'
import { totals, useCategories, useMap, useMonthTransactions } from '../../data/repo'
import { formatMoney, formatMonth, startOfMonth } from '../../shared/format'
import { MoneyField } from '../../shared/MoneyField'
import { Icon, PageHeader, ProgressBar, Sheet } from '../../shared/ui'

type Draft = { id?: number; categoryId: number; amount: number }

export function BudgetsPage() {
  const budgets = useLiveQuery(() => db.budgets.toArray()) ?? []
  const categories = useCategories(true).filter((c) => c.type === 'expense')
  const catMap = useMap(categories)
  const month = startOfMonth(new Date())
  const txs = useMonthTransactions(month) ?? []
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState('')

  const spent = new Map<number, number>()
  for (const t of txs) if (t.type === 'expense' && t.categoryId != null) spent.set(t.categoryId, (spent.get(t.categoryId) ?? 0) + t.amount)
  spent.set(0, totals(txs).expense)

  const used = new Set(budgets.map((b) => b.categoryId))
  const sorted = [...budgets].sort((a, b) => (a.categoryId === 0 ? -1 : b.categoryId === 0 ? 1 : (catMap.get(a.categoryId)?.order ?? 0) - (catMap.get(b.categoryId)?.order ?? 0)))

  const save = async () => {
    if (!draft) return
    if (draft.amount <= 0) return setError('Nhập hạn mức')
    if (draft.id != null) await db.budgets.update(draft.id, { amount: draft.amount, categoryId: draft.categoryId })
    else await db.budgets.add({ categoryId: draft.categoryId, amount: draft.amount } as never)
    setDraft(null)
  }
  const remove = async () => {
    if (draft?.id == null) return
    await db.budgets.delete(draft.id)
    setDraft(null)
  }

  const freeCats = categories.filter((c) => !c.archived && !used.has(c.id))
  const label = (id: number) => (id === 0 ? '📊 Tổng chi cả tháng' : `${catMap.get(id)?.icon ?? ''} ${catMap.get(id)?.name ?? 'Không rõ'}`)

  return (
    <main className="page">
      <PageHeader title="Ngân sách" back />
      <p className="muted">Hạn mức chi mỗi tháng. Đang xem: {formatMonth(month)}. Thanh chuyển vàng khi tiêu quá 80%, đỏ khi vượt.</p>

      {sorted.length === 0 && <section className="card"><p className="muted center-text">Chưa đặt ngân sách nào.</p></section>}

      {sorted.length > 0 && (
        <section className="card budget-list">
          {sorted.map((b) => {
            const s = spent.get(b.categoryId) ?? 0
            const c = catMap.get(b.categoryId)
            return (
              <button key={b.id} className="budget-row btn-reset" onClick={() => { setError(''); setDraft({ ...b }) }}>
                <div className="budget-head">
                  <span className="row-inline">
                    {c ? <Icon icon={c.icon} color={c.color} size={28} /> : <Icon icon="📊" color="#0f9d58" size={28} />}
                    {c?.name ?? 'Tổng chi cả tháng'}
                  </span>
                  <span className={s > b.amount ? 'expense' : 'muted'}>
                    {s > b.amount ? `Vượt ${formatMoney(s - b.amount)}` : `Còn ${formatMoney(b.amount - s)}`}
                  </span>
                </div>
                <ProgressBar value={s} max={b.amount} />
                <div className="budget-foot muted">
                  <span>Đã chi {formatMoney(s)}</span>
                  <span>Hạn mức {formatMoney(b.amount)}</span>
                </div>
              </button>
            )
          })}
        </section>
      )}

      <button
        className="btn primary block"
        disabled={used.has(0) && freeCats.length === 0}
        onClick={() => {
          setError('')
          setDraft({ categoryId: used.has(0) ? (freeCats[0]?.id ?? 0) : 0, amount: 0 })
        }}
      >
        + Đặt ngân sách
      </button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id != null ? 'Sửa ngân sách' : 'Ngân sách mới'}>
        {draft && (
          <div className="form">
            <label className="field">
              <span className="field-label">Áp dụng cho</span>
              {draft.id != null ? (
                <input value={label(draft.categoryId)} disabled />
              ) : (
                <select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: Number(e.target.value) })}>
                  {!used.has(0) && <option value={0}>📊 Tổng chi cả tháng</option>}
                  {freeCats.map((c) => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              )}
            </label>
            <label className="field">
              <span className="field-label">Hạn mức mỗi tháng</span>
              <MoneyField value={draft.amount} onChange={(amount) => setDraft({ ...draft, amount })} placeholder="VD: 3tr" />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn primary block" onClick={save}>Lưu</button>
            {draft.id != null && <button className="btn danger block" onClick={remove}>Xoá ngân sách</button>}
          </div>
        )}
      </Sheet>
    </main>
  )
}
