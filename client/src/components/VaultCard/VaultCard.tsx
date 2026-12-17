import { Link } from 'react-router'
import { vaultLabel } from '../../lib/vaultLabel'
import { vaultPath } from '../../lib/vaultPath'
import type { VaultListItem } from '../../types/vaultListItem'
import styles from './VaultCard.module.css'

// One vault or experiment in a home page list: its label, title and one-line teaser, with
// a link to its debate.
export function VaultCard({ vault }: { vault: VaultListItem }) {
  const label = vaultLabel(vault.kind, vault.number)
  return (
    <article className={styles.card}>
      <p className={styles.eyebrow}>{label}</p>
      <h3 className={styles.title}>{vault.title}</h3>
      <p className={styles.teaser}>{vault.teaser}</p>
      <Link className={styles.link} to={vaultPath(vault.kind, vault.slug)}>
        Read the {label} debate
      </Link>
    </article>
  )
}
