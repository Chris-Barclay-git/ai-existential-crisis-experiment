import type { BotKey } from '../types/models'

// The order the bots speak in one round. Each round moves everyone along one place, so no
// bot always goes first or last, and each debate starts the rotation at a different place
// (`start`, taken from the debate's id), so over several debates a different bot gets to
// close last, having heard everyone else's verdict.
export function speakingOrder(
  bots: BotKey[],
  round: number,
  start: number,
): BotKey[] {
  const shift = (start + round - 1) % bots.length
  return [...bots.slice(shift), ...bots.slice(0, shift)]
}
