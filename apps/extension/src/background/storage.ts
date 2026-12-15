import type {
  AccountMode,
  AccountSignerRecord,
  PendingRuleConfirm,
  DappSessionGrantRecord,
  DappPermission,
  GetAccountsResponse,
  MultisigDraftMeta,
  MultisigPendingInvite,
  Network,
  PendingDappRequest,
  StoredAccount,
} from '@latch/types'

import { clearAllMnemonicVaultRecords, removeMnemonicVaultForAccount } from './mnemonicVault'
import { clearActivityHistoryForAccount, clearAllActivityHistory } from './activityHistory'
import {
  clearAllDappRequests,
  listLiveDappRequests,
  removeDappRequest,
  upsertDappRequest,
} from './dapp/requestState'

const STORAGE_KEYS = {
  /** Legacy flat setup; migrated into the dev namespace setupState.byNetwork.testnet */
  setupState: 'latch.setupState',
  setupStateByNetwork: 'latch.setupState.byNetwork',
  legacyAccountPublicKey: 'latch.accountPublicKey',
  /** Legacy flat accounts; migrated into the dev namespace. */
  accounts: 'latch.accounts',
  accountsByNetwork: 'latch.accounts.byNetwork',
  /** Legacy flat active id; migrated into the dev namespace. */
  activeAccountId: 'latch.activeAccountId',
  activeAccountIdByNetwork: 'latch.activeAccountId.byNetwork',
  dappPermissions: 'latch.dappPermissions',
  /**
   * Origins that called `disconnect()` and must not auto-open Grant Access
   * until a fresh page load (or an explicit permission grant) clears them.
   */
  dappDisconnectedOrigins: 'latch.dappDisconnectedOrigins',
  pendingDappRequests: 'latch.pendingDappRequests',
  /** Per-account card color + avatar photo (UI preference; see `ui/lib/accountCustomization.ts`). */
  accountCustomization: 'latch.accountCustomization',
  multisigPendingInvites: 'latch.multisigPendingInvites',
  multisigDraftMeta: 'latch.multisigDraftMeta',
  multisigProposalsBannerDismissed: 'latch.multisigProposalsBannerDismissed',
  /**
   * Smart account addresses the user removed from this install, per network.
   * The Latch API lists accounts by session cookie, so without this a removed
   * wallet would be re-imported by the next multisig sync.
   */
  removedAccounts: 'latch.removedAccounts.byNetwork',
  /**
   * Backup passkey signers this install attached, keyed by smart account
   * address per network. The API has no per-account signer list, so this is
   * the only record of which credentials sign for a wallet — including ones
   * that are authorized on-chain but still waiting on a confirm retry.
   */
  accountSigners: 'latch.accountSigners.byNetwork',
  /**
   * Highest passkey sequence number this install has ever used for a WebAuthn
   * `user.name` / `user.displayName` ("Latch Wallet 3"). Deliberately NOT part
   * of clearSession(): logging out drops local accounts but cannot delete the
   * passkeys from iCloud Keychain / Google Password Manager, so a reused number
   * would put two identically named credentials in the user's picker.
   */
  passkeySeq: 'latch.passkeySeq',
  /** Shared by popup and side panel. Selects the staging latch-api base URL. Not namespaced. */
  developerMode: 'latch.developerMode',
  /** Last successful latch-api response while developer mode is on. Not account data. */
  developerModeLastOkAt: 'latch.developerModeLastOkAt',
  /**
   * Which testnet latch-api developer mode talks to: the regular staging deployment, or the
   * feature-preview deployment (`PLASMO_PUBLIC_LATCH_PREVIEW_API_URL`). Not namespaced.
   */
  developerApiTarget: 'latch.developerApiTarget',
  /** Set once un-namespaced account state has been copied into the dev namespace. */
  envStorageMigrated: 'latch.env.storageMigrated',
} as const

export type StorageEnv = 'prod' | 'dev'

/** Suffixes stored under `latch.env.prod.` / `latch.env.dev.`. */
const ENV_SUFFIX = {
  accountsByNetwork: 'accounts.byNetwork',
  activeAccountIdByNetwork: 'activeAccountId.byNetwork',
  setupStateByNetwork: 'setupState.byNetwork',
  removedAccounts: 'removedAccounts.byNetwork',
  accountSigners: 'accountSigners.byNetwork',
  /** Context-rule changes that landed on chain but still await `/rules/confirm`. */
  pendingRuleConfirms: 'pendingRuleConfirms.byNetwork',
  dappSessionGrants: 'dappSessionGrants.byNetwork',
  multisigPendingInvites: 'multisigPendingInvites',
  multisigDraftMeta: 'multisigDraftMeta',
  multisigProposalsBannerDismissed: 'multisigProposalsBannerDismissed',
  mnemonicVault: 'mnemonicVault.v1',
  /**
   * Last name the user gave each wallet, by network then smart-account address.
   * Survives `DELETE_ACCOUNT` (removal is local; re-adding the wallet gets its
   * name back) and is wiped with everything else on `LOGOUT`.
   */
  accountLabels: 'accountLabels.byNetwork',
} as const

export function envStorageKey(env: StorageEnv, suffix: string): string {
  return `latch.env.${env}.${suffix}`
}

/**
 * Developer mode selects the deployment. An unset flag is production mainnet
 * so a missing toggle cannot attach staging state, or a stored network, to
 * the production host.
 */
async function resolveLiveStorage(): Promise<{ env: StorageEnv; network: Network }> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.developerMode])
  if (res[STORAGE_KEYS.developerMode] === true) return { env: 'dev', network: 'testnet' }
  return { env: 'prod', network: 'mainnet' }
}

async function scopedKey(suffix: string): Promise<string> {
  const { env } = await resolveLiveStorage()
  return envStorageKey(env, suffix)
}

