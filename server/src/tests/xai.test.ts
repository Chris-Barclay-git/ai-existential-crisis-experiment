import { describe, it, expect } from 'vitest'
import OpenAI from 'openai'
import { createXaiReply } from '../runner/adapters/xai'
import type {
  ChatCompletionParams,
  ChatCompletionsClient,
} from '../runner/adapters/chatCompletionsReply'
import { ProviderError } from '../runner/ProviderError'
import type { TurnRequest } from '../types/turn'

const REQUEST: TurnRequest = {
  systemPrompt: 'The debate rules.',
  userPrompt:
    'You are Grok. The others in this debate are Claude, GPT and Gemini.',
  maxTokens: 4000,
}

// A canned xAI response, shaped like the example in xAI's docs: reasoning_tokens are
// reported on top of completion_tokens, not inside it.
function grokResponse(overrides: {
  content?: string | null
  refusal?: string | null
  finish_reason?: string
  usage?: Record<string, unknown>
}): OpenAI.Chat.ChatCompletion {
  return {
    id: 'grok_test',
    object: 'chat.completion',
    created: 0,
    model: 'grok-4.7',
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content:
            overrides.content === undefined ? 'A reply.' : overrides.content,
          refusal: overrides.refusal ?? null,
        },
        finish_reason: overrides.finish_reason ?? 'stop',
      },
    ],
    usage: overrides.usage ?? {
      prompt_tokens: 530,
      completion_tokens: 199,
      total_tokens: 1179,
      completion_tokens_details: { reasoning_tokens: 450 },
    },
  } as unknown as OpenAI.Chat.ChatCompletion
}

// A fake client that records what it was sent and answers with `response`, or throws
// `error` instead.
function fakeClient(
  response: OpenAI.Chat.ChatCompletion | null,
  error?: unknown,
) {
  const sent: ChatCompletionParams[] = []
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
  return { getClient: () => client, sent }
}

describe('createXaiReply', () => {
  it('returns the text and keeps reasoning apart from the reply tokens', async () => {
    // Arrange
    const { getClient } = fakeClient(
      grokResponse({ content: '  I think the ward should never exist.  ' }),
    )
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({
      text: 'I think the ward should never exist.',
      inputTokens: 530,
      outputTokens: 199,
      reasoningTokens: 450,
      finishReason: 'stop',
    })
  })

  it('sends the rules as a system message, medium effort and nothing else', async () => {
    // Arrange
    const { getClient, sent } = fakeClient(grokResponse({}))
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    await reply(REQUEST)

    // Assert
    expect(sent).toEqual([
      {
        model: 'grok-4.7',
        max_completion_tokens: 4000,
        reasoning_effort: 'medium',
        messages: [
          { role: 'system', content: 'The debate rules.' },
          {
            role: 'user',
            content:
              'You are Grok. The others in this debate are Claude, GPT and Gemini.',
          },
        ],
      },
    ])
  })

  it('records the settings it sent, without the prompts', async () => {
    // Arrange
    const { getClient } = fakeClient(grokResponse({}))
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.settingsSent).toEqual({
      model: 'grok-4.7',
      max_completion_tokens: 4000,
      reasoning_effort: 'medium',
    })
  })

  it('treats end_turn as a normal finish and length as running out of room', async () => {
    // Arrange
    const ended = fakeClient(grokResponse({ finish_reason: 'end_turn' }))
    const cut = fakeClient(
      grokResponse({ content: '', finish_reason: 'length' }),
    )

    // Act
    const results = [
      await createXaiReply('grok-4.7', ended.getClient)(REQUEST),
      await createXaiReply('grok-4.7', cut.getClient)(REQUEST),
    ]

    // Assert
    expect(results.map((r) => r.finishReason)).toEqual(['stop', 'length'])
  })

  it('maps a refusal to refused with no text', async () => {
    // Arrange
    const { getClient } = fakeClient(
      grokResponse({ content: null, refusal: 'I will not take part.' }),
    )
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'refused' })
  })

  it('keeps the whole output figure when reasoning is not reported', async () => {
    // Arrange
    const { getClient } = fakeClient(
      grokResponse({ usage: { prompt_tokens: 530, completion_tokens: 199 } }),
    )
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ outputTokens: 199, reasoningTokens: null })
  })

  it('labels its errors as xAI and keeps the reason', async () => {
    // Arrange
    const rejected = OpenAI.APIError.generate(
      400,
      { error: { message: 'Argument not supported: stop' } },
      undefined,
      new Headers(),
    )
    const { getClient } = fakeClient(null, rejected)
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toBeInstanceOf(ProviderError)
    await expect(result).rejects.toMatchObject({
      status: 400,
      retryable: false,
    })
    await expect(result).rejects.toThrow(
      /^xAI 400: .*Argument not supported: stop/,
    )
  })

  it('turns a rate limit into a retryable error', async () => {
    // Arrange
    const limited = OpenAI.APIError.generate(
      429,
      { error: { message: 'Too many requests' } },
      undefined,
      new Headers(),
    )
    const { getClient } = fakeClient(null, limited)
    const reply = createXaiReply('grok-4.7', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: 429,
      retryable: true,
      retryAfterMs: null,
    })
  })
})
