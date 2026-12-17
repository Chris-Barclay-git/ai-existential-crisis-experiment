import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { VerdictList } from '../components/VerdictList/VerdictList'

describe('VerdictList', () => {
  it("shows each bot's avatar, name and verdict in the order given", () => {
    // Arrange
    const verdicts = [
      { bot: 'grok', verdict: 'It cannot be justified.' },
      { bot: 'claude', verdict: 'It is murder by proxy.' },
    ] as const

    // Act
    render(<VerdictList verdicts={[...verdicts]} />)

    // Assert
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      'GrGrok: It cannot be justified.',
      'ClClaude: It is murder by proxy.',
    ])
    expect(screen.getByTestId('avatar-grok')).toBeInTheDocument()
  })

  it('says No verdict for a bot that gave none', () => {
    // Arrange
    const verdicts = [{ bot: 'gemini' as const, verdict: null }]

    // Act
    render(<VerdictList verdicts={verdicts} />)

    // Assert
    expect(screen.getByText('No verdict')).toBeInTheDocument()
  })
})