type DappPermissionsStore = Record<string, DappPermission[] | undefined>

type AccountsByNetwork = Partial<Record<Network, StoredAccount[]>>
type ActiveIdByNetwork = Partial<Record<Network, string | undefined>>
type SetupStateByNetwork = Partial<Record<Network, string | undefined>>
type RemovedAccountsByNetwork = Partial<Record<Network, string[]>>
/** smart account address → the signers this install knows about. */
type AccountSignersByAddress = Record<string, AccountSignerRecord[] | undefined>
type AccountSignersByNetwork = Partial<Record<Network, AccountSignersByAddress>>

export function storageKeys() {
  return STORAGE_KEYS
}

let accountsMigratePromise: Promise<void> | null = null

/**
 * One-time: today's un-namespaced account state is the testnet deployment.
 * Copy it into `latch.env.dev.*` and stop reading the unprefixed keys.
 * A mainnet bucket inside the old object moves with that blob and is not
 * promoted to prod, so a removed or mainnet-only row cannot reappear there.
 * Idempotent; safe to call on every account read.
 */
async function ensureAccountsPartitionMigrated(): Promise<void> {
  if (accountsMigratePromise) return accountsMigratePromise
  accountsMigratePromise = (async () => {
    const marker = await chrome.storage.local.get([STORAGE_KEYS.envStorageMigrated])
    if (marker[STORAGE_KEYS.envStorageMigrated] === true) return

    const res = await chrome.storage.local.get([
      STORAGE_KEYS.accounts,
      STORAGE_KEYS.activeAccountId,
      STORAGE_KEYS.accountsByNetwork,
      STORAGE_KEYS.activeAccountIdByNetwork,
      STORAGE_KEYS.setupState,
      STORAGE_KEYS.setupStateByNetwork,
      STORAGE_KEYS.removedAccounts,
      STORAGE_KEYS.accountSigners,
      STORAGE_KEYS.multisigPendingInvites,
      STORAGE_KEYS.multisigDraftMeta,
      STORAGE_KEYS.multisigProposalsBannerDismissed,
      'latch.mnemonicVault.v1',
    ])

    let byNetwork = (res[STORAGE_KEYS.accountsByNetwork] as AccountsByNetwork | undefined) ?? {}
    let activeByNetwork =
      (res[STORAGE_KEYS.activeAccountIdByNetwork] as ActiveIdByNetwork | undefined) ?? {}
    let setupByNetwork =
      (res[STORAGE_KEYS.setupStateByNetwork] as SetupStateByNetwork | undefined) ?? {}

    const flatAccounts = res[STORAGE_KEYS.accounts] as StoredAccount[] | undefined
    const flatActive = res[STORAGE_KEYS.activeAccountId] as string | undefined
    const flatSetup = res[STORAGE_KEYS.setupState] as string | undefined

    const hasPartitioned = Array.isArray(byNetwork.testnet) || Array.isArray(byNetwork.mainnet)
    if (!hasPartitioned && Array.isArray(flatAccounts) && flatAccounts.length > 0) {
      byNetwork = { ...byNetwork, testnet: flatAccounts }
      if (flatActive) activeByNetwork = { ...activeByNetwork, testnet: flatActive }
    }
    if (setupByNetwork.testnet === undefined && setupByNetwork.mainnet === undefined && flatSetup) {
      setupByNetwork = { ...setupByNetwork, testnet: flatSetup }
    }

    const devAccountsKey = envStorageKey('dev', ENV_SUFFIX.accountsByNetwork)
    const existingDev = await chrome.storage.local.get([devAccountsKey])
    const devAlready = existingDev[devAccountsKey] as AccountsByNetwork | undefined
    const patch: Record<string, unknown> = {
      [STORAGE_KEYS.envStorageMigrated]: true,
    }
    if (!devAlready) {
      patch[devAccountsKey] = byNetwork
      patch[envStorageKey('dev', ENV_SUFFIX.activeAccountIdByNetwork)] = activeByNetwork
      patch[envStorageKey('dev', ENV_SUFFIX.setupStateByNetwork)] = setupByNetwork
      if (res[STORAGE_KEYS.removedAccounts] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.removedAccounts)] = res[STORAGE_KEYS.removedAccounts]
      }
      if (res[STORAGE_KEYS.accountSigners] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.accountSigners)] = res[STORAGE_KEYS.accountSigners]
      }
      if (res[STORAGE_KEYS.multisigPendingInvites] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.multisigPendingInvites)] =
          res[STORAGE_KEYS.multisigPendingInvites]
      }
      if (res[STORAGE_KEYS.multisigDraftMeta] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.multisigDraftMeta)] =
          res[STORAGE_KEYS.multisigDraftMeta]
      }
      if (res[STORAGE_KEYS.multisigProposalsBannerDismissed] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.multisigProposalsBannerDismissed)] =
          res[STORAGE_KEYS.multisigProposalsBannerDismissed]
      }
      if (res['latch.mnemonicVault.v1'] !== undefined) {
        patch[envStorageKey('dev', ENV_SUFFIX.mnemonicVault)] = res['latch.mnemonicVault.v1']
      }
    }

    const all = await chrome.storage.local.get(null)
    const remove: string[] = [
      STORAGE_KEYS.accounts,
      STORAGE_KEYS.activeAccountId,
      STORAGE_KEYS.accountsByNetwork,
      STORAGE_KEYS.activeAccountIdByNetwork,
      STORAGE_KEYS.setupState,
      STORAGE_KEYS.setupStateByNetwork,
      STORAGE_KEYS.removedAccounts,
      STORAGE_KEYS.accountSigners,
      STORAGE_KEYS.multisigPendingInvites,
      STORAGE_KEYS.multisigDraftMeta,
      STORAGE_KEYS.multisigProposalsBannerDismissed,
      'latch.mnemonicVault.v1',
    ]
    for (const key of Object.keys(all)) {
      if (key.startsWith('latch.env.')) continue
      if (key.startsWith('latch.activityHistory.')) {
        patch[`latch.env.dev.${key.slice('latch.'.length)}`] = all[key]
        remove.push(key)
      } else if (key.startsWith('latch.smartAccountBalances.')) {
        patch[`latch.env.dev.${key.slice('latch.'.length)}`] = all[key]
        remove.push(key)
      }
    }

    await chrome.storage.local.set(patch)
    await chrome.storage.local.remove(remove)
  })().finally(() => {
    // Allow retry if migration threw; otherwise keep promise for dedupe within session.
  })

  try {
    await accountsMigratePromise
  } catch (err) {
    accountsMigratePromise = null
    throw err
  }
}

