import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ModelBadge } from '../components/ModelBadge/ModelBadge'

describe('ModelBadge', () => {
  it('shows the exact model id as code', () => {
    // Arrange
    const modelId = 'claude-fable-5-2'

    // Act
    render(<ModelBadge modelId={modelId} />)

    // Assert
    const badge = screen.getByText('claude-fable-5-2')
    expect(badge.tagName).toBe('CODE')
  })
})
