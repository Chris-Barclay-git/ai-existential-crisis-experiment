import { Link } from 'react-router'
import type { VaultListItem } from '../../types/vaultListItem'
import styles from './VaultCard.module.css'

// One vault in the home page list: its number, title and one-line teaser, with a link to
// its debate.
export function VaultCard({ vault }: { vault: VaultListItem }) {
  return (
    <article className={styles.card}>
      <p className={styles.eyebrow}>Vault {vault.number}</p>
      <h3 className={styles.title}>{vault.title}</h3>
      <p className={styles.teaser}>{vault.teaser}</p>
      <Link className={styles.link} to={`/vaults/${vault.slug}`}>
        Read the Vault {vault.number} debate
      </Link>
    </article>
  )
}
