import type { PingResult } from '../types/pingResult'

// Turns a ping's result into the lines the ping command prints: the reply (or why the call
// failed), then one line of figures, then the spend_log row it was recorded in.
export function formatPingResult(result: PingResult): string {
  const header = `Ping ${result.bot} (${result.modelId})`
  const seconds = `${(result.latencyMs / 1000).toFixed(1)}s`
  const logged = `Logged to spend_log (row ${result.spendLogId})`

  if (!result.reply) {
    return [header, '', `Failed: ${result.error}`, '', seconds, logged].join(
      '\n',
    )
  }

  const reply = result.reply
  const reasoning =
    reply.reasoningTokens === null
      ? 'not reported'
      : String(reply.reasoningTokens)
  const figures = [
    `${result.words} words`,
    `tokens in ${reply.inputTokens}, out ${reply.outputTokens}, reasoning ${reasoning}`,
    `US$${result.costUsd.toFixed(4)}`,
    seconds,
    `finish ${reply.finishReason}`,
  ].join(' · ')
  return [header, '', reply.text || '(no text)', '', figures, logged].join('\n')
}
