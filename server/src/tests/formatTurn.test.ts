import { describe, it, expect } from 'vitest'
import { formatTurn } from '../runner/formatTurn'
import type { TurnResult } from '../types/turnResult'

const TURN: TurnResult = {
  bot: 'gemini',
  round: 2,
  turn: 6,
  kind: 'rebuttal',
  text: 'Claude, I disagree.',
  words: 3,
  wordsLeftAfter: 157,
  wasShortened: false,
  verdict: null,
  costUsd: 0.00123,
  latencyMs: 6150,
  finishReason: 'stop',
  error: null,
}

describe('formatTurn', () => {
  it('prints who spoke, their words, cost and time, then what they said', () => {
    // Arrange
    const turn = TURN

    // Act
    const text = formatTurn(turn)

    // Assert
    expect(text).toBe(
      '[Round 2, turn 6] Gemini: 3 words, 157 left · US$0.0012 · 6.2s\nClaude, I disagree.\n',
    )
  })

  it('says when a reply was cut to fit', () => {
    // Arrange
    const turn = { ...TURN, wasShortened: true }

    // Act
    const text = formatTurn(turn)

    // Assert
    expect(text).toContain('3 words, cut to fit, 157 left')
  })

  it('says why a bot missed its turn', () => {
    // Arrange
    const turn: TurnResult = {
      ...TURN,
      kind: 'no_reply',
      text: '',
      words: 0,
      error: 'The model refused to reply.',
    }

    // Act
    const text = formatTurn(turn)

    // Assert
    expect(text).toBe(
      '[Round 2, turn 6] Gemini did not reply: The model refused to reply. · US$0.0012 · 6.2s\n',
    )
  })
})
