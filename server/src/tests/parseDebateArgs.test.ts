import { describe, it, expect } from 'vitest'
import { parseDebateArgs } from '../runner/parseDebateArgs'

describe('parseDebateArgs', () => {
  it('runs a flagship debate with no cost limit unless told otherwise', () => {
    // Arrange
    const args = ['--vault', '11']

    // Act
    const parsed = parseDebateArgs(args)

    // Assert
    expect(parsed).toEqual({
      vault: 11,
      setName: 'flagship',
      dryRun: false,
      maxCostUsd: null,
    })
  })

  it('reads every option in any order', () => {
    // Arrange
    const args = [
      '--dry-run',
      '--max-cost',
      '1.5',
      '--models',
      'dev',
      '--vault',
      '95',
    ]

    // Act
    const parsed = parseDebateArgs(args)

    // Assert
    expect(parsed).toEqual({
      vault: 95,
      setName: 'dev',
      dryRun: true,
      maxCostUsd: 1.5,
    })
  })

  it('refuses a run with no vault', () => {
    // Arrange
    const args = ['--dry-run']

    // Act
    const act = () => parseDebateArgs(args)

    // Assert
    expect(act).toThrow('Say which vault to debate')
  })

  it('refuses a vault that is not a number', () => {
    // Arrange
    const args = [['--vault', 'eleven'], ['--vault'], ['--vault', '-11']]

    // Act
    const acts = args.map((a) => () => parseDebateArgs(a))

    // Assert
    expect(acts[0]).toThrow('--vault needs a vault number, not "eleven"')
    expect(acts[1]).toThrow('--vault needs a vault number, not ""')
    expect(acts[2]).toThrow('--vault needs a vault number, not "-11"')
  })

  it('refuses an unknown model set', () => {
    // Arrange
    const args = ['--vault', '11', '--models', 'cheap']

    // Act
    const act = () => parseDebateArgs(args)

    // Assert
    expect(act).toThrow('Unknown model set "cheap"')
  })

  it('refuses a cost limit that is missing, zero, negative or not a number', () => {
    // Arrange
    const values = [[], ['0'], ['-1'], ['lots']]

    // Act
    const acts = values.map(
      (v) => () => parseDebateArgs(['--vault', '11', '--max-cost', ...v]),
    )

    // Assert
    for (const act of acts) {
      expect(act).toThrow('--max-cost needs an amount in US dollars above 0')
    }
  })

  it('refuses anything it does not know, so a typo never starts a paid run', () => {
    // Arrange
    const args = ['--vault', '11', '--dryrun']

    // Act
    const act = () => parseDebateArgs(args)

    // Assert
    expect(act).toThrow('Unexpected argument "--dryrun"')
  })
})
