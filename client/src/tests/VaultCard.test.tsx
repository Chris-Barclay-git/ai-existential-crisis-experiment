import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { VaultCard } from '../components/VaultCard/VaultCard'
import type { VaultListItem } from '../types/vaultListItem'

describe('VaultCard', () => {
  it("shows the vault's number, title and teaser, and links to its debate", () => {
    // Arrange
    const vault: VaultListItem = {
      kind: 'vault',
      number: 11,
      slug: 'vault-11',
      title: 'The yearly choice',
      teaser: 'Each year the residents must choose one of their own.',
      debateId: 4,
    }

    // Act
    render(
      <MemoryRouter>
        <VaultCard vault={vault} />
      </MemoryRouter>,
    )

    // Assert
    expect(screen.getByText('Vault 11')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'The yearly choice',
    )
    expect(
      screen.getByText('Each year the residents must choose one of their own.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Read the Vault 11 debate' }),
    ).toHaveAttribute('href', '/vaults/vault-11')
  })

  it('labels an experiment as one and links to its page', () => {
    // Arrange
    const experiment: VaultListItem = {
      kind: 'experiment',
      number: 1,
      slug: 'experiment-1',
      title: 'The kinder family chat',
      teaser: 'An AI secretly rewrites a family chat.',
      debateId: 8,
    }

    // Act
    render(
      <MemoryRouter>
        <VaultCard vault={experiment} />
      </MemoryRouter>,
    )

    // Assert
    expect(screen.getByText('Experiment 1')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Read the Experiment 1 debate' }),
    ).toHaveAttribute('href', '/experiments/experiment-1')
  })
})
