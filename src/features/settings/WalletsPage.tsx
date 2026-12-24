import { useState } from 'react'
import { db, type Wallet } from '../../data/db'
import { useBalances, useWallets } from '../../data/repo'
import { useDailyStatuses } from '../../data/daily'
import { BalanceTitle, HIDDEN_BALANCE, useBalanceVisible } from '../../shared/balancePrivacy'
import { formatMoney } from '../../shared/format'
import { MoneyField } from '../../shared/MoneyField'
import { ColorPicker, EmojiPicker, Icon, PageHeader, Sheet } from '../../shared/ui'

type Draft = { id?: number; name: string; icon: string; color: string; balance: number; archived: 0 | 1; dailyOff: 0 | 1 }

export function WalletsPage() {
  const wallets = useWallets(true)
  const balances = useBalances()
  const shown = useBalanceVisible()
  const daily = useDailyStatuses()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState('')

  const total = wallets.filter((w) => !w.archived).reduce((s, w) => s + (balances?.get(w.id) ?? 0), 0)

  const open = (w?: Wallet) => {
    setError('')
    setDraft(
      w
        ? { id: w.id, name: w.name, icon: w.icon, color: w.color, balance: balances?.get(w.id) ?? 0, archived: w.archived, dailyOff: w.dailyOff ?? 0 }
        : { name: '', icon: '💳', color: '#1c7ed6', balance: 0, archived: 0, dailyOff: 0 },
    )
  }

  const save = async () => {
    if (!draft) return
    const name = draft.name.trim()
    if (!name) return setError('Nhập tên ví')
    if (draft.id != null) {
      const w = await db.wallets.get(draft.id)
      if (!w) return
      // Keep history intact: shift initial balance so the current balance equals what the user typed.
      const current = balances?.get(draft.id) ?? w.initialBalance
      await db.wallets.update(draft.id, {
        name,
        icon: draft.icon,
        color: draft.color,
        archived: draft.archived,
        dailyOff: draft.dailyOff,
        initialBalance: w.initialBalance + (draft.balance - current),
      })
    } else {
      const order = wallets.length ? Math.max(...wallets.map((w) => w.order)) + 1 : 0
      await db.wallets.add({ name, icon: draft.icon, color: draft.color, initialBalance: draft.balance, archived: 0, dailyOff: draft.dailyOff, order } as Wallet)
    }
    setDraft(null)
  }

  const remove = async () => {
    if (draft?.id == null) return
    const used =
      (await db.transactions.where('walletId').equals(draft.id).count()) +
      (await db.transactions.where('toWalletId').equals(draft.id).count())
    if (used > 0) {
      if (confirm(`Ví này có ${used} giao dịch nên không xoá được. Ẩn ví đi?`)) {
        await db.wallets.update(draft.id, { archived: 1 })
        setDraft(null)
      }
      return
    }
    if (!confirm('Xoá ví này?')) return
    await db.wallets.delete(draft.id)
    setDraft(null)
  }

  return (
    <main className="page">
      <PageHeader title="Ví / tài khoản" back />
      <section className="card balance-card slim">
        <BalanceTitle />
        <p className="balance">{shown ? formatMoney(total) : HIDDEN_BALANCE}</p>
      </section>
      <section className="card list">
        {wallets.map((w) => (
          <button key={w.id} className={'list-item' + (w.archived ? ' dim' : '')} onClick={() => open(w)}>
            <Icon icon={w.icon} color={w.color} />
            <span className="grow tx-main">
              <span>
                {w.name}
                {w.archived ? <span className="muted"> · đã ẩn</span> : null}
              </span>
              {!w.archived && daily && (
                <span className="tx-sub">
                  {w.dailyOff ? 'Không đề xuất' : `Đề xuất ${formatMoney(daily.find((s) => s.wallet.id === w.id)?.suggested ?? 0)}/ngày`}
                </span>
              )}
            </span>
            <span className={shown && (balances?.get(w.id) ?? 0) < 0 ? 'expense' : ''}>
              {shown ? formatMoney(balances?.get(w.id) ?? 0) : HIDDEN_BALANCE}
            </span>
          </button>
        ))}
      </section>
      <button className="btn primary block" onClick={() => open()}>+ Thêm ví</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} onSave={save} error={error} title={draft?.id != null ? 'Sửa ví' : 'Ví mới'}>
        {draft && (
          <div className="form">
            <label className="field">
              <span className="field-label">Tên ví</span>
              <input value={draft.name} maxLength={40} placeholder="VD: Vietcombank" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">{draft.id != null ? 'Số dư hiện tại' : 'Số dư ban đầu'}</span>
              <MoneyField value={draft.balance} allowNegative onChange={(v) => setDraft({ ...draft, balance: v })} />
            </label>
            <label className="toggle">
              <input type="checkbox" role="switch" className="switch" checked={!draft.dailyOff} onChange={(e) => setDraft({ ...draft, dailyOff: e.target.checked ? 0 : 1 })} />
              <span>
                Đề xuất chi tiêu hằng ngày
                <br />
                <span className="muted">Tắt với ví cố định như tiền nhà, tiết kiệm</span>
              </span>
            </label>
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
                <span>Ẩn ví (không hiện khi thêm giao dịch)</span>
              </label>
            )}
            {draft.id != null && <button className="btn danger block" onClick={remove}>Xoá ví</button>}
          </div>
        )}
      </Sheet>
    </main>
  )
}
