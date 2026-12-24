// Everything leaves the phone encrypted. One password gives two independent secrets:
//  - loginSecret: sent to Firebase as the account password
//  - key: stays on the device and encrypts the backup
// so neither Google nor the project owner is ever handed anything that opens a backup.

type Bytes = Uint8Array<ArrayBuffer>

const ITERATIONS = 600_000
const FORMAT_GZIP = 1
const FORMAT_PLAIN = 0
const IV_LENGTH = 12
const enc = new TextEncoder()

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

const toHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

export async function deriveSecrets(email: string, password: string): Promise<{ loginSecret: string; key: CryptoKey }> {
  // NFKC: the same Vietnamese text can be typed as different code points on different keyboards.
  const raw = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  const master = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: ITERATIONS, salt: enc.encode('quan-ly-chi-tieu:v1:' + normalizeEmail(email)) },
    raw,
    256,
  )
  const hkdf = await crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveBits', 'deriveKey'])
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode(info) })
  const loginSecret = toHex(await crypto.subtle.deriveBits(params('login'), hkdf, 256))
  const key = await crypto.subtle.deriveKey(params('backup'), hkdf, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { loginSecret, key }
}

export async function sha256(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(text)))
}

async function pipe(data: Bytes, stream: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer())
}

/** Layout: format byte, IV, AES-GCM ciphertext. The format byte is authenticated too. */
export async function encryptText(key: CryptoKey, text: string): Promise<Bytes> {
  const gzip = 'CompressionStream' in globalThis
  const plain = enc.encode(text)
  const body = gzip ? await pipe(plain, new CompressionStream('gzip')) : plain
  const head = new Uint8Array([gzip ? FORMAT_GZIP : FORMAT_PLAIN])
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, key, body))
  const out = new Uint8Array(1 + IV_LENGTH + cipher.length)
  out.set(head)
  out.set(iv, 1)
  out.set(cipher, 1 + IV_LENGTH)
  return out
}

export async function decryptText(key: CryptoKey, data: Bytes): Promise<string> {
  const head = data.slice(0, 1)
  const iv = data.slice(1, 1 + IV_LENGTH)
  const body = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: head }, key, data.slice(1 + IV_LENGTH)),
  )
  return new TextDecoder().decode(head[0] === FORMAT_GZIP ? await pipe(body, new DecompressionStream('gzip')) : body)
}
