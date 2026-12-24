import { useState } from 'react'
import { db, type Category, type CatType } from '../../data/db'
import { useCategories } from '../../data/repo'
import { ColorPicker, EmojiPicker, Icon, PageHeader, Sheet } from '../../shared/ui'

type Draft = { id?: number; name: string; icon: string; color: string; type: CatType; archived: 0 | 1 }

export function CategoriesPage() {
  const [kind, setKind] = useState<CatType>('expense')
  const all = useCategories(true)
  const list = all.filter((c) => c.type === kind)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState('')

  const open = (c?: Category) => {
    setError('')
    setDraft(c ? { ...c } : { name: '', icon: kind === 'expense' ? '📦' : '💰', color: '#868e96', type: kind, archived: 0 })
  }

  const save = async () => {
    if (!draft) return
    const name = draft.name.trim()
    if (!name) return setError('Nhập tên danh mục')
    if (draft.id != null) {
      await db.categories.update(draft.id, { name, icon: draft.icon, color: draft.color, archived: draft.archived })
    } else {
      const order = all.length ? Math.max(...all.map((c) => c.order)) + 1 : 0
      await db.categories.add({ name, icon: draft.icon, color: draft.color, type: draft.type, archived: 0, order } as Category)
    }
    setDraft(null)
  }

  const remove = async () => {
    if (draft?.id == null) return
    const used = await db.transactions.where('categoryId').equals(draft.id).count()
    if (used > 0) {
      if (confirm(`Danh mục có ${used} giao dịch nên không xoá được. Ẩn danh mục đi?`)) {
        await db.categories.update(draft.id, { archived: 1 })
        setDraft(null)
      }
      return
    }
    if (!confirm('Xoá danh mục này?')) return
    const id = draft.id
    await db.transaction('rw', db.categories, db.budgets, db.funds, async () => {
      await db.categories.delete(id)
      await db.budgets.where('categoryId').equals(id).delete()
      await db.funds.toCollection().modify((f) => {
        f.categoryIds = f.categoryIds.filter((c) => c !== id)
      })
    })
    setDraft(null)
  }

  const move = async (c: Category, dir: -1 | 1) => {
    const i = list.findIndex((x) => x.id === c.id)
    const other = list[i + dir]
    if (!other) return
    await db.transaction('rw', db.categories, async () => {
      await db.categories.update(c.id, { order: other.order })
      await db.categories.update(other.id, { order: c.order })
    })
  }

  return (
    <main className="page">
      <PageHeader title="Danh mục" back />
      <div className="segmented two">
        <button className={kind === 'expense' ? 'on expense' : ''} onClick={() => setKind('expense')}>Chi</button>
        <button className={kind === 'income' ? 'on income' : ''} onClick={() => setKind('income')}>Thu</button>
      </div>
      <section className="card list">
        {list.map((c, i) => (
          <div key={c.id} className={'list-item' + (c.archived ? ' dim' : '')}>
            <button className="row-btn grow" onClick={() => open(c)}>
              <Icon icon={c.icon} color={c.color} />
              <span className="grow">
                {c.name}
                {c.archived ? <span className="muted"> · đã ẩn</span> : null}
              </span>
            </button>
            <button className="icon-btn" aria-label="Lên" disabled={i === 0} onClick={() => move(c, -1)}>↑</button>
            <button className="icon-btn" aria-label="Xuống" disabled={i === list.length - 1} onClick={() => move(c, 1)}>↓</button>
          </div>
        ))}
      </section>
      <button className="btn primary block" onClick={() => open()}>+ Thêm danh mục</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id != null ? 'Sửa danh mục' : 'Danh mục mới'}>
        {draft && (
          <div className="form">
            <div className="preview-row">
              <Icon icon={draft.icon} color={draft.color} size={48} />
              <input
                className="grow"
                value={draft.name}
                maxLength={30}
                placeholder="Tên danh mục"
                aria-label="Tên danh mục"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <div className="field">
              <span className="field-label">Biểu tượng</span>
              <EmojiPicker value={draft.icon} onChange={(icon) => setDraft({ ...draft, icon })} />
            </div>
            <div className="field">
              <span className="field-label">Màu</span>
              <ColorPicker value={draft.color} onChange={(color) => setDraft({ ...draft, color })} />
            </div>
            {draft.id != null && (
              <label className="toggle">
                <input type="checkbox" checked={!!draft.archived} onChange={(e) => setDraft({ ...draft, archived: e.target.checked ? 1 : 0 })} />
                <span>Ẩn danh mục</span>
              </label>
            )}
            {error && <p className="form-error">{error}</p>}
            <button className="btn primary block" onClick={save}>Lưu</button>
            {draft.id != null && <button className="btn danger block" onClick={remove}>Xoá danh mục</button>}
          </div>
        )}
      </Sheet>
    </main>
  )
}
