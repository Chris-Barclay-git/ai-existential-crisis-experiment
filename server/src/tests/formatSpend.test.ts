import { describe, it, expect } from 'vitest'
import { formatSpend } from '../runner/formatSpend'
import type { SpendByProvider } from '../types/providerSpend'

const SPEND: SpendByProvider = {
  anthropic: { costUsd: 0.010432, calls: 1, failedCalls: 0 },
  openai: { costUsd: 0.006408, calls: 1, failedCalls: 0 },
  google: { costUsd: 0.058625, calls: 2, failedCalls: 1 },
  xai: { costUsd: 0, calls: 0, failedCalls: 0 },
}

describe('formatSpend', () => {
  it('prints each company against the cap, then the total', () => {
    // Arrange
    const spend = SPEND

    // Act
    const text = formatSpend(spend, 4.5)

    // Assert
    expect(text).toBe(
      [
        'Spending so far, from spend_log:',
        'Anthropic  US$0.0104 of US$4.50 (0.2%)  1 call',
        'OpenAI     US$0.0064 of US$4.50 (0.1%)  1 call',
        'Google     US$0.0586 of US$4.50 (1.3%)  2 calls, 1 failed',
        'xAI        US$0.0000 of US$4.50 (0.0%)  0 calls',
        'Total      US$0.0755',
      ].join('\n'),
    )
  })
})
