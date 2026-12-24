import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Frequency, type Recurring, type TxType } from '../../data/db'
import { processRecurring, useCategories, useMap, useWallets } from '../../data/repo'
import { formatDateShort, formatMoney, today } from '../../shared/format'
import { MoneyField } from '../../shared/MoneyField'
import { Icon, PageHeader, Sheet } from '../../shared/ui'

type Draft = Omit<Recurring, 'id'> & { id?: number }

const typeLabel: Record<TxType, string> = { expense: 'Chi', income: 'Thu', transfer: 'Chuyển' }

export function RecurringPage() {
  const items = useLiveQuery(() => db.recurring.orderBy('nextDate').toArray()) ?? []
  const wallets = useWallets()
  const allWallets = useWallets(true)
  const categories = useCategories()
  const catMap = useMap(useCategories(true))
  const walletMap = useMap(allWallets)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState('')

  const open = (r?: Recurring) => {
    setError('')
    setDraft(
      r
        ? { ...r }
        : { type: 'expense', amount: 0, walletId: wallets[0]?.id ?? 0, note: '', frequency: 'monthly', nextDate: today(), active: 1 },
    )
  }

  const save = async () => {
    if (!draft) return
    if (draft.amount <= 0) return setError('Nhập số tiền')
    if (!draft.walletId) return setError('Chọn ví')
    if (draft.type === 'transfer') {
      if (!draft.toWalletId || draft.toWalletId === draft.walletId) return setError('Chọn ví nhận khác ví chuyển')
    } else if (!draft.categoryId) return setError('Chọn danh mục')
    const row = { ...draft, note: draft.note.trim(), anchorDay: Number(draft.nextDate.slice(8, 10)) }
    if (row.type === 'transfer') delete row.categoryId
    else delete row.toWalletId
    if (row.id != null) await db.recurring.put(row as Recurring)
    else {
      delete row.id
      await db.recurring.add(row as Recurring)
    }
    setDraft(null)
    const n = await processRecurring()
    if (n > 0) alert(`Đã tạo ${n} giao dịch đến hạn.`)
  }

  const remove = async () => {
    if (draft?.id == null) return
    if (!confirm('Xoá khoản định kỳ này? (Các giao dịch đã tạo vẫn giữ nguyên)')) return
    await db.recurring.delete(draft.id)
    setDraft(null)
  }

  const cats = categories.filter((c) => c.type === draft?.type)

  return (
    <main className="page">
      <PageHeader title="Giao dịch định kỳ" back />
      <p className="muted">Tiền nhà, điện nước, lương, gói cước… App tự ghi khi đến ngày (lúc bạn mở app).</p>

      {items.length === 0 && <section className="card"><p className="muted center-text">Chưa có khoản định kỳ nào.</p></section>}
      {items.length > 0 && (
        <section className="card list">
          {items.map((r) => {
            const c = catMap.get(r.categoryId ?? -1)
            const title = r.type === 'transfer'
              ? `${walletMap.get(r.walletId)?.name ?? '?'} → ${walletMap.get(r.toWalletId ?? -1)?.name ?? '?'}`
              : (r.note || c?.name || 'Không rõ')
            return (
              <button key={r.id} className={'list-item' + (r.active ? '' : ' dim')} onClick={() => open(r)}>
                <Icon icon={r.type === 'transfer' ? '🔁' : (c?.icon ?? '❔')} color={c?.color ?? '#868e96'} />
                <span className="grow tx-main">
                  <span className="tx-title">{title}</span>
                  <span className="tx-sub">
                    {r.frequency === 'monthly' ? 'Hằng tháng' : 'Hằng tuần'} · {r.active ? `lần tới ${formatDateShort(r.nextDate)}` : 'tạm dừng'}
                  </span>
                </span>
                <span className={'tx-amount ' + r.type}>{formatMoney(r.amount)}</span>
              </button>
            )
          })}
        </section>
      )}
      <button className="btn primary block" onClick={() => open()} disabled={wallets.length === 0}>+ Thêm khoản định kỳ</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id != null ? 'Sửa khoản định kỳ' : 'Khoản định kỳ mới'}>
        {draft && (
          <div className="form">
            <div className="segmented">
              {(['expense', 'income', 'transfer'] as TxType[]).map((t) => (
                <button key={t} className={draft.type === t ? 'on ' + t : ''} onClick={() => setDraft({ ...draft, type: t, categoryId: undefined })}>
                  {typeLabel[t]}
                </button>
              ))}
            </div>
            <label className="field">
              <span className="field-label">Số tiền</span>
              <MoneyField value={draft.amount} onChange={(amount) => setDraft({ ...draft, amount })} />
            </label>
            {draft.type !== 'transfer' && (
              <label className="field">
                <span className="field-label">Danh mục</span>
                <select value={draft.categoryId ?? ''} onChange={(e) => setDraft({ ...draft, categoryId: Number(e.target.value) || undefined })}>
                  <option value="">— Chọn —</option>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </label>
            )}
            <label className="field">
              <span className="field-label">{draft.type === 'transfer' ? 'Từ ví' : 'Ví'}</span>
              <select value={draft.walletId} onChange={(e) => setDraft({ ...draft, walletId: Number(e.target.value) })}>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}
              </select>
            </label>
            {draft.type === 'transfer' && (
              <label className="field">
                <span className="field-label">Đến ví</span>
                <select value={draft.toWalletId ?? ''} onChange={(e) => setDraft({ ...draft, toWalletId: Number(e.target.value) || undefined })}>
                  <option value="">— Chọn —</option>
                  {wallets.filter((w) => w.id !== draft.walletId).map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}
                </select>
              </label>
            )}
            <div className="field-row">
              <label className="field grow">
                <span className="field-label">Lặp lại</span>
                <select value={draft.frequency} onChange={(e) => setDraft({ ...draft, frequency: e.target.value as Frequency })}>
                  <option value="monthly">Hằng tháng</option>
                  <option value="weekly">Hằng tuần</option>
                </select>
              </label>
              <label className="field grow">
                <span className="field-label">Lần tới</span>
                <input type="date" value={draft.nextDate} onChange={(e) => e.target.value && setDraft({ ...draft, nextDate: e.target.value })} />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Ghi chú</span>
              <input value={draft.note} maxLength={120} placeholder="VD: Tiền nhà" onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </label>
            <label className="toggle">
              <input type="checkbox" checked={!!draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked ? 1 : 0 })} />
              <span>Đang bật</span>
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn primary block" onClick={save}>Lưu</button>
            {draft.id != null && <button className="btn danger block" onClick={remove}>Xoá</button>}
          </div>
        )}
      </Sheet>
    </main>
  )
}
