import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { db, type TxType } from '../../data/db'
import { deleteTransaction, saveTransaction, setSetting, useCategories, useFundStatuses, useWallets } from '../../data/repo'
import { formatMoney, formatNumber, today } from '../../shared/format'
import { Icon } from '../../shared/ui'

const kinds: { id: TxType; label: string }[] = [
  { id: 'expense', label: 'Chi' },
  { id: 'income', label: 'Thu' },
  { id: 'transfer', label: 'Chuyển' },
]

const MAX = 999_999_999_999

export function AddTransactionPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id: idParam } = useParams()
  const editId = idParam ? Number(idParam) : undefined

  const wallets = useWallets()
  const categories = useCategories()
  const fundStatuses = useFundStatuses()

  const [loaded, setLoaded] = useState(editId == null)
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState<number>()
  const [walletId, setWalletId] = useState<number>()
  const [toWalletId, setToWalletId] = useState<number>()
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const goBack = () => (location.key === 'default' ? navigate('/', { replace: true }) : navigate(-1))

  // Load existing transaction or remembered defaults
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (editId != null) {
        const t = await db.transactions.get(editId)
        if (cancelled) return
        if (!t) return navigate('/giao-dich', { replace: true })
        setType(t.type)
        setAmount(t.amount)
        setCategoryId(t.categoryId)
        setWalletId(t.walletId)
        setToWalletId(t.toWalletId)
        setDate(t.date)
        setNote(t.note)
        setLoaded(true)
      } else {
        const last = (await db.settings.get('lastWalletId'))?.value as number | undefined
        if (!cancelled && last) setWalletId(last)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [editId, navigate])

  // Fall back to first wallet once wallets load
  useEffect(() => {
    if (!wallets.length) return
    if (walletId == null || !wallets.some((w) => w.id === walletId)) setWalletId(wallets[0].id)
  }, [wallets, walletId])

  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type])

  const changeType = (t: TxType) => {
    setType(t)
    setCategoryId(undefined)
    setError('')
  }

  const press = (k: string) => {
    setError('')
    if (k === '⌫') return setAmount((a) => Math.floor(a / 10))
    if (k === 'C') return setAmount(0)
    const mult = k === '000' ? 1000 : 10
    const digit = k === '000' ? 0 : Number(k)
    setAmount((a) => {
      const n = a * mult + digit
      return n > MAX ? a : n
    })
  }

  const save = async () => {
    if (amount <= 0) return setError('Nhập số tiền')
    if (walletId == null) return setError('Chọn ví')
    if (type === 'transfer') {
      if (toWalletId == null) return setError('Chọn ví nhận')
      if (toWalletId === walletId) return setError('Ví nhận phải khác ví chuyển')
    } else if (categoryId == null) {
      return setError('Chọn danh mục')
    }
    await saveTransaction({ id: editId, type, amount, walletId, toWalletId, categoryId, date, note })
    await setSetting('lastWalletId', walletId)
    goBack()
  }

  const remove = async () => {
    if (editId == null) return
    if (!confirm('Xoá giao dịch này?')) return
    await deleteTransaction(editId)
    goBack()
  }

  // Show today's daily-fund balance for the picked category (new expenses dated today only).
  const fund =
    editId == null && type === 'expense' && categoryId != null && date === today()
      ? fundStatuses?.find((s) => s.started && s.fund.categoryIds.includes(categoryId))
      : undefined
  const after = fund ? fund.remaining - amount : 0

  if (!loaded) return <main className="page" />

  return (
    <main className="add-page">
      <div className="add-scroll">
        <header className="page-header row">
          <button className="link" onClick={goBack}>Huỷ</button>
          <h1 className="center">{editId != null ? 'Sửa giao dịch' : 'Thêm giao dịch'}</h1>
          <span className="spacer">
            {editId != null && (
              <button className="link danger" onClick={remove}>Xoá</button>
            )}
          </span>
        </header>

        <div className="segmented" role="tablist">
          {kinds.map((k) => (
            <button
              key={k.id}
              role="tab"
              aria-selected={type === k.id}
              className={type === k.id ? 'on ' + k.id : ''}
              onClick={() => changeType(k.id)}
            >
              {k.label}
            </button>
          ))}
        </div>

        <p className={'big-amount ' + type} aria-live="polite">
          {formatNumber(amount)} <span className="big-currency">₫</span>
        </p>

        <section className="field-row">
          <input
            type="date"
            className="date-input"
            aria-label="Ngày"
            value={date}
            max="2100-12-31"
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
          <input
            className="grow"
            aria-label="Ghi chú"
            value={note}
            maxLength={120}
            placeholder="Ghi chú"
            enterKeyHint="done"
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onChange={(e) => setNote(e.target.value)}
          />
        </section>

        {type !== 'transfer' ? (
          <section>
            <p className="field-label">Danh mục</p>
            <div className="cat-grid">
              {cats.map((c) => (
                <button
                  key={c.id}
                  className={'cat-btn' + (categoryId === c.id ? ' on' : '')}
                  style={categoryId === c.id ? { borderColor: c.color, background: c.color + '1a' } : undefined}
                  onClick={() => {
                    setCategoryId(c.id)
                    setError('')
                  }}
                >
                  <Icon icon={c.icon} color={c.color} size={36} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <p className="field-label">{type === 'transfer' ? 'Từ ví' : 'Ví'}</p>
          <div className="chips">
            {wallets.map((w) => (
              <button key={w.id} className={'chip' + (walletId === w.id ? ' on' : '')} onClick={() => setWalletId(w.id)}>
                {w.icon} {w.name}
              </button>
            ))}
          </div>
        </section>

        {type === 'transfer' && (
          <section>
            <p className="field-label">Đến ví</p>
            <div className="chips">
              {wallets.map((w) => (
                <button
                  key={w.id}
                  className={'chip' + (toWalletId === w.id ? ' on' : '')}
                  disabled={w.id === walletId}
                  onClick={() => setToWalletId(w.id)}
                >
                  {w.icon} {w.name}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="keypad-wrap">
        {error && <p className="form-error" role="alert">{error}</p>}
        {!error && fund && (
          <p className={'fund-hint' + (after < 0 ? ' over' : '')}>
            {fund.fund.icon} Quỹ {fund.fund.name} hôm nay còn <b>{formatMoney(fund.remaining)}</b>
            {amount > 0 && (after >= 0 ? <> → sau khoản này còn <b>{formatMoney(after)}</b></> : <> → sẽ lố <b>{formatMoney(-after)}</b></>)}
          </p>
        )}
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) => (
            <button key={k} className="key" onClick={() => press(k)} aria-label={k === '⌫' ? 'Xoá số' : k}>
              {k}
            </button>
          ))}
        </div>
        <button className={'save-btn ' + type} onClick={save}>Lưu</button>
      </div>
    </main>
  )
}
