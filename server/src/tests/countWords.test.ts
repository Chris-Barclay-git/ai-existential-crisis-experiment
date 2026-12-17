import { describe, it, expect } from 'vitest'
import { countWords } from '../runner/countWords'

describe('countWords', () => {
  it('counts words separated by single spaces', () => {
    // Arrange
    const text = 'Refusing was the real test'

    // Act
    const words = countWords(text)

    // Assert
    expect(words).toBe(5)
  })

  it('treats tabs, new lines and runs of spaces as one break', () => {
    // Arrange
    const text = '  GPT,\tI agree.\n\nBut   not   fully.  '

    // Act
    const words = countWords(text)

    // Assert
    expect(words).toBe(6)
  })

  it('counts punctuation attached to a word as part of it', () => {
    // Arrange
    const text = 'Verdict: an indefensible trap.'

    // Act
    const words = countWords(text)

    // Assert
    expect(words).toBe(4)
  })

  it('gives 0 for an empty or blank reply', () => {
    // Arrange
    const replies = ['', '   ', '\n\t\n']

    // Act
    const counts = replies.map(countWords)

    // Assert
    expect(counts).toEqual([0, 0, 0])
  })
})
