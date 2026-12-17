import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ReplayControls } from '../components/ReplayControls/ReplayControls'
import { initialReplayState } from '../lib/initialReplayState'
import type { ReplayState } from '../types/replay'

// A replay of 12 messages in the given status.
function inStatus(status: ReplayState['status']): ReplayState {
  return { ...initialReplayState(12, false), status }
}

describe('ReplayControls', () => {
  it('names the main button for where the replay has got to', () => {
    // Arrange
    const statuses: ReplayState['status'][] = [
      'ready',
      'playing',
      'paused',
      'done',
    ]

    // Act
    const labels = statuses.map((status) => {
      const { unmount } = render(
        <ReplayControls state={inStatus(status)} send={() => {}} />,
      )
      const label = screen.getAllByRole('button')[0].textContent
      unmount()
      return label
    })

    // Assert
    expect(labels).toEqual(['Play the debate', 'Pause', 'Resume', 'Replay'])
  })

  it('sends the right event for each button', async () => {
    // Arrange
    const user = userEvent.setup()
    const send = vi.fn()
    render(<ReplayControls state={inStatus('playing')} send={send} />)

    // Act
    await user.click(screen.getByRole('button', { name: 'Pause' }))
    await user.click(screen.getByRole('button', { name: 'Show all' }))
    await user.click(screen.getByRole('button', { name: '2×' }))

    // Assert
    expect(send.mock.calls.map(([event]) => event)).toEqual([
      { type: 'pause' },
      { type: 'skip' },
      { type: 'speed', speed: 2 },
    ])
  })

  it('works from the keyboard', async () => {
    // Arrange
    const user = userEvent.setup()
    const send = vi.fn()
    render(<ReplayControls state={inStatus('ready')} send={send} />)

    // Act
    await user.tab()
    await user.keyboard('{Enter}')

    // Assert
    expect(send).toHaveBeenCalledWith({ type: 'play' })
  })

  it('groups the speeds under a label for screen readers', () => {
    // Arrange
    render(<ReplayControls state={inStatus('ready')} send={() => {}} />)

    // Act
    const group = screen.getByRole('group', { name: 'Replay speed' })

    // Assert
    expect(group).toHaveTextContent('1×2×4×')
  })
})
