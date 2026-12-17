import { describe, it, expect } from 'vitest'
import OpenAI from 'openai'
import { createOpenAIReply } from '../runner/adapters/openai'
import type {
  ChatCompletionParams,
  ChatCompletionsClient,
} from '../runner/adapters/chatCompletionsReply'
import { ProviderError } from '../runner/ProviderError'
import type { TurnRequest } from '../types/turn'

const REQUEST: TurnRequest = {
  systemPrompt: 'The debate rules.',
  userPrompt:
    'You are GPT. The others in this debate are Claude, Gemini and Grok.',
  maxTokens: 1500,
}

// A canned Chat Completions response, shaped like the real API's, with only the parts we
// read.
function gptResponse(overrides: {
  content?: string | null
  refusal?: string | null
  finish_reason?: string
  usage?: Record<string, unknown> | null
  noChoices?: boolean
}): OpenAI.Chat.ChatCompletion {
  const choice = {
    index: 0,
    message: {
      role: 'assistant',
      content: overrides.content === undefined ? 'A reply.' : overrides.content,
      refusal: overrides.refusal ?? null,
    },
    finish_reason: overrides.finish_reason ?? 'stop',
  }
  return {
    id: 'chatcmpl_test',
    object: 'chat.completion',
    created: 0,
    model: 'gpt-6.3-astra',
    choices: overrides.noChoices ? [] : [choice],
    usage:
      overrides.usage === null
        ? undefined
        : (overrides.usage ?? {
            prompt_tokens: 530,
            completion_tokens: 649,
            total_tokens: 1179,
            completion_tokens_details: { reasoning_tokens: 450 },
          }),
  } as unknown as OpenAI.Chat.ChatCompletion
}

// A fake client that records what it was sent and answers with `response`, or throws
// `error` instead. `made` counts how many times the client itself was created.
function fakeClient(
  response: OpenAI.Chat.ChatCompletion | null,
  error?: unknown,
) {
  const sent: ChatCompletionParams[] = []
  const made = { count: 0 }
  const client: ChatCompletionsClient = {
    chat: {
      completions: {
        create: async (params) => {
          sent.push(params)
          if (error) {
            throw error
          }
          return response as OpenAI.Chat.ChatCompletion
        },
      },
    },
  }
  const getClient = () => {
    made.count += 1
    return client
  }
  return { getClient, sent, made }
}

// An OpenAI API error, built the way the SDK builds them.
function apiError(status: number, message: string, headers = new Headers()) {
  return OpenAI.APIError.generate(
    status,
    { error: { message, type: 'invalid_request_error' } },
    undefined,
    headers,
  )
}

