import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ResultsSkeleton } from '../components/ResultsSkeleton/ResultsSkeleton'

describe('ResultsSkeleton', () => {
  it('tells screen readers the results are loading, and nothing else', () => {
    // Arrange
    render(<ResultsSkeleton />)

    // Act
    const status = screen.getByRole('status')

    // Assert
    expect(status).toHaveTextContent('Loading the results…')
    expect(status.textContent).toBe('Loading the results…')
  })
})
