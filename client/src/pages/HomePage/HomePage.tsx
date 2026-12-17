import { ResultsSkeleton } from '../../components/ResultsSkeleton/ResultsSkeleton'
import { ResultsSlideshow } from '../../components/ResultsSlideshow/ResultsSlideshow'
import { VaultList } from '../../components/VaultList/VaultList'
import { useResults } from '../../hooks/useResults'
import { useVaults } from '../../hooks/useVaults'
import styles from './HomePage.module.css'

// The home page: what the site is, the results slideshow with every bot's verdict on each
// vault, then the list of vaults to read. Grey shapes stand in for the slideshow while the
// results load. With nothing published, the list is left out, since the slideshow
// already says the debates are on their way.
export function HomePage() {
  const results = useResults()
  const vaults = useVaults()

  return (
    <main className={styles.page}>
      <title>AI Existential Crisis Experiment</title>
      <h1>AI Existential Crisis Experiment</h1>
      <p className={styles.intro}>
        Four AI models debate what the vault experiments would teach us if they
        were real. Here is where each one landed.
      </p>

      {results.status === 'loading' && <ResultsSkeleton />}
      {results.status === 'error' && (
        <p className={styles.error}>{results.message}</p>
      )}
      {results.status === 'ready' && (
        <ResultsSlideshow slides={results.slides} />
      )}

      {vaults.status === 'loading' && (
        <p className={styles.loading} role="status">
          Loading the vaults…
        </p>
      )}
      {vaults.status === 'error' && (
        <p className={styles.error}>{vaults.message}</p>
      )}
      {vaults.status === 'ready' && vaults.vaults.length > 0 && (
        <section className={styles.vaults} aria-labelledby="vaults-heading">
          <h2 id="vaults-heading">The vaults</h2>
          <VaultList vaults={vaults.vaults} />
        </section>
      )}
    </main>
  )
}
