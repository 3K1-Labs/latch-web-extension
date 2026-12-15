// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GrantSessionScreen } from './GrantSessionScreen'

const REQUEST = {
  targetContract: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  sessionPublicKey: 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H',
  allowedFns: ['play', 'claim_reward'],
  durationSeconds: 7200,
}

function renderScreen(props: Partial<React.ComponentProps<typeof GrantSessionScreen>> = {}) {
  const onApprove = vi.fn()
  const onReject = vi.fn()
  render(
    <GrantSessionScreen
      origin="https://app.example"
      request={REQUEST}
      smartAccountAddress="CCVQSVAAVAZRKSRPIM4532FDQLEU66QOIAGED776ERV2IJP24OGK3IOS"
      knownContract={false}
      busy={false}
      onApprove={onApprove}
      onReject={onReject}
      {...props}
    />
  )
  return { onApprove, onReject }
}

describe('GrantSessionScreen', () => {
  afterEach(cleanup)

  it('shows the origin, every function, duration and fee note', () => {
    renderScreen()
    expect(screen.getByText('https://app.example')).toBeTruthy()
    expect(screen.getByText('play')).toBeTruthy()
    expect(screen.getByText('claim_reward')).toBeTruthy()
    expect(screen.getByText('2 hours')).toBeTruthy()
    expect(screen.getByText(/pays its own network fees/)).toBeTruthy()
  })

  it('flags an unknown contract, not a known one', () => {
    renderScreen()
    expect(screen.getByText(/doesn't recognise this contract/)).toBeTruthy()
    cleanup()
    renderScreen({ knownContract: true })
    expect(screen.queryByText(/doesn't recognise this contract/)).toBeNull()
  })

  it('approves and rejects; disables both while busy', () => {
    const { onApprove, onReject } = renderScreen()
    fireEvent.click(screen.getByText('Approve'))
    fireEvent.click(screen.getByText('Reject'))
    expect(onApprove).toHaveBeenCalledTimes(1)
    expect(onReject).toHaveBeenCalledTimes(1)
    cleanup()
    const busy = renderScreen({ busy: true, progressLabel: 'Granting…' })
    fireEvent.click(screen.getByText('Granting…'))
    expect(busy.onApprove).not.toHaveBeenCalled()
  })
})
