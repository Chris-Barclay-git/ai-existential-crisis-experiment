import { Link } from 'react-router'
import styles from './NotFoundPage.module.css'

// Shown for any address the site doesn't have.
export function NotFoundPage() {
  return (
    <main className={styles.page}>
      <title>Page not found · AI Existential Crisis Experiment</title>
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <Link to="/">Go to the home page</Link>
    </main>
  )
}