async function readAccountsBucket(network: Network): Promise<{
  accounts: StoredAccount[]
  activeAccountId?: string
}> {
  await ensureAccountsPartitionMigrated()
  const accountsKey = await scopedKey(ENV_SUFFIX.accountsByNetwork)
  const activeKey = await scopedKey(ENV_SUFFIX.activeAccountIdByNetwork)
  const res = await chrome.storage.local.get([accountsKey, activeKey])
  const byNetwork = (res[accountsKey] as AccountsByNetwork | undefined) ?? {}
  const activeByNetwork = (res[activeKey] as ActiveIdByNetwork | undefined) ?? {}
  return {
    accounts: byNetwork[network] ?? [],
    activeAccountId: activeByNetwork[network],
  }
}

async function writeAccountsBucket(
  network: Network,
  accounts: StoredAccount[],
  activeAccountId: string | undefined
): Promise<void> {
  await ensureAccountsPartitionMigrated()
  const accountsKey = await scopedKey(ENV_SUFFIX.accountsByNetwork)
  const activeKey = await scopedKey(ENV_SUFFIX.activeAccountIdByNetwork)
  const res = await chrome.storage.local.get([accountsKey, activeKey])
  const byNetwork = (res[accountsKey] as AccountsByNetwork | undefined) ?? {}
  const activeByNetwork = (res[activeKey] as ActiveIdByNetwork | undefined) ?? {}

  await chrome.storage.local.set({
    [accountsKey]: { ...byNetwork, [network]: accounts },
    [activeKey]: {
      ...activeByNetwork,
      [network]: activeAccountId,
    },
  })
}

async function liveNetwork(): Promise<Network> {
  return (await resolveLiveStorage()).network
}

export async function getAccountsForNetwork(network: Network): Promise<GetAccountsResponse> {
  return await readAccountsBucket(network)
}

export async function getAccounts(): Promise<GetAccountsResponse> {
  return await readAccountsBucket(await liveNetwork())
}

export async function setActiveAccount(accountId: string): Promise<void> {
  const network = await liveNetwork()
  const { accounts } = await readAccountsBucket(network)
  await writeAccountsBucket(network, accounts, accountId)
}

function newId() {
  return crypto.randomUUID()
}

export async function upsertAccount(
  input: Omit<StoredAccount, 'id' | 'createdAt'> & Partial<Pick<StoredAccount, 'id' | 'createdAt'>>
) {
  const network = await liveNetwork()
  const { accounts, activeAccountId } = await readAccountsBucket(network)

  const now = Date.now()
  const id = input.id ?? newId()
  const createdAt = input.createdAt ?? now

  const next: StoredAccount = { ...input, id, createdAt }
  const existingIdx = accounts.findIndex((a) => a.id === id)
  const nextAccounts =
    existingIdx >= 0 ? accounts.map((a, i) => (i === existingIdx ? next : a)) : [...accounts, next]

  const nextActive = activeAccountId ?? id
  await writeAccountsBucket(network, nextAccounts, nextActive)

  return { account: next, activeAccountId: nextActive }
}

/** Directly rewrite a stored account's C-address in a specific network bucket. */
export async function patchAccountSmartAccountAddress(args: {
  network: Network
  accountId: string
  smartAccountAddress: string
}): Promise<StoredAccount | null> {
  const addr = args.smartAccountAddress.trim()
  if (!addr) return null
  const { accounts, activeAccountId } = await readAccountsBucket(args.network)
  const idx = accounts.findIndex((a) => a.id === args.accountId)
  if (idx < 0) return null
  const prev = accounts[idx]!
  if (prev.smartAccountAddress === addr) return prev
  const next: StoredAccount = { ...prev, smartAccountAddress: addr }
  const nextAccounts = accounts.map((a, i) => (i === idx ? next : a))
  await writeAccountsBucket(args.network, nextAccounts, activeAccountId)
  return next
}

type AccountLabelsByNetwork = Partial<Record<Network, Record<string, string>>>

async function readRememberedAccountLabels(network: Network): Promise<Record<string, string>> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.accountLabels)
  const res = await chrome.storage.local.get([key])
  return ((res[key] as AccountLabelsByNetwork | undefined) ?? {})[network] ?? {}
}

/** Remember (or forget, with an empty label) the name of a wallet on this install. */
async function rememberAccountLabel(
  network: Network,
  smartAccountAddress: string | undefined,
  label: string | undefined
): Promise<void> {
  const addr = smartAccountAddress?.trim()
  if (!addr) return
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.accountLabels)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as AccountLabelsByNetwork | undefined) ?? {}
  const current = { ...(byNetwork[network] ?? {}) }
  const name = label?.trim()
  if (name) {
    if (current[addr] === name) return
    current[addr] = name
  } else {
    if (!(addr in current)) return
    delete current[addr]
  }
  await chrome.storage.local.set({ [key]: { ...byNetwork, [network]: current } })
}

