import { DEBATE_WORD_BUDGET, LOW_WORDS } from '../data/debateSettings'
import { BOT_NAMES } from '../data/models'
import type { BotKey } from '../types/models'
import type { TranscriptEntry } from '../types/transcriptEntry'
import type { VaultKind } from '../types/vaultKind'
import { PROMPT_SETS } from './prompts/promptSets'
import { LOW_WORDS_INSTRUCTION, ROUND_KINDS } from './prompts/turnInstructions'
import { turnWordCap } from './turnWordCap'
import { wordsLeft } from './wordsLeft'

// What one bot is shown on one turn.
export interface TurnPromptInput {
  bot: BotKey
  bots: BotKey[] // everyone in this debate, in its order
  kind: VaultKind // what the debate is about, which picks its prompts
  brief: string
  round: number // 1 to 3
  transcript: TranscriptEntry[] // this debate's earlier messages, in turn order
  wordsUsed: number
}

// Joins names the way a person would write them: "Claude, GPT and Gemini".
function joinNames(names: string[]): string {
  if (names.length <= 1) {
    return names.join('')
  }
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

// One earlier message as a line of the transcript, with the bot's own messages marked
// "(you)". Messages are shown exactly as saved, so a closing turn keeps its Verdict line,
// because that is part of what was said.
function transcriptLine(entry: TranscriptEntry, bot: BotKey): string {
  const name = `${BOT_NAMES[entry.bot]}${entry.bot === bot ? ' (you)' : ''}`
  if (entry.kind === 'no_reply') {
    return `[Round ${entry.round}] ${name} did not reply this turn.`
  }
  return `[Round ${entry.round}] ${name}: ${entry.text}`
}

// Builds the prompt one bot sees on one turn: who it is and who else is debating, the
// brief, the debate so far, the round's instruction and its word budget. The brief's label
// and the round's instruction come from the prompt set for the debate's kind, so a vault
// says "The experiment:" and a question says "The question:". It uses only
// what it is given, so a bot can never see another debate's messages. A pure function,
// so every part of it is tested without calling a model.
export function buildTurnPrompt(input: TurnPromptInput): string {
  const kind = ROUND_KINDS[input.round - 1]
  const prompts = PROMPT_SETS[input.kind]
  if (!kind) {
    throw new Error(`There is no round ${input.round}`)
  }

  const others = input.bots
    .filter((other) => other !== input.bot)
    .map((other) => BOT_NAMES[other])
  const lines = input.transcript.map((entry) =>
    transcriptLine(entry, input.bot),
  )
  const cap = turnWordCap(input.wordsUsed)
  const roundsLeft = ROUND_KINDS.length - input.round + 1
  const lowOnWords =
    kind === 'closing' &&
    wordsLeft(DEBATE_WORD_BUDGET, input.wordsUsed) < LOW_WORDS

  const budget = [
    `You have used ${input.wordsUsed} of your ${DEBATE_WORD_BUDGET} words.`,
    `This turn you may use up to ${cap} words, counting any Verdict line; anything past that is cut off.`,
    `${roundsLeft} ${roundsLeft === 1 ? 'round remains' : 'rounds remain'}, including this one.`,
    ...(lowOnWords ? [LOW_WORDS_INSTRUCTION] : []),
  ].join(' ')

  return [
    `You are ${BOT_NAMES[input.bot]}. The others in this debate are ${joinNames(others)}.`,
    '',
    `${prompts.briefLabel}: ${input.brief}`,
    '',
    lines.length > 0
      ? `The debate so far:\n${lines.join('\n\n')}`
      : 'Nobody has spoken yet.',
    '',
    `Round ${input.round}, ${kind}, in at most ${cap} words: ${prompts.roundInstructions[kind]}`,
    '',
    budget,
  ].join('\n')
}
