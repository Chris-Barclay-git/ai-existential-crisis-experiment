import { describe, it, expect } from 'vitest'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import type { BotModel } from '../types/models'

describe('createReplyFunction', () => {
  it('makes the GPT adapter without needing an API key', () => {
    // Arrange
    const model: BotModel = { provider: 'openai', modelId: 'gpt-6.3-astra' }

    // Act
    const adapter = createReplyFunction(model)

    // Assert
    expect(adapter).toBeTypeOf('function')
  })

  it('has no adapter yet for the providers still to come', () => {
    // Arrange
    const models: BotModel[] = [
      { provider: 'google', modelId: 'gemini-4-carbon' },
      { provider: 'xai', modelId: 'grok-4.7' },
    ]

    // Act
    const adapters = models.map(createReplyFunction)

    // Assert
    expect(adapters).toEqual([null, null])
  })
})
