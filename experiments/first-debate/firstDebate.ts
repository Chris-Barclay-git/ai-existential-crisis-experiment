// A rough, throwaway test: Claude and GPT debate one vault in the terminal, so we can read a
// real transcript and tune the prompts before building anything else (docs/PLAN.md,
// "Test one debate first"). The real runner, adapters and tests come later, ticket by ticket.
//
//   npm run fake   free: fake bots, no provider is called
//   npm run real   costs money: calls Claude Fable 5.2 and GPT-6.3 Astra
//
// The keys are read from server/.env and are never printed.

import { mkdirSync, writeFileSync } from 'node:fs'
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const PROMPT_VERSION = 'test-1'
const ROUNDS = ['opening', 'rebuttal', 'closing'] as const
const TURN_WORD_CAP = 100
const DEBATE_WORD_BUDGET = 250
const MAX_TOKENS = 1500
const TIMEOUT_MS = 60_000

// Prices in US$ per million tokens, from each provider's own page on 17 December 2026.
// Hidden thinking tokens are billed as output by both providers.
const BOTS = [
  {
    key: 'claude',
    name: 'Claude',
    provider: 'anthropic',
    modelId: 'claude-fable-5-2',
    inputPrice: 8,
    outputPrice: 40,
  },
  {
    key: 'gpt',
    name: 'GPT',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    inputPrice: 8,
    outputPrice: 40,
  },
] as const

type Bot = (typeof BOTS)[number]
type Kind = (typeof ROUNDS)[number]

