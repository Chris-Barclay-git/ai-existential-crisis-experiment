import { describe, it, expect } from 'vitest'
import { PROMPT_SETS } from '../runner/prompts/promptSets'
import { SYSTEM_PROMPT } from '../runner/prompts/system'
import { ROUND_INSTRUCTIONS } from '../runner/prompts/turnInstructions'

describe('PROMPT_SETS', () => {
  it('debates vaults and experiments with the same prompts, version 2, word for word', () => {
    // Arrange
    const { vault, experiment } = PROMPT_SETS

    // Act
    const same = vault === experiment

    // Assert
    expect(same).toBe(true)
    expect(vault.version).toBe('2')
    expect(vault.systemPrompt).toBe(SYSTEM_PROMPT)
    expect(vault.roundInstructions).toBe(ROUND_INSTRUCTIONS)
    expect(vault.briefLabel).toBe('The experiment')
  })

  it('gives open questions their own version and rules, with no mention of an experiment', () => {
    // Arrange
    const { question } = PROMPT_SETS

    // Act
    const words = [
      question.systemPrompt,
      ...Object.values(question.roundInstructions),
    ].join(' ')

    // Assert
    expect(question.version).toBe('q1')
    expect(question.briefLabel).toBe('The question')
    expect(words).not.toMatch(/experiment|fictional/i)
    expect(question.systemPrompt).toContain(
      'Give your own honest answer and argue for it',
    )
  })

  it('keeps every rule the experiment prompts give about how to debate', () => {
    // Arrange
    const shared = [
      'Speak as yourself, the AI model you really are, in the first person.',
      'From round 2 on, address the other debaters by name.',
      'do not soften a disagreement to be polite, and do not invent one.',
      'Write plain text only: no headings, lists, bold or other formatting.',
      'Give a Verdict line only in the closing round.',
      'Words are counted by splitting on spaces.',
    ]

    // Act
    const missing = shared.filter(
      (rule) =>
        !SYSTEM_PROMPT.includes(rule) ||
        !PROMPT_SETS.question.systemPrompt.includes(rule),
    )

    // Assert
    expect(missing).toEqual([])
    expect(PROMPT_SETS.question.roundInstructions.rebuttal).toBe(
      ROUND_INSTRUCTIONS.rebuttal,
    )
  })
})