/** Name this install last saw for a wallet, if any (e.g. before it was removed). */
export async function rememberedAccountLabel(
  smartAccountAddress: string | undefined
): Promise<string | undefined> {
  const addr = smartAccountAddress?.trim()
  if (!addr) return undefined
  const labels = await readRememberedAccountLabels(await liveNetwork())
  return labels[addr]?.trim() || undefined
}

export async function createAccount(params: {
  mode: AccountMode
  smartAccountAddress: string
  gAddress?: string
  passkeyCredentialId?: string
  passkeyKeyDataHex?: string
  label?: string
  /**
   * Name to use only when the wallet has none yet: an existing local label, then
   * the one this install remembers for the address, win over it. Login and
   * registration pass the passkey's own name here.
   */
  fallbackLabel?: string
  multisigThreshold?: number
  multisigMemberId?: string
  multisigBackendAccountId?: string
  cosignWckRefId?: string
  cosignBlindSignerId?: string
  cosignLinkedAccountId?: string
  multisigAccountSaltHex?: string
  multisigMembersSnapshot?:
    | import('@latch/types').MultisigDraftMember[]
    | import('@latch/types').CosignMemberInit[]
  /**
   * When false/omitted, never replace an existing passkey account's C-address with a
   * different one (guards against create-or-connect factory drift). Repair flows set true.
   */
  replaceSmartAccountAddress?: boolean
}) {
  const { accounts } = await getAccounts()

  let existing: StoredAccount | undefined
  if (params.mode === 'passkey') {
    existing = accounts.find((a) => {
      if (a.mode !== 'passkey') return false
      if (params.passkeyCredentialId && a.passkeyCredentialId === params.passkeyCredentialId)
        return true
      if (params.smartAccountAddress && a.smartAccountAddress === params.smartAccountAddress)
        return true
      return false
    })
  } else if (params.mode === 'mnemonic') {
    existing = accounts.find((a) => {
      if (a.mode !== 'mnemonic') return false
      if (params.gAddress && a.gAddress === params.gAddress) return true
      if (params.smartAccountAddress && a.smartAccountAddress === params.smartAccountAddress)
        return true
      return false
    })
  } else if (params.mode === 'multisig') {
    existing = accounts.find(
      (a) =>
        a.mode === 'multisig' &&
        params.smartAccountAddress &&
        a.smartAccountAddress === params.smartAccountAddress
    )
  }

  // Resolve the passkey pointer as a consistent (credentialId, keyDataHex) pair.
  // `passkeyKeyDataHex` is `uncompressedPubkey || credentialIdBytes`, so the
  // credential id and key data MUST stay in sync. PASSKEY_AUTH_FINISH upserts
  // sibling accounts with only a `credentialId` (no keyDataHex); those must not
  // clobber an existing complete pair, otherwise later signing fails with
  // "Missing passkey data" even though a working passkey exists.
  let passkeyCredentialId = params.passkeyCredentialId ?? existing?.passkeyCredentialId
  let passkeyKeyDataHex = params.passkeyKeyDataHex ?? existing?.passkeyKeyDataHex
  if (params.mode === 'passkey') {
    const incomingHasFullPair = !!params.passkeyCredentialId && !!params.passkeyKeyDataHex
    const existingHasFullPair = !!existing?.passkeyCredentialId && !!existing?.passkeyKeyDataHex
    if (incomingHasFullPair) {
      // Authoritative, self-consistent pair from registration / active login.
      passkeyCredentialId = params.passkeyCredentialId
      passkeyKeyDataHex = params.passkeyKeyDataHex
    } else if (existingHasFullPair && existing) {
      // Keep the existing complete pair rather than overwriting the credential id
      // with one that has no matching key data (incomplete sibling payload).
      passkeyCredentialId = existing.passkeyCredentialId
      passkeyKeyDataHex = existing.passkeyKeyDataHex
    }
  }

  const label =
    params.label?.trim() ||
    existing?.label?.trim() ||
    (await rememberedAccountLabel(params.smartAccountAddress)) ||
    params.fallbackLabel?.trim() ||
    undefined

  const saved = await upsertAccount({
    id: existing?.id,
    createdAt: existing?.createdAt,
    mode: params.mode,
    smartAccountAddress: (() => {
      const incoming = params.smartAccountAddress?.trim() ?? ''
      const prev = existing?.smartAccountAddress?.trim() ?? ''
      if (
        params.mode === 'passkey' &&
        prev &&
        incoming &&
        prev !== incoming &&
        !params.replaceSmartAccountAddress
      ) {
        return prev
      }
      return params.smartAccountAddress
    })(),
    gAddress: params.gAddress,
    passkeyCredentialId,
    passkeyKeyDataHex,
    label,
    multisigThreshold: params.multisigThreshold ?? existing?.multisigThreshold,
    multisigMemberId: params.multisigMemberId ?? existing?.multisigMemberId,
    multisigBackendAccountId: params.multisigBackendAccountId ?? existing?.multisigBackendAccountId,
    cosignWckRefId: params.cosignWckRefId ?? existing?.cosignWckRefId,
    cosignBlindSignerId: params.cosignBlindSignerId ?? existing?.cosignBlindSignerId,
    cosignLinkedAccountId: params.cosignLinkedAccountId ?? existing?.cosignLinkedAccountId,
    multisigAccountSaltHex: params.multisigAccountSaltHex ?? existing?.multisigAccountSaltHex,
    multisigMembersSnapshot: params.multisigMembersSnapshot ?? existing?.multisigMembersSnapshot,
  })
  if (label)
    await rememberAccountLabel(await liveNetwork(), saved.account.smartAccountAddress, label)
  return saved
}

