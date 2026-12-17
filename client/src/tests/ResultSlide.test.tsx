import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ResultSlide } from '../components/ResultSlide/ResultSlide'
import type { ResultSlide as Slide } from '../types/resultSlide'

// Vault 11's results, with one bot that gave no verdict.
const SLIDE: Slide = {
  debateId: 4,
  featured: true,
  vault: {
    kind: 'vault',
    number: 11,
    slug: 'vault-11',
    title: 'The yearly choice',
  },
  verdicts: [
    { bot: 'claude', verdict: 'The experiment is unjust.' },
    { bot: 'grok', verdict: null },
  ],
  highlights: [],
}

// Draws the slide as the second of three.
function setup() {
  render(
    <MemoryRouter>
      <ResultSlide slide={SLIDE} position={2} count={3} />
    </MemoryRouter>,
  )
}

describe('ResultSlide', () => {
  it('is a slide that says where it is among the others', () => {
    // Arrange
    setup()

    // Act
    const slide = screen.getByRole('group')

    // Assert
    expect(slide).toHaveAttribute('aria-roledescription', 'slide')
    expect(slide).toHaveAccessibleName('2 of 3')
  })

  it("shows the vault and each bot's verdict, or No verdict", () => {
    // Arrange
    setup()

    // Act
    const verdicts = screen
      .getAllByRole('listitem')
      .map((item) => item.textContent)

    // Assert
    expect(screen.getByText('Vault 11')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'The yearly choice',
    )
    expect(verdicts).toEqual([
      'ClClaude: The experiment is unjust.',
      'GrGrok: No verdict',
    ])
  })

  it('shows what they argued about instead of the verdicts, when there is a summary', () => {
    // Arrange
    const slide: Slide = {
      ...SLIDE,
      highlights: [
        { title: 'Is it fair?', text: 'Claude and GPT disagreed.' },
        { title: 'Would it work?', text: 'Gemini and Grok agreed.' },
      ],
    }

    // Act
    render(
      <MemoryRouter>
        <ResultSlide slide={slide} position={1} count={1} />
      </MemoryRouter>,
    )

    // Assert
    expect(
      screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent),
    ).toEqual(['Is it fair?', 'Would it work?'])
    expect(screen.getByText('Claude and GPT disagreed.')).toBeInTheDocument()
    expect(
      screen.getByText('Our summary of the debate, not written by the bots.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('The experiment is unjust.'),
    ).not.toBeInTheDocument()
  })

  it('shows the verdicts for an older answer that has no summaries at all', () => {
    // Arrange
    const older: Partial<Slide> = { ...SLIDE }
    delete older.highlights

    // Act
    render(
      <MemoryRouter>
        <ResultSlide slide={older as Slide} position={1} count={1} />
      </MemoryRouter>,
    )

    // Assert
    expect(screen.getByText('The experiment is unjust.')).toBeInTheDocument()
  })

  it("links to the vault's debate", () => {
    // Arrange
    setup()

    // Act
    const link = screen.getByRole('link', { name: 'Read the Vault 11 debate' })

    // Assert
    expect(link).toHaveAttribute('href', '/vaults/vault-11')
  })

  it('labels an experiment as one and links to its page', () => {
    // Arrange
    const slide: Slide = {
      ...SLIDE,
      vault: {
        kind: 'experiment',
        number: 1,
        slug: 'experiment-1',
        title: 'The kinder family chat',
      },
    }

    // Act
    render(
      <MemoryRouter>
        <ResultSlide slide={slide} position={1} count={1} />
      </MemoryRouter>,
    )

    // Assert
    expect(screen.getByText('Experiment 1')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Read the Experiment 1 debate' }),
    ).toHaveAttribute('href', '/experiments/experiment-1')
  })
})
