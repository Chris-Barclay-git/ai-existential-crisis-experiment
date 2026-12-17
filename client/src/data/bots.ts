import type { BotKey } from '../types/debate'

// How each bot looks on the site: its name, its colour and the two letters in its avatar.
// No company logos, to stay clear of trademark questions. Each colour sits behind white
// text, and a test checks every one meets the WCAG AA contrast of 4.5:1.
export interface BotLook {
  name: string
  colour: string
  initials: string
}

export const BOTS: Record<BotKey, BotLook> = {
  claude: { name: 'Claude', colour: '#c2410c', initials: 'Cl' }, // burnt orange
  gpt: { name: 'GPT', colour: '#0f766e', initials: 'GP' }, // teal
  gemini: { name: 'Gemini', colour: '#1d4ed8', initials: 'Ge' }, // blue
  grok: { name: 'Grok', colour: '#6d28d9', initials: 'Gr' }, // violet
}
