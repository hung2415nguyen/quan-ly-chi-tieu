import Dexie, { type EntityTable } from 'dexie'

export type TxType = 'expense' | 'income' | 'transfer'
export type CatType = 'expense' | 'income'

export interface Wallet {
  id: number
  name: string
  icon: string
  color: string
  initialBalance: number // integer đồng
  dailyOff?: 0 | 1 // 1 = no daily spending suggestion (e.g. fixed costs)
  archived: 0 | 1
  order: number
}

export interface Category {
  id: number
  name: string
  type: CatType
  icon: string
  color: string
  archived: 0 | 1
  order: number
}

export interface Transaction {
  id: number
  type: TxType
  amount: number // integer đồng, always > 0
  walletId: number
  toWalletId?: number // transfer only
  categoryId?: number // expense / income only
  date: string // YYYY-MM-DD (local)
  note: string
  createdAt: number
  recurringId?: number
}

/** Monthly limit. categoryId 0 = whole-month total. */
export interface Budget {
  id: number
  categoryId: number
  amount: number
}

export type Frequency = 'monthly' | 'weekly'

export interface Recurring {
  id: number
  type: TxType
  amount: number
  walletId: number
  toWalletId?: number
  categoryId?: number
  note: string
  frequency: Frequency
  nextDate: string // YYYY-MM-DD
  /** Day of month to aim for (monthly), so 31 → 30 (Nov) → 31 (Dec) instead of drifting. */
  anchorDay?: number
  active: 0 | 1
}

export interface Setting {
  key: string
  value: unknown
}

export const db = new Dexie('quan-ly-chi-tieu') as Dexie & {
  wallets: EntityTable<Wallet, 'id'>
  categories: EntityTable<Category, 'id'>
  transactions: EntityTable<Transaction, 'id'>
  budgets: EntityTable<Budget, 'id'>
  recurring: EntityTable<Recurring, 'id'>
  settings: EntityTable<Setting, 'key'>
  /** Unused since 1.3.0; kept so existing databases and backups still open. */
  funds: EntityTable<{ id: number }, 'id'>
}

db.version(1).stores({
  wallets: '++id, order',
  categories: '++id, type, order',
  transactions: '++id, date, walletId, toWalletId, categoryId, type',
  budgets: '++id, &categoryId',
  recurring: '++id, nextDate',
  settings: '&key',
})

db.version(2).stores({
  funds: '++id, order',
})

export const DEFAULT_WALLETS: Omit<Wallet, 'id'>[] = [
  { name: 'Tiền mặt', icon: '💵', color: '#12a150', initialBalance: 0, archived: 0, order: 0 },
  { name: 'Ngân hàng', icon: '🏦', color: '#2f6fde', initialBalance: 0, archived: 0, order: 1 },
  { name: 'Ví điện tử', icon: '📱', color: '#a33fd1', initialBalance: 0, archived: 0, order: 2 },
]

const exp = (name: string, icon: string, color: string) => ({ name, icon, color, type: 'expense' as const })
const inc = (name: string, icon: string, color: string) => ({ name, icon, color, type: 'income' as const })

export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  exp('Ăn uống', '🍜', '#f08c00'),
  exp('Cà phê', '☕', '#8d5a3b'),
  exp('Đi lại', '🛵', '#1c7ed6'),
  exp('Nhà ở', '🏠', '#5c7cfa'),
  exp('Hoá đơn', '💡', '#fab005'),
  exp('Mua sắm', '🛍️', '#e64980'),
  exp('Giải trí', '🎮', '#7950f2'),
  exp('Sức khoẻ', '💊', '#e03131'),
  exp('Học tập', '📚', '#0c8599'),
  exp('Quà tặng', '🎁', '#d6336c'),
  exp('Gia đình', '👨‍👩‍👧', '#2b8a3e'),
  exp('Khác', '📦', '#868e96'),
  inc('Lương', '💰', '#12a150'),
  inc('Thưởng', '🏆', '#f59f00'),
  inc('Làm thêm', '💼', '#1971c2'),
  inc('Được tặng', '🎉', '#d6336c'),
  inc('Thu khác', '➕', '#868e96'),
].map((c, i) => ({ ...c, archived: 0 as const, order: i }))

db.on('populate', async (tx) => {
  await tx.table('wallets').bulkAdd(DEFAULT_WALLETS)
  await tx.table('categories').bulkAdd(DEFAULT_CATEGORIES)
})
