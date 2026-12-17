import { describe, it, expect } from 'vitest'
import { checkSpendCap } from '../runner/checkSpendCap'
import type { SpendCapInput } from '../runner/checkSpendCap'

const NOTHING = { anthropic: 0, openai: 0, google: 0, xai: 0 }

// A run with nothing spent yet and a modest plan, changed as a test needs.
function input(overrides: Partial<SpendCapInput> = {}): SpendCapInput {
  return {
    spent: NOTHING,
    planned: { anthropic: 1.56, openai: 1.56, google: 0.78, xai: 0.27 },
    capUsd: 4.5,
    maxCostUsd: null,
    ...overrides,
  }
}

describe('checkSpendCap', () => {
  it('allows a run that stays under the cap for every company', () => {
    // Arrange
    const fresh = input()

    // Act
    const check = checkSpendCap(fresh)

    // Assert
    expect(check).toEqual({ allowed: true, reasons: [] })
  })

  it('refuses a run that could take one company past the cap, and says why', () => {
    // Arrange
    const nearlySpent = input({ spent: { ...NOTHING, anthropic: 3.2 } })

    // Act
    const check = checkSpendCap(nearlySpent)

    // Assert
    expect(check).toEqual({
      allowed: false,
      reasons: [
        'Anthropic: US$3.20 spent + up to US$1.56 for this run would pass the US$4.50 cap.',
      ],
    })
  })

  it('allows a run that would land exactly on the cap', () => {
    // Arrange
    const exact = input({
      spent: { ...NOTHING, anthropic: 2.94 },
      planned: { ...NOTHING, anthropic: 1.56 },
    })

    // Act
    const check = checkSpendCap(exact)

    // Assert
    expect(check.allowed).toBe(true)
  })

  it('ignores companies the run does not use, however much they have spent', () => {
    // Arrange
    const onlyGrok = input({
      spent: { ...NOTHING, anthropic: 4.49 },
      planned: { ...NOTHING, xai: 0.01 },
    })

    // Act
    const check = checkSpendCap(onlyGrok)

    // Assert
    expect(check.allowed).toBe(true)
  })

  it('refuses a run whose total could pass --max-cost', () => {
    // Arrange
    const limited = input({ maxCostUsd: 1 })

    // Act
    const check = checkSpendCap(limited)

    // Assert
    expect(check).toEqual({
      allowed: false,
      reasons: [
        'This run could cost up to US$4.17, more than --max-cost US$1.00.',
      ],
    })
  })

  it('gives every reason when several limits would be passed', () => {
    // Arrange
    const both = input({
      spent: { anthropic: 4, openai: 4, google: 0, xai: 0 },
      maxCostUsd: 2,
    })

    // Act
    const check = checkSpendCap(both)

    // Assert
    expect(check.allowed).toBe(false)
    expect(check.reasons).toHaveLength(3)
  })

  it('counts what the run has already spent toward --max-cost', () => {
    // Arrange
    const midRun = input({
      planned: { ...NOTHING, anthropic: 0.5 },
      maxCostUsd: 1,
      alreadyInRunUsd: 0.7,
    })

    // Act
    const check = checkSpendCap(midRun)

    // Assert
    expect(check).toEqual({
      allowed: false,
      reasons: [
        'This run could cost up to US$1.20, more than --max-cost US$1.00.',
      ],
    })
  })
})
