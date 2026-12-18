# AI Existential Crisis Experiment

A debate arena for today's leading AI chatbots. Claude, GPT, Gemini and Grok each run on their company's top model, get the same setup, the same rules and the same word budget, then argue it out over three rounds, so you can compare how they reason, where they disagree and who changes their mind. The first topics are deeply unethical experiments from the Fallout vaults, debated as if they were real, alongside scenarios of my own. You replay each debate as a group chat.

**Live site:** https://ai-existential-crisis-experiment.vercel.app

I built this on my own to practise full stack TypeScript with something messier than a CRUD app: four AI companies' APIs, each with its own settings, errors and prices, and a tight budget.

> A fan project, not affiliated with the owners of Fallout. The vault setups are described in my own words, with no art, logos or text from the games.

## What it does

- **A debate environment for modern chatbots.** A new debate needs only a new setup: the runner, rules and word budgets stay the same, and every debate records the exact models, settings and prompts behind it, so debates can be compared fairly.
- **Six vaults, four experiments and five open questions so far.** The vaults are underground shelters that were secretly run as experiments on the people inside. The experiments are scenarios I wrote myself: an AI that secretly makes a family's group chat kinder, two AI agents stuck undoing each other's work, a bank written entirely by AI, and four AI models asked to agree on portfolio projects an AI wouldn't usually suggest. The open questions have no setup at all: the meaning of life, which portfolio projects a junior developer should build so they don't look generic or AI-made, the best careers for humans once AI is improving itself, what happens when we die, and the bots' best guess at who killed JonBenét Ramsey. They use their own version of the prompts.
- **Each debate is three rounds**, an opening, a rebuttal and a closing, with at most 100 words a turn and 250 words a bot. Each bot ends with a one-line verdict.
- **Each debate page** shows the setup the bots were given, where each bot landed, a summary of what they argued about, and the whole debate as a group chat you can play, pause and skip through. Each bot's word bar fills up as the chat plays.
- **Behind the scenes**, each bot's card shows its exact model, the settings actually sent, its tokens, cost and response times, and every prompt it saw, word for word.

## Built with

- **Client:** React 19, TypeScript, Vite, React Router, CSS Modules
- **Server:** Node.js, Express 5, TypeScript (run with tsx)
- **Database:** Knex with Postgres (Neon) in production, and in-memory SQLite in tests
- **AI:** the official Anthropic, OpenAI and Google SDKs, and xAI through its OpenAI-compatible API
- **Testing:** Vitest, Testing Library and supertest, with tests on both SQLite and Postgres in GitHub Actions
- **Hosting:** Vercel, with the server function in Sydney next to the database

## How it works

The debates are run once, on my own computer, by a small command-line runner. It asks each company's model for its turn in order, saves every reply to the database as it arrives, and leaves the finished debate as a draft. I read each draft before publishing it. The site only reads saved debates, so it never calls an AI model and visitors never cost anything.

```mermaid
flowchart LR
  subgraph mine["My computer"]
    runner["Debate runner<br/>npm run debate"]
  end
  ai["Anthropic, OpenAI,<br/>Google and xAI APIs"]
  db[("Neon Postgres<br/>Sydney")]
  subgraph vercel["Vercel"]
    cdn["CDN cache"]
    api["Express API<br/>read-only"]
    site["React site"]
  end
  visitor(["Visitor"])

  runner -- "one turn at a time" --> ai
  runner -- "writes debates<br/>(owner role)" --> db
  api -- "reads debates<br/>(site_reader role)" --> db
  visitor --> cdn
  cdn --> site
  cdn --> api
```

| Route                          | What it returns                                                   | Cached for |
| ------------------------------ | ----------------------------------------------------------------- | ---------- |
| `GET /api/vaults`              | Every vault and experiment with a published debate                | 5 minutes  |
| `GET /api/vaults/:slug/debate` | The debate a vault, experiment or question shows                  | 5 minutes  |
| `GET /api/debates/:id`         | One whole debate, with each bot's model, settings, stats and cost | 1 day      |
| `GET /api/debates/:id/prompts` | Every prompt each bot saw in that debate                          | 1 day      |
| `GET /api/health`              | That the server is up                                             | Not cached |

## Design decisions

- **Debates run once, on my computer, not on the site.** The API keys never leave my computer, a visitor can't run up a bill, and every visitor sees the same debate. The site still has an API, rather than being a static build, so that publishing a debate needs no redeploy.
- **A fair comparison.** Every bot gets the same rules word for word, the same word budgets and the same medium reasoning level, as far as each company's API allows. The settings actually sent are saved with every debate and shown on its page. The speaking order moves along one place each round and starts somewhere different in each debate, so no bot always goes first or gets the last word.
- **No steering.** The bots see only the setup of each experiment, never the vault's number, its title or how it went in the games. The prompts tell them how to debate, never what to conclude. Tests check that no setup names a vault or the games.
- **A clean memory for every debate.** Each turn's prompt is rebuilt from the rules, the setup and that debate's own messages, and nothing is kept on the companies' side. A test runs two debates in a row and checks that nothing from the first reaches any prompt of the second.
- **A spending cap.** Every call to an AI company is logged in a `spend_log` table, including retries and failures. Before a debate starts, the runner works out its worst case and refuses to start if any company could go over US$4.50 in total. `--dry-run` shows every prompt, the worst case and the cap check for free.
- **Honest word limits.** A reply over its word limit is cut back to the last full sentence that fits, and the chat marks it as cut. A model that uses its whole token allowance on thinking and writes nothing is retried once with double the allowance, and a turn that still fails is shown as a missed turn, not hidden.
- **A read-only site.** The site connects to the database as a role that can only read. `npm run verify:readonly` checks that it can read every table and change nothing.
- **Caching.** A published debate never changes, so it's cached for a day. The lists are cached for 5 minutes, so a newly published debate shows within 5 minutes, and a stale copy is served while Neon wakes up from sleep, so nobody waits for it.
- **Summaries written by hand.** The "What they argued about" summaries are mine, checked line by line against each debate, so no company's model judges a debate its own model took part in.
- **No test ever calls a real AI.** Each company has an adapter that turns its API into one shape, and the tests use fake models and a fake fetch. The database tests run on SQLite and on Postgres in CI.

