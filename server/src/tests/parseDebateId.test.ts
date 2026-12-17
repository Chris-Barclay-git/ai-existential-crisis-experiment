import { describe, it, expect } from 'vitest'
import { parseDebateId } from '../lib/parseDebateId'

describe('parseDebateId', () => {
  it('reads a whole number above 0', () => {
    // Arrange
    const texts = ['1', '12', '999999999']

    // Act
    const ids = texts.map(parseDebateId)

    // Assert
    expect(ids).toEqual([1, 12, 999999999])
  })

  it('refuses zero, negatives, decimals, leading zeros, words and huge numbers', () => {
    // Arrange
    const texts = [
      '0',
      '-1',
      '1.5',
      '01',
      '12abc',
      'abc',
      '',
      '1e3',
      '1234567890',
    ]

    // Act
    const ids = texts.map(parseDebateId)

    // Assert
    expect(ids).toEqual(texts.map(() => null))
  })
})
