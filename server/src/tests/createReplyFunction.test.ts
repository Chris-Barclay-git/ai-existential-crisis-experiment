import { describe, it, expect } from 'vitest'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import type { BotModel } from '../types/models'

describe('createReplyFunction', () => {
  it('makes the GPT and Gemini adapters without needing an API key', () => {
    // Arrange
    const models: BotModel[] = [
      { provider: 'openai', modelId: 'gpt-6.3-astra' },
      { provider: 'google', modelId: 'gemini-4-carbon' },
    ]

    // Act
    const adapters = models.map(createReplyFunction)

    // Assert
    expect(adapters.map((adapter) => typeof adapter)).toEqual([
      'function',
      'function',
    ])
  })

  it('has no adapter yet for xAI, which comes in ticket 11', () => {
    // Arrange
    const models: BotModel[] = [{ provider: 'xai', modelId: 'grok-4.7' }]

    // Act
    const adapters = models.map(createReplyFunction)

    // Assert
    expect(adapters).toEqual([null])
  })
})
