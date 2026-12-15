import { beforeEach, describe, expect, it, vi } from 'vitest'

const execute = vi.fn()
const sync = vi.fn()

vi.mock('../backend', () => ({
  BackendError: class BackendError extends Error {
    code?: string
    constructor(message: string, opts?: { code?: string }) {
      super(message)
      this.code = opts?.code
    }
  },
  executeMultisigProposal: (...a: unknown[]) => execute(...a),
}))
vi.mock('./syncLocalAccounts', () => ({
  syncLocalMultisigAccountsFromBackend: (...a: unknown[]) => sync(...a),
}))

import { BackendError } from '../backend'
import { executeMultisigProposalInBackground } from './executeProposal'

describe('executeMultisigProposalInBackground', () => {
  beforeEach(() => {
    execute.mockReset()
    sync.mockReset().mockResolvedValue({ accounts: [], created: [], updated: true })
  })

  it('re-syncs local accounts after a rule change with members updated', async () => {
    execute.mockResolvedValue({ hash: 'h', executed: true, membersPending: false })
    const res = await executeMultisigProposalInBackground({ proposalId: 'p', ruleChange: true })
    expect(res.membersPending).toBe(false)
    expect(sync).toHaveBeenCalledTimes(1)
  })

  it('does not sync when members are still pending', async () => {
    execute.mockResolvedValue({ hash: 'h', executed: true, membersPending: true })
    const res = await executeMultisigProposalInBackground({ proposalId: 'p', ruleChange: true })
    expect(res.membersPending).toBe(true)
    expect(sync).not.toHaveBeenCalled()
  })

  it('does not sync after a send proposal', async () => {
    execute.mockResolvedValue({ hash: 'h', executed: true, membersPending: false })
    await executeMultisigProposalInBackground({ proposalId: 'p' })
    expect(sync).not.toHaveBeenCalled()
  })

  it('treats legacy members_not_updated as membersPending', async () => {
    execute.mockRejectedValue(
      new (BackendError as unknown as new (m: string, o: { code: string }) => Error)('x', {
        code: 'members_not_updated',
      })
    )
    const res = await executeMultisigProposalInBackground({ proposalId: 'p', ruleChange: true })
    expect(res).toEqual({ executed: true, membersPending: true })
  })

  it('reports membersPending when the follow-up sync fails', async () => {
    execute.mockResolvedValue({ hash: 'h', executed: true, membersPending: false })
    sync.mockRejectedValue(new Error('offline'))
    const res = await executeMultisigProposalInBackground({ proposalId: 'p', ruleChange: true })
    expect(res.membersPending).toBe(true)
  })

  it('rethrows other errors', async () => {
    execute.mockRejectedValue(new Error('boom'))
    await expect(
      executeMultisigProposalInBackground({ proposalId: 'p', ruleChange: true })
    ).rejects.toThrow('boom')
  })
})