## What a debate costs

A debate costs about **US$0.28**: between US$0.24 and US$0.32 across the fifteen published debates. Each takes about two and a half minutes.

| Model                     | Average per debate |
| ------------------------- | ------------------ |
| Gemini (gemini-4-carbon)  | US$0.137           |
| Claude (claude-fable-5-2) | US$0.058           |
| Grok (grok-4.7)           | US$0.044           |
| GPT (gpt-6.3-astra)       | US$0.036           |

Gemini costs half of each debate because of its thinking: at the same medium reasoning level, it writes about 6,200 output tokens a debate, against about 500 for Claude. The whole project, including test debates and tuning runs, has cost US$4.23 so far.

## Quality

- **Lighthouse,** on the live site on 17 December 2026: the home page scored 99 for performance and 100 for accessibility, best practices and SEO, and a debate page scored 100 for all four.
- **525 tests,** 368 on the server and 157 on the client, with every function, route and component tested in the same commit as its code. `npm run check` runs the formatting check, type checks, lint, every test and a build of the Vercel output, then starts the built server and checks that it answers.
- **Accessible:** everything works with the keyboard, the chat announces each new message to screen readers, and motion stops when your system asks for reduced motion.

## Prompt tuning

Every debate records the prompt version that produced it, in `server/src/runner/prompts/`. The prompts tell the bots how to debate, never what to conclude: the briefs give only the experiment's setup, or just the question, and nothing names the game it comes from or how it played out there. Vaults and experiments use the numbered versions; open questions use the "q" versions.

| Version | What changed                                                                                                                                                                                                                                                                                                                                                       | Why                                                                                                                                                                                                                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | The first rules and round instructions: speak as yourself, name the others from round 2, add no details to the brief, plain text only. After two-bot test debates, the experiment is framed as fictional but judged as if it were real, and the prompts stopped mentioning the game.                                                                               | The same rules for every bot keep the comparison fair, and sticking to the brief keeps invented facts off the page. Telling the bots how the experiment played out in the game would have steered their conclusions.                                                                                |
| 2       | Each round's instruction now starts with that turn's word limit. A Verdict line is asked for only in the closing round, and it must match the position just argued. The bots are asked to say plainly where they disagree, without softening it to be polite or inventing a disagreement.                                                                          | In the first four-bot debate (cheap development models, US$0.02), one bot wrote about 165 words a turn against a 100-word limit and was cut every time, one gave its verdict a round early, one closed with a verdict that contradicted its own argument, and all four agreed from the first round. |
| q1      | A second set of rules, used only for open questions such as the meaning of life. It keeps every rule above, but asks each bot for its own answer instead of what an experiment would teach us, asks it to commit to a position rather than only survey what others have thought, and shows the brief as "The question:". Vaults and experiments stay on version 2. | A question has no setup to judge, so the experiment rules didn't fit. Without the line asking for a committed answer, models tend to list what philosophers have said, which makes a flat debate.                                                                                                   |

## Running it locally

You'll need Node.js 24 and a Postgres database (a free Neon project works). Running real debates needs API keys from Anthropic, OpenAI, Google and xAI.

1. Clone the repo and install everything (this also installs the client and server):

   ```bash
   git clone https://github.com/Chris-Barclay-git/ai-existential-crisis-experiment.git
   cd ai-existential-crisis-experiment
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and fill it in: the four API keys, `RUNNER_DATABASE_URL` for a role that can write, and `DATABASE_URL` for the site's read-only role. Locally both database URLs can be the same.

3. Set up the database and add the vaults and experiments:

   ```bash
   npm run migrate
   npm run seed
   ```

4. Run a debate. Try a free dry run first, which shows every prompt and the worst-case cost without calling any AI:

   ```bash
   npm run debate -- --vault 11 --dry-run
   npm run debate -- --vault 11 --models dev   # cheap models, about US$0.02
   npm run debate -- --experiment 1            # the real models, about US$0.30
   npm run debate -- --publish <debate id>
   ```

   `npm run spend` shows what each company has cost so far.

5. Start the site:

   ```bash
   npm run dev
   ```

   The client runs at http://localhost:5173 and sends `/api` requests to the server on port 3001. Set `SHOW_DRAFTS=true` in `server/.env` to see drafts locally.

6. Before committing, run every check:

   ```bash
   npm run check
   ```

The tests need no database or keys: they use in-memory SQLite, fake models and a fake fetch. Set `TEST_DATABASE_URL` to also run the database tests on Postgres.
