import { useEffect, useState, type FormEvent } from 'react'
import {
  connect,
  disconnect,
  errorText,
  listBackups,
  pushThisPhone,
  restore,
  useCloudState,
  type CloudBackup,
  type CloudState,
  type Problem,
} from '../../data/cloud/sync'

const MIN_PASSWORD = 10
const time = (ms: number) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

export function CloudBackupCard() {
  const state = useCloudState()
  if (state === undefined) return null
  return <section className="card">{state && state.problem !== 'login' ? <Connected state={state} /> : <LoginForm expired={!!state} />}</section>
}

function LoginForm({ expired }: { expired: boolean }) {
  const [create, setCreate] = useState(!expired)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) return setError('Nhập email')
    if (create && password.length < MIN_PASSWORD) return setError(`Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự`)
    if (!password) return setError('Nhập mật khẩu')
    if (create && password !== again) return setError('Hai lần nhập mật khẩu không giống nhau')
    setBusy(true)
    try {
      await connect(email, password, create)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div>
        <p className="card-title cloud-title">☁️ Tự động sao lưu</p>
        <p className="muted">
          {expired
            ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục tự sao lưu.'
            : 'Đăng nhập một lần, sau đó app tự sao lưu mỗi khi có thay đổi. Dữ liệu được mã hoá trước khi rời máy.'}
        </p>
      </div>
      <div className="segmented two">
        <button type="button" className={create ? 'on' : ''} onClick={() => setCreate(true)}>Tạo tài khoản</button>
        <button type="button" className={create ? '' : 'on'} onClick={() => setCreate(false)}>Đăng nhập</button>
      </div>
      <label className="field">
        <span className="field-label">Email</span>
        <input type="email" name="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span className="field-label">Mật khẩu</span>
        <input
          type="password"
          name="password"
          autoComplete={create ? 'new-password' : 'current-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {create && (
        <>
          <label className="field">
            <span className="field-label">Nhập lại mật khẩu</span>
            <input type="password" name="password2" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          </label>
          <p className="muted">
            ⚠️ <b>Quên mật khẩu là không ai mở được bản sao lưu.</b> Khi iPhone hỏi lưu mật khẩu, hãy bấm Lưu. Đừng dùng lại mật khẩu của nơi khác.
          </p>
        </>
      )}
      {error && <p className="expense" role="alert">{error}</p>}
      <button className="btn primary block" disabled={busy}>
        {busy ? 'Đang xử lý…' : create ? 'Tạo tài khoản và bật tự sao lưu' : 'Đăng nhập'}
      </button>
    </form>
  )
}

const PROBLEM_TEXT: Record<Problem, string> = {
  choose: 'Trên mạng có bản sao lưu không phải do máy này tạo. Chọn dữ liệu bạn muốn giữ, trước đó app tạm ngưng tự sao lưu.',
  empty: 'Máy này không còn giao dịch nào, nên app chưa ghi đè lên bản sao lưu cũ. Chọn dữ liệu bạn muốn giữ.',
  denied: 'Máy chủ từ chối lưu. Phần Rules trong Firestore chưa đúng.',
  login: '',
  other: 'Lần sao lưu vừa rồi bị lỗi. App sẽ tự thử lại.',
}

function Connected({ state }: { state: CloudState }) {
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [list, setList] = useState<CloudBackup[] | null>(null)
  const mustChoose = state.problem === 'choose' || state.problem === 'empty'

  const run = async (label: string, fn: () => Promise<string>) => {
    setBusy(label)
    setMsg('')
    try {
      setMsg(await fn())
    } catch (e) {
      setMsg('❌ ' + errorText(e))
    } finally {
      setBusy('')
    }
  }

  useEffect(() => {
    if (mustChoose) listBackups().then(setList, (e) => setMsg('❌ ' + errorText(e)))
  }, [mustChoose])

  const push = () => {
    if (mustChoose && !confirm('Bản mới nhất trên mạng sẽ được THAY bằng dữ liệu trên máy này. Tiếp tục?')) return
    void run('push', async () => {
      await pushThisPhone()
      setList(null)
      return '✅ Đã sao lưu.'
    })
  }

  const doRestore = (b: CloudBackup) => {
    if (!confirm(`Dữ liệu trên máy này sẽ được THAY bằng bản lúc ${time(b.at)}. Tiếp tục?`)) return
    void run('restore', async () => {
      const n = await restore(b.slot)
      setList(null)
      return `✅ Đã khôi phục ${n} giao dịch.`
    })
  }

  const logout = () => {
    if (!confirm('Ngưng tự sao lưu trên máy này? Dữ liệu trên máy và bản sao lưu trên mạng đều được giữ lại.')) return
    void run('logout', async () => {
      await disconnect()
      return ''
    })
  }

  return (
    <div className="form">
      <div>
        <p className="card-title cloud-title">☁️ Tự động sao lưu {state.problem ? <span className="expense">cần xem lại</span> : <span className="income">đang bật</span>}</p>
        <p className="muted">{state.email}</p>
        <p className="muted">
          Lần gần nhất: {state.lastAt ? time(state.lastAt) : 'chưa có'}
          {state.pendingSince && !state.problem ? ' · đang chờ gửi thay đổi mới' : ''}
        </p>
      </div>
      {state.problem && <p role="alert">{PROBLEM_TEXT[state.problem]}</p>}

      {list && (
        <div className="cloud-list">
          <p className="field-label">Khôi phục từ bản trên mạng</p>
          {list.length === 0 && <p className="muted">Chưa có bản nào.</p>}
          {list.map((b) => (
            <button key={b.slot} className="btn block" disabled={!!busy} onClick={() => doRestore(b)}>
              {time(b.at)}{b.latest ? ' (mới nhất)' : ''}
            </button>
          ))}
        </div>
      )}

      <button className={'btn block' + (mustChoose ? '' : ' primary')} disabled={!!busy} onClick={push}>
        {busy === 'push' ? 'Đang sao lưu…' : mustChoose ? 'Giữ dữ liệu trên máy này' : 'Sao lưu ngay'}
      </button>
      {!list && (
        <button
          className="btn block"
          disabled={!!busy}
          onClick={() => run('list', async () => {
            setList(await listBackups())
            return ''
          })}
        >
          Khôi phục từ bản trên mạng
        </button>
      )}
      {busy === 'restore' && <p className="center-text">Đang khôi phục…</p>}
      {msg && <p className="center-text" role="status">{msg}</p>}
      <button className="link danger cloud-logout" disabled={!!busy} onClick={logout}>Đăng xuất, ngưng tự sao lưu</button>
    </div>
  )
}
