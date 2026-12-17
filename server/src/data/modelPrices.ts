import type { ModelPrice } from '../types/models'

const ANTHROPIC = 'https://platform.claude.com/docs/en/about-claude/pricing'
const OPENAI = 'https://developers.openai.com/api/docs/pricing'
const GOOGLE = 'https://aistudio.google.com/docs/pricing'
const XAI = 'https://docs.grok.com/docs/models'

// Each model's standard price, read from the provider's own pricing page. Used for the
// cost of every message and every spend_log row, and for the spending cap. Our prompts
// stay far below every long-prompt price tier noted here.
export const MODEL_PRICES: Record<string, ModelPrice> = {
  'claude-fable-5-2': {
    inputPerMillion: 8,
    outputPerMillion: 40,
    checkedOn: '2026-12-17',
    source: ANTHROPIC,
  },
  'claude-haiku-5-5': {
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    checkedOn: '2026-12-17',
    source: ANTHROPIC,
    note: 'For prompts up to 100,000 tokens',
  },
  'gpt-6.3-astra': {
    inputPerMillion: 8,
    outputPerMillion: 40,
    checkedOn: '2026-12-17',
    source: OPENAI,
    note: 'For requests up to 272,000 input tokens',
  },
  'gpt-6-luna': {
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    checkedOn: '2026-12-17',
    source: OPENAI,
  },
  'gemini-4-carbon': {
    inputPerMillion: 4,
    outputPerMillion: 20,
    checkedOn: '2026-12-17',
    source: GOOGLE,
  },
  'gemini-3.5-flash-lite': {
    inputPerMillion: 0.3,
    outputPerMillion: 2.5,
    checkedOn: '2026-12-17',
    source: GOOGLE,
    note: 'Not read word for word from the page; confirm in ticket 10',
  },
  'grok-4.7': {
    inputPerMillion: 2,
    outputPerMillion: 6,
    checkedOn: '2026-12-17',
    source: XAI,
    note: 'For prompts under 200,000 tokens',
  },
  'grok-4.3': {
    inputPerMillion: 1.25,
    outputPerMillion: 2.5,
    checkedOn: '2026-12-17',
    source: XAI,
    note: 'For prompts under 200,000 tokens',
  },
}
