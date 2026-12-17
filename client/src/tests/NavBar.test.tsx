import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { NavBar } from '../components/NavBar/NavBar'

// Draws the nav bar as if on the page at this address.
function showAt(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <NavBar />
    </MemoryRouter>,
  )
}

describe('NavBar', () => {
  it("links the site's name home and has a link to About", () => {
    // Arrange
    showAt('/vaults/vault-11')

    // Act
    const nav = screen.getByRole('navigation', { name: 'Main' })

    // Assert
    expect(nav).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'AI Existential Crisis Experiment' }),
    ).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/about',
    )
  })

  it('marks the link for the page being shown, and only that one', () => {
    // Arrange
    showAt('/about')

    // Act
    const about = screen.getByRole('link', { name: 'About' })
    const home = screen.getByRole('link', {
      name: 'AI Existential Crisis Experiment',
    })

    // Assert
    expect(about).toHaveAttribute('aria-current', 'page')
    expect(home).not.toHaveAttribute('aria-current')
  })

  it('marks neither link on a vault page', () => {
    // Arrange
    showAt('/vaults/vault-11')

    // Act
    const marked = screen
      .getAllByRole('link')
      .filter((link) => link.hasAttribute('aria-current'))

    // Assert
    expect(marked).toHaveLength(0)
  })
})
