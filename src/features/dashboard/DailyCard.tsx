import { Link } from 'react-router-dom'
import { useDailyStatuses } from '../../data/daily'
import { formatMoney } from '../../shared/format'
import { Icon, ProgressBar } from '../../shared/ui'

export function DailyCard() {
  const items = useDailyStatuses()
  if (!items || items.length === 0) return null
  const suggested = items.reduce((a, s) => a + s.suggested, 0)
  // Wallets are separate: overspending one does not reduce what is left in another.
  const left = items.reduce((a, s) => a + Math.max(0, s.remaining), 0)
  const over = items.reduce((a, s) => a + Math.max(0, -s.remaining), 0)
  const isOver = left === 0 && over > 0
  const spent = items.reduce((a, s) => a + s.spentToday, 0)

  return (
    <section className="card daily-card">
      <div className="card-title-row">
        <p className="card-title">{isOver ? 'Hôm nay đã tiêu vượt' : 'Hôm nay còn được tiêu'}</p>
        <Link to="/cai-dat/vi" className="link small">Bật / tắt</Link>
      </div>
      <p className={`daily-big ${isOver ? 'expense' : 'income'}`}>{formatMoney(isOver ? over : left)}</p>
      <p className="muted daily-note">Tiền trong ví chia đều cho {items[0].daysLeft} ngày còn lại của tháng</p>
      <div className="daily-list">
        {items.map((s) => (
          <div key={s.wallet.id} className="daily-row">
            <Icon icon={s.wallet.icon} color={s.wallet.color} size={36} />
            <div className="grow">
              <div className="budget-head">
                <span>{s.wallet.name}</span>
                <strong className={`daily-left ${s.remaining < 0 ? 'expense' : 'income'}`}>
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
