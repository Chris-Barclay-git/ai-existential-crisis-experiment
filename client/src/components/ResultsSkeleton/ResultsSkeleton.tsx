import styles from './ResultsSkeleton.module.css'

// Grey shapes the size of a results slide, shown while the results load, so the page does
// not jump when they arrive. Screen readers hear "Loading the results…" instead.
export function ResultsSkeleton() {
  return (
    <div className={styles.skeleton} role="status">
      <span className={styles.hidden}>Loading the results…</span>
      <div aria-hidden="true">
        <div className={`${styles.bar} ${styles.short}`} />
        <div className={`${styles.bar} ${styles.title}`} />
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className={styles.row}>
            <div className={styles.dot} />
            <div className={styles.bar} />
          </div>
        ))}
      </div>
    </div>
  )
}
