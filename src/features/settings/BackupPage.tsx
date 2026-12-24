import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { disconnect, useCloudState } from '../../data/cloud/sync'
import { db } from '../../data/db'
import { exportBackup, exportCsv, importBackup, setSetting, useSetting, type BackupFile } from '../../data/repo'
import { today } from '../../shared/format'
import { PageHeader } from '../../shared/ui'
import { CloudBackupCard } from './CloudBackupCard'

/** On iPhone the share sheet lets the user save to Files / iCloud Drive; elsewhere fall back to a download. */
async function shareOrDownload(name: string, content: string, mime: string) {
  const file = new File([content], name, { type: mime })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return true
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return true
}

export function BackupPage() {
  const cloud = useCloudState()
  const lastBackup = useSetting<string | null>('lastBackup', null)
  const count = useLiveQuery(() => db.transactions.count()) ?? 0
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const doBackup = async () => {
    const data = await exportBackup()
    const ok = await shareOrDownload(`chi-tieu-${today()}.json`, JSON.stringify(data), 'application/json')
    if (ok) {
      await setSetting('lastBackup', new Date().toISOString())
      setMsg('✅ Đã tạo file sao lưu.')
    }
  }

  const doCsv = async () => {
    await shareOrDownload(`chi-tieu-${today()}.csv`, await exportCsv(), 'text/csv')
  }

  const doImport = async (f: File | undefined) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text()) as BackupFile
      const n = data?.data?.transactions?.length ?? 0
      if (!confirm(`Khôi phục sẽ THAY THẾ toàn bộ dữ liệu hiện tại bằng file này (${n} giao dịch). Tiếp tục?`)) return
      await importBackup(data)
      setMsg(`✅ Đã khôi phục ${n} giao dịch.`)
    } catch (e) {
      setMsg('❌ ' + ((e as Error).message || 'File không hợp lệ'))
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const wipe = async () => {
    if (!confirm('Xoá TOÀN BỘ dữ liệu trên máy này (giao dịch, ví, danh mục…)? Không thể hoàn tác.')) return
    if (!confirm('Chắc chắn? Hãy sao lưu trước nếu cần.')) return
    // Sign out first, otherwise the empty app would be tied to the old backup.
    if (cloud) await disconnect().catch(() => {})
    await db.delete()
    location.reload()
  }

  return (
    <main className="page">
      <PageHeader title="Sao lưu & khôi phục" back />
      <CloudBackupCard />

      <section className="card">
        <p className="card-title">Sao lưu bằng file</p>
        <p>{cloud ? 'Trên máy này có' : 'Dữ liệu chỉ nằm trên máy này:'} {count} giao dịch.</p>
        <p className="muted">
          Lần tạo file gần nhất: {lastBackup ? new Date(lastBackup).toLocaleString('vi-VN') : 'chưa có'}
        </p>
        <p className="muted small-gap">
          Trên iPhone: bấm Sao lưu → chọn <b>Lưu vào Tệp</b> (iCloud Drive) để giữ file an toàn.
        </p>
      </section>

      <button className="btn block" onClick={doBackup}>💾 Sao lưu (file JSON)</button>
      <button className="btn block" onClick={() => fileRef.current?.click()}>📂 Khôi phục từ file</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => doImport(e.target.files?.[0])} />
      <button className="btn block" onClick={doCsv}>📄 Xuất CSV (mở bằng Excel / Numbers)</button>

      {msg && <p className="center-text">{msg}</p>}

      <div className="spacer-lg" />
      <button className="btn danger block" onClick={wipe}>Xoá toàn bộ dữ liệu</button>
    </main>
  )
}
