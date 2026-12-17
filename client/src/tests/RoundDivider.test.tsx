import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RoundDivider } from '../components/RoundDivider/RoundDivider'

describe('RoundDivider', () => {
  it("is a heading naming the round's number and kind", () => {
    // Arrange
    render(<RoundDivider round={2} kind="rebuttal" />)

    // Act
    const heading = screen.getByRole('heading', { level: 2 })

    // Assert
    expect(heading).toHaveTextContent('Round 2: Rebuttal')
  })
})
