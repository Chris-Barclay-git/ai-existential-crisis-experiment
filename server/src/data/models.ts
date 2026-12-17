import type { BotKey, ModelSet, ModelSetName } from '../types/models'

// The four bots, in their default speaking order.
export const BOT_KEYS: BotKey[] = ['claude', 'gpt', 'gemini', 'grok']

// Each bot's name, as the bots and visitors see it. Every prompt takes names from here, so
// a bot is never told it is another company's model.
export const BOT_NAMES: Record<BotKey, string> = {
  claude: 'Claude',
  gpt: 'GPT',
  gemini: 'Gemini',
  grok: 'Grok',
}

// The models behind the bots. Every bot uses its company's current top general model, so
// no older or lighter model debates a newer flagship. Checked on each provider's own model
// pages on 17 December 2026. The whole set changes together, never one model at a time,
// and every debate records the ids it used. The dev set is each company's small model,
// for building and testing; dev debates can never be published.
export const MODEL_SETS: Record<ModelSetName, ModelSet> = {
  flagship: {
    chosenOn: '2026-12-17',
    bots: {
      claude: { provider: 'anthropic', modelId: 'claude-fable-5-2' },
      gpt: { provider: 'openai', modelId: 'gpt-6.3-astra' },
      gemini: { provider: 'google', modelId: 'gemini-4-carbon' },
      grok: { provider: 'xai', modelId: 'grok-4.7' },
    },
  },
  dev: {
    chosenOn: '2026-12-17',
    bots: {
      claude: { provider: 'anthropic', modelId: 'claude-haiku-5-5' },
      gpt: { provider: 'openai', modelId: 'gpt-6-luna' },
      gemini: { provider: 'google', modelId: 'gemini-3.5-flash-lite' },
      grok: { provider: 'xai', modelId: 'grok-4.3' },
    },
  },
}
