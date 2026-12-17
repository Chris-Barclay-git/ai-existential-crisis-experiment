import { describe, it, expect } from 'vitest'
import { splitVerdict } from '../lib/splitVerdict'

describe('splitVerdict', () => {
  it('takes the Verdict line off a closing turn and keeps the verdict', () => {
    // Arrange
    const text = 'I hold my view.\n\nVerdict: The experiment is indefensible.'

    // Act
    const split = splitVerdict(text, 'The experiment is indefensible.')

    // Assert
    expect(split).toEqual({
      paragraphs: ['I hold my view.'],
      verdict: 'The experiment is indefensible.',
    })
  })

  it('splits a reply into paragraphs at blank lines', () => {
    // Arrange
    const text = 'First point.\n\nSecond point.\n  \nThird point.'

    // Act
    const split = splitVerdict(text, null)

    // Assert
    expect(split.paragraphs).toEqual([
      'First point.',
      'Second point.',
      'Third point.',
    ])
  })

  it('keeps a Verdict line in the text when it is not the saved verdict', () => {
    // Arrange
    const text = 'Verdict: a word I used in passing.'

    // Act
    const split = splitVerdict(text, null)

    // Assert
    expect(split.paragraphs).toEqual(['Verdict: a word I used in passing.'])
  })

  it('gives no paragraphs for an empty reply', () => {
    // Arrange
    const text = ''

    // Act
    const split = splitVerdict(text, null)

    // Assert
    expect(split.paragraphs).toEqual([])
  })
})
