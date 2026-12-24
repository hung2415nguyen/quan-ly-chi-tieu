import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Kind = 'chi' | 'thu' | 'chuyen'
const kinds: { id: Kind; label: string }[] = [
  { id: 'chi', label: 'Chi' },
  { id: 'thu', label: 'Thu' },
  { id: 'chuyen', label: 'Chuyển' },
]

export function AddTransactionPage() {
  const navigate = useNavigate()
  const [kind, setKind] = useState<Kind>('chi')

  return (
    <main className="page add-page">
      <header className="page-header row">
        <button className="link" onClick={() => navigate(-1)}>Huỷ</button>
        <h1 className="center">Thêm giao dịch</h1>
        <span className="spacer" />
      </header>
      <div className="segmented" role="tablist">
        {kinds.map((k) => (
          <button
            key={k.id}
            role="tab"
            aria-selected={kind === k.id}
            className={kind === k.id ? 'on ' + k.id : ''}
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <p className={'big-amount ' + kind}>0 ₫</p>
      <p className="footnote">Bàn phím số, danh mục và ví sẽ có ở bước 3.</p>
    </main>
  )
}
