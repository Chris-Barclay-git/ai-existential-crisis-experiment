import { describe, it, expect } from 'vitest'
import { readSiteDatabaseUrl } from '../lib/readSiteDatabaseUrl'

describe('readSiteDatabaseUrl', () => {
  it('gives back DATABASE_URL without spaces around it', () => {
    // Arrange
    const environment = {
      DATABASE_URL:
        ' postgresql://site_reader:secret@host.neon.tech/neondb?sslmode=require ',
    }

    // Act
    const url = readSiteDatabaseUrl(environment)

    // Assert
    expect(url).toBe(
      'postgresql://site_reader:secret@host.neon.tech/neondb?sslmode=require',
    )
  })

  it('stops with a clear message when DATABASE_URL is missing or empty', () => {
    // Arrange
    const environments = [{}, { DATABASE_URL: '  ' }]

    // Act
    const acts = environments.map(
      (environment) => () => readSiteDatabaseUrl(environment),
    )

    // Assert
    for (const act of acts) {
      expect(act).toThrow('DATABASE_URL is not set.')
    }
  })

  it('refuses a value that is not a whole connection string, without showing it', () => {
    // Arrange
    const values = [
      'c7a1secretlookingvalue',
      'postgresql://host.neon.tech/neondb',
      'https://site_reader:secretpw@host/neondb',
    ]

    // Act
    const errors = values.map((value) => {
      try {
        readSiteDatabaseUrl({ DATABASE_URL: value })
        return ''
      } catch (error) {
        return (error as Error).message
      }
    })

    // Assert
    for (const message of errors) {
      expect(message).toContain(
        'DATABASE_URL is not a whole connection string.',
      )
      expect(message).not.toContain('secret')
    }
  })
})
