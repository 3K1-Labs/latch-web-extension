import type { Network } from '@latch/types'

/**
 * Contracts Latch recognises as session targets (no warning on the Grant session screen).
 * Empty until product curates a list: every session request shows the "unknown contract" warning.
 */
const KNOWN_SESSION_CONTRACTS: Record<Network, ReadonlySet<string>> = {
  testnet: new Set<string>(),
  mainnet: new Set<string>(),
}

export function isKnownSessionContract(network: Network, contract: string): boolean {
  return KNOWN_SESSION_CONTRACTS[network].has(contract.trim())
}
