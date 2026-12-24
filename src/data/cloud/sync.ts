import Dexie, { type EntityTable } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { exportBackup, importBackup, type BackupFile } from '../repo'
import { decryptText, deriveSecrets, encryptText, normalizeEmail, sha256 } from './crypto'
import type { RemoteMeta } from './remote'

/** 'choose' = the cloud holds data this phone didn't write, so the user must pick a side. */
export type Problem = 'choose' | 'login' | 'denied' | 'empty' | 'other'

export interface CloudState {
  id: 'me'
  uid: string
  email: string
  key: CryptoKey // non-extractable
  rev: string | null // cloud revision this phone last wrote or restored
  hash: string | null // content of that revision
  count: number // transactions in it
  lastAt: number | null
  pendingSince: number | null // local changes not uploaded since
  problem: Problem | null
}

// Separate database: device-specific, must not end up in backups or be replaced by a restore.
const cloudDb = new Dexie('quan-ly-chi-tieu-cloud') as Dexie & { state: EntityTable<CloudState, 'id'> }
cloudDb.version(1).stores({ state: '&id' })

const loadRemote = () => import('./remote')
const getState = () => cloudDb.state.get('me')
const patch = (p: Partial<CloudState>) => cloudDb.state.update('me', p)

/** undefined while loading, null when automatic backup is off. */
export function useCloudState(): CloudState | null | undefined {
  return useLiveQuery(async () => (await getState()) ?? null)
}

const codeOf = (e: unknown) => String((e as { code?: string })?.code ?? '').replace(/^(auth|firestore)\//, '')

const isOffline = (e: unknown) =>
  !navigator.onLine || e instanceof TypeError || ['network-request-failed', 'unavailable', 'deadline-exceeded'].includes(codeOf(e))

function problemOf(e: unknown): Problem {
  const code = codeOf(e)
  if (code === 'permission-denied') return 'denied'
  if (['user-token-expired', 'user-disabled', 'user-not-found', 'invalid-user-token', 'unauthenticated'].includes(code)) return 'login'
  return 'other'
}

export function errorText(e: unknown): string {
  if (isOffline(e)) return 'Không kết nối được. Hãy kiểm tra mạng rồi thử lại.'
  switch (codeOf(e)) {
    case 'email-already-in-use':
      return 'Email này đã có tài khoản. Hãy chọn Đăng nhập.'
    case 'invalid-credential':
    case 'user-not-found':
    case 'wrong-password':
      return 'Sai email hoặc mật khẩu.'
    case 'invalid-email':
      return 'Email không hợp lệ.'
    case 'too-many-requests':
      return 'Thử sai quá nhiều lần. Hãy đợi vài phút.'
    case 'permission-denied':
      return 'Máy chủ từ chối. Phần Rules trong Firestore chưa đúng.'
  }
  return (e as Error)?.message || 'Có lỗi xảy ra'
}

async function snapshot() {
  const file = await exportBackup()
  return { text: JSON.stringify(file), hash: await sha256(JSON.stringify(file.data)), count: file.data.transactions.length }
}

// One cloud operation at a time, so a restore can't interleave with an upload.
let queue: Promise<unknown> = Promise.resolve()
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn)
  queue = run.catch(() => {})
  return run
}

async function pushIfChanged(force: boolean) {
  const s = await getState()
  if (!s || (!force && (s.problem === 'choose' || s.problem === 'login'))) return
  const snap = await snapshot()
  if (!force && snap.hash === s.hash) {
    if (s.pendingSince || s.problem) await patch({ pendingSince: null, problem: null })
    return
  }
  // Never replace a real backup with nothing unless the user asked for it.
  if (!force && snap.count === 0 && s.count > 0) return void (await patch({ problem: 'empty' }))
  if (!s.pendingSince) await patch({ pendingSince: Date.now() })
  try {
    const remote = await loadRemote()
    if ((await remote.currentUid()) !== s.uid) return void (await patch({ problem: 'login' }))
    const expected = force ? ((await remote.fetchMeta(s.uid))?.rev ?? null) : s.rev
    const done = await remote.upload(s.uid, await encryptText(s.key, snap.text), expected)
    await patch({ rev: done.rev, lastAt: done.at, hash: snap.hash, count: snap.count, pendingSince: null, problem: null })
  } catch (e) {
    if (e instanceof (await loadRemote()).ConflictError) await patch({ problem: 'choose' })
    else if (!isOffline(e)) await patch({ problem: problemOf(e) })
    if (force) throw e
  }
}

