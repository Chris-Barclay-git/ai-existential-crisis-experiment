import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { DebatePage } from '../pages/DebatePage/DebatePage'
import type { Debate } from '../types/debate'

// A debate with one message, in a status.
function aDebate(status: 'draft' | 'published' = 'published'): Debate {
  return {
    debate: { id: 1, status, rounds: 3, debateWordBudget: 250 },
    vault: {
      kind: 'vault',
      number: 11,
      slug: 'vault-11',
      title: 'The yearly choice',
      brief: 'Once a year, the residents must choose.',
    },
    highlights: [],
    participants: [
      {
        bot: 'claude',
        modelId: 'claude-fable-5-2',
        settingsSent: {},
        prices: null,
        stats: {
          wordsUsed: 3,
          inputTokens: 100,
          outputTokens: 10,
          reasoningTokens: 5,
          costUsd: 0.001,
          averageLatencyMs: 1000,
          noReplies: 0,
        },
      },
    ],
    messages: [
      {
        turn: 1,
        round: 1,
        bot: 'claude',
        modelId: 'claude-fable-5-2',
        kind: 'opening',
        text: 'It is unjust.',
        verdict: null,
        words: 3,
        wordsLeftAfter: 247,
        wasShortened: false,
        inputTokens: 100,
        outputTokens: 10,
        reasoningTokens: 5,
        costUsd: 0.001,
        latencyMs: 1000,
        finishReason: 'stop',
      },
    ],
  } as unknown as Debate
}

// Makes the site's fetch answer with a status and a body.
function serverAnswers(status: number, body: unknown = {}) {
  const fetchFunction = vi.fn(
    async () => new Response(JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', fetchFunction)
  return fetchFunction
}

// Draws the debate page at a vault's address.
function showPage(slug = 'vault-11') {
  render(
    <MemoryRouter initialEntries={[`/vaults/${slug}`]}>
      <Routes>
        <Route path="/vaults/:slug" element={<DebatePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DebatePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("says it is loading while it asks for the vault's debate", () => {
    // Arrange
    const fetchFunction = serverAnswers(200, aDebate())

    // Act
    showPage()

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the debate…')
    expect(fetchFunction).toHaveBeenCalledWith('/api/vaults/vault-11/debate')
  })

  it("shows the vault's title, the experiment and the chat with its Play button", async () => {
    // Arrange
    serverAnswers(200, aDebate())

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'The yearly choice',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Vault 11')).toBeInTheDocument()
    expect(
      screen.getByText('Once a year, the residents must choose.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Play the debate' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Draft/)).not.toBeInTheDocument()
  })

  it("shows each bot's stats behind the scenes, without loading its prompts yet", async () => {
    // Arrange
    const fetchFunction = serverAnswers(200, aDebate())

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Behind the scenes',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('article', { name: "Claude's stats" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'What this bot saw' }),
    ).toBeInTheDocument()
    expect(fetchFunction).toHaveBeenCalledTimes(1)
  })

  it('shows where each bot landed near the top, once the debate has a closing round', async () => {
    // Arrange
    const debate = aDebate()
    debate.messages.push({
      ...debate.messages[0],
      turn: 9,
      round: 3,
      kind: 'closing',
      text: 'I hold my view.\nVerdict: It is unjust.',
      verdict: 'It is unjust.',
    })
    serverAnswers(200, debate)

    // Act
    showPage()

    // Assert
    const box = await screen.findByRole('region', { name: 'Where they landed' })
    expect(box).toHaveTextContent('Claude: It is unjust.')
  })

  it('leaves out where they landed when no bot has reached the closing round', async () => {
    // Arrange
    serverAnswers(200, aDebate())

    // Act
    showPage()

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'The yearly choice' })
    expect(
      screen.queryByRole('region', { name: 'Where they landed' }),
    ).not.toBeInTheDocument()
  })

  it('shows what they argued about under where they landed, when the debate has a summary', async () => {
    // Arrange
    const debate = aDebate()
    debate.highlights = [
      {
        title: 'Is there anything to learn?',
        text: 'Gemini said no; GPT disagreed.',
      },
    ]
    serverAnswers(200, debate)

    // Act
    showPage()

    // Assert
    const box = await screen.findByRole('region', {
      name: 'What they argued about',
    })
    expect(box).toHaveTextContent('Is there anything to learn?')
  })

  it('leaves out what they argued about with no summary, even from an older answer without one', async () => {
    // Arrange
    const debate = aDebate() as Partial<ReturnType<typeof aDebate>>
    delete debate.highlights
    serverAnswers(200, debate)

    // Act
    showPage()

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'The yearly choice' })
    expect(
      screen.queryByRole('region', { name: 'What they argued about' }),
    ).not.toBeInTheDocument()
  })

  it('labels an experiment as one, at its own address', async () => {
    // Arrange
    const debate = aDebate()
    const fetchFunction = serverAnswers(200, {
      ...debate,
      vault: {
        kind: 'experiment',
        number: 1,
        slug: 'experiment-1',
        title: 'The kinder family chat',
        brief: 'A family chat.',
      },
    })

    // Act
    render(
      <MemoryRouter initialEntries={['/experiments/experiment-1']}>
        <Routes>
          <Route path="/experiments/:slug" element={<DebatePage />} />
        </Routes>
      </MemoryRouter>,
    )

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'The kinder family chat',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Experiment 1')).toBeInTheDocument()
    expect(fetchFunction).toHaveBeenCalledWith(
      '/api/vaults/experiment-1/debate',
    )
  })

  it('labels a question as one, shown under "The question"', async () => {
    // Arrange
    const debate = aDebate()
    const fetchFunction = serverAnswers(200, {
      ...debate,
      vault: {
        kind: 'question',
        number: 1,
        slug: 'question-1',
        title: 'The meaning of life',
        brief: 'What is the meaning of life?',
      },
    })

    // Act
    render(
      <MemoryRouter initialEntries={['/questions/question-1']}>
        <Routes>
          <Route path="/questions/:slug" element={<DebatePage />} />
        </Routes>
      </MemoryRouter>,
    )

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'The question',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Question 1')).toBeInTheDocument()
    expect(screen.getByText('What is the meaning of life?')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'The experiment' }),
    ).not.toBeInTheDocument()
    expect(fetchFunction).toHaveBeenCalledWith('/api/vaults/question-1/debate')
  })

  it('labels a draft, which only shows on Chris’s computer', async () => {
    // Arrange
    serverAnswers(200, aDebate('draft'))

    // Act
    showPage()

    // Assert
    expect(
      await screen.findByText('Draft: not published, only shown here'),
    ).toBeInTheDocument()
  })

  it('says plainly when the vault has no debate yet', async () => {
    // Arrange
    serverAnswers(404, { error: 'That vault has no published debate' })

    // Act
    showPage('vault-95')

    // Assert
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'No debate here yet',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('This vault has no published debate yet.'),
    ).toBeInTheDocument()
  })
})
