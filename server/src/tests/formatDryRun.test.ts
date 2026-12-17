import { describe, it, expect } from 'vitest'
import { MODEL_SETS } from '../data/models'
import { formatDryRun } from '../runner/formatDryRun'
import type { DryRun } from '../runner/formatDryRun'

// A dry run of Vault 11 with made-up figures, changed as a test needs.
function dryRun(overrides: Partial<DryRun> = {}): DryRun {
  return {
    vault: {
      id: 1,
      kind: 'vault',
      number: 11,
      slug: 'vault-11',
      title: 'The yearly choice',
      teaser: 'T',
      brief: 'B',
    },
    setName: 'flagship',
    bots: MODEL_SETS.flagship.bots,
    systemPrompt: 'The rules.',
    promptVersion: '1',
    openingPrompts: {
      claude: 'Claude’s prompt.',
      gpt: 'GPT’s prompt.',
      gemini: 'Gemini’s prompt.',
      grok: 'Grok’s prompt.',
    },
    estimate: {
      byProvider: {
        anthropic: 1.546,
        openai: 1.546,
        google: 0.772,
        xai: 0.258,
      },
      totalUsd: 4.12,
      inputTokensPerCall: {
        anthropic: 2179,
        openai: 2179,
        google: 2179,
        xai: 3479,
      },
    },
    capUsd: 4.5,
    check: { allowed: true, reasons: [] },
    ...overrides,
  }
}

describe('formatDryRun', () => {
  it('says what is being run and that no AI is called', () => {
    // Arrange
    const run = dryRun()

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text.split('\n')[0]).toBe(
      'Dry run: Vault 11, "The yearly choice", flagship models. No AI is called.',
    )
  })

  it('names an experiment as an experiment', () => {
    // Arrange
    const run = dryRun({
      vault: {
        id: 7,
        kind: 'experiment',
        number: 1,
        slug: 'experiment-1',
        title: 'The kinder family chat',
        teaser: 'T',
        brief: 'B',
      },
    })

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text.split('\n')[0]).toBe(
      'Dry run: Experiment 1, "The kinder family chat", flagship models. No AI is called.',
    )
  })

  it('prints the system prompt with its version and every bot’s round 1 prompt', () => {
    // Arrange
    const run = dryRun()

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text).toContain('--- System prompt (version 1) ---\nThe rules.')
    expect(text).toContain(
      '--- Round 1 prompt for Claude (claude-fable-5-2) ---\nClaude’s prompt.',
    )
    expect(text).toContain(
      '--- Round 1 prompt for Grok (grok-4.7) ---\nGrok’s prompt.',
    )
  })

  it('prints the worst case per company and in all', () => {
    // Arrange
    const run = dryRun()

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text).toContain(
      'every turn uses its 4,000-token ceiling, comes back empty, and its retry uses 8,000',
    )
    expect(text).toContain('Anthropic  US$1.55')
    expect(text).toContain('xAI        US$0.26')
    expect(text).toContain('Total      US$4.12')
  })

  it('says when the run is allowed', () => {
    // Arrange
    const run = dryRun()

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text.split('\n').at(-1)).toBe(
      'Allowed: this run stays under every limit.',
    )
  })

  it('lists every reason when the run would be refused', () => {
    // Arrange
    const run = dryRun({
      check: {
        allowed: false,
        reasons: ['Anthropic: too much.', 'This run could cost too much.'],
      },
    })

    // Act
    const text = formatDryRun(run)

    // Assert
    expect(text).toContain(
      'Refused:\n- Anthropic: too much.\n- This run could cost too much.',
    )
  })
})
