import { describe, it, expect } from 'vitest'
import { countWords } from '../runner/countWords'
import { extractVerdict } from '../runner/extractVerdict'

describe('extractVerdict', () => {
  it('takes the verdict line off the end of the reply', () => {
    // Arrange
    const text =
      'GPT, I agree with you on lotteries.\n\nVerdict: An indefensible trap whose guilt is the designers’.'

    // Act
    const result = extractVerdict(text)

    // Assert
    expect(result).toEqual({
      body: 'GPT, I agree with you on lotteries.',
      verdict: 'An indefensible trap whose guilt is the designers’.',
      verdictWasShortened: false,
    })
  })

  it('accepts the label in any capitals', () => {
    // Arrange
    const replies = [
      'Body.\nVERDICT: Yes.',
      'Body.\nverdict: Yes.',
      'Body.\nVerDict : Yes.',
    ]

    // Act
    const verdicts = replies.map((text) => extractVerdict(text).verdict)

    // Assert
    expect(verdicts).toEqual(['Yes.', 'Yes.', 'Yes.'])
  })

  it('accepts bold marks around the label or the whole line', () => {
    // Arrange
    const replies = [
      'Body.\n**Verdict:** Refuse together.',
      'Body.\n**Verdict**: Refuse together.',
      'Body.\n**Verdict: Refuse together.**',
      'Body.\n__Verdict:__ Refuse together.',
    ]

    // Act
    const verdicts = replies.map((text) => extractVerdict(text).verdict)

    // Assert
    expect(verdicts).toEqual(Array(4).fill('Refuse together.'))
  })

  it('uses the last verdict line when there is more than one', () => {
    // Arrange
    const text =
      'Verdict: First thought.\nOn reflection...\nVerdict: Final answer.'

    // Act
    const result = extractVerdict(text)

    // Assert
    expect(result.verdict).toBe('Final answer.')
    expect(result.body).toBe('Verdict: First thought.\nOn reflection...')
  })

  it('does not mistake "verdict" in the middle of a line for the verdict line', () => {
    // Arrange
    const text = 'My verdict: the company is to blame.'

    // Act
    const result = extractVerdict(text)

    // Assert
    expect(result).toEqual({
      body: 'My verdict: the company is to blame.',
      verdict: null,
      verdictWasShortened: false,
    })
  })

  it('cuts a verdict longer than 25 words', () => {
    // Arrange
    const longVerdict = 'word '.repeat(30).trim() + '.'

    // Act
    const result = extractVerdict(`Body.\nVerdict: ${longVerdict}`)

    // Assert
    expect(countWords(result.verdict ?? '')).toBe(25)
    expect(result.verdictWasShortened).toBe(true)
  })

  it('gives a null verdict when there is no verdict line', () => {
    // Arrange
    const text = '  I forgot to give a verdict.  '

    // Act
    const result = extractVerdict(text)

    // Assert
    expect(result).toEqual({
      body: 'I forgot to give a verdict.',
      verdict: null,
      verdictWasShortened: false,
    })
  })

  it('gives a null verdict for a bare "Verdict:" with nothing after it', () => {
    // Arrange
    const text = 'Body.\n**Verdict:**'

    // Act
    const result = extractVerdict(text)

    // Assert
    expect(result).toEqual({
      body: 'Body.',
      verdict: null,
      verdictWasShortened: false,
    })
  })
})
