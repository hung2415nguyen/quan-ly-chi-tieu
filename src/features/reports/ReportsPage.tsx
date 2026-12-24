import { useMemo, useState } from 'react'
import type { CatType } from '../../data/db'
import { totals, useCategories, useMap, useMonthTransactions, useRangeTransactions } from '../../data/repo'
import { Bars, Donut, type Slice } from '../../shared/charts'
import { EmptyState } from '../../shared/EmptyState'
import { formatMoney, formatShort, monthRange, parseISODate } from '../../shared/format'
import { Icon, MonthPicker, PageHeader } from '../../shared/ui'
import { useMonthState } from '../../shared/useMonthState'

export function ReportsPage() {
  const [month, setMonth] = useMonthState()
  const [kind, setKind] = useState<CatType>('expense')
  const txs = useMonthTransactions(month)
  const categories = useCategories(true)
  const catMap = useMap(categories)

  // 6-month trend ending at the selected month
  const trendStart = new Date(month.getFullYear(), month.getMonth() - 5, 1)
  const [trendFrom] = monthRange(trendStart)
  const [, trendTo] = monthRange(month)
  const trendTx = useRangeTransactions(trendFrom, trendTo)

  const sum = totals(txs ?? [])

  const slices: Slice[] = useMemo(() => {
    const m = new Map<number, number>()
    for (const t of txs ?? []) {
      if (t.type === kind && t.categoryId != null) m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount)
    }
    return [...m.entries()]
      .map(([id, value]) => {
        const c = catMap.get(id)
        return { key: id, label: c ? `${c.icon} ${c.name}` : 'Không rõ', value, color: c?.color ?? '#868e96' }
      })
      .sort((a, b) => b.value - a.value)
  }, [txs, kind, catMap])

  const daily = useMemo(() => {
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    const values = Array(days).fill(0)
    for (const t of txs ?? []) if (t.type === kind) values[parseISODate(t.date).getDate() - 1] += t.amount
    return { labels: values.map((_, i) => String(i + 1)), values }
  }, [txs, kind, month])

  const trend = useMemo(() => {
    const labels: string[] = []
    const inc: number[] = []
    const exp: number[] = []
    for (let i = 0; i < 6; i++) {
      const d = new Date(trendStart.getFullYear(), trendStart.getMonth() + i, 1)
      labels.push(`T${d.getMonth() + 1}`)
      inc.push(0)
      exp.push(0)
    }
    for (const t of trendTx ?? []) {
      const d = parseISODate(t.date)
      const idx = (d.getFullYear() - trendStart.getFullYear()) * 12 + d.getMonth() - trendStart.getMonth()
      if (idx < 0 || idx > 5) continue
      if (t.type === 'income') inc[idx] += t.amount
      else if (t.type === 'expense') exp[idx] += t.amount
    }
    return { labels, inc, exp }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trendTx, trendFrom])

  const prevExpense = trend.exp[4]
  const diff = sum.expense - prevExpense
  const total = kind === 'expense' ? sum.expense : sum.income
  const days = daily.values.length
  const isCurrent = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth()
  const elapsed = isCurrent ? new Date().getDate() : days

  return (
    <main className="page">
      <PageHeader title="Báo cáo" />
      <MonthPicker month={month} onChange={setMonth} />

      <div className="segmented two">
        <button className={kind === 'expense' ? 'on expense' : ''} onClick={() => setKind('expense')}>Chi tiêu</button>
        <button className={kind === 'income' ? 'on income' : ''} onClick={() => setKind('income')}>Thu nhập</button>
      </div>

      {txs && slices.length === 0 ? (
        <section className="card">
          <EmptyState icon="📊" title={kind === 'expense' ? 'Tháng này chưa có khoản chi' : 'Tháng này chưa có khoản thu'} />
        </section>
      ) : (
        <>
          <section className="card">
            <Donut slices={slices} centerLabel={kind === 'expense' ? 'Tổng chi' : 'Tổng thu'} centerValue={formatShort(total)} />
            <div className="legend">
              {slices.map((s) => {
                const c = catMap.get(Number(s.key))
                return (
                  <div key={s.key} className="legend-row">
                    <Icon icon={c?.icon ?? '❔'} color={s.color} size={32} />
                    <span className="grow">{c?.name ?? 'Không rõ'}</span>
                    <span className="muted">{Math.round((s.value / total) * 100)}%</span>
                    <span className="legend-amount">{formatMoney(s.value)}</span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card">
            <p className="card-title">{kind === 'expense' ? 'Chi' : 'Thu'} theo ngày</p>
            <Bars
              labels={daily.labels}
              series={[{ label: kind === 'expense' ? 'Chi' : 'Thu', color: kind === 'expense' ? 'var(--expense)' : 'var(--income)', values: daily.values }]}
              labelEvery={5}
            />
            <p className="muted center-text">Trung bình {formatMoney(Math.round(total / Math.max(1, elapsed)))} / ngày</p>
          </section>
        </>
      )}

      <section className="card">
        <p className="card-title">6 tháng gần nhất</p>
        <Bars
          labels={trend.labels}
          series={[
            { label: 'Thu', color: 'var(--income)', values: trend.inc },
            { label: 'Chi', color: 'var(--expense)', values: trend.exp },
          ]}
        />
        {prevExpense > 0 && (
          <p className="muted center-text">
            Chi tháng này {diff >= 0 ? 'nhiều hơn' : 'ít hơn'} tháng trước{' '}
            <strong className={diff >= 0 ? 'expense' : 'income'}>{formatMoney(Math.abs(diff))}</strong> (
            {Math.round((Math.abs(diff) / prevExpense) * 100)}%)
          </p>
        )}
      </section>
    </main>
  )
}
