import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { HomePage } from '../pages/HomePage/HomePage'

describe('HomePage', () => {
  it('shows the site name as the main heading', () => {
    // Arrange
    render(<HomePage />)

    // Act
    const heading = screen.getByRole('heading', { level: 1 })

    // Assert
    expect(heading).toHaveTextContent('AI Existential Crisis Experiment')
  })

  it('says the debates are on their way', () => {
    // Arrange
    render(<HomePage />)

    // Act
    const note = screen.getByText(/debates are coming soon/i)

    // Assert
    expect(note).toBeInTheDocument()
  })
})
