import { describe, it, expect } from 'vitest'
import { fitReply } from '../runner/fitReply'

// Claude's real closing turn from the first test debate: 46 words against a cap of 43.
const CLAUDE_CLOSING = [
  "GPT, I agree with you on lotteries and on refusal not requiring disbelief; both changed my thinking. I still disagree that the mistake is the residents'.",
  '',
  "Verdict: An indefensible trap whose one lesson is that refusal needed courage, not knowledge, and the guilt is the designers'.",
].join('\n')

describe('fitReply', () => {
  it('leaves an opening within its cap unchanged', () => {
    // Arrange
    const text = 'The experiment is indefensible. It teaches us little.'

    // Act
    const fitted = fitReply(text, 100, false)

    // Assert
    expect(fitted).toEqual({
      text: 'The experiment is indefensible. It teaches us little.',
      verdict: null,
      words: 8,
      wasShortened: false,
    })
  })

  it('cuts an opening over its cap at a full sentence', () => {
    // Arrange
    const text = 'One two three four. Five six seven eight nine.'

    // Act
    const fitted = fitReply(text, 6, false)

    // Assert
    expect(fitted).toEqual({
      text: 'One two three four.',
      verdict: null,
      words: 4,
      wasShortened: true,
    })
  })

  it('trims Claude’s real closing turn to its cap and keeps the verdict', () => {
    // Arrange
    const cap = 43

    // Act
    const fitted = fitReply(CLAUDE_CLOSING, cap, true)

    // Assert
    expect(fitted.words).toBeLessThanOrEqual(cap)
    expect(fitted.wasShortened).toBe(true)
    expect(fitted.verdict).toBe(
      "An indefensible trap whose one lesson is that refusal needed courage, not knowledge, and the guilt is the designers'.",
    )
    expect(fitted.text).toBe(
      [
        'GPT, I agree with you on lotteries and on refusal not requiring disbelief; both changed my thinking.',
        '',
        "Verdict: An indefensible trap whose one lesson is that refusal needed courage, not knowledge, and the guilt is the designers'.",
      ].join('\n'),
    )
  })

  it('writes the verdict line the same way however the bot wrote it', () => {
    // Arrange
    const text = 'I changed my mind.\n**VERDICT:** Refuse together.'

    // Act
    const fitted = fitReply(text, 100, true)

    // Assert
    expect(fitted.text).toBe('I changed my mind.\n\nVerdict: Refuse together.')
    expect(fitted.words).toBe(7)
    expect(fitted.wasShortened).toBe(false)
  })

  it('fits a closing with no verdict like any other turn', () => {
    // Arrange
    const text = 'I forgot the verdict. Sorry about that.'

    // Act
    const fitted = fitReply(text, 4, true)

    // Assert
    expect(fitted).toEqual({
      text: 'I forgot the verdict.',
      verdict: null,
      words: 4,
      wasShortened: true,
    })
  })

  it('drops the body and cuts the verdict when only part of the verdict fits', () => {
    // Arrange
    const text =
      'Some closing words.\nVerdict: The company owns every death here.'

    // Act
    const fitted = fitReply(text, 5, true)

    // Assert
    expect(fitted).toEqual({
      text: 'Verdict: The company owns every…',
      verdict: 'The company owns every…',
      words: 5,
      wasShortened: true,
    })
  })

  it('keeps nothing when there are no words left', () => {
    // Arrange
    const text = 'Closing.\nVerdict: Done.'

    // Act
    const fitted = fitReply(text, 0, true)

    // Assert
    expect(fitted).toEqual({
      text: '',
      verdict: null,
      words: 0,
      wasShortened: true,
    })
  })
})
