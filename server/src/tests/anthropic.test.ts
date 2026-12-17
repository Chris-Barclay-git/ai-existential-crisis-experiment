import { describe, it, expect } from 'vitest'
import Anthropic from '@anthropic-ai/sdk'
import { createAnthropicReply } from '../runner/adapters/anthropic'
import type { AnthropicMessagesClient } from '../runner/adapters/anthropic'
import { ProviderError } from '../runner/ProviderError'
import type { TurnRequest } from '../types/turn'

const REQUEST: TurnRequest = {
  systemPrompt: 'The debate rules.',
  userPrompt:
    'You are Claude. The others in this debate are GPT, Gemini and Grok.',
  maxTokens: 1500,
  temperature: 0.7,
}

// A canned Claude response, shaped like the real API's, with only the parts we read.
function claudeResponse(overrides: {
  content?: unknown[]
  stop_reason?: string
  usage?: Record<string, unknown>
}): Anthropic.Message {
  return {
    id: 'msg_test',
    type: 'message',
    role: 'assistant',
    model: 'claude-fable-5-2',
    content: overrides.content ?? [{ type: 'text', text: 'A reply.' }],
    stop_reason: overrides.stop_reason ?? 'end_turn',
    usage: overrides.usage ?? { input_tokens: 530, output_tokens: 199 },
  } as unknown as Anthropic.Message
}

// A fake client that records what it was sent and answers with `response`,
// or throws `error` instead.
function fakeClient(response: Anthropic.Message | null, error?: unknown) {
  const sent: Anthropic.MessageCreateParamsNonStreaming[] = []
  const client: AnthropicMessagesClient = {
    messages: {
      create: async (params) => {
        sent.push(params)
        if (error) {
          throw error
        }
        return response as Anthropic.Message
      },
    },
  }
  return { client, sent }
}

describe('createAnthropicReply', () => {
  it('returns the text, tokens and stop for a normal reply', async () => {
    // Arrange
    const { client } = fakeClient(
      claudeResponse({
        content: [
          {
            type: 'text',
            text: '  I think this experiment is indefensible.  ',
          },
        ],
        usage: { input_tokens: 530, output_tokens: 199 },
      }),
    )
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({
      text: 'I think this experiment is indefensible.',
      inputTokens: 530,
      outputTokens: 199,
      reasoningTokens: null,
      finishReason: 'stop',
    })
  })

  it('joins the text blocks and leaves out the thinking', async () => {
    // Arrange
    const { client } = fakeClient(
      claudeResponse({
        content: [
          { type: 'thinking', thinking: '', signature: 'sig' },
          { type: 'text', text: 'First part. ' },
          { type: 'text', text: 'Second part.' },
        ],
      }),
    )
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.text).toBe('First part. Second part.')
  })

  it('maps max_tokens to length', async () => {
    // Arrange
    const { client } = fakeClient(claudeResponse({ stop_reason: 'max_tokens' }))
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.finishReason).toBe('length')
  })

  it('maps refusal to refused', async () => {
    // Arrange
    const { client } = fakeClient(
      claudeResponse({ content: [], stop_reason: 'refusal' }),
    )
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ text: '', finishReason: 'refused' })
  })

  it('maps a stop reason the debate never expects to error', async () => {
    // Arrange
    const { client } = fakeClient(claudeResponse({ stop_reason: 'tool_use' }))
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.finishReason).toBe('error')
  })

  it('splits thinking out of the output when Claude reports it', async () => {
    // Arrange
    const { client } = fakeClient(
      claudeResponse({
        usage: {
          input_tokens: 1077,
          output_tokens: 450,
          output_tokens_details: { thinking_tokens: 250 },
        },
      }),
    )
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({
      inputTokens: 1077,
      outputTokens: 200,
      reasoningTokens: 250,
    })
  })

  it('keeps all the output and leaves reasoning unknown when thinking is not reported', async () => {
    // Arrange
    const { client } = fakeClient(
      claudeResponse({
        usage: {
          input_tokens: 1077,
          output_tokens: 450,
          output_tokens_details: null,
        },
      }),
    )
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result).toMatchObject({ outputTokens: 450, reasoningTokens: null })
  })

  it('sends effort medium, the prompts as one system and one user message, and nothing else', async () => {
    // Arrange
    const { client, sent } = fakeClient(claudeResponse({}))
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    await reply(REQUEST)

    // Assert
    expect(sent).toEqual([
      {
        model: 'claude-fable-5-2',
        max_tokens: 1500,
        output_config: { effort: 'medium' },
        system: 'The debate rules.',
        messages: [
          {
            role: 'user',
            content:
              'You are Claude. The others in this debate are GPT, Gemini and Grok.',
          },
        ],
      },
    ])
  })

  it('sends no temperature, no thinking setting and no fallback model', async () => {
    // Arrange
    const { client, sent } = fakeClient(claudeResponse({}))
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    await reply(REQUEST)

    // Assert
    expect(Object.keys(sent[0])).not.toContain('temperature')
    expect(Object.keys(sent[0])).not.toContain('thinking')
    expect(Object.keys(sent[0])).not.toContain('fallbacks')
  })

  it('returns the settings it actually sent', async () => {
    // Arrange
    const { client } = fakeClient(claudeResponse({}))
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.settingsSent).toEqual({
      model: 'claude-fable-5-2',
      max_tokens: 1500,
      output_config: { effort: 'medium' },
    })
  })

  it('turns a 429 into a retryable error with the wait Anthropic asked for', async () => {
    // Arrange
    const rateLimited = Anthropic.APIError.generate(
      429,
      {
        type: 'error',
        error: { type: 'rate_limit_error', message: 'Slow down' },
      },
      undefined,
      new Headers({ 'retry-after': '20' }),
    )
    const { client } = fakeClient(null, rateLimited)
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toBeInstanceOf(ProviderError)
    await expect(result).rejects.toMatchObject({
      status: 429,
      retryable: true,
      retryAfterMs: 20_000,
    })
  })

  it('turns a 529 overload into a retryable error', async () => {
    // Arrange
    const overloaded = Anthropic.APIError.generate(
      529,
      {
        type: 'error',
        error: { type: 'overloaded_error', message: 'Overloaded' },
      },
      undefined,
      new Headers(),
    )
    const { client } = fakeClient(null, overloaded)
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({ status: 529, retryable: true })
  })

  it('turns a 400 into an error that is not retried', async () => {
    // Arrange
    const badRequest = Anthropic.APIError.generate(
      400,
      {
        type: 'error',
        error: {
          type: 'invalid_request_error',
          message: 'Your credit balance is too low',
        },
      },
      undefined,
      new Headers(),
    )
    const { client } = fakeClient(null, badRequest)
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: 400,
      retryable: false,
      retryAfterMs: null,
    })
  })

  it('turns a lost connection or timeout into a retryable error with no status', async () => {
    // Arrange
    const timedOut = new Anthropic.APIConnectionTimeoutError()
    const { client } = fakeClient(null, timedOut)
    const reply = createAnthropicReply('claude-fable-5-2', client)

    // Act
    const result = reply(REQUEST)

    // Assert
    await expect(result).rejects.toMatchObject({
      status: null,
      retryable: true,
    })
  })
})
