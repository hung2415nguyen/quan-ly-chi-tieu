import { useState, useSyncExternalStore } from 'react'

// The service worker serves the cached app first, so a freshly deployed version only
// shows after a reload. iOS often resumes the app without reloading, hence the explicit
// checks and the "new version" banner here.

let ready = false
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

const CHECK_EVERY_MS = 60_000
let lastCheck = 0

async function autoCheck() {
  if (document.visibilityState !== 'visible' || Date.now() - lastCheck < CHECK_EVERY_MS) return
  lastCheck = Date.now()
  try {
    await (await navigator.serviceWorker.getRegistration())?.update()
  } catch {
    // offline: try again next time
  }
}

export function startUpdateWatcher() {
  if (!('serviceWorker' in navigator)) return
  // No controller yet = first install, which is not an update.
  let hadController = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      ready = true
      listeners.forEach((l) => l())
    }
    hadController = true
  })
  document.addEventListener('visibilitychange', autoCheck)
  window.addEventListener('load', () => void autoCheck())
}

function useUpdateReady() {
  return useSyncExternalStore(subscribe, () => ready)
}

export function UpdateBanner() {
  if (!useUpdateReady()) return null
  return (
    <button className="update-banner" onClick={() => location.reload()}>
      ✨ Có bản mới. <b>Bấm để cập nhật</b>
    </button>
  )
}

export function UpdateButton() {
  const isReady = useUpdateReady()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const check = async () => {
    if (isReady) return location.reload()
    setBusy(true)
    setMsg('')
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (!reg) return location.reload()
      await reg.update()
      if (reg.installing || reg.waiting) setMsg('Đang tải bản mới, chờ thông báo ở đầu màn hình…')
      else if (!ready) setMsg('Bạn đang dùng bản mới nhất.')
    } catch {
      setMsg('Không kiểm tra được. Hãy xem lại kết nối mạng.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button className="btn block" disabled={busy} onClick={check}>
        {isReady ? 'Cập nhật ngay' : busy ? 'Đang kiểm tra…' : 'Kiểm tra bản mới'}
      </button>
      {msg && !isReady && <p className="footnote" role="status">{msg}</p>}
    </>
  )
}
