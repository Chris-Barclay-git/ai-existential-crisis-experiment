import { ResultsSkeleton } from '../../components/ResultsSkeleton/ResultsSkeleton'
import { ResultsSlideshow } from '../../components/ResultsSlideshow/ResultsSlideshow'
import { VaultList } from '../../components/VaultList/VaultList'
import { useResults } from '../../hooks/useResults'
import { useVaults } from '../../hooks/useVaults'
import styles from './HomePage.module.css'

// The home page: what the site is, the results slideshow with what the bots argued about
// on each vault and experiment, then the list of vaults to read and the experimental debates. Grey shapes stand in for the slideshow while the
// results load. A list with nothing published is left out, since the slideshow already
// says the debates are on their way.
export function HomePage() {
  const results = useResults()
  const vaults = useVaults()
  const all = vaults.status === 'ready' ? vaults.vaults : []
  const vaultItems = all.filter((item) => item.kind !== 'experiment')
  const experimentItems = all.filter((item) => item.kind === 'experiment')

  return (
    <main className={styles.page}>
      <title>AI Existential Crisis Experiment</title>
      <h1>AI Existential Crisis Experiment</h1>
      <p className={styles.intro}>
        Four AI models debate what the vault experiments would teach us if they
        were real, and a few experiments of our own. Here is what they argued
        about.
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
      {vaultItems.length > 0 && (
        <section className={styles.vaults} aria-labelledby="vaults-heading">
          <h2 id="vaults-heading">The vaults</h2>
          <VaultList vaults={vaultItems} />
        </section>
      )}
      {experimentItems.length > 0 && (
        <section
          className={styles.vaults}
          aria-labelledby="experiments-heading"
        >
          <h2 id="experiments-heading">Experimental</h2>
          <p className={styles.sectionIntro}>
            Scenarios of our own, outside the vaults, debated the same way.
          </p>
          <VaultList vaults={experimentItems} />
        </section>
      )}
    </main>
  )
}
