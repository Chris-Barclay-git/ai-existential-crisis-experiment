import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { HomePage } from '../pages/HomePage/HomePage'

type Answer = { status: number; body: unknown } | 'never'

// Makes the site's fetch answer each address its own way. An address not given never
// answers, as if still loading.
function serverAnswers(answers: Record<string, Answer>) {
  const fetchFunction = vi.fn((address: string) => {
    const answer = answers[address] ?? 'never'
    return answer === 'never'
      ? new Promise<Response>(() => {})
      : Promise.resolve(
          new Response(JSON.stringify(answer.body), { status: answer.status }),
        )
  })
  vi.stubGlobal('fetch', fetchFunction)
  return fetchFunction
}

const VAULT_11 = {
  kind: 'vault',
  number: 11,
  slug: 'vault-11',
  title: 'The yearly choice',
  teaser: 'Each year the residents must choose one of their own.',
  debateId: 1,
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
    serverAnswers({})

    // Act
    showPage()

    // Assert
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'AI Existential Crisis Experiment',
    )
  })

  it('says what the site is: a debate arena for AI chatbots', () => {
    // Arrange
    serverAnswers({})

    // Act
    showPage()

    // Assert
    expect(
      screen.getByText(/A debate arena for today's leading AI chatbots\./),
    ).toHaveTextContent(
      'Claude, GPT, Gemini and Grok get the same setup, the same rules and the same word budget',
    )
  })

  it('introduces the three kinds of debate in the order the page lists them', () => {
    // Arrange
    serverAnswers({})

    // Act
    showPage()

    // Assert
    expect(screen.getByText(/A debate arena/)).toHaveTextContent(
      /The experimental debates are .* the open questions are .* the vaults are /,
    )
  })

  it('shows the debates are loading while it asks for them, and asks for nothing else', () => {
    // Arrange
    const fetchFunction = serverAnswers({})

    // Act
    showPage()

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the debates…')
    expect(fetchFunction.mock.calls).toEqual([['/api/vaults']])
  })

  it('lists the vaults, each linking to its debate', async () => {
    // Arrange
    serverAnswers({ '/api/vaults': { status: 200, body: [VAULT_11] } })

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByRole('heading', { level: 2, name: 'The vaults' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: 'The yearly choice' }),
    ).toBeInTheDocument()
    expect(screen.getByText(VAULT_11.teaser)).toBeInTheDocument()
  })

  it('lists the experiments in their own section, above the vaults', async () => {
    // Arrange
    const experiment = {
      kind: 'experiment',
      number: 1,
      slug: 'experiment-1',
      title: 'The kinder family chat',
      teaser: 'An AI secretly rewrites a family chat.',
      debateId: 8,
    }
    serverAnswers({
      '/api/vaults': { status: 200, body: [VAULT_11, experiment] },
    })

    // Act
    showPage()

    // Assert
    const experimental = await screen.findByRole('region', {
      name: 'Experimental',
    })
    const vaults = screen.getByRole('region', { name: 'The vaults' })
    expect(
      within(experimental).getByRole('link', {
        name: 'Read the Experiment 1 debate',
      }),
    ).toHaveAttribute('href', '/experiments/experiment-1')
    expect(within(vaults).queryByText('The kinder family chat')).toBeNull()
    expect(
      experimental.compareDocumentPosition(vaults) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('lists the open questions between the experiments and the vaults, under /questions', async () => {
    // Arrange
    const experiment = {
      kind: 'experiment',
      number: 1,
      slug: 'experiment-1',
      title: 'The kinder family chat',
      teaser: 'An AI secretly rewrites a family chat.',
      debateId: 8,
    }
    const question = {
      kind: 'question',
      number: 1,
      slug: 'question-1',
      title: 'The meaning of life',
      teaser: 'The oldest question there is.',
      debateId: 11,
    }
    serverAnswers({
      '/api/vaults': { status: 200, body: [VAULT_11, experiment, question] },
    })

    // Act
    showPage()

    // Assert
    const questions = await screen.findByRole('region', {
      name: 'Open questions',
    })
    const vaults = screen.getByRole('region', { name: 'The vaults' })
    expect(
      within(questions).getByRole('link', {
        name: 'Read the Question 1 debate',
      }),
    ).toHaveAttribute('href', '/questions/question-1')
    expect(within(vaults).queryByText('The meaning of life')).toBeNull()
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(['Experimental', 'Open questions', 'The vaults'])
  })

  it('leaves out the Experimental section when no experiment is published', async () => {
    // Arrange
    serverAnswers({ '/api/vaults': { status: 200, body: [VAULT_11] } })

    // Act
    showPage()

    // Assert
    await screen.findByRole('heading', { level: 2, name: 'The vaults' })
    expect(
      screen.queryByRole('heading', { name: 'Experimental' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Open questions' }),
    ).not.toBeInTheDocument()
  })

  it('says the debates are on their way, with no lists, when nothing is published', async () => {
    // Arrange
    serverAnswers({ '/api/vaults': { status: 200, body: [] } })

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByText(
        'The first debates are on their way. Check back soon.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'The vaults' }),
    ).not.toBeInTheDocument()
  })

  it('says plainly when the debates cannot be loaded', async () => {
    // Arrange
    serverAnswers({ '/api/vaults': { status: 502, body: {} } })

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByText(
        'Could not load the vaults right now. Please try again soon.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'The first debates are on their way. Check back soon.',
      ),
    ).not.toBeInTheDocument()
  })
})