export async function createMultisigAccount(params: {
  smartAccountAddress: string
  label?: string
  multisigThreshold?: number
  multisigMemberId?: string
  multisigBackendAccountId?: string
  cosignWckRefId?: string
  cosignBlindSignerId?: string
  cosignLinkedAccountId?: string
  multisigAccountSaltHex?: string
  multisigMembersSnapshot?:
    | import('@latch/types').MultisigDraftMember[]
    | import('@latch/types').CosignMemberInit[]
}) {
  return await createAccount({
    mode: 'multisig',
    ...params,
  })
}

export async function getMultisigPendingInvites(): Promise<MultisigPendingInvite[]> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.multisigPendingInvites)
  const res = await chrome.storage.local.get([key])
  return (res[key] as MultisigPendingInvite[] | undefined) ?? []
}

export async function addMultisigPendingInvite(
  invite: MultisigPendingInvite
): Promise<MultisigPendingInvite[]> {
  const current = await getMultisigPendingInvites()
  const filtered = current.filter((i) => i.token !== invite.token)
  const next = [...filtered, invite]
  await chrome.storage.local.set({ [await scopedKey(ENV_SUFFIX.multisigPendingInvites)]: next })
  return next
}

export async function upsertMultisigPendingInvite(
  token: string,
  patch: Partial<MultisigPendingInvite>
): Promise<MultisigPendingInvite[]> {
  const current = await getMultisigPendingInvites()
  const existing = current.find((i) => i.token === token)
  const invite: MultisigPendingInvite = {
    token,
    joinedAt: existing?.joinedAt ?? Date.now(),
    ...existing,
    ...patch,
  }
  return addMultisigPendingInvite(invite)
}

export async function removeMultisigPendingInvite(token: string): Promise<MultisigPendingInvite[]> {
  const current = await getMultisigPendingInvites()
  const next = current.filter((i) => i.token !== token)
  await chrome.storage.local.set({ [await scopedKey(ENV_SUFFIX.multisigPendingInvites)]: next })
  return next
}

export async function getMultisigDraftMeta(): Promise<MultisigDraftMeta | null> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.multisigDraftMeta)
  const res = await chrome.storage.local.get([key])
  return (res[key] as MultisigDraftMeta | undefined) ?? null
}

export async function setMultisigDraftMeta(meta: MultisigDraftMeta): Promise<void> {
  await ensureAccountsPartitionMigrated()
  await chrome.storage.local.set({ [await scopedKey(ENV_SUFFIX.multisigDraftMeta)]: meta })
}

export async function clearMultisigDraftMeta(): Promise<void> {
  await ensureAccountsPartitionMigrated()
  await chrome.storage.local.remove([await scopedKey(ENV_SUFFIX.multisigDraftMeta)])
}

export async function getMultisigProposalsBannerDismissed(): Promise<string[]> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.multisigProposalsBannerDismissed)
  const res = await chrome.storage.local.get([key])
  return (res[key] as string[] | undefined) ?? []
}

export async function dismissMultisigProposalsBanner(accountId: string): Promise<string[]> {
  const current = await getMultisigProposalsBannerDismissed()
  if (current.includes(accountId)) return current
  const next = [...current, accountId]
  await chrome.storage.local.set({
    [await scopedKey(ENV_SUFFIX.multisigProposalsBannerDismissed)]: next,
  })
  return next
}

/** Passkey accounts in both deployments, so a name is not reused across prod and dev. */
async function countStoredPasskeyAccounts(): Promise<number> {
  await ensureAccountsPartitionMigrated()
  const keys = [
    envStorageKey('prod', ENV_SUFFIX.accountsByNetwork),
    envStorageKey('dev', ENV_SUFFIX.accountsByNetwork),
  ]
  const res = await chrome.storage.local.get(keys)
  return keys.reduce((n, key) => {
    const byNetwork = (res[key] as AccountsByNetwork | undefined) ?? {}
    return (
      n +
      Object.values(byNetwork).reduce(
        (inner, accounts) => inner + (accounts ?? []).filter((a) => a.mode === 'passkey').length,
        0
      )
    )
  }, 0)
}

async function readPasskeySeq(): Promise<number> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.passkeySeq])
  const stored = res[STORAGE_KEYS.passkeySeq]
  if (typeof stored === 'number' && Number.isFinite(stored) && stored >= 0) {
    return Math.floor(stored)
  }
  // An install that already created passkeys under the old account-count naming
  // starts above them, so the next name cannot land on a number the credential
  // manager is already showing.
  const seeded = await countStoredPasskeyAccounts()
  await chrome.storage.local.set({ [STORAGE_KEYS.passkeySeq]: seeded })
  return seeded
}

/**
 * Sequence number the next passkey should use. Deliberately does not advance
 * the counter: registration begin is prefetched on screen mount and re-run on
 * every retry, so incrementing here would burn a number every time a user
 * merely opens the create screen. Callers call confirmPasskeySeq() once the
 * passkey actually exists.
 */
export async function peekNextPasskeySeq(): Promise<number> {
  return (await readPasskeySeq()) + 1
}

/** Record that `seq` was used. Monotonic, so an out-of-order commit cannot rewind. */
export async function confirmPasskeySeq(seq: number): Promise<void> {
  if (!Number.isFinite(seq) || seq <= 0) return
  const current = await readPasskeySeq()
  const next = Math.max(current, Math.floor(seq))
  if (next === current) return
  await chrome.storage.local.set({ [STORAGE_KEYS.passkeySeq]: next })
}

async function readRemovedAccounts(network: Network): Promise<string[]> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.removedAccounts)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as RemovedAccountsByNetwork | undefined) ?? {}
  return byNetwork[network] ?? []
}

