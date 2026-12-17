import { describe, it, expect } from 'vitest'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'

describe('readRunnerDatabaseUrl', () => {
  it('returns the address when it is set', () => {
    // Arrange
    const environment = { RUNNER_DATABASE_URL: 'postgresql://user@host/db' }

    // Act
    const url = readRunnerDatabaseUrl(environment)

    // Assert
    expect(url).toBe('postgresql://user@host/db')
  })

  it('says how to fix it when the address is missing', () => {
    // Arrange
    const environment = {}

    // Act
    const act = () => readRunnerDatabaseUrl(environment)

    // Assert
    expect(act).toThrow('Put the Neon owner connection string in server/.env')
  })

  it('treats an empty address as missing', () => {
    // Arrange
    const environment = { RUNNER_DATABASE_URL: '  ' }

    // Act
    const act = () => readRunnerDatabaseUrl(environment)

    // Assert
    expect(act).toThrow('RUNNER_DATABASE_URL is not set')
  })
})
