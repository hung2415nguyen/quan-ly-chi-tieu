const items = [
  { icon: '👛', label: 'Ví / tài khoản' },
  { icon: '🏷️', label: 'Danh mục' },
  { icon: '🎯', label: 'Ngân sách' },
  { icon: '🔁', label: 'Giao dịch định kỳ' },
  { icon: '💾', label: 'Sao lưu & khôi phục' },
  { icon: '🔒', label: 'Khoá bằng mã PIN' },
]

export function SettingsPage() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>Cài đặt</h1>
      </header>
      <ul className="card list">
        {items.map((i) => (
          <li key={i.label} className="list-item">
            <span aria-hidden>{i.icon}</span>
            <span className="grow">{i.label}</span>
            <span className="muted">Sắp có</span>
          </li>
        ))}
      </ul>
      <p className="footnote">Dữ liệu chỉ lưu trên máy này.</p>
    </main>
  )
}
