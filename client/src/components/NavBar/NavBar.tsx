import { NavLink } from 'react-router'
import styles from './NavBar.module.css'

// The bar at the top of every page: the site's name, which goes home, and a link to the
// About page. The link for the page being shown is marked, for screen readers too.
export function NavBar() {
  return (
    <header className={styles.bar}>
      <nav className={styles.nav} aria-label="Main">
        <NavLink to="/" end className={styles.home}>
          AI Existential Crisis Experiment
        </NavLink>
        <NavLink to="/about" className={styles.link}>
          About
        </NavLink>
      </nav>
    </header>
  )
}
