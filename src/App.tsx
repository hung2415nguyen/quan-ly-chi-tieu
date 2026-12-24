import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { TransactionsPage } from './features/transactions/TransactionsPage'
import { AddTransactionPage } from './features/add_transaction/AddTransactionPage'
import { ReportsPage } from './features/reports/ReportsPage'
import { SettingsPage } from './features/settings/SettingsPage'

const tabs = [
  { to: '/', label: 'Tổng quan', icon: '🏠' },
  { to: '/giao-dich', label: 'Giao dịch', icon: '📒' },
  { to: '/bao-cao', label: 'Báo cáo', icon: '📊' },
  { to: '/cai-dat', label: 'Cài đặt', icon: '⚙️' },
]

function TabBar() {
  const navigate = useNavigate()
  const item = (t: (typeof tabs)[number]) => (
    <NavLink key={t.to} to={t.to} end className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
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

export default function App() {
  return (
    <HashRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/giao-dich" element={<TransactionsPage />} />
          <Route path="/bao-cao" element={<ReportsPage />} />
          <Route path="/cai-dat" element={<SettingsPage />} />
          <Route path="/them" element={<AddTransactionPage />} />
        </Routes>
        <Routes>
          <Route path="/them" element={null} />
          <Route path="*" element={<TabBar />} />
        </Routes>
      </div>
    </HashRouter>
  )
}
