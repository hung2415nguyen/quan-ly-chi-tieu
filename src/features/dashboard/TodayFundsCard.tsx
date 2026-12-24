import { Link } from 'react-router-dom'
import { useFundStatuses, type FundStatus } from '../../data/repo'
import { formatMoney, formatShort } from '../../shared/format'
import { Icon, ProgressBar } from '../../shared/ui'

export function carryText(s: FundStatus): string {
  const base = formatShort(s.fund.dailyAmount)
  if (s.carry > 0) return `${base} + dư ${formatShort(s.carry)}`
  if (s.carry < 0) return `${base} − lố ${formatShort(-s.carry)}`
  return base
}

export function TodayFundsCard() {
  const statuses = useFundStatuses()
  if (!statuses) return null
  const active = statuses.filter((s) => s.started)

  if (statuses.length === 0) {
    return (
      <Link to="/cai-dat/quy" className="card hint-card">
        <span aria-hidden>🗓️</span>
        <span className="grow">
          <strong>Đặt quỹ hằng ngày</strong>
          <br />
          <span className="muted">VD: ăn uống 60k/ngày, dư thì cộng sang hôm sau</span>
        </span>
        <span className="chev" aria-hidden>›</span>
      </Link>
    )
  }
  if (active.length === 0) return null

  const total = active.reduce((a, s) => a + s.remaining, 0)

  return (
    <section className="card">
      <div className="card-title-row">
        <p className="card-title">Hôm nay được tiêu</p>
        <Link to="/cai-dat/quy" className="link small">Sửa</Link>
      </div>
      <div className="fund-list">
        {active.map((s) => (
          <div key={s.fund.id} className="fund-row">
            <Icon icon={s.fund.icon} color={s.fund.color} size={36} />
            <div className="grow">
              <div className="budget-head">
                <span>{s.fund.name}</span>
                <strong className={s.remaining < 0 ? 'expense' : 'income'}>
                  {s.remaining < 0 ? `Lố ${formatMoney(-s.remaining)}` : `Còn ${formatMoney(s.remaining)}`}
                </strong>
              </div>
              <ProgressBar value={s.spentToday} max={Math.max(s.allowance, 0)} />
              <div className="budget-foot muted">
                <span>Được {formatShort(Math.max(s.allowance, 0))} ({carryText(s)})</span>
                <span>Đã tiêu {formatShort(s.spentToday)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {active.length > 1 && (
        <p className="fund-total">
          Tổng còn được tiêu hôm nay: <strong className={total < 0 ? 'expense' : ''}>{formatMoney(total)}</strong>
        </p>
      )}
    </section>
  )
}
