// The four bots, and the company behind each.
export type BotKey = 'claude' | 'gpt' | 'gemini' | 'grok'
export type Provider = 'anthropic' | 'openai' | 'google' | 'xai'

// The two sets of models: the top ones for real debates, and cheap ones for building.
export type ModelSetName = 'flagship' | 'dev'

// Which model one bot uses in a set.
export interface BotModel {
  provider: Provider
  modelId: string // the exact versioned id sent to the provider
}

// One set of models, chosen together on one day and only ever changed together.
export interface ModelSet {
  chosenOn: string
  bots: Record<BotKey, BotModel>
}

// A model's price in US dollars per million tokens, and where it came from.
export interface ModelPrice {
  inputPerMillion: number
  outputPerMillion: number // also charged for hidden thinking tokens
  checkedOn: string
  source: string
  note?: string
}
