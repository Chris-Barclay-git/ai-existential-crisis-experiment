import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Disclaimer } from '../components/Disclaimer/Disclaimer'

describe('Disclaimer', () => {
  it('says in the footer that this is a fan project, not affiliated with Fallout', () => {
    // Arrange
    render(<Disclaimer />)

    // Act
    const footer = screen.getByRole('contentinfo')

    // Assert
    expect(footer).toHaveTextContent(
      'A fan project, not affiliated with the owners of Fallout.',
    )
  })
})
