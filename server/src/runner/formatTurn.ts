import { BOT_NAMES } from '../data/models'
import type { TurnResult } from '../types/turnResult'

// Turns one saved turn into what `npm run debate` prints as the debate happens: a heading
// with who spoke, their words and words left, the cost and time, then what they said. A
// turn a bot missed says why.
export function formatTurn(result: TurnResult): string {
  const name = BOT_NAMES[result.bot]
  const place = `[Round ${result.round}, turn ${result.turn}]`
  const seconds = `${(result.latencyMs / 1000).toFixed(1)}s`
  const cost = `US$${result.costUsd.toFixed(4)}`

  if (result.kind === 'no_reply') {
    return `${place} ${name} did not reply: ${result.error} · ${cost} · ${seconds}\n`
  }
  const cut = result.wasShortened ? ', cut to fit' : ''
  const heading = `${place} ${name}: ${result.words} words${cut}, ${result.wordsLeftAfter} left · ${cost} · ${seconds}`
  return `${heading}\n${result.text}\n`
}
