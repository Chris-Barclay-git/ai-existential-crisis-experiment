import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { HomePage } from '../pages/HomePage/HomePage'

// Makes the site's fetch answer with a status and a body, or never answer.
function serverAnswers(status: number | 'never', body: unknown = []) {
  const fetchFunction = vi.fn(() =>
    status === 'never'
      ? new Promise<Response>(() => {})
      : Promise.resolve(new Response(JSON.stringify(body), { status })),
  )
  vi.stubGlobal('fetch', fetchFunction)
  return fetchFunction
}

// Draws the home page.
function showPage() {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

describe('HomePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the site name as the main heading', () => {
    // Arrange
    serverAnswers('never')

    // Act
    showPage()

    // Assert
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'AI Existential Crisis Experiment',
    )
  })

  it('shows the loading shapes while it asks for the results', () => {
    // Arrange
    const fetchFunction = serverAnswers('never')

    // Act
    showPage()

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the results…')
    expect(fetchFunction).toHaveBeenCalledWith('/api/results')
  })

  it("shows the results slideshow with each vault's verdicts", async () => {
    // Arrange
    serverAnswers(200, [
      {
        debateId: 1,
        featured: true,
        vault: { number: 11, slug: 'vault-11', title: 'The yearly choice' },
        verdicts: [{ bot: 'gemini', verdict: 'It teaches nothing.' }],
      },
    ])

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'The yearly choice',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('It teaches nothing.')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('says the first debates are on their way when nothing is published', async () => {
    // Arrange
    serverAnswers(200, [])

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByText(
        'The first debates are on their way. Check back soon.',
      ),
    ).toBeInTheDocument()
  })

  it('says plainly when the results cannot be loaded', async () => {
    // Arrange
    serverAnswers(502, { error: 'Could not load results' })

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByText(
        'Could not load the results right now. Please try again soon.',
      ),
    ).toBeInTheDocument()
  })
})
