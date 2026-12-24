import { EmptyState } from '../../shared/EmptyState'
import { formatMoney, formatMonth } from '../../shared/format'

export function DashboardPage() {
  const now = new Date()
  return (
    <main className="page">
      <header className="page-header">
        <h1>Tổng quan</h1>
      </header>

      <section className="card balance-card">
        <p className="muted-on-brand">Tổng số dư</p>
        <p className="balance">{formatMoney(0)}</p>
      </section>

      <section className="card">
        <p className="card-title">{formatMonth(now)}</p>
        <div className="stat-row">
          <div>
            <p className="muted">Thu</p>
            <p className="amount income">{formatMoney(0)}</p>
          </div>
          <div>
            <p className="muted">Chi</p>
            <p className="amount expense">{formatMoney(0)}</p>
          </div>
          <div>
            <p className="muted">Còn lại</p>
            <p className="amount">{formatMoney(0)}</p>
          </div>
        </div>
      </section>

      <section className="card">
        <p className="card-title">Giao dịch gần đây</p>
        <EmptyState icon="🧾" title="Chưa có giao dịch nào" hint="Bấm nút + để thêm khoản chi đầu tiên" />
      </section>
    </main>
  )
}
