import OpenAI from 'openai'
import { REASONING_EFFORT } from '../../data/debateSettings'
import type { ReplyFunction } from '../../types/turn'
import { createChatCompletionsReply } from './chatCompletionsReply'
import type { ChatCompletionsClient } from './chatCompletionsReply'

// xAI's OpenAI-compatible API.
const XAI_BASE_URL = 'https://api.x.ai/v1'

// Each call gives up after 60 seconds, the same as the other adapters.
const TIMEOUT_MS = 60_000

// The real client: the openai SDK pointed at xAI, with the key from server/.env. The SDK's
// own retries are off, because the runner does its own retrying so that every attempt is
// counted in spend_log.
function createRealClient(): ChatCompletionsClient {
  return new OpenAI({
    apiKey: process.env.XAI_API_KEY,
    baseURL: XAI_BASE_URL,
    timeout: TIMEOUT_MS,
    maxRetries: 0,
  })
}

// Makes the Grok bot's adapter, sharing the GPT adapter's code. The differences are xAI's:
// the rules go as a system message (xAI's docs don't mention a developer role), there is
// no `store` setting because xAI's Chat Completions keeps nothing, and reasoning tokens are
// reported on top of completion_tokens rather than inside it. On xAI the token ceiling
// limits only the visible reply, not the thinking. No temperature is sent to any bot.
// `getClient` defaults to the real SDK. Tests pass in a fake.
export function createXaiReply(
  modelId: string,
  getClient: () => ChatCompletionsClient = createRealClient,
): ReplyFunction {
  return createChatCompletionsReply({
    providerName: 'xAI',
    modelId,
    extraParams: { reasoning_effort: REASONING_EFFORT },
    rulesRole: 'system',
    reasoningInCompletion: false,
    getClient,
  })
}
