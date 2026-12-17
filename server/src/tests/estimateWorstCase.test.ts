import { describe, it, expect } from 'vitest'
import { MODEL_SETS } from '../data/models'
import { estimateWorstCase } from '../runner/estimateWorstCase'
import { SYSTEM_PROMPT } from '../runner/prompts/system'
import { VAULTS } from '../data/vaults'

const BRIEF = VAULTS[0].brief

describe('estimateWorstCase', () => {
  it('assumes every turn uses its whole ceiling and its whole retry', () => {
    // Arrange
    const bots = MODEL_SETS.flagship.bots

    // Act
    const estimate = estimateWorstCase(bots, SYSTEM_PROMPT, BRIEF)

    // Assert: 3 turns, each 4,000 + 8,000 output tokens at US$40 a million, plus input
    const outputOnly = (3 * 12_000 * 40) / 1_000_000
    const input =
      (3 * 2 * estimate.inputTokensPerCall.anthropic * 8) / 1_000_000
    expect(estimate.byProvider.anthropic).toBeCloseTo(outputOnly + input, 10)
  })

  it('sizes every prompt as if all 12 turns had used their full 100 words', () => {
    // Arrange
    const bots = MODEL_SETS.flagship.bots

    // Act
    const estimate = estimateWorstCase(bots, SYSTEM_PROMPT, BRIEF)

    // Assert: at least the 1,200 words of a full transcript, at 1.35 tokens a word
    expect(estimate.inputTokensPerCall.anthropic).toBeGreaterThan(1200 * 1.35)
  })

  it('adds the hidden instructions xAI puts in every Grok call', () => {
    // Arrange
    const bots = MODEL_SETS.flagship.bots

    // Act
    const estimate = estimateWorstCase(bots, SYSTEM_PROMPT, BRIEF)

    // Assert
    expect(
      estimate.inputTokensPerCall.xai - estimate.inputTokensPerCall.anthropic,
    ).toBe(1300)
  })

  it('totals the four companies, and puts Claude and GPT at the top', () => {
    // Arrange
    const bots = MODEL_SETS.flagship.bots

    // Act
    const { byProvider, totalUsd } = estimateWorstCase(
      bots,
      SYSTEM_PROMPT,
      BRIEF,
    )

    // Assert
    const sum = Object.values(byProvider).reduce((a, b) => a + b, 0)
    expect(totalUsd).toBeCloseTo(sum, 10)
    expect(byProvider.anthropic).toBeCloseTo(byProvider.openai, 10)
    expect(byProvider.anthropic).toBeGreaterThan(byProvider.google)
    expect(byProvider.google).toBeGreaterThan(byProvider.xai)
  })

  it('makes the dev set far cheaper than the flagship set', () => {
    // Arrange
    const sets = [MODEL_SETS.flagship.bots, MODEL_SETS.dev.bots]

    // Act
    const [flagship, dev] = sets.map(
      (bots) => estimateWorstCase(bots, SYSTEM_PROMPT, BRIEF).totalUsd,
    )

    // Assert
    expect(dev).toBeLessThan(flagship / 5)
  })
})
