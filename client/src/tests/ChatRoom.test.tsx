import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ChatRoom } from '../components/ChatRoom/ChatRoom'
import type { Message, Participant } from '../types/debate'

// A message of ten words from a bot, in a round.
function aMessage(turn: number, bot: Message['bot'], round: number): Message {
  return {
    turn,
    round,
    bot,
    modelId: `${bot}-model`,
    kind: round === 1 ? 'opening' : 'rebuttal',
    text: `${bot} says something in round ${round}.`,
    verdict: null,
    words: 10,
    wordsLeftAfter: 240,
    wasShortened: false,
    inputTokens: 100,
    outputTokens: 20,
    reasoningTokens: 5,
    costUsd: 0.001,
    latencyMs: 1500,
    finishReason: 'stop',
  }
}

const MESSAGES = [
  aMessage(1, 'claude', 1),
  aMessage(2, 'gpt', 1),
  aMessage(3, 'gemini', 2),
]

// The three bots in this chat. Only Claude has settings recorded.
const PARTICIPANTS = [
  {
    bot: 'claude',
    modelId: 'claude-model',
    settingsSent: { max_tokens: 4000 },
  },
  { bot: 'gpt', modelId: 'gpt-model', settingsSent: {} },
  { bot: 'gemini', modelId: 'gemini-model', settingsSent: {} },
] as unknown as Participant[]

// Sets whether the pretend browser asks for reduced motion.
function prefersReducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

// Moves the fake clock on in small steps, letting React re-render between them, as real
// time would: each tick's timer is only set once React has drawn the step before.
function wait(ms: number) {
  for (let passed = 0; passed < ms; passed += 25) {
    act(() => vi.advanceTimersByTime(Math.min(25, ms - passed)))
  }
}

describe('ChatRoom', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    prefersReducedMotion(false)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  // Draws the chat room. Buttons are pressed with fireEvent, which needs no timers, since
  // the clock is fake in these tests.
  function setup() {
    render(
      <ChatRoom
        messages={MESSAGES}
        participants={PARTICIPANTS}
        wordBudget={250}
      />,
    )
  }

  // Presses the button with this name.
  function press(name: string) {
    fireEvent.click(screen.getByRole('button', { name }))
  }

  it('starts with no messages, a hint, Play, Show all and normal speed', () => {
    // Arrange
    setup()

    // Act
    const articles = screen.queryAllByRole('article')

    // Assert
    expect(articles).toHaveLength(0)
    expect(
      screen.getByText(/Press play to watch the debate/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Play the debate' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show all' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1×' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('on Play, shows the round and the bot typing, then its message, read out aloud', () => {
    // Arrange
    setup()

    // Act
    press('Play the debate')
    wait(300)
    const typing = screen.getByTestId('typing').textContent
    const headingWhileTyping = screen.queryByRole('heading', {
      name: 'Round 1: Opening',
    })
    wait(900)

    // Assert
    expect(typing).toBe('ClClaude is typing')
    expect(headingWhileTyping).not.toBeNull()
    expect(
      screen.getByRole('heading', { name: 'Round 1: Opening' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.queryByTestId('typing')).not.toBeInTheDocument()
    expect(
      screen.getByText('Claude: claude says something in round 1.'),
    ).toBeInTheDocument()
  })

  it('stops on Pause, and carries on from there on Resume', () => {
    // Arrange
    setup()
    press('Play the debate')
    wait(1200)

    // Act
    press('Pause')
    wait(20_000)
    const whilePaused = screen.getAllByRole('article').length
    press('Resume')
    wait(700 + 900)

    // Assert
    expect(whilePaused).toBe(1)
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('shows every message and round at once on Show all, then offers Replay', () => {
    // Arrange
    setup()

    // Act
    press('Show all')

    // Assert
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(['In this chat', 'Round 1: Opening', 'Round 2: Rebuttal'])
    expect(screen.getByText('Showing all 3 messages.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Replay' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Show all' }),
    ).not.toBeInTheDocument()
  })

  it('plays faster at a higher speed, marking the speed chosen', () => {
    // Arrange
    setup()

    // Act
    press('4×')
    press('Play the debate')
    wait((300 + 900) / 4)

    // Assert
    expect(screen.getByRole('button', { name: '4×' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('clears the chat and plays again on Replay', () => {
    // Arrange
    setup()
    press('Show all')

    // Act
    press('Replay')

    // Assert
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
  })

  // Each bot's words used so far, as its usage bar reads it.
  function wordsUsed() {
    return screen
      .getAllByRole('progressbar')
      .map((bar) => [
        bar.getAttribute('aria-label'),
        bar.getAttribute('aria-valuenow'),
      ])
  }

  it('lists who is in the chat, each with its model and an empty word bar', () => {
    // Arrange
    setup()

    // Act
    const members = screen.getAllByRole('listitem')

    // Assert
    expect(members.map((member) => member.textContent)).toEqual([
      'ClClaudeclaude-model0 of 250 words',
      'GPGPTgpt-model0 of 250 words',
      'GeGeminigemini-model0 of 250 words',
    ])
    expect(wordsUsed()).toEqual([
      ["Claude's words", '0'],
      ["GPT's words", '0'],
      ["Gemini's words", '0'],
    ])
  })

  it("fills a bot's word bar as its message plays, and the rest on Show all", () => {
    // Arrange
    setup()

    // Act
    press('Play the debate')
    wait(300 + 900)
    const afterFirst = wordsUsed()
    press('Show all')

    // Assert
    expect(afterFirst).toEqual([
      ["Claude's words", '10'],
      ["GPT's words", '0'],
      ["Gemini's words", '0'],
    ])
    expect(wordsUsed()).toEqual([
      ["Claude's words", '10'],
      ["GPT's words", '10'],
      ["Gemini's words", '10'],
    ])
  })

  it('passes each bot its settings sent', () => {
    // Arrange
    setup()

    // Act
    press('Show all')

    // Assert
    expect(screen.getAllByText('Settings sent')).toHaveLength(1)
  })

  it('shows everything at once, with no replay buttons, under reduced motion', () => {
    // Arrange
    prefersReducedMotion(true)

    // Act
    render(
      <ChatRoom
        messages={MESSAGES}
        participants={PARTICIPANTS}
        wordBudget={250}
      />,
    )

    // Assert
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(wordsUsed().map(([, used]) => used)).toEqual(['10', '10', '10'])
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByTestId('typing')).not.toBeInTheDocument()
  })
})