describe('createOpenAIReply', () => {
  it('returns the text, tokens and stop for a normal reply', async () => {
    // Arrange
    const { getClient } = fakeClient(
      gptResponse({ content: '  I think this experiment is indefensible.  ' }),
    )
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({
      text: 'I think this experiment is indefensible.',
      inputTokens: 530,
      outputTokens: 199,
      reasoningTokens: 450,
      finishReason: 'stop',
    })
  })

  it('sends the rules as a developer message, medium effort, store false and nothing else', async () => {
    // Arrange
    const { getClient, sent } = fakeClient(gptResponse({}))
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    await reply(REQUEST)

    // Assert
    expect(sent).toEqual([
      {
        model: 'gpt-6.3-astra',
        max_completion_tokens: 1500,
        reasoning_effort: 'medium',
        store: false,
        messages: [
          { role: 'developer', content: 'The debate rules.' },
          {
            role: 'user',
            content:
              'You are GPT. The others in this debate are Claude, Gemini and Grok.',
          },
        ],
      },
    ])
  })

  it('records the settings it sent, without the prompts', async () => {
    // Arrange
    const { getClient } = fakeClient(gptResponse({}))
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.settingsSent).toEqual({
      model: 'gpt-6.3-astra',
      max_completion_tokens: 1500,
      reasoning_effort: 'medium',
      store: false,
    })
  })

  it('maps a reply that hit the token ceiling to length', async () => {
    // Arrange
    const { getClient } = fakeClient(
      gptResponse({ content: '', finish_reason: 'length' }),
    )
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'length' })
  })

  it('maps a refusal to refused with no text', async () => {
    // Arrange
    const { getClient } = fakeClient(
      gptResponse({ content: null, refusal: "I can't help with that." }),
    )
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'refused' })
  })

  it('maps a reply removed by the content filter to refused', async () => {
    // Arrange
    const { getClient } = fakeClient(
      gptResponse({ content: 'Part of a', finish_reason: 'content_filter' }),
    )
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'refused' })
  })

  it('maps an unexpected finish reason, or no reply at all, to error', async () => {
    // Arrange
    const toolCall = fakeClient(gptResponse({ finish_reason: 'tool_calls' }))
    const empty = fakeClient(gptResponse({ noChoices: true }))

    // Act
    const results = [
      await createOpenAIReply('gpt-6.3-astra', toolCall.getClient)(REQUEST),
      await createOpenAIReply('gpt-6.3-astra', empty.getClient)(REQUEST),
    ]

    // Assert
    expect(results.map((r) => r.finishReason)).toEqual(['error', 'error'])
    expect(results[1].text).toBe('')
  })

  it('keeps the whole output figure when reasoning is not reported apart', async () => {
    // Arrange
    const { getClient } = fakeClient(
      gptResponse({ usage: { prompt_tokens: 530, completion_tokens: 649 } }),
    )
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ outputTokens: 649, reasoningTokens: null })
  })

  it('counts zero tokens when no usage comes back', async () => {
    // Arrange
    const { getClient } = fakeClient(gptResponse({ usage: null }))
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: null,
    })
  })

  it('makes the client only on the first reply, and only once', async () => {
    // Arrange
    const { getClient, made } = fakeClient(gptResponse({}))

    // Act
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)
    const before = made.count
    await reply(REQUEST)
    await reply(REQUEST)

    // Assert
    expect([before, made.count]).toEqual([0, 1])
  })

  it('turns a setting the model rejects into a 400 that is not retried', async () => {
    // Arrange
    const rejected = apiError(
      400,
      "Unsupported parameter: 'temperature' is not supported with this model.",
    )
    const { getClient } = fakeClient(null, rejected)
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toBeInstanceOf(ProviderError)
    await expect(result).rejects.toMatchObject({
      status: 400,
      retryable: false,
      retryAfterMs: null,
    })
    await expect(result).rejects.toThrow(
      /^OpenAI 400: .*Unsupported parameter: 'temperature'/,
    )
  })

  it('turns a rate limit into a retryable error with its wait', async () => {
    // Arrange
    const limited = apiError(
      429,
      'Rate limit reached',
      new Headers({ 'retry-after': '20' }),
    )
    const { getClient } = fakeClient(null, limited)
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: 429,
      retryable: true,
      retryAfterMs: 20_000,
    })
  })

  it('turns a server error into a retryable error', async () => {
    // Arrange
    const { getClient } = fakeClient(null, apiError(503, 'Service unavailable'))
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({ status: 503, retryable: true })
  })

  it('turns a lost connection or timeout into a retryable error with no status', async () => {
    // Arrange
    const timedOut = new OpenAI.APIConnectionTimeoutError()
    const { getClient } = fakeClient(null, timedOut)
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: null,
      retryable: true,
    })
  })

  it('turns a missing API key into an error that is not retried', async () => {
    // Arrange
    const getClient = (): ChatCompletionsClient => {
      throw new OpenAI.OpenAIError(
        'The OPENAI_API_KEY environment variable is missing',
      )
    }
    const reply = createOpenAIReply('gpt-6.3-astra', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: null,
      retryable: false,
    })
    await expect(result).rejects.toThrow('OpenAI: The OPENAI_API_KEY')
  })
})
