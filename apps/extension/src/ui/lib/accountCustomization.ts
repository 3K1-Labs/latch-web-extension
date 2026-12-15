/**
 * Per-account wallet card look (Customisation screen): card color + optional avatar image.
 * Public, non-secret UI preference → `chrome.storage.local`, keyed by StoredAccount id.
 */

export const ACCOUNT_CUSTOMIZATION_STORAGE_KEY = 'latch.accountCustomization' as const

/** Figma 915:39077 swatches, in order. The first is the default card color. */
export const WALLET_CARD_COLORS = [
  '#59B101',
  '#FFBB2C',
  '#E9075A',
  '#1D1D1D',
  '#944BD9',
  '#FF8F20',
] as const

export type WalletCardColor = (typeof WALLET_CARD_COLORS)[number]

export const DEFAULT_WALLET_CARD_COLOR: WalletCardColor = WALLET_CARD_COLORS[0]

export type AccountCustomization = {
  color: WalletCardColor
  /** Small JPEG data URL, or undefined for the default avatar. */
  avatarDataUrl?: string
}

type Stored = Record<string, Partial<AccountCustomization>>

function isWalletCardColor(v: unknown): v is WalletCardColor {
  return typeof v === 'string' && (WALLET_CARD_COLORS as readonly string[]).includes(v)
}

export function normalizeCustomization(raw: unknown): AccountCustomization {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<AccountCustomization>
  return {
    color: isWalletCardColor(r.color) ? r.color : DEFAULT_WALLET_CARD_COLOR,
    avatarDataUrl:
      typeof r.avatarDataUrl === 'string' && r.avatarDataUrl.startsWith('data:image/')
        ? r.avatarDataUrl
        : undefined,
  }
}

function storage(): chrome.storage.LocalStorageArea | undefined {
  return typeof chrome !== 'undefined' ? chrome.storage?.local : undefined
}

async function readAll(): Promise<Stored> {
  const area = storage()
  if (!area) return {}
  const res = await area.get([ACCOUNT_CUSTOMIZATION_STORAGE_KEY])
  const v = res[ACCOUNT_CUSTOMIZATION_STORAGE_KEY]
  return v && typeof v === 'object' ? (v as Stored) : {}
}

export async function loadAccountCustomization(accountKey: string): Promise<AccountCustomization> {
  const all = await readAll()
  return normalizeCustomization(all[accountKey])
}

export async function saveAccountCustomization(
  accountKey: string,
  patch: Partial<AccountCustomization>
): Promise<AccountCustomization> {
  const all = await readAll()
  const next = normalizeCustomization({ ...all[accountKey], ...patch })
  await storage()?.set({ [ACCOUNT_CUSTOMIZATION_STORAGE_KEY]: { ...all, [accountKey]: next } })
  return next
}

/** Reads all customizations from a `chrome.storage.onChanged` value. */
export function customizationFromStorageValue(
  value: unknown,
  accountKey: string
): AccountCustomization {
  const all = value && typeof value === 'object' ? (value as Stored) : {}
  return normalizeCustomization(all[accountKey])
}

const AVATAR_PX = 256

/** Square-crops and downsizes a picked image so it fits comfortably in storage. */
export async function imageFileToAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = AVATAR_PX
    canvas.height = AVATAR_PX
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_PX,
      AVATAR_PX
    )
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    bitmap.close()
  }
}

/** Every account's customization, keyed by account id (for lists like My Accounts). */
export async function loadAllAccountCustomizations(): Promise<
  Record<string, AccountCustomization>
> {
  const all = await readAll()
  const out: Record<string, AccountCustomization> = {}
  for (const [key, raw] of Object.entries(all)) out[key] = normalizeCustomization(raw)
  return out
}
