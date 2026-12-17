import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { VaultList } from '../components/VaultList/VaultList'
import type { VaultListItem } from '../types/vaultListItem'

// A vault with a debate to read.
function aVault(number: number): VaultListItem {
  return {
    kind: 'vault',
    number,
    slug: `vault-${number}`,
    title: `Title ${number}`,
    teaser: `Teaser ${number}`,
    debateId: number,
  }
}

describe('VaultList', () => {
  it('lists every vault in the order given, each linking to its debate', () => {
    // Arrange
    const vaults = [aVault(11), aVault(81), aVault(95)]

    // Act
    render(
      <MemoryRouter>
        <VaultList vaults={vaults} />
      </MemoryRouter>,
    )

    // Assert
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(
      screen.getAllByRole('link').map((link) => link.getAttribute('href')),
    ).toEqual(['/vaults/vault-11', '/vaults/vault-81', '/vaults/vault-95'])
  })
})
