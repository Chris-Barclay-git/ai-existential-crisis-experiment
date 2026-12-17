// Says in plain words why a bot missed a turn, from how its last reply ended. The
// database keeps how a reply ended but not the error text itself.
export function missedTurnReason(finishReason: string): string {
  if (finishReason === 'refused') {
    return 'It refused to reply.'
  }
  if (finishReason === 'error') {
    return 'Its service could not be reached.'
  }
  if (finishReason === 'length') {
    return 'It used up its token limit before writing a reply.'
  }
  return 'Its reply came back empty.'
}
