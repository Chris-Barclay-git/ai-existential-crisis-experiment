import { VaultList } from '../../components/VaultList/VaultList'
import { useVaults } from '../../hooks/useVaults'
import styles from './HomePage.module.css'

// The home page: what the site is, a debate arena for today's leading AI chatbots, then the
// experimental debates, the open questions and the vault debates, each linking to its
// replay. A list with nothing published is left out, and if nothing at all is published
// the page says the debates are on their way.
export function HomePage() {
  const vaults = useVaults()
  const all = vaults.status === 'ready' ? vaults.vaults : []
  const vaultItems = all.filter(
    (item) => item.kind !== 'experiment' && item.kind !== 'question',
  )
  const experimentItems = all.filter((item) => item.kind === 'experiment')
  const questionItems = all.filter((item) => item.kind === 'question')

  return (
    <main className={styles.page}>
      <title>AI Existential Crisis Experiment</title>
      <h1>AI Existential Crisis Experiment</h1>
      <p className={styles.intro}>
        A debate arena for today&apos;s leading AI chatbots. Claude, GPT, Gemini
        and Grok get the same setup, the same rules and the same word budget,
        then argue it out over three rounds. The experimental debates are
        scenarios of our own, the open questions are big questions with no setup
        at all, and the vaults are shelters secretly run as experiments on the
        people inside. Pick one to replay it as a group chat.
      </p>

      {vaults.status === 'loading' && (
        <p className={styles.loading} role="status">
          Loading the debates…
        </p>
      )}
      {vaults.status === 'error' && (
        <p className={styles.error}>{vaults.message}</p>
      )}
      {vaults.status === 'ready' && all.length === 0 && (
        <p className={styles.empty}>
          The first debates are on their way. Check back soon.
        </p>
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
      {questionItems.length > 0 && (
        <section className={styles.vaults} aria-labelledby="questions-heading">
          <h2 id="questions-heading">Open questions</h2>
          <p className={styles.sectionIntro}>
            No setup, just a question, with rules that ask each bot for its own
            answer.
          </p>
          <VaultList vaults={questionItems} />
        </section>
      )}
      {vaultItems.length > 0 && (
        <section className={styles.vaults} aria-labelledby="vaults-heading">
          <h2 id="vaults-heading">The vaults</h2>
          <VaultList vaults={vaultItems} />
        </section>
      )}
    </main>
  )
}
