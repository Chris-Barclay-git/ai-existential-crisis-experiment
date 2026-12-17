import { describe, it, expect } from 'vitest'
import { parsePingArgs } from '../runner/parsePingArgs'

describe('parsePingArgs', () => {
  it('pings the flagship model unless told otherwise', () => {
    // Arrange
    const args = ['claude']

    // Act
    const parsed = parsePingArgs(args)

    // Assert
    expect(parsed).toEqual({ bot: 'claude', setName: 'flagship' })
  })

  it('reads --models dev before or after the bot', () => {
    // Arrange
    const after = ['grok', '--models', 'dev']
    const before = ['--models', 'dev', 'grok']

    // Act
    const parsed = [parsePingArgs(after), parsePingArgs(before)]

    // Assert
    expect(parsed).toEqual([
      { bot: 'grok', setName: 'dev' },
      { bot: 'grok', setName: 'dev' },
    ])
  })

  it('refuses a missing bot', () => {
    // Arrange
    const args: string[] = []

    // Act
    const act = () => parsePingArgs(args)

    // Assert
    expect(act).toThrow('Say which bot to ping')
  })

  it('refuses an unknown bot, such as the dropped deepseek', () => {
    // Arrange
    const args = ['deepseek']

    // Act
    const act = () => parsePingArgs(args)

    // Assert
    expect(act).toThrow('Unexpected argument "deepseek"')
  })

  it('refuses an unknown or missing model set', () => {
    // Arrange
    const unknown = ['claude', '--models', 'cheap']
    const missing = ['claude', '--models']

    // Act
    const acts = [() => parsePingArgs(unknown), () => parsePingArgs(missing)]

    // Assert
    expect(acts[0]).toThrow('Unknown model set "cheap"')
    expect(acts[1]).toThrow('Unknown model set ""')
  })

  it('refuses two bots at once', () => {
    // Arrange
    const args = ['claude', 'gpt']

    // Act
    const act = () => parsePingArgs(args)

    // Assert
    expect(act).toThrow('Unexpected argument "gpt"')
  })
})
