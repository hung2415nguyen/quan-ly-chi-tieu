import { Link } from 'react-router-dom'
import { useSetting } from '../../data/repo'
import { PageHeader } from '../../shared/ui'
import { UpdateButton } from '../../shared/update'

export function SettingsPage() {
  const pin = useSetting<string | null>('pinHash', null)
  const lastBackup = useSetting<string | null>('lastBackup', null)
  const items = [
    { to: 'vi', icon: '👛', label: 'Ví / tài khoản' },
    { to: 'danh-muc', icon: '🏷️', label: 'Danh mục' },
    { to: 'quy', icon: '🗓️', label: 'Quỹ hằng ngày' },
    { to: 'ngan-sach', icon: '🎯', label: 'Ngân sách tháng' },
    { to: 'dinh-ky', icon: '🔁', label: 'Giao dịch định kỳ' },
    {
      to: 'sao-luu',
      icon: '💾',
      label: 'Sao lưu & khôi phục',
      hint: lastBackup ? new Date(lastBackup).toLocaleDateString('vi-VN') : 'Chưa có',
    },
    { to: 'pin', icon: '🔒', label: 'Khoá bằng mã PIN', hint: pin ? 'Đang bật' : 'Tắt' },
  ]
  return (
    <main className="page">
      <PageHeader title="Cài đặt" />
      <nav className="card list">
        {items.map((i) => (
          <Link key={i.to} to={`/cai-dat/${i.to}`} className="list-item">
            <span aria-hidden>{i.icon}</span>
            <span className="grow">{i.label}</span>
            {i.hint && <span className="muted">{i.hint}</span>}
            <span className="chev" aria-hidden>›</span>
          </Link>
        ))}
      </nav>
      <p className="footnote">
        Dữ liệu chỉ lưu trên máy này, không gửi đi đâu.
        <br />
        Nhớ sao lưu định kỳ để không mất dữ liệu.
      </p>
      <UpdateButton />
      <p className="footnote">Quản Lý Chi Tiêu · v{__APP_VERSION__}</p>
    </main>
  )
}
