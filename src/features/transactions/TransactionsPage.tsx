import { useState } from 'react'
import { EmptyState } from '../../shared/EmptyState'
import { formatMonth } from '../../shared/format'

export function TransactionsPage() {
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1))

  return (
    <main className="page">
      <header className="page-header">
        <h1>Giao dịch</h1>
      </header>
      <div className="month-picker">
        <button aria-label="Tháng trước" onClick={() => shift(-1)}>‹</button>
        <span>{formatMonth(month)}</span>
        <button aria-label="Tháng sau" onClick={() => shift(1)}>›</button>
      </div>
      <section className="card">
        <EmptyState icon="📒" title="Tháng này chưa có giao dịch" />
      </section>
    </main>
  )
}
