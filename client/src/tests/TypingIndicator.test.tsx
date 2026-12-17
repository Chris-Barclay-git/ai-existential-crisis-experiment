import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TypingIndicator } from '../components/TypingIndicator/TypingIndicator'

describe('TypingIndicator', () => {
  it("says who is typing, beside the bot's avatar", () => {
    // Arrange
    render(<TypingIndicator bot="grok" />)

    // Act
    const typing = screen.getByTestId('typing')

    // Assert
    expect(typing).toHaveTextContent('Grok is typing')
    expect(screen.getByTestId('avatar-grok')).toBeInTheDocument()
  })

  it('is hidden from screen readers, which hear each message instead', () => {
    // Arrange
    render(<TypingIndicator bot="grok" />)

    // Act
    const typing = screen.getByTestId('typing')

    // Assert
    expect(typing).toHaveAttribute('aria-hidden', 'true')
  })
})
