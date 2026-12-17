import type { BotModel } from '../../types/models'
import type { ReplyFunction } from '../../types/turn'
import { createAnthropicReply } from './anthropic'
import { createGeminiReply } from './gemini'
import { createOpenAIReply } from './openai'
import { createXaiReply } from './xai'

// Makes the adapter for one bot's model, picked by the company that makes it. The
// OpenAI, Gemini and xAI clients are only made when the first reply is asked for, so
// tests never need API keys.
export function createReplyFunction(model: BotModel): ReplyFunction {
  switch (model.provider) {
    case 'anthropic':
      return createAnthropicReply(model.modelId)
    case 'openai':
      return createOpenAIReply(model.modelId)
    case 'google':
      return createGeminiReply(model.modelId)
    case 'xai':
      return createXaiReply(model.modelId)
  }
}