const syncNow = () => exclusive(() => pushIfChanged(false)).catch(() => {})

/** Back up what is on this phone, replacing the cloud's latest copy whatever it holds. */
export const pushThisPhone = () => exclusive(() => pushIfChanged(true))

/** Returns true when the account already holds a backup and the user must choose. */
export async function connect(emailInput: string, password: string, create: boolean): Promise<boolean> {
  const email = normalizeEmail(emailInput)
  const { loginSecret, key } = await deriveSecrets(email, password)
  const hasBackup = await exclusive(async () => {
    const remote = await loadRemote()
    const uid = await remote.login(email, loginSecret, create)
    const meta = await remote.fetchMeta(uid)
    const old = await getState()
    // Signing in again on the phone that wrote the last backup needs no choice.
    const known = old?.uid === uid && meta != null && old.rev === meta.rev
    await cloudDb.state.put({
      id: 'me',
      uid,
      email,
      key,
      rev: known ? old.rev : null,
      hash: known ? old.hash : null,
      count: known ? old.count : 0,
      lastAt: known ? old.lastAt : null,
      pendingSince: null,
      problem: meta && !known ? 'choose' : null,
    })
    return meta != null && !known
  })
  if (!hasBackup) await syncNow()
  return hasBackup
}

/** Stop backing up from this phone. Data on the phone and backups in the cloud both stay. */
export function disconnect() {
  return exclusive(async () => {
    await cloudDb.state.clear()
    await (await loadRemote()).logout()
  })
}

export interface CloudBackup {
  slot: string
  at: number
  chunks: number
  latest: boolean
}

export async function listBackups(): Promise<CloudBackup[]> {
  const s = await getState()
  if (!s) return []
  const meta: RemoteMeta | null = await (await loadRemote()).fetchMeta(s.uid)
  if (!meta) return []
  return Object.entries(meta.slots)
    .map(([slot, v]) => ({ slot, ...v, latest: slot === meta.latest }))
    .sort((a, b) => b.at - a.at)
}

/** Replaces the data on this phone. Returns how many transactions were restored. */
export function restore(slot: string): Promise<number> {
  return exclusive(async () => {
    const s = await getState()
    if (!s) throw new Error('Chưa đăng nhập')
    const remote = await loadRemote()
    const meta = await remote.fetchMeta(s.uid)
    const info = meta?.slots[slot]
    if (!meta || !info) throw new Error('Không tìm thấy bản sao lưu')
    const bytes = await remote.download(s.uid, slot, info.chunks)
    let file: BackupFile
    try {
      file = JSON.parse(await decryptText(s.key, bytes)) as BackupFile
    } catch {
      throw new Error('Không mở được bản sao lưu này')
    }
    await importBackup(file)
    const snap = await snapshot()
    // An older copy differs from the cloud's latest: leave the hash empty so it is uploaded as the new latest.
    const isLatest = slot === meta.latest
    await patch({
      rev: meta.rev,
      hash: isLatest ? snap.hash : null,
      count: snap.count,
      lastAt: meta.slots[meta.latest].at,
      pendingSince: null,
      problem: null,
    })
    if (!isLatest) setTimeout(syncNow)
    return snap.count
  })
}

const DEBOUNCE_MS = 3000

export function startAutoBackup() {
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(syncNow, DEBOUNCE_MS)
  }
  // Compares content on every trigger, so a change made offline or just before the app was closed is still caught later.
  Dexie.on('storagemutated', (parts) => {
    if (Object.keys(parts).some((k) => k.startsWith(`idb://${db.name}/`))) soon()
  })
  window.addEventListener('online', soon)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(timer)
      void syncNow()
    } else soon()
  })
  soon()
}
