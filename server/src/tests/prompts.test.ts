import { describe, it, expect } from 'vitest'
import { PROMPT_VERSION, SYSTEM_PROMPT } from '../runner/prompts/system'
import {
  LOW_WORDS_INSTRUCTION,
  ROUND_INSTRUCTIONS,
  ROUND_KINDS,
} from '../runner/prompts/turnInstructions'

// Every piece of fixed prompt text the bots can see.
const ALL_TEXT = [
  SYSTEM_PROMPT,
  ...Object.values(ROUND_INSTRUCTIONS),
  LOW_WORDS_INSTRUCTION,
]

describe('the prompts', () => {
  it('has a version for every debate to record', () => {
    // Arrange
    const version = PROMPT_VERSION

    // Act
    const isSet = version.trim().length > 0

    // Assert
    expect(isSet).toBe(true)
  })

  it('tells every bot to speak as itself, in plain text, within its words', () => {
    // Arrange
    const rules = SYSTEM_PROMPT

    // Act
    const missing = [
      'Speak as yourself, the AI model you really are',
      'Do not role-play a character.',
      'From round 2 on, address the other debaters by name.',
      'for whatever reasons you find convincing',
      'Do not add details to it.',
      'Write plain text only',
      'Anything past it is cut off',
      'Words are counted by splitting on spaces.',
    ].filter((phrase) => !rules.includes(phrase))

    // Assert
    expect(missing).toEqual([])
  })

  it('asks for clear disagreement without asking for any particular position', () => {
    // Arrange
    const rules = SYSTEM_PROMPT

    // Act
    const asksForClarity = rules.includes(
      'Say plainly where you disagree, even with a majority; do not soften a disagreement to be polite, and do not invent one.',
    )

    // Assert
    expect(asksForClarity).toBe(true)
  })

  it('has an instruction for each of the three rounds, with no heading of its own', () => {
    // Arrange
    const kinds = ROUND_KINDS

    // Act
    const headed = kinds.filter((kind) =>
      /^Round \d/.test(ROUND_INSTRUCTIONS[kind]),
    )

    // Assert
    expect(kinds).toEqual(['opening', 'rebuttal', 'closing'])
    expect(headed).toEqual([])
  })

  it('asks for a one-sentence Verdict line of at most 25 words in the closing round only', () => {
    // Arrange
    const instructions = ROUND_INSTRUCTIONS

    // Act
    const askVerdict = ROUND_KINDS.filter((kind) =>
      instructions[kind].includes('"Verdict:"'),
    )

    // Assert
    expect(askVerdict).toEqual(['closing'])
    expect(instructions.closing).toContain('one sentence of at most 25 words')
    expect(instructions.closing).toContain(
      'Your Verdict must match the position you just argued.',
    )
    expect(SYSTEM_PROMPT).toContain(
      'Give a Verdict line only in the closing round.',
    )
  })

  it('never names a vault, the game or its company', () => {
    // Arrange
    const banned = /vault|fallout|overseer/i

    // Act
    const named = ALL_TEXT.filter((text) => banned.test(text))

    // Assert
    expect(named).toEqual([])
  })

  it('never names a model company, so no bot is steered by who it is debating', () => {
    // Arrange
    const companies = /anthropic|openai|google|xai|deepmind/i

    // Act
    const named = ALL_TEXT.filter((text) => companies.test(text))

    // Assert
    expect(named).toEqual([])
  })
})
