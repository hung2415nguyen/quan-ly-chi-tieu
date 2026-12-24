import { db } from '../../data/db'

const SALT = 'quan-ly-chi-tieu:'

export async function hashPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(SALT + pin)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function getPinHash(): Promise<string | null> {
  return ((await db.settings.get('pinHash'))?.value as string | undefined) ?? null
}

export async function checkPin(pin: string): Promise<boolean> {
  const h = await getPinHash()
  return h != null && h === (await hashPin(pin))
}

export async function setPin(pin: string | null) {
  if (pin == null) await db.settings.delete('pinHash')
  else await db.settings.put({ key: 'pinHash', value: await hashPin(pin) })
}