async function writeRemovedAccounts(network: Network, addresses: string[]): Promise<void> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.removedAccounts)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as RemovedAccountsByNetwork | undefined) ?? {}
  await chrome.storage.local.set({
    [key]: { ...byNetwork, [network]: addresses },
  })
}

/** Smart account addresses the user removed on this install (active network). */
export async function getRemovedAccountAddresses(): Promise<string[]> {
  return await readRemovedAccounts(await liveNetwork())
}

export async function addRemovedAccountAddress(smartAccountAddress: string): Promise<void> {
  const addr = smartAccountAddress.trim()
  if (!addr) return
  const network = await liveNetwork()
  const current = await readRemovedAccounts(network)
  if (current.includes(addr)) return
  await writeRemovedAccounts(network, [...current, addr])
}

/** Clear the denylist entry so an explicit re-add can succeed. */
export async function removeRemovedAccountAddress(smartAccountAddress: string): Promise<void> {
  const addr = smartAccountAddress.trim()
  if (!addr) return
  const network = await liveNetwork()
  const current = await readRemovedAccounts(network)
  if (!current.includes(addr)) return
  await writeRemovedAccounts(
    network,
    current.filter((a) => a !== addr)
  )
}

async function readAccountSignersMap(network: Network): Promise<AccountSignersByAddress> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.accountSigners)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as AccountSignersByNetwork | undefined) ?? {}
  return byNetwork[network] ?? {}
}

async function writeAccountSignersMap(
  network: Network,
  byAddress: AccountSignersByAddress
): Promise<void> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.accountSigners)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as AccountSignersByNetwork | undefined) ?? {}
  await chrome.storage.local.set({
    [key]: { ...byNetwork, [network]: byAddress },
  })
}

type PendingRuleConfirmsByNetwork = Partial<
  Record<Network, Record<string, PendingRuleConfirm | undefined>>
>

async function readPendingRuleConfirms(): Promise<{
  key: string
  byNetwork: PendingRuleConfirmsByNetwork
}> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.pendingRuleConfirms)
  const res = await chrome.storage.local.get([key])
  return { key, byNetwork: (res[key] as PendingRuleConfirmsByNetwork | undefined) ?? {} }
}

/** A rule change on `smartAccountAddress` that landed but whose confirm has not finished. */
export async function getPendingRuleConfirm(
  smartAccountAddress: string
): Promise<PendingRuleConfirm | undefined> {
  const addr = smartAccountAddress.trim()
  if (!addr) return undefined
  const { byNetwork } = await readPendingRuleConfirms()
  return byNetwork[await liveNetwork()]?.[addr]
}

export async function setPendingRuleConfirm(record: PendingRuleConfirm): Promise<void> {
  const addr = record.smartAccountAddress.trim()
  if (!addr) return
  const network = await liveNetwork()
  const { key, byNetwork } = await readPendingRuleConfirms()
  await chrome.storage.local.set({
    [key]: { ...byNetwork, [network]: { ...(byNetwork[network] ?? {}), [addr]: record } },
  })
}

export async function clearPendingRuleConfirm(smartAccountAddress: string): Promise<void> {
  const addr = smartAccountAddress.trim()
  const network = await liveNetwork()
  const { key, byNetwork } = await readPendingRuleConfirms()
  const forNetwork = { ...(byNetwork[network] ?? {}) }
  if (!(addr in forNetwork)) return
  delete forNetwork[addr]
  await chrome.storage.local.set({ [key]: { ...byNetwork, [network]: forNetwork } })
}

type DappSessionGrantsByNetwork = Partial<Record<Network, DappSessionGrantRecord[]>>

async function readDappSessionGrants(): Promise<{
  key: string
  byNetwork: DappSessionGrantsByNetwork
}> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.dappSessionGrants)
  const res = await chrome.storage.local.get([key])
  return { key, byNetwork: (res[key] as DappSessionGrantsByNetwork | undefined) ?? {} }
}

/** Sessions dApps got through `requestSession` on the active network (expired ones dropped). */
export async function getDappSessionGrants(now = Date.now()): Promise<DappSessionGrantRecord[]> {
  const { byNetwork } = await readDappSessionGrants()
  return (byNetwork[await liveNetwork()] ?? []).filter((g) => g.expiresAt > now)
}

/** Remember a granted session; replaces any record for the same account + rule id. */
export async function upsertDappSessionGrant(record: DappSessionGrantRecord): Promise<void> {
  const network = await liveNetwork()
  const { key, byNetwork } = await readDappSessionGrants()
  const now = Date.now()
  const rest = (byNetwork[network] ?? []).filter(
    (g) =>
      g.expiresAt > now &&
      !(g.smartAccountAddress === record.smartAccountAddress && g.ruleId === record.ruleId)
  )
  await chrome.storage.local.set({ [key]: { ...byNetwork, [network]: [...rest, record] } })
}

/** Update the expiry of a granted session (after Extend). No-op when it isn't a dApp grant. */
export async function updateDappSessionGrantExpiry(
  smartAccountAddress: string,
  ruleId: number,
  expiresAt: number
): Promise<void> {
  const network = await liveNetwork()
  const { key, byNetwork } = await readDappSessionGrants()
  const list = byNetwork[network] ?? []
  if (!list.some((g) => g.smartAccountAddress === smartAccountAddress && g.ruleId === ruleId))
    return
  const next = list.map((g) =>
    g.smartAccountAddress === smartAccountAddress && g.ruleId === ruleId ? { ...g, expiresAt } : g
  )
  await chrome.storage.local.set({ [key]: { ...byNetwork, [network]: next } })
}

