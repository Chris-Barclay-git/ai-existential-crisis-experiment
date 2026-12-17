// How many words a bot has left in its debate budget. Never below 0, even if a reply went
// over before it was cut, so the usage bar and the prompts never show a negative number.
export function wordsLeft(budget: number, used: number): number {
  return Math.max(0, budget - used)
}
