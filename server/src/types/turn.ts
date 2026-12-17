// The one shape every AI provider's adapter has, so the orchestrator never needs to know
// which company it is talking to. Each turn is one system prompt plus one user message
// holding the whole debate so far, which every provider accepts the same way.

// What the orchestrator asks for on one turn.
export interface TurnRequest {
  systemPrompt: string // the debate's rules, the same for every bot
  userPrompt: string // who the bot is, the brief, the transcript and its word budget
  maxTokens: number // a generous ceiling, the same for every bot
  // No temperature: every model runs at its company's default (Chris's choice, 17 December
  // 2026), because Claude Fable 5.2 rejects one and one rule for all bots is fairest.
}

// What comes back, in the same form for every provider.
export interface TurnReply {
  text: string
  inputTokens: number
  outputTokens: number // the visible reply only
  reasoningTokens: number | null // hidden thinking; null when the provider doesn't report it apart
  finishReason: 'stop' | 'length' | 'refused' | 'error'
  settingsSent: Record<string, unknown> // the settings this provider was actually sent
}

// An adapter: sends one turn to one model and returns its reply.
export type ReplyFunction = (request: TurnRequest) => Promise<TurnReply>
