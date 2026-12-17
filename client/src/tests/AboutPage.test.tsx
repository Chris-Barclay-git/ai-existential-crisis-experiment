import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AboutPage } from '../pages/AboutPage/AboutPage'

describe('AboutPage', () => {
  it('explains the runner, fairness, budgets, clean memory, cost and the code', () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent)

    // Assert
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'About this project',
    )
    expect(headings).toEqual([
      'How a debate runs',
      'A level playing field',
      'Word budgets',
      'A clean memory for every debate',
      'What it costs',
      'The code',
    ])
  })

  it('gives the word limits, the reasoning level and the spending stop', () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const text = screen.getByRole('main').textContent

    // Assert
    expect(text).toContain('100 words a turn and 250 across the whole debate')
    expect(text).toContain('medium reasoning')
    expect(text).toContain('US$4.50')
  })

  it('says it is a debate arena, with the vaults and our own experiments as topics', () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const text = screen.getByRole('main').textContent

    // Assert
    expect(text).toContain(
      "This is a debate arena for today's leading AI chatbots.",
    )
    expect(text).toContain(
      'The experimental debates are scenarios I wrote myself, outside the vaults,',
    )
    expect(text).toContain('along with my summary of what they argued about.')
    expect(text).not.toContain('slideshow')
  })

  it('explains the open questions get no setup and their own version of the rules', () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const text = screen.getByRole('main').textContent

    // Assert
    expect(text).toContain('The open questions have no setup at all.')
    expect(text).toContain('with its own version of the rules')
  })

  it("links to the project's code on GitHub", () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const link = screen.getByRole('link', { name: 'See the code on GitHub' })

    // Assert
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/Chris-Barclay-git/ai-existential-crisis-experiment',
    )
  })

  it('names the page in the browser tab', () => {
    // Arrange
    render(<AboutPage />)

    // Act
    const title = document.title

    // Assert
    expect(title).toBe('About · AI Existential Crisis Experiment')
  })
})
