import { describe, it, expect } from 'vitest'
import { formatPingResult } from '../runner/formatPingResult'
import type { PingResult } from '../types/pingResult'
import type { TurnReply } from '../types/turn'

const REPLY: TurnReply = {
  text: 'A word budget limits how much each bot may say.',
  inputTokens: 60,
  outputTokens: 190,
  reasoningTokens: 300,
  finishReason: 'stop',
  settingsSent: {},
}

const RESULT: PingResult = {
  bot: 'claude',
  provider: 'anthropic',
  modelId: 'claude-fable-5-2',
  reply: REPLY,
  error: null,
  words: 10,
  costUsd: 0.02008,
  latencyMs: 4321,
  spendLogId: 7,
}

describe('formatPingResult', () => {
  it('prints the reply, its figures and the spend_log row', () => {
    // Arrange
    const result = RESULT

    // Act
    const text = formatPingResult(result)

    // Assert
    expect(text).toBe(
      [
        'Ping claude (claude-fable-5-2)',
        '',
        'A word budget limits how much each bot may say.',
        '',
        '10 words · tokens in 60, out 190, reasoning 300 · US$0.0201 · 4.3s · finish stop',
        'Logged to spend_log (row 7)',
      ].join('\n'),
    )
  })

  it('says when reasoning tokens were not reported apart', () => {
    // Arrange
    const result = { ...RESULT, reply: { ...REPLY, reasoningTokens: null } }

    // Act
    const text = formatPingResult(result)

    // Assert
    expect(text).toContain('reasoning not reported')
  })

  it('shows an empty reply plainly', () => {
    // Arrange
    const result: PingResult = {
      ...RESULT,
      words: 0,
      reply: { ...REPLY, text: '', finishReason: 'length' },
    }

    // Act
    const text = formatPingResult(result)

    // Assert
    expect(text).toContain('(no text)')
    expect(text).toContain('finish length')
  })

  it('prints why a failed call failed', () => {
    // Arrange
    const result = {
      ...RESULT,
      reply: null,
      error: 'Anthropic 401: invalid x-api-key',
      costUsd: 0,
    }

    // Act
    const text = formatPingResult(result)

    // Assert
    expect(text).toContain('Failed: Anthropic 401: invalid x-api-key')
    expect(text).toContain('Logged to spend_log (row 7)')
  })
})
