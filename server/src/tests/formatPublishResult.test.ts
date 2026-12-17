import { describe, it, expect } from 'vitest'
import { formatPublishResult } from '../runner/formatPublishResult'
import type { DebateSummary } from '../types/debateSummary'

const DEBATE: DebateSummary = {
  id: 3,
  vaultKind: 'vault',
  vaultNumber: 11,
  status: 'published',
  setName: 'flagship',
  featured: false,
  promptVersion: '2',
}

describe('formatPublishResult', () => {
  it('names the debate in full and says when the live site shows it', () => {
    // Arrange
    const debate = DEBATE

    // Act
    const line = formatPublishResult('publish', debate)

    // Assert
    expect(line).toBe(
      'Debate 3 (Vault 11, flagship models, prompt version 2) is published. The live site shows it within about 5 minutes.',
    )
  })

  it('says a featured debate comes first in the slideshow', () => {
    // Arrange
    const debate = { ...DEBATE, featured: true }

    // Act
    const line = formatPublishResult('feature', debate)

    // Assert
    expect(line).toContain(
      'is featured, so it comes first in the home page slideshow.',
    )
  })

  it('gives a reminder to purge the cache after unpublishing', () => {
    // Arrange
    const debate: DebateSummary = { ...DEBATE, status: 'draft' }

    // Act
    const line = formatPublishResult('unpublish', debate)

    // Assert
    expect(line).toContain('is a draft again.')
    expect(line).toContain('purge the CDN cache')
  })

  it('names an experiment as an experiment, not a vault', () => {
    // Arrange
    const debate: DebateSummary = {
      ...DEBATE,
      vaultKind: 'experiment',
      vaultNumber: 1,
    }

    // Act
    const line = formatPublishResult('publish', debate)

    // Assert
    expect(line).toContain('Debate 3 (Experiment 1, flagship models')
  })
})
