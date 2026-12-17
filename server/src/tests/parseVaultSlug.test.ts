import { describe, it, expect } from 'vitest'
import { parseVaultSlug } from '../lib/parseVaultSlug'

describe('parseVaultSlug', () => {
  it('reads a plain vault address name', () => {
    // Arrange
    const text = 'vault-11'

    // Act
    const slug = parseVaultSlug(text)

    // Assert
    expect(slug).toBe('vault-11')
  })

  it('refuses capitals, spaces, symbols, a leading hyphen and anything too long', () => {
    // Arrange
    const texts = [
      'Vault-11',
      'vault 11',
      'vault_11',
      "vault'",
      '-vault',
      'v'.repeat(61),
      '',
    ]

    // Act
    const slugs = texts.map(parseVaultSlug)

    // Assert
    expect(slugs).toEqual(texts.map(() => null))
  })
})
