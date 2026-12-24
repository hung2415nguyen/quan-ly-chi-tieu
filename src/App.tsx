import { useEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { processRecurring } from './data/repo'
import { AddTransactionPage } from './features/add_transaction/AddTransactionPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { LockScreen } from './features/lock/LockScreen'
import { getPinHash } from './features/lock/pin'
import { ReportsPage } from './features/reports/ReportsPage'
import { BackupPage } from './features/settings/BackupPage'
import { BudgetsPage } from './features/settings/BudgetsPage'
import { CategoriesPage } from './features/settings/CategoriesPage'
import { FundsPage } from './features/settings/FundsPage'
import { PinPage } from './features/settings/PinPage'
import { RecurringPage } from './features/settings/RecurringPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { WalletsPage } from './features/settings/WalletsPage'
import { UpdateBanner } from './shared/update'
import { TransactionsPage } from './features/transactions/TransactionsPage'

const tabs = [
  { to: '/', label: 'Tổng quan', icon: '🏠' },
  { to: '/giao-dich', label: 'Giao dịch', icon: '📒' },
  { to: '/bao-cao', label: 'Báo cáo', icon: '📊' },
  { to: '/cai-dat', label: 'Cài đặt', icon: '⚙️' },
]
const TAB_PATHS = new Set(tabs.map((t) => t.to))

const RELOCK_AFTER_MS = 60_000

function TabBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  if (!TAB_PATHS.has(pathname)) return null
  const item = (t: (typeof tabs)[number]) => (
    <NavLink key={t.to} to={t.to} end replace className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
      <span className="tab-icon" aria-hidden>{t.icon}</span>
      <span className="tab-label">{t.label}</span>
    </NavLink>
  )
  return (
    <nav className="tabbar">
      {item(tabs[0])}
      {item(tabs[1])}
      <button className="fab" aria-label="Thêm giao dịch" onClick={() => navigate('/them')}>+</button>
      {item(tabs[2])}
      {item(tabs[3])}
    </nav>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** 'checking' until we know whether a PIN is set. */
function useLock() {
  const [locked, setLocked] = useState<boolean | 'checking'>('checking')
  const hiddenAt = useRef<number | null>(null)

  useEffect(() => {
    getPinHash().then((h) => setLocked(!!h))
    const onVis = async () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now()
        return
      }
      processRecurring()
      if (hiddenAt.current && Date.now() - hiddenAt.current > RELOCK_AFTER_MS && (await getPinHash())) setLocked(true)
      hiddenAt.current = null
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return [locked, () => setLocked(false)] as const
}

export default function App() {
  const [locked, unlock] = useLock()

  useEffect(() => {
    processRecurring()
    // Ask the browser not to evict our data (helps on iOS when installed to Home Screen).
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  if (locked === 'checking') return null
  if (locked) return <LockScreen onUnlock={unlock} />

  return (
    <HashRouter>
      <ScrollTop />
      <UpdateBanner />
      <div className="app">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/giao-dich" element={<TransactionsPage />} />
          <Route path="/giao-dich/:id" element={<AddTransactionPage />} />
          <Route path="/them" element={<AddTransactionPage />} />
          <Route path="/bao-cao" element={<ReportsPage />} />
          <Route path="/cai-dat" element={<SettingsPage />} />
          <Route path="/cai-dat/vi" element={<WalletsPage />} />
          <Route path="/cai-dat/danh-muc" element={<CategoriesPage />} />
          <Route path="/cai-dat/ngan-sach" element={<BudgetsPage />} />
          <Route path="/cai-dat/quy" element={<FundsPage />} />
          <Route path="/cai-dat/dinh-ky" element={<RecurringPage />} />
          <Route path="/cai-dat/sao-luu" element={<BackupPage />} />
          <Route path="/cai-dat/pin" element={<PinPage />} />
          <Route path="*" element={<DashboardPage />} />
        </Routes>
        <TabBar />
      </div>
    </HashRouter>
  )
}
