import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatMessage } from '../components/ChatMessage/ChatMessage'
import type { Message } from '../types/debate'

// A normal opening turn from Claude; each test changes what it needs.
function aMessage(changes: Partial<Message> = {}): Message {
  return {
    turn: 1,
    round: 1,
    bot: 'claude',
    modelId: 'claude-fable-5-2',
    kind: 'opening',
    text: 'The coercion is real to them.\n\nSo the harm is real too.',
    verdict: null,
    words: 12,
    wordsLeftAfter: 238,
    wasShortened: false,
    inputTokens: 1241,
    outputTokens: 150,
    reasoningTokens: 50,
    costUsd: 0.0168,
    latencyMs: 2829,
    finishReason: 'stop',
    ...changes,
  }
}

describe('ChatMessage', () => {
  it("shows the bot's avatar, name and round, and what it said in paragraphs", () => {
    // Arrange
    render(<ChatMessage message={aMessage()} />)

    // Act
    const message = screen.getByRole('article', { name: 'Claude, round 1' })

    // Assert
    expect(screen.getByTestId('avatar-claude')).toHaveTextContent('Cl')
    expect(message).toHaveTextContent('Claude')
    expect(message).toHaveTextContent('Opening')
    expect(
      screen.getByText('The coercion is real to them.'),
    ).toBeInTheDocument()
    expect(screen.getByText('So the harm is real too.')).toBeInTheDocument()
  })

  it('shows the exact model, tokens, cost and response time under the bubble', () => {
    // Arrange
    render(<ChatMessage message={aMessage()} />)

    // Act
    const message = screen.getByRole('article')

    // Assert
    for (const detail of [
      'claude-fable-5-2',
      '1,241 in',
      '150 out',
      '50 thinking',
      'US$0.0168',
      '2.8 s',
    ]) {
      expect(message).toHaveTextContent(detail)
    }
  })

  it('says so when a provider did not report its thinking tokens', () => {
    // Arrange
    render(<ChatMessage message={aMessage({ reasoningTokens: null })} />)

    // Act
    const note = screen.getByText('thinking not reported')

    // Assert
    expect(note).toBeInTheDocument()
  })

  it('shows a closing verdict once, on its own line', () => {
    // Arrange
    const closing = aMessage({
      round: 3,
      kind: 'closing',
      text: 'I hold my view.\n\nVerdict: The experiment is indefensible.',
      verdict: 'The experiment is indefensible.',
    })
    render(<ChatMessage message={closing} />)

    // Act
    const verdict = screen.getByText('The experiment is indefensible.', {
      exact: false,
    })

    // Assert
    expect(verdict).toHaveTextContent(
      'Verdict: The experiment is indefensible.',
    )
    expect(screen.getByRole('article')).toHaveTextContent('Closing')
    expect(screen.getAllByText(/indefensible/)).toHaveLength(1)
  })

  it('marks a reply that was shortened to fit the word limit', () => {
    // Arrange
    render(<ChatMessage message={aMessage({ wasShortened: true })} />)

    // Act
    const tag = screen.getByText('Shortened to fit the word limit')

    // Assert
    expect(tag).toBeInTheDocument()
  })

  it('does not mark a reply that fitted', () => {
    // Arrange
    render(<ChatMessage message={aMessage()} />)

    // Act
    const tag = screen.queryByText('Shortened to fit the word limit')

    // Assert
    expect(tag).not.toBeInTheDocument()
  })

  it('shows a missed turn as one, with the reason, in its round', () => {
    // Arrange
    const missed = aMessage({
      bot: 'grok',
      modelId: 'grok-4.7',
      round: 2,
      kind: 'no_reply',
      text: '',
      words: 0,
      finishReason: 'refused',
    })
    render(<ChatMessage message={missed} />)

    // Act
    const note = screen.getByText(/did not reply this turn/)

    // Assert
    expect(note).toHaveTextContent(
      'Grok did not reply this turn. It refused to reply.',
    )
    expect(
      screen.getByRole('article', { name: 'Grok, round 2' }),
    ).toHaveTextContent('Rebuttal')
  })

  it('opens "Settings sent" to show exactly what the company was sent', async () => {
    // Arrange
    const user = userEvent.setup()
    render(
      <ChatMessage
        message={aMessage()}
        settingsSent={{ model: 'claude-fable-5-2', max_tokens: 4000 }}
      />,
    )

    // Act
    await user.click(screen.getByText('Settings sent'))

    // Assert
    const settings = screen.getByText(/"max_tokens": 4000/)
    expect(settings).toBeVisible()
  })

  it('leaves out "Settings sent" when there are none to show', () => {
    // Arrange
    render(<ChatMessage message={aMessage()} settingsSent={{}} />)

    // Act
    const toggle = screen.queryByText('Settings sent')

    // Assert
    expect(toggle).not.toBeInTheDocument()
  })
})
