import { ResultsSkeleton } from '../../components/ResultsSkeleton/ResultsSkeleton'
import { ResultsSlideshow } from '../../components/ResultsSlideshow/ResultsSlideshow'
import { useResults } from '../../hooks/useResults'
import styles from './HomePage.module.css'

// The home page: what the site is, then the results slideshow with every bot's verdict on
// each vault. Grey shapes stand in for the slideshow while the results load.
export function HomePage() {
  const results = useResults()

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
    </main>
  )
}
