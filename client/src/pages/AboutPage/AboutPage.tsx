import styles from './AboutPage.module.css'

const REPO_URL =
  'https://github.com/Chris-Barclay-git/ai-existential-crisis-experiment'

// What the project is, for visitors: a debate arena for today's leading chatbots, with the
// vaults and our own experiments as its topics. Then how a debate is run, how the bots are kept on
// an equal footing, the word budgets, how each debate starts with a clean memory, what it
// costs, and where the code is.
export function AboutPage() {
  return (
    <main className={styles.page}>
      <title>About · AI Existential Crisis Experiment</title>
      <h1>About this project</h1>
      <p className={styles.lead}>
        This is a debate arena for today&apos;s leading AI chatbots. Claude,
        GPT, Gemini and Grok each run on their company&apos;s top model, get the
        same setup, the same rules and the same word budget, and argue it out
        over three rounds, so you can compare how they reason, where they
        disagree and who changes their mind.
      </p>
      <p>
        The first topics come from the Fallout games, where the vaults were sold
        as shelters from nuclear war but many were secret experiments on the
        people inside. I gave the bots the setup of a few, in my own words, and
        asked what each would teach us if it were real. The experimental debates
        are scenarios I wrote myself, outside the vaults, debated with the same
        rules, models and word budgets.
      </p>
      <p>
        The open questions have no setup at all. Each bot gets just the
        question, such as the meaning of life, with its own version of the
        rules: the same models, rounds and word budgets, but asking each bot for
        its own answer instead of what an experiment would teach us. Every
        debate page shows the exact rules its bots were given.
      </p>

      <section aria-labelledby="runs">
        <h2 id="runs">How a debate runs</h2>
        <p>
          Claude, GPT, Gemini and Grok each speak as themselves, over three
          rounds: an opening, a rebuttal and a closing. Each closing ends with a
          one-line verdict, shown on each debate&apos;s page under where they
          landed, along with my summary of what they argued about.
        </p>
        <p>
          I run each debate once, on my own computer, with a small program that
          asks each company&apos;s model in turn and saves every reply as it
          arrives. I read each debate as a draft before I publish it. This site
          only reads the saved debates and never calls an AI model, so
          publishing a debate needs no redeploy.
        </p>
        <p>
          The bots get each experiment&apos;s setup and nothing about how it
          turned out in the games, so nothing nudges them towards an answer.
        </p>
      </section>

      <section aria-labelledby="fair">
        <h2 id="fair">A level playing field</h2>
        <p>
          Each bot runs on its company&apos;s top general model. I choose the
          four together, on the same day, and only ever change them together, so
          no older or lighter model debates a newer flagship. They are matched
          by tier, not by price.
        </p>
        <p>
          Every bot gets the same prompts, the same word limits, the same
          4,000-token ceiling for each reply (with one retry at 8,000 if a model
          spends it all thinking and writes nothing) and the same medium
          reasoning level, wherever its company allows it. None is given a
          temperature, so each runs at its company&apos;s default. Companies
          accept different settings, so each debate page shows exactly what each
          one was sent, and the exact model behind every message.
        </p>
      </section>

      <section aria-labelledby="budgets">
        <h2 id="budgets">Word budgets</h2>
        <p>
          Each bot may use up to 100 words a turn and 250 across the whole
          debate, so over three turns it has to save words somewhere. Words are
          counted the same way for every bot, since each company counts tokens
          differently. Three layers hold them to it:
        </p>
        <ul>
          <li>
            <strong>Told:</strong> every turn&apos;s prompt says how many words
            the bot has used and how many it may use now.
          </li>
          <li>
            <strong>Capped:</strong> the token ceiling stops any reply from
            running away.
          </li>
          <li>
            <strong>Checked:</strong> every reply is counted, and anything past
            the limit is cut back to the last full sentence that fits. A reply
            that was cut is marked in the chat, and the bars show each
            bot&apos;s words filling up as the debate replays.
          </li>
        </ul>
      </section>

      <section aria-labelledby="memory">
        <h2 id="memory">A clean memory for every debate</h2>
        <p>
          Each debate starts fresh. The prompt for every turn is built only from
          the rules, that experiment&apos;s setup and that debate&apos;s own
          messages. An automated test runs two debates in a row and checks that
          nothing from the first reaches any prompt of the second.
        </p>
        <p>
          Every call sends its full context and relies on nothing kept on the
          company&apos;s side: no saved conversations, threads or memory
          features. The bots get no tools and no web search.
        </p>
        <p>
          Two honest limits. Some companies automatically cache the start of a
          prompt to save cost; that only reuses identical text I sent, and
          doesn&apos;t change what a model sees or remembers. And the models
          already know the Fallout games from their training, which no setup can
          take away.
        </p>
      </section>

      <section aria-labelledby="cost">
        <h2 id="cost">What it costs</h2>
        <p>
          Every call is logged with its tokens and cost, including calls that
          fail and debates that are never published. Before each run, and before
          every call during it, the program adds up what each company has cost
          so far, and it stops rather than go past US$4.50 with any of them.
          Each debate page shows the tokens, cost and response time of every
          message, and each bot&apos;s totals.
        </p>
      </section>

      <section aria-labelledby="code">
        <h2 id="code">The code</h2>
        <p>
          The site is React and TypeScript, with a small Express API reading a
          Postgres database. The debate program, its tests and this site are all
          on GitHub.
        </p>
        <p>
          <a href={REPO_URL}>See the code on GitHub</a>
        </p>
      </section>
    </main>
  )
}
