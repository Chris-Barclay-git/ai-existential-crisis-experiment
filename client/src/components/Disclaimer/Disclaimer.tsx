import styles from './Disclaimer.module.css'

// The footer on every page, saying plainly that this is a fan project with no link to the
// owners of the games the vaults come from.
export function Disclaimer() {
  return (
    <footer className={styles.footer}>
      <p>A fan project, not affiliated with the owners of Fallout.</p>
    </footer>
  )
}
