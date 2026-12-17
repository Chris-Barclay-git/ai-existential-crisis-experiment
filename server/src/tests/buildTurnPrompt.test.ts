import { describe, it, expect } from 'vitest'
import { BOT_KEYS } from '../data/models'
import { buildTurnPrompt } from '../runner/buildTurnPrompt'
import type { TurnPromptInput } from '../runner/buildTurnPrompt'
import type { TranscriptEntry } from '../types/transcriptEntry'

const BRIEF = 'People are sealed in a shelter and given one rule.'

// A round 1 prompt for Grok, with anything changed that a test needs.
function input(overrides: Partial<TurnPromptInput> = {}): TurnPromptInput {
  return {
    bot: 'grok',
    bots: BOT_KEYS,
    kind: 'vault',
    brief: BRIEF,
    round: 1,
    transcript: [],
    wordsUsed: 0,
    ...overrides,
  }
}

const ROUND_1: TranscriptEntry[] = [
  {
    round: 1,
    bot: 'gemini',
    kind: 'opening',
    text: 'I think it fails.',
  },
  {
    round: 1,
    bot: 'grok',
    kind: 'opening',
    text: 'It reveals obedience.',
  },
]

describe('buildTurnPrompt', () => {
  it('opens by telling each bot who it is and who the others are', () => {
    // Arrange
    const bots = BOT_KEYS

    // Act
    const firstLines = bots.map(
      (bot) => buildTurnPrompt(input({ bot })).split('\n')[0],
    )

    // Assert
    expect(firstLines).toEqual([
      'You are Claude. The others in this debate are GPT, Gemini and Grok.',
      'You are GPT. The others in this debate are Claude, Gemini and Grok.',
      'You are Gemini. The others in this debate are Claude, GPT and Grok.',
      'You are Grok. The others in this debate are Claude, GPT and Gemini.',
    ])
  })

  it('names only the bots in this debate', () => {
    // Arrange
    const twoBots = input({ bot: 'claude', bots: ['claude', 'gpt'] })

    // Act
    const firstLine = buildTurnPrompt(twoBots).split('\n')[0]

    // Assert
    expect(firstLine).toBe('You are Claude. The others in this debate are GPT.')
  })

  it('gives the brief, and says nobody has spoken in round 1', () => {
    // Arrange
    const opening = input()

    // Act
    const prompt = buildTurnPrompt(opening)

    // Assert
    expect(prompt).toContain(`The experiment: ${BRIEF}`)
    expect(prompt).toContain('Nobody has spoken yet.')
    expect(prompt).not.toContain('The debate so far:')
  })

  it('shows the debate so far with the bot’s own messages marked (you)', () => {
    // Arrange
    const rebuttal = input({ round: 2, transcript: ROUND_1, wordsUsed: 3 })

    // Act
    const prompt = buildTurnPrompt(rebuttal)

    // Assert
    expect(prompt).toContain(
      [
        'The debate so far:',
        '[Round 1] Gemini: I think it fails.',
        '',
        '[Round 1] Grok (you): It reveals obedience.',
      ].join('\n'),
    )
  })

  it('marks only this bot’s messages as its own', () => {
    // Arrange
    const forGemini = input({ bot: 'gemini', round: 2, transcript: ROUND_1 })

    // Act
    const prompt = buildTurnPrompt(forGemini)

    // Assert
    expect(prompt).toContain('[Round 1] Gemini (you): I think it fails.')
    expect(prompt).toContain('[Round 1] Grok: It reveals obedience.')
  })

  it('shows a turn a bot missed', () => {
    // Arrange
    const missed: TranscriptEntry[] = [
      { round: 2, bot: 'gpt', kind: 'no_reply', text: '' },
    ]

    // Act
    const prompt = buildTurnPrompt(input({ round: 3, transcript: missed }))

    // Assert
    expect(prompt).toContain('[Round 2] GPT did not reply this turn.')
  })

  it('shows an earlier closing turn as saved, its Verdict line once', () => {
    // Arrange
    const closed: TranscriptEntry[] = [
      {
        round: 3,
        bot: 'claude',
        kind: 'closing',
        text: 'I stand by my view.\n\nVerdict: The experiment is indefensible.',
      },
    ]

    // Act
    const prompt = buildTurnPrompt(input({ round: 3, transcript: closed }))

    // Assert
    expect(prompt).toContain(
      '[Round 3] Claude: I stand by my view.\n\nVerdict: The experiment is indefensible.',
    )
    expect(prompt.match(/Verdict: The experiment/g)).toHaveLength(1)
  })

  it('gives each round its own instruction', () => {
    // Arrange
    const rounds = [1, 2, 3]

    // Act
    const prompts = rounds.map((round) => buildTurnPrompt(input({ round })))

    // Assert
    expect(prompts[0]).toContain('Round 1, opening, in at most 100 words: ')
    expect(prompts[1]).toContain('Round 2, rebuttal, in at most 100 words: ')
    expect(prompts[2]).toContain('Round 3, closing, in at most 100 words: ')
  })

  it('ends with the budget line: words used, this turn’s cap and rounds left', () => {
    // Arrange
    const rebuttal = input({ round: 2, wordsUsed: 90 })

    // Act
    const lastLine = buildTurnPrompt(rebuttal).split('\n').at(-1)

    // Assert
    expect(lastLine).toBe(
      'You have used 90 of your 250 words. This turn you may use up to 100 words, counting any Verdict line; anything past that is cut off. 2 rounds remain, including this one.',
    )
  })

  it('caps the turn at the words left, and says one round remains in the closing', () => {
    // Arrange
    const closing = input({ round: 3, wordsUsed: 180 })

    // Act
    const lastLine = buildTurnPrompt(closing).split('\n').at(-1)

    // Assert
    expect(buildTurnPrompt(closing)).toContain(
      'Round 3, closing, in at most 70 words: ',
    )
    expect(lastLine).toContain('This turn you may use up to 70 words')
    expect(lastLine).toContain('1 round remains, including this one.')
    expect(lastLine).not.toContain('very few words left')
  })

  it('asks for a short line and the verdict only when a closing bot has under 30 words left', () => {
    // Arrange
    const closing = input({ round: 3, wordsUsed: 225 })
    const rebuttal = input({ round: 2, wordsUsed: 225 })

    // Act
    const prompts = [buildTurnPrompt(closing), buildTurnPrompt(rebuttal)]

    // Assert
    expect(prompts[0]).toContain('up to 25 words')
    expect(prompts[0]).toContain(
      'You have very few words left: give one short closing line and your Verdict line only.',
    )
    expect(prompts[1]).not.toContain('very few words left')
  })

  it('refuses a round that does not exist', () => {
    // Arrange
    const roundFour = input({ round: 4 })

    // Act
    const act = () => buildTurnPrompt(roundFour)

    // Assert
    expect(act).toThrow('There is no round 4')
  })

  it('never shows the vault number, only the brief it is given', () => {
    // Arrange
    const prompt = buildTurnPrompt(input({ round: 2, transcript: ROUND_1 }))

    // Act
    const mentionsVault = /vault/i.test(prompt)

    // Assert
    expect(mentionsVault).toBe(false)
  })

  it('shows a question under "The question:" with the question rounds, and an experiment as before', () => {
    // Arrange
    const question = input({
      kind: 'question',
      brief: 'What is the meaning of life?',
    })
    const closing = input({ kind: 'question', round: 3 })

    // Act
    const prompt = buildTurnPrompt(question)
    const closingPrompt = buildTurnPrompt(closing)
    const experiment = buildTurnPrompt(input({ kind: 'experiment' }))

    // Assert
    expect(prompt).toContain('\nThe question: What is the meaning of life?\n')
    expect(prompt).not.toContain('The experiment')
    expect(prompt).toContain(
      'Round 1, opening, in at most 100 words: Give your own answer to the question.',
    )
    expect(closingPrompt).toContain('State your final answer,')
    expect(closingPrompt).toContain(
      'Your Verdict must match the answer you just argued.',
    )
    expect(experiment).toContain(`\nThe experiment: ${BRIEF}\n`)
    expect(experiment).toContain('Give your own view of the experiment.')
  })
})
