import { describe, it, expect } from 'vitest'
import { runScript } from '../lib/runScript'

describe('runScript', () => {
  it('runs the task and reports nothing when it works', async () => {
    // Arrange
    const reports: string[] = []
    let failed = false
    let ran = false

    // Act
    await runScript(
      async () => {
        ran = true
      },
      (message) => reports.push(message),
      () => {
        failed = true
      },
    )

    // Assert
    expect(ran).toBe(true)
    expect(reports).toEqual([])
    expect(failed).toBe(false)
  })

  it('reports only the reason and fails when the task throws', async () => {
    // Arrange
    const reports: string[] = []
    let failed = false

    // Act
    await runScript(
      async () => {
        throw new Error('RUNNER_DATABASE_URL is not set')
      },
      (message) => reports.push(message),
      () => {
        failed = true
      },
    )

    // Assert
    expect(reports).toEqual(['RUNNER_DATABASE_URL is not set'])
    expect(failed).toBe(true)
  })
})
