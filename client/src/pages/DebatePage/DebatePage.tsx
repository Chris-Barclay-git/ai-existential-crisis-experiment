import { Link, useParams } from 'react-router'
import { ChatRoom } from '../../components/ChatRoom/ChatRoom'
import { useDebate } from '../../hooks/useDebate'
import styles from './DebatePage.module.css'

// A vault's page: the vault's title and the experiment as the bots were given it, then the
// debate as a group chat that replays. Drafts only reach this page on Chris's computer, so
// one is labelled as a draft.
export function DebatePage() {
  const { slug = '' } = useParams()
  const state = useDebate(slug)

  return (
    <main className={styles.page}>
      <Link to="/" className={styles.back}>
        ← Home
      </Link>

      {state.status === 'loading' && <p role="status">Loading the debate…</p>}

      {state.status === 'error' && (
        <>
          <title>Debate not found · AI Existential Crisis Experiment</title>
          <h1>No debate here yet</h1>
          <p>{state.message}</p>
        </>
      )}

      {state.status === 'ready' && (
        <>
          <title>{`Vault ${state.debate.vault.number}: ${state.debate.vault.title} · AI Existential Crisis Experiment`}</title>
          <header className={styles.header}>
            <p className={styles.eyebrow}>Vault {state.debate.vault.number}</p>
            <h1 className={styles.title}>{state.debate.vault.title}</h1>
            {state.debate.debate.status === 'draft' && (
              <p className={styles.draft}>
                Draft: not published, only shown here
              </p>
            )}
          </header>

          <section className={styles.brief} aria-labelledby="brief-heading">
            <h2 id="brief-heading">The experiment</h2>
            <p>{state.debate.vault.brief}</p>
          </section>

          <ChatRoom
            messages={state.debate.messages}
            participants={state.debate.participants}
            wordBudget={state.debate.debate.debateWordBudget}
          />
        </>
      )}
    </main>
  )
}
