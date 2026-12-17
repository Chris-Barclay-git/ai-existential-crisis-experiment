import { describe, it, expect } from 'vitest'
import { MODEL_SETS } from '../data/models'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import type { BotModel } from '../types/models'

describe('createReplyFunction', () => {
  it('makes the GPT, Gemini and Grok adapters without needing an API key', () => {
    // Arrange
    const models: BotModel[] = [
      MODEL_SETS.flagship.bots.gpt,
      MODEL_SETS.flagship.bots.gemini,
      MODEL_SETS.flagship.bots.grok,
    ]

    // Act
    const adapters = models.map(createReplyFunction)

    // Assert
    expect(adapters.map((adapter) => typeof adapter)).toEqual([
      'function',
      'function',
      'function',
    ])
  })
})
