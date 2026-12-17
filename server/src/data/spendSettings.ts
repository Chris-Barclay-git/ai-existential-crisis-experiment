import type { Provider } from '../types/models'

// The most that may ever be spent with each company, in US dollars, counting everything in
// spend_log. US$4.50 leaves a safety margin under each account's US$5 balance. Raise it
// here after topping up an account.
export const SPEND_CAP_USD = 4.5

// Each company's name as people see it, for spending reports.
export const PROVIDER_NAMES: Record<Provider, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
  xai: 'xAI',
}

// Roughly how many tokens a word of English takes, for estimates only. Real costs always
// come from the token counts each company reports.
export const TOKENS_PER_WORD = 1.35

// Words of framing in a turn prompt beyond the rules, brief and transcript: the identity
// line, the round instruction and the budget line, rounded up.
export const PROMPT_FRAMING_WORDS = 150

// Input tokens a company adds to every request on its own. xAI adds about 1,300 tokens of
// hidden instructions to every Grok call, seen in the first Grok ping.
export const HIDDEN_INPUT_TOKENS: Record<Provider, number> = {
  anthropic: 0,
  openai: 0,
  google: 0,
  xai: 1300,
}
