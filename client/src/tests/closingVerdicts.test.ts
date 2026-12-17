import { describe, it, expect } from 'vitest'
import { closingVerdicts } from '../lib/closingVerdicts'
import type { Message, Participant } from '../types/debate'

// A bot's message in a round, with or without a verdict.
function said(
  bot: Message['bot'],
  round: number,
  verdict: string | null = null,
) {
  return {
    bot,
    round,
    verdict,
    kind: round === 3 ? 'closing' : 'opening',
  } as Message
}

const PARTICIPANTS = (['claude', 'gpt', 'gemini', 'grok'] as const).map(
  (bot) => ({ bot }) as Participant,
)

describe('closingVerdicts', () => {
  it("gives each bot's last-round verdict in the bots' usual order", () => {
    // Arrange
    const messages = [
      said('grok', 1),
      said('grok', 3, 'Grok says no.'),
      said('claude', 3, 'Claude says no.'),
      said('gemini', 3, 'Gemini says no.'),
      said('gpt', 3, 'GPT says no.'),
    ]

    // Act
    const verdicts = closingVerdicts(messages, PARTICIPANTS, 3)

    // Assert
    expect(verdicts).toEqual([
      { bot: 'claude', verdict: 'Claude says no.' },
      { bot: 'gpt', verdict: 'GPT says no.' },
      { bot: 'gemini', verdict: 'Gemini says no.' },
      { bot: 'grok', verdict: 'Grok says no.' },
    ])
  })

  it('gives null for a bot that gave no verdict or missed its closing turn', () => {
    // Arrange
    const messages = [
      said('claude', 3, 'Claude says no.'),
      said('gpt', 3, null),
    ]

    // Act
    const verdicts = closingVerdicts(messages, PARTICIPANTS, 3)

    // Assert
    expect(verdicts.map((v) => v.verdict)).toEqual([
      'Claude says no.',
      null,
      null,
      null,
    ])
  })

  it('is empty before the last round is reached', () => {
    // Arrange
    const messages = [said('claude', 1), said('gpt', 2)]

    // Act
    const verdicts = closingVerdicts(messages, PARTICIPANTS, 3)

    // Assert
    expect(verdicts).toEqual([])
  })
})