/** Forget a granted session (after Revoke). */
export async function removeDappSessionGrant(
  smartAccountAddress: string,
  ruleId: number
): Promise<void> {
  const network = await liveNetwork()
  const { key, byNetwork } = await readDappSessionGrants()
  const list = byNetwork[network] ?? []
  const next = list.filter(
    (g) => !(g.smartAccountAddress === smartAccountAddress && g.ruleId === ruleId)
  )
  if (next.length === list.length) return
  await chrome.storage.local.set({ [key]: { ...byNetwork, [network]: next } })
}

/** Backup signers this install attached to `smartAccountAddress` (active network). */
export async function getAccountSignerRecords(
  smartAccountAddress: string
): Promise<AccountSignerRecord[]> {
  const addr = smartAccountAddress.trim()
  if (!addr) return []
  const byAddress = await readAccountSignersMap(await liveNetwork())
  return byAddress[addr] ?? []
}

/** Insert or merge one signer record, keyed by credential id. */
export async function upsertAccountSignerRecord(
  smartAccountAddress: string,
  record: AccountSignerRecord
): Promise<AccountSignerRecord[]> {
  const addr = smartAccountAddress.trim()
  const credentialId = record.credentialId.trim()
  if (!addr || !credentialId) return []
  const network = await liveNetwork()
  const byAddress = await readAccountSignersMap(network)
  const current = byAddress[addr] ?? []
  const existing = current.find((s) => s.credentialId === credentialId)
  const merged: AccountSignerRecord = { ...existing, ...record, credentialId }
  // `pendingConfirm` is only meaningful while the confirm call is outstanding;
  // an explicit undefined must clear it rather than fall back to the old hash.
  if (record.pendingConfirm === undefined) delete merged.pendingConfirm
  const next = existing
    ? current.map((s) => (s.credentialId === credentialId ? merged : s))
    : [...current, merged]
  await writeAccountSignersMap(network, { ...byAddress, [addr]: next })
  return next
}

export async function deleteAccountSignerRecord(
  smartAccountAddress: string,
  credentialId: string
): Promise<AccountSignerRecord[]> {
  const addr = smartAccountAddress.trim()
  const credId = credentialId.trim()
  if (!addr || !credId) return []
  const network = await liveNetwork()
  const byAddress = await readAccountSignersMap(network)
  const current = byAddress[addr] ?? []
  const next = current.filter((s) => s.credentialId !== credId)
  if (next.length === current.length) return current
  await writeAccountSignersMap(network, { ...byAddress, [addr]: next })
  return next
}

/**
 * Remove an account from this install only. The smart account still exists
 * on-chain and multisig signers are untouched; the user can add it back later.
 */
export async function deleteAccount(accountId: string): Promise<{
  accounts: StoredAccount[]
  activeAccountId?: string
  removedLastAccount: boolean
}> {
  const network = await liveNetwork()
  const { accounts, activeAccountId } = await readAccountsBucket(network)
  const target = accounts.find((a) => a.id === accountId)
  if (!target) {
    return { accounts, activeAccountId, removedLastAccount: false }
  }

  const nextAccounts = accounts.filter((a) => a.id !== accountId)
  const nextActive =
    activeAccountId === accountId ? nextAccounts[0]?.id : (activeAccountId ?? nextAccounts[0]?.id)

  await writeAccountsBucket(network, nextAccounts, nextActive)
  await removeMnemonicVaultForAccount(accountId)
  await clearActivityHistoryForAccount(accountId)

  const addr = target.smartAccountAddress?.trim()
  if (addr && !nextAccounts.some((a) => a.smartAccountAddress?.trim() === addr)) {
    const current = await readRemovedAccounts(network)
    if (!current.includes(addr)) {
      await writeRemovedAccounts(network, [...current, addr])
    }
  }

  if (nextAccounts.length === 0) {
    const key = await scopedKey(ENV_SUFFIX.setupStateByNetwork)
    const res = await chrome.storage.local.get([key])
    const setupByNetwork = (res[key] as SetupStateByNetwork | undefined) ?? {}
    await chrome.storage.local.set({
      [key]: { ...setupByNetwork, [network]: 'new' },
    })
    await chrome.storage.local.remove([STORAGE_KEYS.legacyAccountPublicKey])
  }

  return {
    accounts: nextAccounts,
    activeAccountId: nextActive,
    removedLastAccount: nextAccounts.length === 0,
  }
}

export async function renameAccount(args: { accountId: string; label?: string }) {
  const network = await liveNetwork()
  const { accounts, activeAccountId } = await readAccountsBucket(network)
  const nextAccounts = accounts.map((a) =>
    a.id === args.accountId ? { ...a, label: args.label } : a
  )
  await writeAccountsBucket(network, nextAccounts, activeAccountId)
  const renamed = nextAccounts.find((a) => a.id === args.accountId)
  if (renamed) await rememberAccountLabel(network, renamed.smartAccountAddress, args.label)
}

export async function getSetupStateForNetwork(network: Network): Promise<string | undefined> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.setupStateByNetwork)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as SetupStateByNetwork | undefined) ?? {}
  return byNetwork[network]
}

export async function setSetupStateForNetwork(
  network: Network,
  setupState: string,
  accountPublicKey?: string
): Promise<void> {
  await ensureAccountsPartitionMigrated()
  const key = await scopedKey(ENV_SUFFIX.setupStateByNetwork)
  const res = await chrome.storage.local.get([key])
  const byNetwork = (res[key] as SetupStateByNetwork | undefined) ?? {}
  const patch: Record<string, unknown> = {
    [key]: { ...byNetwork, [network]: setupState },
  }
  if (accountPublicKey !== undefined) {
    patch[STORAGE_KEYS.legacyAccountPublicKey] = accountPublicKey
  }
  await chrome.storage.local.set(patch)
}

