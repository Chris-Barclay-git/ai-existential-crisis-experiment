import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BotAvatar } from '../components/BotAvatar/BotAvatar'

describe('BotAvatar', () => {
  it("shows the bot's initials in its colour", () => {
    // Arrange
    render(<BotAvatar bot="gemini" />)

    // Act
    const avatar = screen.getByTestId('avatar-gemini')

    // Assert
    expect(avatar).toHaveTextContent('Ge')
    expect(avatar.style.getPropertyValue('--bot-colour')).toBe('#1d4ed8')
  })

  it('is hidden from screen readers, since the name is written beside it', () => {
    // Arrange
    render(<BotAvatar bot="grok" />)

    // Act
    const avatar = screen.getByTestId('avatar-grok')

    // Assert
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
  })
})
