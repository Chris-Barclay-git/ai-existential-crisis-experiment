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
      resume: null,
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
      resume: null,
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
    expect(acts[0]).toThrow('--vault needs a number, not "eleven"')
    expect(acts[1]).toThrow('--vault needs a number, not ""')
    expect(acts[2]).toThrow('--vault needs a number, not "-11"')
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

  it('resumes a debate by its id, with a cost limit if given', () => {
    // Arrange
    const args = ['--resume', '7', '--max-cost', '2']

    // Act
    const parsed = parseDebateArgs(args)

    // Assert
    expect(parsed).toEqual({
      vault: null,
      resume: 7,
      setName: 'flagship',
      dryRun: false,
      maxCostUsd: 2,
    })
  })

  it('refuses to mix --resume with a vault, a model set or a dry run', () => {
    // Arrange
    const mixes = [
      ['--resume', '7', '--vault', '11'],
      ['--resume', '7', '--models', 'dev'],
      ['--resume', '7', '--dry-run'],
    ]

    // Act
    const acts = mixes.map((args) => () => parseDebateArgs(args))

    // Assert
    for (const act of acts) {
      expect(act).toThrow(
        '--resume carries on a debate with the vault and models',
      )
    }
  })

  it('refuses a debate id that is not a number', () => {
    // Arrange
    const args = ['--resume', 'last']

    // Act
    const act = () => parseDebateArgs(args)

    // Assert
    expect(act).toThrow('--resume needs a number, not "last"')
  })
})
