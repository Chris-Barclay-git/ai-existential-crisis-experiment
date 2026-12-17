import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BotStats } from '../components/BotStats/BotStats'
import type { Participant } from '../types/debate'
import type { DebatePrompts } from '../types/debatePrompts'

// Claude's line-up and totals for a debate.
function claude(changes: Partial<Participant> = {}): Participant {
  return {
    bot: 'claude',
    provider: 'anthropic',
    modelId: 'claude-fable-5-2',
    settingsSent: { max_tokens: 4000, effort: 'medium' },
    prices: {
      inputPerMillion: 8,
      outputPerMillion: 40,
      checkedOn: '2026-12-16',
    },
    stats: {
      wordsUsed: 231,
      inputTokens: 5400,
      outputTokens: 420,
      reasoningTokens: 900,
      costUsd: 0.0123,
      averageLatencyMs: 8400,
      noReplies: 0,
    },
    ...changes,
  }
}

// The rules, and one prompt for each of two bots.
const PROMPTS: DebatePrompts = {
  systemPrompt: 'The rules every bot got.',
  turns: [
    {
      turn: 1,
      round: 1,
      bot: 'claude',
      promptText: 'Claude, open the debate.',
    },
    { turn: 2, round: 1, bot: 'gpt', promptText: 'GPT, your opening.' },
    { turn: 5, round: 2, bot: 'claude', promptText: 'Claude, your rebuttal.' },
  ],
}

// Draws Claude's card with a fake prompt loader.
function setup(
  participant = claude(),
  loadPrompts = vi.fn(async () => PROMPTS),
) {
  render(
    <BotStats
      participant={participant}
      debateId={3}
      wordBudget={250}
      loadPrompts={loadPrompts}
    />,
  )
  return { loadPrompts, user: userEvent.setup() }
}

// The value written under a figure's label.
function figure(label: string) {
  return screen.getByText(label).nextElementSibling?.textContent
}

describe('BotStats', () => {
  it("shows the bot's model, words, tokens, cost, reply time and prices", () => {
    // Arrange
    setup()

    // Act
    const card = screen.getByRole('article', { name: "Claude's stats" })

    // Assert
    expect(within(card).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Claude claude-fable-5-2',
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '231 of 250 words',
    )
    expect(figure('Tokens in')).toBe('5,400')
    expect(figure('Tokens out')).toBe('420')
    expect(figure('Thinking')).toBe('900')
    expect(figure('Cost')).toBe('US$0.0123')
    expect(figure('Average reply time')).toBe('8.4 s')
    expect(figure('Missed turns')).toBe('0')
    expect(
      screen.getByText(
        'Priced at US$8.00 in and US$40.00 out per million tokens, checked 2026-12-16.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/"effort": "medium"/)).toBeInTheDocument()
  })

  it('says when thinking or prices were not recorded, and hides empty settings', () => {
    // Arrange
    const participant = claude({ prices: null, settingsSent: {} })
    participant.stats.reasoningTokens = null

    // Act
    setup(participant)

    // Assert
    expect(figure('Thinking')).toBe('Not reported')
    expect(screen.getByText('Prices not recorded.')).toBeInTheDocument()
    expect(screen.queryByText('Settings sent')).not.toBeInTheDocument()
  })

  it('shows a price exactly, without rounding it to the cent', () => {
    // Arrange
    const participant = claude({
      prices: {
        inputPerMillion: 0.075,
        outputPerMillion: 0.3,
        checkedOn: '2026-12-16',
      },
    })

    // Act
    setup(participant)

    // Assert
    expect(
      screen.getByText(
        'Priced at US$0.075 in and US$0.30 out per million tokens, checked 2026-12-16.',
      ),
    ).toBeInTheDocument()
  })

  it('loads nothing until "What this bot saw" is opened', () => {
    // Arrange
    const { loadPrompts } = setup()

    // Act
    const toggle = screen.getByRole('button', { name: 'What this bot saw' })

    // Assert
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(loadPrompts).not.toHaveBeenCalled()
    expect(
      screen.queryByText('The rules every bot got.'),
    ).not.toBeInTheDocument()
  })

  it('on opening, loads the prompts and shows the rules and only its own turns', async () => {
    // Arrange
    const { loadPrompts, user } = setup()

    // Act
    await user.click(screen.getByRole('button', { name: 'What this bot saw' }))

    // Assert
    expect(
      screen.getByRole('button', { name: 'What this bot saw' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      await screen.findByText('The rules every bot got.'),
    ).toBeInTheDocument()
    expect(loadPrompts).toHaveBeenCalledWith(3)
    expect(
      screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent),
    ).toEqual([
      'The rules every bot got',
      'Round 1: Opening',
      'Round 2: Rebuttal',
    ])
    expect(screen.getByText('Claude, open the debate.')).toBeInTheDocument()
    expect(screen.getByText('Claude, your rebuttal.')).toBeInTheDocument()
    expect(screen.queryByText('GPT, your opening.')).not.toBeInTheDocument()
  })

  it('says it is loading while the prompts are on their way', async () => {
    // Arrange
    const { user } = setup(
      claude(),
      vi.fn(() => new Promise<DebatePrompts>(() => {})),
    )

    // Act
    await user.click(screen.getByRole('button', { name: 'What this bot saw' }))

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading what Claude saw…',
    )
  })

  it('shows the error message when the prompts cannot be loaded', async () => {
    // Arrange
    const failing = vi.fn(async (): Promise<DebatePrompts> => {
      throw new Error(
        'Could not load what this bot saw right now. Please try again soon.',
      )
    })
    const { user } = setup(claude(), failing)

    // Act
    await user.click(screen.getByRole('button', { name: 'What this bot saw' }))

    // Assert
    expect(
      await screen.findByText(
        'Could not load what this bot saw right now. Please try again soon.',
      ),
    ).toBeInTheDocument()
  })

  it('hides the prompts on closing, and shows them again without loading twice', async () => {
    // Arrange
    const { loadPrompts, user } = setup()
    const toggle = screen.getByRole('button', { name: 'What this bot saw' })
    await user.click(toggle)
    await screen.findByText('The rules every bot got.')

    // Act
    await user.click(toggle)
    const whileClosed = screen.queryByText('The rules every bot got.')
    await user.click(toggle)

    // Assert
    expect(whileClosed).not.toBeInTheDocument()
    expect(screen.getByText('The rules every bot got.')).toBeInTheDocument()
    expect(loadPrompts).toHaveBeenCalledTimes(1)
  })
})
