import { describe, it, expect } from 'vitest'
import { costOf } from '../runner/costOf'
import type { ModelPrice } from '../types/models'

const FABLE: ModelPrice = {
  inputPerMillion: 8,
  outputPerMillion: 40,
  checkedOn: '2026-12-17',
  source: 'https://platform.claude.com/docs/en/about-claude/pricing',
}

describe('costOf', () => {
  it('charges input at the input price and output at the output price', () => {
    // Arrange
    const usage = {
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
      reasoningTokens: null,
    }

    // Act
    const cost = costOf(FABLE, usage)

    // Assert
    expect(cost).toBe(48)
  })

  it('charges reported reasoning tokens at the output price too', () => {
    // Arrange
    const usage = { inputTokens: 530, outputTokens: 199, reasoningTokens: 250 }

    // Act
    const cost = costOf(FABLE, usage)

    // Assert
    expect(cost).toBeCloseTo((530 * 8 + 449 * 40) / 1_000_000, 10)
  })

  it('costs the same whether thinking is reported apart or inside the output', () => {
    // Arrange
    const split = { inputTokens: 530, outputTokens: 199, reasoningTokens: 250 }
    const combined = {
      inputTokens: 530,
      outputTokens: 449,
      reasoningTokens: null,
    }

    // Act
    const costs = [costOf(FABLE, split), costOf(FABLE, combined)]

    // Assert
    expect(costs[0]).toBeCloseTo(costs[1], 10)
  })

  it('costs nothing for a call that used no tokens', () => {
    // Arrange
    const usage = { inputTokens: 0, outputTokens: 0, reasoningTokens: null }

    // Act
    const cost = costOf(FABLE, usage)

    // Assert
    expect(cost).toBe(0)
  })
})
