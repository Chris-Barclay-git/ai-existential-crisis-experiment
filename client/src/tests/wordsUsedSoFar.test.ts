import { describe, it, expect } from 'vitest'
import { wordsUsedSoFar } from '../lib/wordsUsedSoFar'
import type { Message } from '../types/debate'

// A message from a bot that left it this many words.
function aMessage(bot: Message['bot'], wordsLeftAfter: number) {
  return { bot, wordsLeftAfter } as Message
}

describe('wordsUsedSoFar', () => {
  it('is 0 for a bot that has not spoken yet', () => {
    // Arrange
    const messages = [aMessage('gpt', 150)]

    // Act
    const used = wordsUsedSoFar(messages, 'claude', 250)

    // Assert
    expect(used).toBe(0)
  })

  it("uses the bot's latest message, not an earlier one or another bot's", () => {
    // Arrange
    const messages = [
      aMessage('claude', 160),
      aMessage('gpt', 10),
      aMessage('claude', 70),
      aMessage('gemini', 0),
    ]

    // Act
    const used = wordsUsedSoFar(messages, 'claude', 250)

    // Assert
    expect(used).toBe(180)
  })

  it('stays between 0 and the budget', () => {
    // Arrange
    const overspent = [aMessage('grok', -5)]
    const odd = [aMessage('grok', 300)]

    // Act
    const results = [
      wordsUsedSoFar(overspent, 'grok', 250),
      wordsUsedSoFar(odd, 'grok', 250),
    ]

    // Assert
    expect(results).toEqual([250, 0])
  })
})
