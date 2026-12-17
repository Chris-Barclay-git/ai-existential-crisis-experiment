import { Link, useParams } from 'react-router'
import { BotStats } from '../../components/BotStats/BotStats'
import { ChatRoom } from '../../components/ChatRoom/ChatRoom'
import { useDebate } from '../../hooks/useDebate'
import styles from './DebatePage.module.css'

// A vault's page: the vault's title and the experiment as the bots were given it, then the
// debate as a group chat that replays, then each bot's stats behind the scenes. Drafts
// only reach this page on Chris's computer, so one is labelled as a draft.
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

          <section className={styles.stats} aria-labelledby="stats-heading">
            <h2 id="stats-heading">Behind the scenes</h2>
            <p className={styles.statsIntro}>
              Every bot was sent the same prompts and word budget, and the same
              settings wherever its company allows them. Here is exactly what
              each one ran on, what it used and what it cost.
            </p>
            {state.debate.participants.map((participant) => (
              <BotStats
                key={participant.bot}
                participant={participant}
                debateId={state.debate.debate.id}
                wordBudget={state.debate.debate.debateWordBudget}
              />
            ))}
          </section>
        </>
      )}
    </main>
  )
}
