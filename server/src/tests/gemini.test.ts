import { describe, it, expect } from 'vitest'
import { ApiError } from '@google/genai'
import type {
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai'
import { createGeminiReply } from '../runner/adapters/gemini'
import type { GeminiClient } from '../runner/adapters/gemini'
import { ProviderError } from '../runner/ProviderError'
import type { TurnRequest } from '../types/turn'

const REQUEST: TurnRequest = {
  systemPrompt: 'The debate rules.',
  userPrompt:
    'You are Gemini. The others in this debate are Claude, GPT and Grok.',
  maxTokens: 1500,
}

// A canned Gemini response, shaped like the real API's, with only the parts we read.
function geminiResponse(overrides: {
  parts?: { text?: string; thought?: boolean }[]
  finishReason?: string
  usage?: Record<string, unknown> | null
  noCandidates?: boolean
  blockReason?: string
}): GenerateContentResponse {
  return {
    candidates: overrides.noCandidates
      ? undefined
      : [
          {
            content: {
              role: 'model',
              parts: overrides.parts ?? [{ text: 'A reply.' }],
            },
            finishReason: overrides.finishReason ?? 'STOP',
          },
        ],
    promptFeedback: overrides.blockReason
      ? { blockReason: overrides.blockReason }
      : undefined,
    usageMetadata:
      overrides.usage === null
        ? undefined
        : (overrides.usage ?? {
            promptTokenCount: 530,
            candidatesTokenCount: 199,
            thoughtsTokenCount: 450,
            totalTokenCount: 1179,
          }),
  } as unknown as GenerateContentResponse
}

// A fake client that records what it was sent and answers with `response`, or throws
// `error` instead. `made` counts how many times the client itself was created.
function fakeClient(response: GenerateContentResponse | null, error?: unknown) {
  const sent: GenerateContentParameters[] = []
  const made = { count: 0 }
  const client: GeminiClient = {
    models: {
      generateContent: async (params) => {
        sent.push(params)
        if (error) {
          throw error
        }
        return response as GenerateContentResponse
      },
    },
  }
  const getClient = () => {
    made.count += 1
    return client
  }
  return { getClient, sent, made }
}

describe('createGeminiReply', () => {
  it('returns the text, tokens and stop for a normal reply', async () => {
    // Arrange
    const { getClient } = fakeClient(
      geminiResponse({
        parts: [{ text: '  I think this experiment is indefensible.  ' }],
      }),
    )
    const reply = createGeminiReply('gemini-4-carbon', getClient)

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

  it('sends the rules as the system instruction, medium thinking and nothing else', async () => {
    // Arrange
    const { getClient, sent } = fakeClient(geminiResponse({}))
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    await reply(REQUEST)

    // Assert
    expect(sent).toEqual([
      {
        model: 'gemini-4-carbon',
        contents:
          'You are Gemini. The others in this debate are Claude, GPT and Grok.',
        config: {
          systemInstruction: 'The debate rules.',
          maxOutputTokens: 1500,
          thinkingConfig: { thinkingLevel: 'MEDIUM' },
        },
      },
    ])
  })

  it('records the settings it sent, without the prompts', async () => {
    // Arrange
    const { getClient } = fakeClient(geminiResponse({}))
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.settingsSent).toEqual({
      model: 'gemini-4-carbon',
      maxOutputTokens: 1500,
      thinkingConfig: { thinkingLevel: 'MEDIUM' },
    })
  })

  it('leaves thinking parts out of the reply text', async () => {
    // Arrange
    const { getClient } = fakeClient(
      geminiResponse({
        parts: [
          { text: 'Let me weigh this first.', thought: true },
          { text: 'The ward ' },
          { text: 'should never have been hidden.' },
        ],
      }),
    )
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.text).toBe('The ward should never have been hidden.')
  })

  it('maps a reply that hit the token ceiling to length', async () => {
    // Arrange
    const { getClient } = fakeClient(
      geminiResponse({ parts: [], finishReason: 'MAX_TOKENS' }),
    )
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'length' })
  })

  it.each(['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII'])(
    'maps a %s stop to refused with no text',
    async (finishReason) => {
      // Arrange
      const { getClient } = fakeClient(
        geminiResponse({ parts: [{ text: 'Part of a' }], finishReason }),
      )
      const reply = createGeminiReply('gemini-4-carbon', getClient)

      // Act
      const result = await reply(REQUEST)

      // Assert
      expect(result).toMatchObject({ text: '', finishReason: 'refused' })
    },
  )

  it('maps a prompt Google blocked outright to refused', async () => {
    // Arrange
    const { getClient } = fakeClient(
      geminiResponse({ noCandidates: true, blockReason: 'PROHIBITED_CONTENT' }),
    )
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'refused' })
  })

  it('maps an unexpected finish reason, or no reply with no reason, to error', async () => {
    // Arrange
    const other = fakeClient(geminiResponse({ finishReason: 'OTHER' }))
    const empty = fakeClient(geminiResponse({ noCandidates: true }))

    // Act
    const results = [
      await createGeminiReply('gemini-4-carbon', other.getClient)(REQUEST),
      await createGeminiReply('gemini-4-carbon', empty.getClient)(REQUEST),
    ]

    // Assert
    expect(results.map((r) => r.finishReason)).toEqual(['error', 'error'])
    expect(results[1].text).toBe('')
  })

  it('leaves reasoning unknown when no thinking figure comes back', async () => {
    // Arrange
    const { getClient } = fakeClient(
      geminiResponse({
        usage: { promptTokenCount: 530, candidatesTokenCount: 199 },
      }),
    )
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ outputTokens: 199, reasoningTokens: null })
  })

  it('counts zero tokens when no usage comes back', async () => {
    // Arrange
    const { getClient } = fakeClient(geminiResponse({ usage: null }))
    const reply = createGeminiReply('gemini-4-carbon', getClient)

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
    const { getClient, made } = fakeClient(geminiResponse({}))

    // Act
    const reply = createGeminiReply('gemini-4-carbon', getClient)
    const before = made.count
    await reply(REQUEST)
    await reply(REQUEST)

    // Assert
    expect([before, made.count]).toEqual([0, 1])
  })

  it('turns a setting the model rejects into a 400 that is not retried', async () => {
    // Arrange
    const rejected = new ApiError({
      message: 'Thinking level is not supported for this model.',
      status: 400,
    })
    const { getClient } = fakeClient(null, rejected)
    const reply = createGeminiReply('gemini-4-carbon', getClient)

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
      'Gemini 400: Thinking level is not supported',
    )
  })

  it.each([429, 500, 503])(
    'turns a %s into a retryable error',
    async (status) => {
      // Arrange
      const failed = new ApiError({ message: 'Try again later', status })
      const { getClient } = fakeClient(null, failed)
      const reply = createGeminiReply('gemini-4-carbon', getClient)

      // Act
      const result = reply(REQUEST)

      // Assert
      await expect(result).rejects.toMatchObject({ status, retryable: true })
    },
  )

  it('turns a lost connection or timeout into a retryable error with no status', async () => {
    // Arrange
    const lost = new TypeError('fetch failed')
    const timedOut = new DOMException(
      'The operation timed out.',
      'TimeoutError',
    )
    const replies = [lost, timedOut].map((error) =>
      createGeminiReply('gemini-4-carbon', fakeClient(null, error).getClient),
    )

    // Act
    const results = replies.map((reply) => reply(REQUEST))

    // Assert
    for (const result of results) {
      await expect(result).rejects.toMatchObject({
        status: null,
        retryable: true,
      })
    }
  })

  it('turns any other failure, such as a missing key, into an error that is not retried', async () => {
    // Arrange
    const getClient = (): GeminiClient => {
      throw new Error('API key must be set when using the Gemini API.')
    }
    const reply = createGeminiReply('gemini-4-carbon', getClient)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: null,
      retryable: false,
    })
    await expect(result).rejects.toThrow('Gemini: API key must be set')
  })
})
