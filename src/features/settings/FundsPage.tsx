import { useState } from 'react'
import { db, type Fund } from '../../data/db'
import { useCategories, useFundStatuses, useFunds } from '../../data/repo'
import { formatDateShort, formatMoney, today } from '../../shared/format'
import { MoneyField } from '../../shared/MoneyField'
import { ColorPicker, EmojiPicker, Icon, PageHeader, Sheet } from '../../shared/ui'

type Draft = Omit<Fund, 'id' | 'order'> & { id?: number }

export function FundsPage() {
  const funds = useFunds()
  const statuses = useFundStatuses() ?? []
  const categories = useCategories().filter((c) => c.type === 'expense')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState('')

  // A category can only belong to one fund, otherwise one purchase would count twice.
  const takenBy = new Map<number, Fund>()
  for (const f of funds) for (const c of f.categoryIds) takenBy.set(c, f)

  const open = (f?: Fund) => {
    setError('')
    setDraft(
      f
        ? { ...f, categoryIds: [...f.categoryIds] }
        : { name: '', icon: '🍜', color: '#f08c00', dailyAmount: 0, categoryIds: [], startDate: today(), resetMonthly: 1 },
    )
  }

  const toggleCat = (id: number) => {
    if (!draft) return
    const has = draft.categoryIds.includes(id)
    const categoryIds = has ? draft.categoryIds.filter((x) => x !== id) : [...draft.categoryIds, id]
    // Suggest name/icon from the first category picked
    const first = !draft.name && !has && draft.categoryIds.length === 0 ? categories.find((c) => c.id === id) : undefined
    setDraft({ ...draft, categoryIds, ...(first ? { name: first.name, icon: first.icon, color: first.color } : {}) })
  }

  const save = async () => {
    if (!draft) return
    const name = draft.name.trim()
    if (!name) return setError('Nhập tên quỹ')
    if (draft.dailyAmount <= 0) return setError('Nhập số tiền mỗi ngày')
    if (!draft.categoryIds.length) return setError('Chọn ít nhất 1 danh mục')
    const row = { ...draft, name }
    if (row.id != null) await db.funds.update(row.id, row)
    else {
      const order = funds.length ? Math.max(...funds.map((f) => f.order)) + 1 : 0
      delete row.id
      await db.funds.add({ ...row, order } as Fund)
    }
    setDraft(null)
  }

  const remove = async () => {
    if (draft?.id == null) return
    if (!confirm('Xoá quỹ này? (Giao dịch vẫn giữ nguyên)')) return
    await db.funds.delete(draft.id)
    setDraft(null)
  }

  return (
    <main className="page">
      <PageHeader title="Quỹ hằng ngày" back />
      <p className="muted">
        Mỗi quỹ có hạn mức mỗi ngày cho một vài danh mục. Hôm nay tiêu không hết thì phần dư cộng sang hôm sau; tiêu lố thì
        hôm sau bị trừ bớt.
      </p>

      {funds.length === 0 && (
        <section className="card">
          <p className="center-text">Chưa có quỹ nào.</p>
          <p className="muted center-text">VD: Ăn uống 60k/ngày, Xăng 10k/ngày.</p>
        </section>
      )}

      {funds.length > 0 && (
        <section className="card list">
          {funds.map((f) => {
            const s = statuses.find((x) => x.fund.id === f.id)
            return (
              <button key={f.id} className="list-item" onClick={() => open(f)}>
                <Icon icon={f.icon} color={f.color} />
                <span className="grow tx-main">
                  <span className="tx-title">{f.name}</span>
                  <span className="tx-sub">
                    {formatMoney(f.dailyAmount)}/ngày · {f.resetMonthly ? 'làm mới mỗi tháng' : 'cộng dồn mãi'}
                  </span>
                </span>
                {s && s.started && (
                  <span className={'tx-amount ' + (s.remaining < 0 ? 'expense' : 'income')}>{formatMoney(s.remaining)}</span>
                )}
              </button>
            )
          })}
        </section>
      )}

      <button className="btn primary block" onClick={() => open()}>+ Thêm quỹ</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id != null ? 'Sửa quỹ' : 'Quỹ mới'}>
        {draft && (
          <div className="form">
            <div className="field">
              <span className="field-label">Tính cho danh mục</span>
              <div className="chips">
                {categories.map((c) => {
                  const owner = takenBy.get(c.id)
                  const blocked = owner != null && owner.id !== draft.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={'chip' + (draft.categoryIds.includes(c.id) ? ' on' : '')}
                      disabled={blocked}
                      title={blocked ? `Đã thuộc quỹ ${owner.name}` : undefined}
                      onClick={() => toggleCat(c.id)}
                    >
                      {c.icon} {c.name}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="preview-row">
              <Icon icon={draft.icon} color={draft.color} size={48} />
              <input
                className="grow"
                value={draft.name}
                maxLength={30}
                placeholder="Tên quỹ"
                aria-label="Tên quỹ"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <label className="field">
              <span className="field-label">Được tiêu mỗi ngày</span>
              <MoneyField value={draft.dailyAmount} placeholder="VD: 60k" onChange={(dailyAmount) => setDraft({ ...draft, dailyAmount })} />
            </label>
            {draft.dailyAmount > 0 && (
              <p className="muted">≈ {formatMoney(draft.dailyAmount * 30)} / 30 ngày</p>
            )}
            <label className="field">
              <span className="field-label">Bắt đầu tính từ ngày</span>
              <input type="date" value={draft.startDate} onChange={(e) => e.target.value && setDraft({ ...draft, startDate: e.target.value })} />
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                checked={!!draft.resetMonthly}
                onChange={(e) => setDraft({ ...draft, resetMonthly: e.target.checked ? 1 : 0 })}
              />
              <span>Làm mới đầu mỗi tháng (tắt = tiền dư/lố cộng dồn mãi)</span>
            </label>
            {draft.id != null && (
              <p className="muted">Đang tính từ {formatDateShort(statuses.find((s) => s.fund.id === draft.id)?.periodStart ?? draft.startDate)}.</p>
            )}
            <div className="field">
              <span className="field-label">Biểu tượng</span>
              <EmojiPicker value={draft.icon} onChange={(icon) => setDraft({ ...draft, icon })} />
            </div>
            <div className="field">
              <span className="field-label">Màu</span>
              <ColorPicker value={draft.color} onChange={(color) => setDraft({ ...draft, color })} />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button className="btn primary block" onClick={save}>Lưu</button>
            {draft.id != null && <button className="btn danger block" onClick={remove}>Xoá quỹ</button>}
          </div>
        )}
      </Sheet>
    </main>
  )
}
