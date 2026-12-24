// Firebase access. Loaded on demand (see sync.ts) so the app starts without it.
import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { Bytes, connectFirestoreEmulator, doc, getDoc, getFirestore, runTransaction } from 'firebase/firestore/lite'

// Public identifiers, not secrets: access is controlled by firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyA007uREYFr_jccK1s0NdqP5tGH3tjbf84',
  authDomain: 'quan-ly-chi-tieu-8da46.firebaseapp.com',
  projectId: 'quan-ly-chi-tieu-8da46',
  appId: '1:531098409264:web:c1bbcc8ed8275b2f7bd0f5',
})
const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence })
const store = getFirestore(app)

if (import.meta.env.DEV) {
  // Never touch the real project from a dev server.
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(store, '127.0.0.1', 8080)
}

const CHUNK = 900_000 // a Firestore document holds at most 1 MiB

export interface Slot {
  at: number
  chunks: number
}

/** users/{uid}: which backups exist. One slot per weekday, so a week of history is kept. */
export interface RemoteMeta {
  rev: string // changes with every upload; lets a device notice that another one has written
  latest: string
  slots: Record<string, Slot>
}

export class ConflictError extends Error {}

const metaRef = (uid: string) => doc(store, 'users', uid)
const chunkRef = (uid: string, slot: string, i: number) => doc(store, 'users', uid, 'backups', `${slot}-${i}`)

export async function login(email: string, secret: string, create: boolean): Promise<string> {
  const res = await (create ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, secret)
  return res.user.uid
}

export async function currentUid(): Promise<string | null> {
  await auth.authStateReady()
  return auth.currentUser?.uid ?? null
}

export function logout() {
  return signOut(auth)
}

export async function fetchMeta(uid: string): Promise<RemoteMeta | null> {
  const snap = await getDoc(metaRef(uid))
  return snap.exists() ? (snap.data() as RemoteMeta) : null
}

/** Writes all parts and the index in one step. Throws ConflictError if the cloud is not at expectedRev. */
export async function upload(uid: string, data: Uint8Array<ArrayBuffer>, expectedRev: string | null): Promise<{ rev: string; at: number }> {
  const at = Date.now()
  const rev = crypto.randomUUID()
  const slot = 'd' + new Date(at).getDay()
  const chunks = Math.ceil(data.length / CHUNK)
  await runTransaction(store, async (t) => {
    const snap = await t.get(metaRef(uid))
    const meta = snap.exists() ? (snap.data() as RemoteMeta) : null
    if ((meta?.rev ?? null) !== expectedRev) throw new ConflictError()
    for (let i = 0; i < chunks; i++) {
      t.set(chunkRef(uid, slot, i), { rev, data: Bytes.fromUint8Array(data.slice(i * CHUNK, (i + 1) * CHUNK)) })
    }
    t.set(metaRef(uid), { rev, latest: slot, slots: { ...meta?.slots, [slot]: { at, chunks } } } satisfies RemoteMeta)
  })
  return { rev, at }
}

export async function download(uid: string, slot: string, chunks: number): Promise<Uint8Array<ArrayBuffer>> {
  const snaps = await Promise.all(Array.from({ length: chunks }, (_, i) => getDoc(chunkRef(uid, slot, i))))
  const parts = snaps.map((s) => {
    if (!s.exists()) throw new Error('Bản sao lưu bị thiếu dữ liệu')
    return (s.data().data as Bytes).toUint8Array()
  })
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let pos = 0
  for (const p of parts) {
    out.set(p, pos)
    pos += p.length
  }
  return out
}
