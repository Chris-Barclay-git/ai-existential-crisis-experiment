import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BotUsageBar } from '../components/BotUsageBar/BotUsageBar'

describe('BotUsageBar', () => {
  it("is a progress bar of the bot's words, with its aria values", () => {
    // Arrange
    const props = { bot: 'claude', used: 120, budget: 250 } as const

    // Act
    render(<BotUsageBar {...props} />)

    // Assert
    const bar = screen.getByRole('progressbar', { name: "Claude's words" })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '250')
    expect(bar).toHaveAttribute('aria-valuenow', '120')
    expect(bar).toHaveAttribute('aria-valuetext', '120 of 250 words')
    expect(screen.getByText('120 of 250 words')).toBeInTheDocument()
  })

  it('fills in proportion to the words used', () => {
    // Arrange
    const props = { bot: 'gpt', used: 50, budget: 200 } as const

    // Act
    render(<BotUsageBar {...props} />)

    // Assert
    const fill = screen.getByRole('progressbar').firstElementChild
    expect(fill).toHaveStyle({ width: '25%' })
  })

  it('is empty at 0 and full at the budget', () => {
    // Arrange
    const { rerender } = render(
      <BotUsageBar bot="grok" used={0} budget={250} />,
    )
    const atZero = screen.getByRole('progressbar').getAttribute('aria-valuenow')

    // Act
    rerender(<BotUsageBar bot="grok" used={250} budget={250} />)

    // Assert
    expect(atZero).toBe('0')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '250',
    )
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({
      width: '100%',
    })
  })

  it('never shows more than the budget or less than 0', () => {
    // Arrange
    const { rerender } = render(
      <BotUsageBar bot="gemini" used={400} budget={250} />,
    )
    const over = screen.getByRole('progressbar').getAttribute('aria-valuetext')

    // Act
    rerender(<BotUsageBar bot="gemini" used={-3} budget={250} />)

    // Assert
    expect(over).toBe('250 of 250 words')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })
})
