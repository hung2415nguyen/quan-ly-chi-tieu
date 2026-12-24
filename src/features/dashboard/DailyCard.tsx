import { Link } from 'react-router-dom'
import { useDailyStatuses } from '../../data/daily'
import { formatMoney } from '../../shared/format'
import { Icon, ProgressBar } from '../../shared/ui'

export function DailyCard() {
  const items = useDailyStatuses()
  if (!items || items.length === 0) return null
  const suggested = items.reduce((a, s) => a + s.suggested, 0)
  const spent = items.reduce((a, s) => a + s.spentToday, 0)

  return (
    <section className="card">
      <div className="card-title-row">
        <p className="card-title">Hôm nay nên tiêu</p>
        <Link to="/cai-dat/vi" className="link small">Bật / tắt</Link>
      </div>
      <p className="muted daily-note">Tiền trong ví chia đều cho {items[0].daysLeft} ngày còn lại của tháng</p>
      <div className="daily-list">
        {items.map((s) => (
          <div key={s.wallet.id} className="daily-row">
            <Icon icon={s.wallet.icon} color={s.wallet.color} size={36} />
            <div className="grow">
              <div className="budget-head">
                <span>{s.wallet.name}</span>
                <strong className={s.remaining < 0 ? 'expense' : 'income'}>
                  {s.remaining < 0 ? `Vượt ${formatMoney(-s.remaining)}` : `Còn ${formatMoney(s.remaining)}`}
                </strong>
              </div>
              <ProgressBar value={s.spentToday} max={s.suggested} />
              <div className="budget-foot muted">
                <span>Đề xuất {formatMoney(s.suggested)}</span>
                <span>Đã tiêu {formatMoney(s.spentToday)}</span>
              </div>
              {s.spentToday > 0 && s.fromTomorrow != null && (
                <p className="muted daily-next">Từ mai: {formatMoney(s.fromTomorrow)}/ngày</p>
              )}
            </div>
          </div>
        ))}
      </div>
      {items.length > 1 && (
        <p className="daily-total">
          <span>Tổng đề xuất hôm nay</span>
          <span><strong>{formatMoney(suggested)}</strong>{spent > 0 && <span className="muted"> · đã tiêu {formatMoney(spent)}</span>}</span>
        </p>
      )}
    </section>
  )
}
