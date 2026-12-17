import type { VaultListItem } from '../../types/vaultListItem'
import { VaultCard } from '../VaultCard/VaultCard'
import styles from './VaultList.module.css'

// Every vault with a debate to read, as a list of cards in vault number order.
export function VaultList({ vaults }: { vaults: VaultListItem[] }) {
  return (
    <ul className={styles.list}>
      {vaults.map((vault) => (
        <li key={vault.slug}>
          <VaultCard vault={vault} />
        </li>
      ))}
    </ul>
  )
}
