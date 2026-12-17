import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { DebateHighlights } from '../components/DebateHighlights/DebateHighlights'

const HIGHLIGHTS = [
  {
    title: 'Is this just Milgram again?',
    text: 'Claude compared it; Gemini disagreed.',
  },
  {
    title: 'Would they go along with it?',
    text: 'GPT expected so; Claude doubted it.',
  },
]

describe('DebateHighlights', () => {
  it('shows each point they argued about, as a question with who said what', () => {
    // Arrange
    render(<DebateHighlights highlights={HIGHLIGHTS} />)

    // Act
    const box = screen.getByRole('region', { name: 'What they argued about' })

    // Assert
    expect(
      within(box)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Is this just Milgram again?', 'Would they go along with it?'])
    expect(
      within(box).getByText('Claude compared it; Gemini disagreed.'),
    ).toBeInTheDocument()
  })

  it('says it is our summary, not the bots’ words', () => {
    // Arrange
    render(<DebateHighlights highlights={HIGHLIGHTS} />)

    // Act
    const note = screen.getByText(
      'Our summary of the debate, not written by the bots.',
    )

    // Assert
    expect(note).toBeInTheDocument()
  })
})
