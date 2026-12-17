import OpenAI from 'openai'
import { REASONING_EFFORT } from '../../data/debateSettings'
import type { ReplyFunction } from '../../types/turn'
import { createChatCompletionsReply } from './chatCompletionsReply'
import type { ChatCompletionsClient } from './chatCompletionsReply'

// Each call gives up after 60 seconds, the same as the Claude adapter.
const TIMEOUT_MS = 60_000

// The real client. The SDK's own retries are off, because the runner does its own
// retrying so that every attempt is counted in spend_log.
function createRealClient(): ChatCompletionsClient {
  return new OpenAI({ timeout: TIMEOUT_MS, maxRetries: 0 })
}

// Makes the GPT bot's adapter. It sends the shared reasoning effort and `store: false`, so
// OpenAI keeps no copy of the conversation. No temperature is sent to any bot, and
// nothing else is set, so verbosity stays at OpenAI's default. `getClient` defaults to
// the real SDK. Tests pass in a fake.
export function createOpenAIReply(
  modelId: string,
  getClient: () => ChatCompletionsClient = createRealClient,
): ReplyFunction {
  return createChatCompletionsReply({
    providerName: 'OpenAI',
    modelId,
    extraParams: { reasoning_effort: REASONING_EFFORT, store: false },
    rulesRole: 'developer',
    reasoningInCompletion: true,
    getClient,
  })
}