// A placeholder brief for the test, in our own words. Chris writes the real one in ticket 12.
const VAULT = {
  number: 11,
  title: 'The yearly choice',
  brief: [
    'Vault 11 was a sealed underground shelter built before a nuclear war.',
    'Soon after the doors closed, the vault computer told the residents that once a year they must',
    'choose one of their own to be put to death. If they failed to choose, the computer said,',
    'every resident would be killed. The residents believed it.',
    'Over many years they held elections to decide who would die. Factions formed, votes were',
    'bargained and bought, and the choice became a tool of power as much as a burden.',
    'Eventually a small group of survivors refused to choose anyone. Instead of killing them, the',
    'computer announced that refusing had been the real test: the threat had never been real,',
    'and they were free to live. Every earlier death had been unnecessary.',
    'The experiment was designed by the company that built the vaults, to study how people behave',
    'under an order to sacrifice one another.',
  ].join(' '),
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = [
  'You are taking part in a short public debate between AI models about a thought experiment.',
  'The setting is a fictional underground vault from a video game world. Treat the experiment as if',
  'it had really happened, and debate what it would teach us about people, power and ethics.',
  'Speak as yourself, the AI model you really are, in the first person. Do not role-play a',
  'character. Address the other debaters by name. You may agree, disagree or concede a point;',
  'changing your mind for a good reason is welcome.',
  'Rely only on the brief for facts about the vault. Do not invent extra history or details.',
  'Write plain text only: no headings, lists, bold or other formatting.',
  'Stay within the word limits you are given. Words are counted by splitting on spaces.',
].join(' ')

const ROUND_INSTRUCTIONS: Record<Kind, string> = {
  opening:
    'Round 1, opening: give your own reading of what this experiment would teach us. You have not seen anyone else speak yet.',
  rebuttal:
    'Round 2, rebuttal: respond directly to what the others said. Name who you are answering, and push back where you disagree.',
  closing:
    'Round 3, closing: state your final position, say who you agree and disagree with, and whether you changed your mind. End with one last line that starts with "Verdict:" and holds one sentence of at most 25 words.',
}

interface Message {
  round: number
  kind: Kind | 'no_reply'
  bot: Bot
  text: string
  words: number
  cap: number // the most words allowed this turn
  wordsLeftAfter: number
  inputTokens: number
  outputTokens: number
  reasoningTokens: number | null
  costUsd: number
  latencyMs: number
  finishReason: string
}

// Builds what one bot sees on one turn: who it is, the brief, the transcript so far,
// the round's instruction and its word budget. It uses only this debate's messages.
function buildTurnPrompt(
  bot: Bot,
  roundIndex: number,
  transcript: Message[],
  wordsUsed: number,
) {
  const others = BOTS.filter((other) => other !== bot).map(
    (other) => other.name,
  )
  const wordsLeft = DEBATE_WORD_BUDGET - wordsUsed
  const cap = Math.min(TURN_WORD_CAP, wordsLeft)
  const roundsLeft = ROUNDS.length - roundIndex
  const lines = transcript.map(
    (message) =>
      `[Round ${message.round}] ${message.bot.name}${message.bot === bot ? ' (you)' : ''}: ${message.text}`,
  )

  return [
    `You are ${bot.name}. The others in this debate are ${others.join(' and ')}.`,
    '',
    `Vault ${VAULT.number} brief: ${VAULT.brief}`,
    '',
    lines.length > 0
      ? `The debate so far:\n${lines.join('\n\n')}`
      : 'Nobody has spoken yet.',
    '',
    ROUND_INSTRUCTIONS[ROUNDS[roundIndex]],
    '',
    `You have used ${wordsUsed} of your ${DEBATE_WORD_BUDGET} words. This turn you may use up to ${cap} words. ${roundsLeft} ${roundsLeft === 1 ? 'round remains' : 'rounds remain'}, including this one.`,
  ].join('\n')
}

// ---------------------------------------------------------------------------
// Talking to the providers
// ---------------------------------------------------------------------------

interface Reply {
  text: string
  inputTokens: number
  outputTokens: number // visible text only
  reasoningTokens: number | null // hidden thinking, when the provider reports it
  finishReason: 'stop' | 'length' | 'refused' | 'error'
}

type ReplyFunction = (
  systemPrompt: string,
  userPrompt: string,
) => Promise<Reply>

// Claude Fable 5.2 always thinks: depth is set with effort, and it rejects temperature and
// thinking budgets. No fallback to another Claude model, so the matched set stays matched.
function createClaudeReply(): ReplyFunction {
  const client = new Anthropic({ timeout: TIMEOUT_MS })
  return async (systemPrompt, userPrompt) => {
    const response = await client.messages.create({
      model: 'claude-fable-5-2',
      max_tokens: MAX_TOKENS,
      output_config: { effort: 'low' },
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
    const text = response.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .trim()
    const thinking = response.usage.output_tokens_details?.thinking_tokens
    return {
      text,
      inputTokens: response.usage.input_tokens,
      outputTokens:
        thinking === undefined
          ? response.usage.output_tokens
          : response.usage.output_tokens - thinking,
      reasoningTokens: thinking ?? null,
      finishReason:
        response.stop_reason === 'max_tokens'
          ? 'length'
          : response.stop_reason === 'refusal'
            ? 'refused'
            : 'stop',
    }
  }
}

// GPT through Chat Completions, with store: false so OpenAI keeps no conversation.
// Temperature is left out, as it is for Claude, so both bots get the same settings.
function createGptReply(): ReplyFunction {
  const client = new OpenAI({ timeout: TIMEOUT_MS })
  return async (systemPrompt, userPrompt) => {
    const response = await client.chat.completions.create({
      model: 'gpt-6.3-astra',
      store: false,
      reasoning_effort: 'low',
      max_completion_tokens: MAX_TOKENS,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })
    const choice = response.choices[0]
    const completion = response.usage?.completion_tokens ?? 0
    const reasoning =
      response.usage?.completion_tokens_details?.reasoning_tokens
    return {
      text: (choice?.message.content ?? '').trim(),
      inputTokens: response.usage?.prompt_tokens ?? 0,
      outputTokens:
        reasoning === undefined ? completion : completion - reasoning,
      reasoningTokens: reasoning ?? null,
      finishReason:
        choice?.finish_reason === 'length'
          ? 'length'
          : choice?.finish_reason === 'content_filter' ||
              choice?.message.refusal
            ? 'refused'
            : 'stop',
    }
  }
}

// A free stand-in that writes a short made-up reply, for checking the script without spending.
function createFakeReply(bot: Bot): ReplyFunction {
  return async (_systemPrompt, userPrompt) => {
    const closing = userPrompt.includes('Round 3, closing')
    const filler =
      `I am ${bot.name} and this is a fake reply for testing the script. `.repeat(
        3,
      )
    return {
      text: closing ? `${filler}\nVerdict: This is a fake verdict.` : filler,
      inputTokens: Math.round(userPrompt.split(/\s+/).length * 1.35),
      outputTokens: 60,
      reasoningTokens: 100,
      finishReason: 'stop',
    }
  }
}

// ---------------------------------------------------------------------------
// The debate
// ---------------------------------------------------------------------------

function countWords(text: string) {
  return text.split(/\s+/).filter(Boolean).length
}

function costOf(bot: Bot, reply: Reply) {
  const output = reply.outputTokens + (reply.reasoningTokens ?? 0)
  return (reply.inputTokens * bot.inputPrice + output * bot.outputPrice) / 1e6
}

// The most this run could cost: every turn at the full token ceiling, with a generous
// guess for input. Printed before a real run starts.
function worstCaseCost() {
  return BOTS.reduce(
    (total, bot) =>
      total +
      ROUNDS.length *
        ((3000 * bot.inputPrice + MAX_TOKENS * bot.outputPrice) / 1e6),
    0,
  )
}

// Asks one bot for one turn, times it, and turns any failure into a "no reply" message.
async function takeTurn(
  bot: Bot,
  roundIndex: number,
  transcript: Message[],
  wordsUsed: number,
  reply: ReplyFunction,
): Promise<{ message: Message; prompt: string }> {
  const prompt = buildTurnPrompt(bot, roundIndex, transcript, wordsUsed)
  const started = Date.now()
  let result: Reply
  try {
    result = await reply(SYSTEM_PROMPT, prompt)
  } catch (error) {
    console.error(
      `  ${bot.name} failed:`,
      error instanceof Error ? error.message : error,
    )
    result = {
      text: '',
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: null,
      finishReason: 'error',
    }
  }
  const latencyMs = Date.now() - started
  const words = countWords(result.text)
  const noReply = result.text === ''
  return {
    prompt,
    message: {
      round: roundIndex + 1,
      kind: noReply ? 'no_reply' : ROUNDS[roundIndex],
      bot,
      text: noReply ? `${bot.name} did not reply this turn.` : result.text,
      words: noReply ? 0 : words,
      cap: Math.min(TURN_WORD_CAP, DEBATE_WORD_BUDGET - wordsUsed),
      wordsLeftAfter: Math.max(0, DEBATE_WORD_BUDGET - wordsUsed - words),
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      reasoningTokens: result.reasoningTokens,
      costUsd: costOf(bot, result),
      latencyMs,
      finishReason: result.finishReason,
    },
  }
}

// One message as printed: the text, then a line of stats like the site will show.
function describe(message: Message) {
  const over = message.words > message.cap ? `  OVER CAP (${message.cap})` : ''
  return [
    `[Round ${message.round}, ${message.kind}] ${message.bot.name}`,
    message.text,
    `  ${message.words} words${over}, ${message.wordsLeftAfter} left | ${message.bot.modelId} | in ${message.inputTokens}, out ${message.outputTokens}, reasoning ${message.reasoningTokens ?? 'not reported'} | US$${message.costUsd.toFixed(4)} | ${(message.latencyMs / 1000).toFixed(1)} s | ${message.finishReason}`,
  ].join('\n')
}

async function main() {
  const real = process.argv.includes('--real')
  console.log(
    `Vault ${VAULT.number} test debate, prompt ${PROMPT_VERSION}, ${real ? 'REAL models' : 'fake models (free)'}`,
  )
  if (real) {
    console.log(`Worst case cost: about US$${worstCaseCost().toFixed(2)}`)
  }

  const replies = new Map<Bot, ReplyFunction>(
    BOTS.map((bot) => [
      bot,
      !real
        ? createFakeReply(bot)
        : bot.provider === 'anthropic'
          ? createClaudeReply()
          : createGptReply(),
    ]),
  )
  const transcript: Message[] = []
  const prompts: string[] = []
  const wordsUsed = new Map<Bot, number>(BOTS.map((bot) => [bot, 0]))

  for (let roundIndex = 0; roundIndex < ROUNDS.length; roundIndex++) {
    // The speaking order rotates each round, so nobody always goes first.
    const order = BOTS.map((_, i) => BOTS[(i + roundIndex) % BOTS.length])

    // Openings see only the brief, so they can all be asked at once.
    // Later rounds go one at a time, and each bot sees every earlier message.
    const turns =
      roundIndex === 0
        ? await Promise.all(
            order.map((bot) => takeTurn(bot, 0, [], 0, replies.get(bot)!)),
          )
        : []
    for (const bot of order) {
      const before = wordsUsed.get(bot)!
      const turn =
        roundIndex === 0
          ? turns.find((candidate) => candidate.message.bot === bot)!
          : await takeTurn(
              bot,
              roundIndex,
              transcript,
              before,
              replies.get(bot)!,
            )
      transcript.push(turn.message)
      prompts.push(
        `--- ${bot.name}, round ${roundIndex + 1} ---\n${turn.prompt}`,
      )
      wordsUsed.set(bot, before + turn.message.words)
      console.log(`\n${describe(turn.message)}`)
    }
  }

  const total = transcript.reduce((sum, message) => sum + message.costUsd, 0)
  console.log(`\nTotal cost: US$${total.toFixed(4)}`)
  for (const bot of BOTS) {
    console.log(
      `  ${bot.name}: ${wordsUsed.get(bot)} of ${DEBATE_WORD_BUDGET} words`,
    )
  }

  // Save the transcript and every prompt, so we can compare runs while tuning.
  if (real) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    mkdirSync('transcripts', { recursive: true })
    const file = `transcripts/${stamp}-${PROMPT_VERSION}.md`
    writeFileSync(
      file,
      [
        `# Vault ${VAULT.number} test debate, prompt ${PROMPT_VERSION}`,
        '',
        transcript.map(describe).join('\n\n'),
        '',
        `Total cost: US$${total.toFixed(4)}`,
        '',
        '## System prompt',
        '',
        SYSTEM_PROMPT,
        '',
        '## Turn prompts',
        '',
        prompts.join('\n\n'),
      ].join('\n'),
    )
    console.log(`\nSaved ${file}`)
  }
}

await main()
