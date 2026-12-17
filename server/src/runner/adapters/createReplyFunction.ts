import type { BotModel } from '../../types/models'
import type { ReplyFunction } from '../../types/turn'
import { createAnthropicReply } from './anthropic'
import { createGeminiReply } from './gemini'
import { createOpenAIReply } from './openai'

// Makes the adapter for one bot's model, or null when that provider's adapter hasn't been
// built yet (xAI comes in ticket 11). The real SDK clients are only made
// here, when a real call is about to happen, so tests never need API keys.
export function createReplyFunction(model: BotModel): ReplyFunction | null {
  switch (model.provider) {
    case 'anthropic':
      return createAnthropicReply(model.modelId)
    case 'openai':
      return createOpenAIReply(model.modelId)
    case 'google':
      return createGeminiReply(model.modelId)
    default:
      return null
  }
}
