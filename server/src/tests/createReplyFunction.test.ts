import { describe, it, expect } from 'vitest'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import type { BotModel } from '../types/models'

describe('createReplyFunction', () => {
  it('has no adapter yet for the providers still to come', () => {
    // Arrange
    const models: BotModel[] = [
      { provider: 'openai', modelId: 'gpt-6.3-astra' },
      { provider: 'google', modelId: 'gemini-4-carbon' },
      { provider: 'xai', modelId: 'grok-4.7' },
    ]

    // Act
    const adapters = models.map(createReplyFunction)

    // Assert
    expect(adapters).toEqual([null, null, null])
  })
})
