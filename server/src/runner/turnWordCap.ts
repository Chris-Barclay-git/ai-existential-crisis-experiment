import { DEBATE_WORD_BUDGET, TURN_WORD_CAP } from '../data/debateSettings'
import { wordsLeft } from './wordsLeft'

// The most words a bot may use this turn: the turn cap, or the words it has left in its
// debate budget if that is fewer. The prompt tells the bot this number and the checker
// cuts the reply to it, so both use this one function.
export function turnWordCap(wordsUsed: number): number {
  return Math.min(TURN_WORD_CAP, wordsLeft(DEBATE_WORD_BUDGET, wordsUsed))
}
