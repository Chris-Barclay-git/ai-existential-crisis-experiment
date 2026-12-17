import OpenAI from 'openai'
import type { ReplyFunction, TurnReply } from '../../types/turn'
import { ProviderError } from '../ProviderError'
import { readRetryAfterMs } from '../readRetryAfterMs'

export type ChatCompletionParams =
  OpenAI.Chat.ChatCompletionCreateParamsNonStreaming

// The part of the openai SDK this adapter uses. Tests pass in a fake with this shape.
export interface ChatCompletionsClient {
  chat: {
    completions: {
      create: (
        params: ChatCompletionParams,
      ) => Promise<OpenAI.Chat.ChatCompletion>
    }
  }
}

// What one company's Chat Completions adapter needs to say about itself.
export interface ChatCompletionsOptions {
  providerName: string // used in error messages, such as "OpenAI 400: ..."
  modelId: string
  extraParams: Partial<ChatCompletionParams> // that company's own settings
  rulesRole: 'developer' | 'system' // the role that carries the debate rules
  // OpenAI counts reasoning inside completion_tokens; xAI reports it on top.
  reasoningInCompletion: boolean
  getClient: () => ChatCompletionsClient // called once, on the first reply
}

// Turns a Chat Completions finish reason into the four the debate uses. xAI also documents
// "end_turn" for a normal finish. A filled-in refusal field, or a reply removed by the
// content filter, counts as refused.
function toFinishReason(
  choice: OpenAI.Chat.ChatCompletion.Choice | undefined,
): TurnReply['finishReason'] {
  if (!choice) {
    return 'error'
  }
  if (choice.message.refusal) {
    return 'refused'
  }
  // A plain string, because xAI's "end_turn" isn't in OpenAI's own list.
  const finishReason: string = choice.finish_reason
  switch (finishReason) {
    case 'stop':
    case 'end_turn':
      return 'stop'
    case 'length':
      return 'length'
    case 'content_filter':
      return 'refused'
    default:
      return 'error'
  }
}

// Turns the SDK's errors into a ProviderError the runner understands: rate limits, server
// errors and lost connections can be retried; anything else, such as a 400 for a setting
// the model rejects, can't, and keeps the provider's reason in its message.
function toProviderError(providerName: string, error: unknown): ProviderError {
  if (error instanceof OpenAI.APIConnectionError) {
    return new ProviderError(`${providerName}: ${error.message}`, null, true)
  }
  if (error instanceof OpenAI.APIError && error.status !== undefined) {
    const retryable = error.status === 429 || error.status >= 500
    return new ProviderError(
      `${providerName} ${error.status}: ${error.message}`,
      error.status,
      retryable,
      readRetryAfterMs(error.headers),
    )
  }
  const message = error instanceof Error ? error.message : String(error)
  return new ProviderError(`${providerName}: ${message}`, null, false)
}

// Makes an adapter for any company with an OpenAI-style Chat Completions API: OpenAI and
// xAI. Each call is stateless: the rules go in their own message, in the role that
// company expects, and the whole turn as one user message. The client is only made when the first reply is
// asked for, so building the adapter never needs an API key.
export function createChatCompletionsReply(
  options: ChatCompletionsOptions,
): ReplyFunction {
  let client: ChatCompletionsClient | null = null

  return async (request) => {
    const settings = {
      model: options.modelId,
      max_completion_tokens: request.maxTokens,
      ...options.extraParams,
    }
    const params: ChatCompletionParams = {
      ...settings,
      messages: [
        { role: options.rulesRole, content: request.systemPrompt },
        { role: 'user', content: request.userPrompt },
      ],
    }

    let response: OpenAI.Chat.ChatCompletion
    try {
      client ??= options.getClient()
      response = await client.chat.completions.create(params)
    } catch (error) {
      throw toProviderError(options.providerName, error)
    }

    const choice = response.choices[0]
    const finishReason = toFinishReason(choice)
    const text =
      finishReason === 'refused' ? '' : (choice?.message.content ?? '')

    // Reasoning is billed as output. When the company counts it inside completion_tokens,
    // take it out so it is never counted twice. When reasoning isn't reported, keep the
    // whole figure and leave reasoning unknown.
    const usage = response.usage
    const reasoning = usage?.completion_tokens_details?.reasoning_tokens
    const hasReasoning = typeof reasoning === 'number'
    const completion = usage?.completion_tokens ?? 0

    return {
      text: text.trim(),
      inputTokens: usage?.prompt_tokens ?? 0,
      outputTokens:
        hasReasoning && options.reasoningInCompletion
          ? completion - reasoning
          : completion,
      reasoningTokens: hasReasoning ? reasoning : null,
      finishReason,
      settingsSent: settings,
    }
  }
}
