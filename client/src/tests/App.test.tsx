import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from '../App'

// Draws the whole site at an address.
function showAt(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the home page at /', () => {
    // Arrange
    const address = '/'
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )

    // Act
    showAt(address)

    // Assert
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'AI Existential Crisis Experiment',
      }),
    ).toBeInTheDocument()
  })

  it("shows a vault's debate page at /vaults/:slug", () => {
    // Arrange
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )

    // Act
    showAt('/vaults/vault-11')

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the debate…')
  })

  it("shows an experiment's debate page at /experiments/:slug", () => {
    // Arrange
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )

    // Act
    showAt('/experiments/experiment-1')

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the debate…')
  })

  it("shows a question's debate page at /questions/:slug", () => {
    // Arrange
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )

    // Act
    showAt('/questions/question-1')

    // Assert
    expect(screen.getByRole('status')).toHaveTextContent('Loading the debate…')
  })

  it('shows a not-found page, with a way home, at any other address', () => {
    // Arrange
    const address = '/nowhere'

    // Act
    showAt(address)

    // Assert
    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Go to the home page' }),
    ).toHaveAttribute('href', '/')
  })

  it('has the nav bar and the footer on every page', () => {
    // Arrange
    const address = '/nowhere'

    // Act
    showAt(address)

    // Assert
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent('fan project')
  })

  it('shows the About page at /about', () => {
    // Arrange
    const address = '/about'

    // Act
    showAt(address)

    // Assert
    expect(
      screen.getByRole('heading', { level: 1, name: 'About this project' }),
    ).toBeInTheDocument()
  })
})
