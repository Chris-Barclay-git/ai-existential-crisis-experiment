import { describe, it, expect } from 'vitest'
import { countWords } from '../runner/countWords'
import { fitToWordCap } from '../runner/fitToWordCap'

describe('fitToWordCap', () => {
  it('leaves a reply within the cap unchanged', () => {
    // Arrange
    const text = 'Short and sweet.'

    // Act
    const fitted = fitToWordCap(text, 3)

    // Assert
    expect(fitted).toEqual({ text: 'Short and sweet.', wasShortened: false })
  })

  it('cuts at the last full sentence that fits', () => {
    // Arrange
    const text = 'One two three. Four five! Six seven eight nine.'

    // Act
    const fitted = fitToWordCap(text, 7)

    // Assert
    expect(fitted).toEqual({
      text: 'One two three. Four five!',
      wasShortened: true,
    })
  })

  it('counts a sentence ending in a question mark or a closing quote', () => {
    // Arrange
    const text = 'Was it fair? He said "no." Then he kept talking for a while.'

    // Act
    const fitted = fitToWordCap(text, 8)

    // Assert
    expect(fitted.text).toBe('Was it fair? He said "no."')
  })

  it('cuts at the last whole word and adds an ellipsis when no sentence fits', () => {
    // Arrange
    const text = 'This first sentence is far too long to fit in the cap.'

    // Act
    const fitted = fitToWordCap(text, 4)

    // Assert
    expect(fitted).toEqual({
      text: 'This first sentence is…',
      wasShortened: true,
    })
  })

  it('drops a comma before the ellipsis', () => {
    // Arrange
    const text = 'However, the residents, being frightened, would obey.'

    // Act
    const fitted = fitToWordCap(text, 3)

    // Assert
    expect(fitted.text).toBe('However, the residents…')
  })

  it('keeps the reply’s own line breaks in the part it keeps', () => {
    // Arrange
    const text =
      'First paragraph ends.\n\nSecond paragraph ends. Third one is cut.'

    // Act
    const fitted = fitToWordCap(text, 6)

    // Assert
    expect(fitted.text).toBe('First paragraph ends.\n\nSecond paragraph ends.')
  })

  it('never returns more words than the cap', () => {
    // Arrange
    const text = 'word '.repeat(120) + 'end.'

    // Act
    const fitted = fitToWordCap(text, 100)

    // Assert
    expect(countWords(fitted.text)).toBeLessThanOrEqual(100)
  })

  it('returns nothing when the cap is 0', () => {
    // Arrange
    const text = 'Anything at all.'

    // Act
    const fitted = fitToWordCap(text, 0)

    // Assert
    expect(fitted).toEqual({ text: '', wasShortened: true })
  })
})
