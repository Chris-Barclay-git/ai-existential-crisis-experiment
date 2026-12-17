import { describe, it, expect } from 'vitest'
import { announceMessage } from '../lib/announceMessage'
import type { Message } from '../types/debate'

describe('announceMessage', () => {
  it('says who spoke and what they said, on one line', () => {
    // Arrange
    const message = {
      bot: 'gemini',
      kind: 'closing',
      text: 'I hold my view.\n\nVerdict: It cannot be justified.',
    } as Message

    // Act
    const said = announceMessage(message)

    // Assert
    expect(said).toBe(
      'Gemini: I hold my view. Verdict: It cannot be justified.',
    )
  })

  it('says when a bot missed its turn', () => {
    // Arrange
    const message = { bot: 'grok', kind: 'no_reply', text: '' } as Message

    // Act
    const said = announceMessage(message)

    // Assert
    expect(said).toBe('Grok did not reply this turn.')
  })
})