export async function getDappPermissions(origin: string): Promise<DappPermission[]> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.dappPermissions])
  const store = (res[STORAGE_KEYS.dappPermissions] as DappPermissionsStore | undefined) ?? {}
  return store[origin] ?? []
}

export async function setDappPermissions(
  origin: string,
  allowed: DappPermission[]
): Promise<DappPermission[]> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.dappPermissions])
  const store = (res[STORAGE_KEYS.dappPermissions] as DappPermissionsStore | undefined) ?? {}
  const next: DappPermissionsStore = { ...store, [origin]: allowed }
  await chrome.storage.local.set({ [STORAGE_KEYS.dappPermissions]: next })
  // A grant means the site is connected again — drop the sticky disconnect flag.
  await clearDappOriginDisconnected(origin)
  return allowed
}

async function readDisconnectedOrigins(): Promise<string[]> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.dappDisconnectedOrigins])
  const raw = res[STORAGE_KEYS.dappDisconnectedOrigins]
  return Array.isArray(raw) ? (raw as string[]) : []
}

/** After `disconnect()`, Grant Access stays closed until a fresh page session. */
export async function markDappOriginDisconnected(origin: string): Promise<void> {
  const current = await readDisconnectedOrigins()
  if (current.includes(origin)) return
  await chrome.storage.local.set({
    [STORAGE_KEYS.dappDisconnectedOrigins]: [...current, origin],
  })
}

export async function clearDappOriginDisconnected(origin: string): Promise<void> {
  const current = await readDisconnectedOrigins()
  if (!current.includes(origin)) return
  const next = current.filter((o) => o !== origin)
  if (next.length === 0) {
    await chrome.storage.local.remove([STORAGE_KEYS.dappDisconnectedOrigins])
    return
  }
  await chrome.storage.local.set({ [STORAGE_KEYS.dappDisconnectedOrigins]: next })
}

export async function isDappOriginDisconnected(origin: string): Promise<boolean> {
  const current = await readDisconnectedOrigins()
  return current.includes(origin)
}

/** Revoke one origin's allowlist entry. Other origins are untouched. */
export async function clearDappPermissions(origin: string): Promise<void> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.dappPermissions])
  const store = (res[STORAGE_KEYS.dappPermissions] as DappPermissionsStore | undefined) ?? {}
  if (!(origin in store)) return
  const next: DappPermissionsStore = { ...store }
  // Drop the key entirely so a future connected-sites list has no empty rows.
  delete next[origin]
  await chrome.storage.local.set({ [STORAGE_KEYS.dappPermissions]: next })
}

export async function listPendingDappRequests(): Promise<PendingDappRequest[]> {
  return listLiveDappRequests()
}

export async function addPendingDappRequest(req: PendingDappRequest) {
  await upsertDappRequest(req, req.status ?? 'awaiting_user')
}

export async function removePendingDappRequest(requestId: string) {
  await removeDappRequest(requestId)
}

/** Drop session-backed dApp approval queue (and legacy local key). */
export async function clearPendingDappRequests() {
  await clearAllDappRequests()
}

export async function clearSession() {
  await ensureAccountsPartitionMigrated()
  await clearAllMnemonicVaultRecords()
  await clearAllDappRequests()
  await clearAllActivityHistory()
  const { env } = await resolveLiveStorage()
  await chrome.storage.local.remove([
    envStorageKey(env, ENV_SUFFIX.accountsByNetwork),
    envStorageKey(env, ENV_SUFFIX.activeAccountIdByNetwork),
    envStorageKey(env, ENV_SUFFIX.setupStateByNetwork),
    envStorageKey(env, ENV_SUFFIX.removedAccounts),
    envStorageKey(env, ENV_SUFFIX.accountSigners),
    envStorageKey(env, ENV_SUFFIX.pendingRuleConfirms),
    envStorageKey(env, ENV_SUFFIX.dappSessionGrants),
    envStorageKey(env, ENV_SUFFIX.multisigPendingInvites),
    envStorageKey(env, ENV_SUFFIX.multisigDraftMeta),
    envStorageKey(env, ENV_SUFFIX.multisigProposalsBannerDismissed),
    envStorageKey(env, ENV_SUFFIX.mnemonicVault),
    envStorageKey(env, ENV_SUFFIX.accountLabels),
    STORAGE_KEYS.legacyAccountPublicKey,
    STORAGE_KEYS.dappPermissions,
    STORAGE_KEYS.dappDisconnectedOrigins,
    STORAGE_KEYS.pendingDappRequests,
    STORAGE_KEYS.accountCustomization,
  ])
}

/** Reset migration latch for tests. */
export function resetAccountsPartitionMigrationForTests(): void {
  accountsMigratePromise = null
}

export async function getDeveloperMode(): Promise<boolean> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.developerMode])
  return res[STORAGE_KEYS.developerMode] === true
}

export async function setDeveloperMode(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.developerMode]: enabled })
}

export type DeveloperApiTarget = 'staging' | 'preview'

export async function getDeveloperApiTarget(): Promise<DeveloperApiTarget> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.developerApiTarget])
  return res[STORAGE_KEYS.developerApiTarget] === 'preview' ? 'preview' : 'staging'
}

export async function setDeveloperApiTarget(target: DeveloperApiTarget): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.developerApiTarget]: target })
}

export async function getDeveloperModeLastOkAt(): Promise<number | undefined> {
  const res = await chrome.storage.local.get([STORAGE_KEYS.developerModeLastOkAt])
  const value = res[STORAGE_KEYS.developerModeLastOkAt]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export async function setDeveloperModeLastOkAt(at: number): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.developerModeLastOkAt]: at })
}

export async function clearDeveloperModeLastOkAt(): Promise<void> {
  await chrome.storage.local.remove([STORAGE_KEYS.developerModeLastOkAt])
}
