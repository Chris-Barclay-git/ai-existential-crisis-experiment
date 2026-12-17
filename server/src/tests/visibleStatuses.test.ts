import { describe, it, expect } from 'vitest'
import { visibleStatuses } from '../db/visibleStatuses'

describe('visibleStatuses', () => {
  it('shows only published debates on the live site', () => {
    // Arrange
    const showDrafts = false

    // Act
    const statuses = visibleStatuses(showDrafts)

    // Assert
    expect(statuses).toEqual(['published'])
  })

  it('adds drafts with SHOW_DRAFTS, and never running debates', () => {
    // Arrange
    const showDrafts = true

    // Act
    const statuses = visibleStatuses(showDrafts)

    // Assert
    expect(statuses).toEqual(['published', 'draft'])
    expect(statuses).not.toContain('running')
  })
})
