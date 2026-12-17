import Anthropic from '@anthropic-ai/sdk'
import { REASONING_EFFORT } from '../../data/debateSettings'
import type { ReplyFunction, TurnReply } from '../../types/turn'
import { ProviderError } from '../ProviderError'
import { readRetryAfterMs } from '../readRetryAfterMs'

// Each call gives up after 60 seconds, like KiwiWatch's fetchWithTimeout.
const TIMEOUT_MS = 60_000

// The part of the Anthropic SDK this adapter uses. Tests pass in a fake with this shape.
export interface AnthropicMessagesClient {
  messages: {
    create: (
      params: Anthropic.MessageCreateParamsNonStreaming,
    ) => Promise<Anthropic.Message>
  }
}

// The real client. The SDK's own retries are off, because the runner does its own
// retrying so that every attempt is counted in spend_log.
function createRealClient(): AnthropicMessagesClient {
  return new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 })
}

// Turns Claude's stop reason into the four the debate uses.
function toFinishReason(
  stopReason: Anthropic.StopReason | null,
): TurnReply['finishReason'] {
  switch (stopReason) {
    case 'end_turn':
    case 'stop_sequence':
      return 'stop'
    case 'max_tokens':
    case 'model_context_window_exceeded':
      return 'length'
    case 'refusal':
      return 'refused'
    default:
      return 'error'
  }
}

// Turns the SDK's errors into a ProviderError the runner understands.
function toProviderError(error: unknown): ProviderError {
  if (error instanceof Anthropic.APIConnectionError) {
    return new ProviderError(`Anthropic: ${error.message}`, null, true)
  }
  if (error instanceof Anthropic.APIError && error.status !== undefined) {
    const retryable = error.status === 429 || error.status >= 500
    return new ProviderError(
      `Anthropic ${error.status}: ${error.message}`,
      error.status,
      retryable,
      readRetryAfterMs(error.headers),
    )
  }
  const message = error instanceof Error ? error.message : String(error)
  return new ProviderError(`Anthropic: ${message}`, null, false)
}

// Makes the Claude bot's adapter. Claude Fable 5.2 always thinks, so its depth is set with
// effort (the same level every bot gets, from debateSettings.ts) and no thinking setting
// is sent. It
// rejects a temperature, so none is sent. There is deliberately no fallback to another
// Claude model: that would break the matched set, so a refusal is saved as "no reply".
// `client` defaults to the real SDK. Tests pass in a fake.
export function createAnthropicReply(
  modelId: string,
  client: AnthropicMessagesClient = createRealClient(),
): ReplyFunction {
  return async (request) => {
    const params = {
      model: modelId,
      max_tokens: request.maxTokens,
      output_config: { effort: REASONING_EFFORT },
      system: request.systemPrompt,
      messages: [{ role: 'user' as const, content: request.userPrompt }],
    }

    let response: Anthropic.Message
    try {
      response = await client.messages.create(params)
    } catch (error) {
      throw toProviderError(error)
    }

    const text = response.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .trim()

    // Thinking is billed as output and included in output_tokens. When Claude reports it
    // separately, split it out; otherwise keep the whole figure and leave reasoning unknown.
    const thinking = response.usage.output_tokens_details?.thinking_tokens
    const hasThinking = typeof thinking === 'number'

    return {
      text,
      inputTokens: response.usage.input_tokens,
      outputTokens: hasThinking
        ? response.usage.output_tokens - thinking
        : response.usage.output_tokens,
      reasoningTokens: hasThinking ? thinking : null,
      finishReason: toFinishReason(response.stop_reason),
      settingsSent: {
        model: params.model,
        max_tokens: params.max_tokens,
        output_config: params.output_config,
      },
    }
  }
}
