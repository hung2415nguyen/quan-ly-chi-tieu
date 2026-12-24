import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { useCloudState } from '../../data/cloud/sync'
import { db } from '../../data/db'
import {
  totals,
  useBalances,
  useCategories,
  useMap,
  useMonthTransactions,
  useRecentTransactions,
  useSetting,
  useWallets,
} from '../../data/repo'
import { BalanceTitle, HIDDEN_BALANCE, useBalanceVisible } from '../../shared/balancePrivacy'
import { EmptyState } from '../../shared/EmptyState'
import { formatMoney, formatMonth, formatShort, startOfMonth } from '../../shared/format'
import { Icon, PageHeader, ProgressBar, TxRow } from '../../shared/ui'
import { DailyCard } from './DailyCard'

const BACKUP_REMIND_DAYS = 14
const CLOUD_STALE_MS = 3 * 86_400_000

export function DashboardPage() {
  const navigate = useNavigate()
  const now = new Date()
  const month = startOfMonth(now)
  const monthTx = useMonthTransactions(month)
  const recent = useRecentTransactions(6)
  const wallets = useWallets()
  const allWallets = useWallets(true)
  const categories = useCategories(true)
  const balances = useBalances()
  const shown = useBalanceVisible()
  const budgets = useLiveQuery(() => db.budgets.toArray()) ?? []
  const txCount = useLiveQuery(() => db.transactions.count()) ?? 0
  const lastBackup = useSetting<string | null>('lastBackup', null)

  const catMap = useMap(categories)
  const walletMap = useMap(allWallets)
  const sum = totals(monthTx ?? [])
  const total = wallets.reduce((s, w) => s + (balances?.get(w.id) ?? 0), 0)

  // Budget progress for this month
  const spentByCat = new Map<number, number>()
  for (const t of monthTx ?? []) {
    if (t.type === 'expense' && t.categoryId != null) {
      spentByCat.set(t.categoryId, (spentByCat.get(t.categoryId) ?? 0) + t.amount)
    }
  }
  const budgetRows = budgets
    .map((b) => ({
      b,
      spent: b.categoryId === 0 ? sum.expense : (spentByCat.get(b.categoryId) ?? 0),
      cat: catMap.get(b.categoryId),
    }))
    .filter((r) => r.b.categoryId === 0 || r.cat)
    .sort((a, b) => (a.b.categoryId === 0 ? -1 : b.b.categoryId === 0 ? 1 : b.spent / b.b.amount - a.spent / a.b.amount))
    .slice(0, 4)

  const daysSinceBackup = lastBackup ? (Date.now() - new Date(lastBackup).getTime()) / 86_400_000 : Infinity
  const cloud = useCloudState()
  const cloudTrouble = !!cloud && (!!cloud.problem || (cloud.pendingSince != null && Date.now() - cloud.pendingSince > CLOUD_STALE_MS))
  const remindBackup = cloud === null && txCount >= 5 && daysSinceBackup > BACKUP_REMIND_DAYS

  return (
    <main className="page">
      <PageHeader title="Tổng quan" />

      {cloudTrouble && (
        <Link to="/cai-dat/sao-luu" className="banner">⚠️ Tự động sao lưu đang tạm ngưng. Bấm để xem.</Link>
      )}

      {remindBackup && (
        <Link to="/cai-dat/sao-luu" className="banner">
          💾 {lastBackup ? `Đã ${Math.floor(daysSinceBackup)} ngày chưa sao lưu.` : 'Bạn chưa sao lưu lần nào.'} Bấm để bật tự động sao lưu.
        </Link>
      )}

      <DailyCard />

      <section className="card balance-card">
        <BalanceTitle />
        <p className="balance">{shown ? formatMoney(total) : HIDDEN_BALANCE}</p>
        <div className="wallet-strip">
          {wallets.map((w) => (
            <Link key={w.id} to="/cai-dat/vi" className="wallet-pill">
              <span>{w.icon} {w.name}</span>
              <strong>{shown ? formatShort(balances?.get(w.id) ?? 0) : HIDDEN_BALANCE}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="card">
        <p className="card-title">{formatMonth(now)}</p>
        <div className="stat-row">
          <div>
            <p className="muted">Thu</p>
            <p className="amount income">{formatMoney(sum.income)}</p>
          </div>
          <div>
            <p className="muted">Chi</p>
            <p className="amount expense">{formatMoney(sum.expense)}</p>
          </div>
          <div>
            <p className="muted">Còn lại</p>
            <p className="amount">{formatMoney(sum.net)}</p>
          </div>
        </div>
      </section>

      {budgetRows.length > 0 && (
        <section className="card">
          <div className="card-title-row">
            <p className="card-title">Ngân sách tháng</p>
            <Link to="/cai-dat/ngan-sach" className="link small">Sửa</Link>
          </div>
          <div className="budget-list">
            {budgetRows.map(({ b, spent, cat }) => (
              <div key={b.id} className="budget-row">
                <div className="budget-head">
                  <span>{cat ? `${cat.icon} ${cat.name}` : '📊 Tổng chi'}</span>
                  <span className={spent > b.amount ? 'expense' : 'muted'}>
                    {formatShort(spent)} / {formatShort(b.amount)}
                  </span>
                </div>
                <ProgressBar value={spent} max={b.amount} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-title-row">
          <p className="card-title">Giao dịch gần đây</p>
          {recent && recent.length > 0 && <Link to="/giao-dich" className="link small">Xem tất cả</Link>}
        </div>
        {recent && recent.length === 0 ? (
          <EmptyState icon="🧾" title="Chưa có giao dịch nào" hint="Bấm nút + để thêm khoản chi đầu tiên" />
        ) : (
          (recent ?? []).map((t) => (
            <TxRow key={t.id} tx={t} cats={catMap} wallets={walletMap} onClick={() => navigate(`/giao-dich/${t.id}`)} />
          ))
        )}
      </section>

      {wallets.length === 0 && (
        <section className="card">
          <EmptyState icon="👛" title="Chưa có ví nào" />
          <Link to="/cai-dat/vi" className="btn primary block"><Icon icon="➕" color="#ffffff" size={24} /> Thêm ví</Link>
        </section>
      )}
    </main>
  )
}
