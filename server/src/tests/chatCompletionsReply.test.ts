import { describe, it, expect } from 'vitest'
import type OpenAI from 'openai'
import { createChatCompletionsReply } from '../runner/adapters/chatCompletionsReply'
import type {
  ChatCompletionParams,
  ChatCompletionsOptions,
} from '../runner/adapters/chatCompletionsReply'
import type { TurnRequest } from '../types/turn'

const REQUEST: TurnRequest = {
  systemPrompt: 'The debate rules.',
  userPrompt: 'Your turn.',
  maxTokens: 4000,
}

// A canned reply with 180 visible tokens and 600 reasoning tokens, counted either inside
// completion_tokens or on top of it.
function response(
  completionTokens: number,
  finishReason = 'stop',
): OpenAI.Chat.ChatCompletion {
  return {
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content: 'A reply.', refusal: null },
        finish_reason: finishReason,
      },
    ],
    usage: {
      prompt_tokens: 90,
      completion_tokens: completionTokens,
      completion_tokens_details: { reasoning_tokens: 600 },
    },
  } as unknown as OpenAI.Chat.ChatCompletion
}

// Makes an adapter with the given settings and a fake client that records what it sent.
function adapter(
  overrides: Partial<ChatCompletionsOptions>,
  reply: OpenAI.Chat.ChatCompletion,
) {
  const sent: ChatCompletionParams[] = []
  const options: ChatCompletionsOptions = {
    providerName: 'Test',
    modelId: 'test-model',
    extraParams: {},
    rulesRole: 'developer',
    reasoningInCompletion: true,
    getClient: () => ({
      chat: {
        completions: {
          create: async (params) => {
            sent.push(params)
            return reply
          },
        },
      },
    }),
    ...overrides,
  }
  return { reply: createChatCompletionsReply(options), sent }
}

describe('createChatCompletionsReply', () => {
  it('sends the rules in the role the company expects', async () => {
    // Arrange
    const developer = adapter({ rulesRole: 'developer' }, response(780))
    const system = adapter({ rulesRole: 'system' }, response(180))

    // Act
    await developer.reply(REQUEST)
    await system.reply(REQUEST)

    // Assert
    expect(developer.sent[0].messages[0]).toEqual({
      role: 'developer',
      content: 'The debate rules.',
    })
    expect(system.sent[0].messages[0]).toEqual({
      role: 'system',
      content: 'The debate rules.',
    })
  })

  it('takes reasoning out of completion_tokens only when it is counted inside', async () => {
    // Arrange
    const inside = adapter({ reasoningInCompletion: true }, response(780))
    const onTop = adapter({ reasoningInCompletion: false }, response(180))

    // Act
    const results = [await inside.reply(REQUEST), await onTop.reply(REQUEST)]

    // Assert
    for (const result of results) {
      expect(result).toMatchObject({ outputTokens: 180, reasoningTokens: 600 })
    }
  })

  it('treats end_turn as a normal finish', async () => {
    // Arrange
    const { reply } = adapter({}, response(780, 'end_turn'))

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(result.finishReason).toBe('stop')
  })

  it('sends the company-specific settings and records them', async () => {
    // Arrange
    const { reply, sent } = adapter(
      { extraParams: { reasoning_effort: 'medium' } },
      response(780),
    )

    // Act
    const result = await reply(REQUEST)

    // Assert
    expect(sent[0]).toMatchObject({
      model: 'test-model',
      max_completion_tokens: 4000,
      reasoning_effort: 'medium',
    })
    expect(result.settingsSent).toEqual({
      model: 'test-model',
      max_completion_tokens: 4000,
      reasoning_effort: 'medium',
    })
  })
})
