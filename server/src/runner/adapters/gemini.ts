import {
  ApiError,
  FinishReason,
  GoogleGenAI,
  ThinkingLevel,
} from '@google/genai'
import type {
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai'
import { REASONING_EFFORT } from '../../data/debateSettings'
import type { ReplyFunction, TurnReply } from '../../types/turn'
import { ProviderError } from '../ProviderError'

// Each call gives up after 60 seconds, the same as the other adapters.
const TIMEOUT_MS = 60_000

// The shared effort, in Gemini's own words.
const THINKING_LEVELS = {
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
} as const

// Finish reasons that mean Google's safety or content checks stopped the reply.
const REFUSED: (FinishReason | undefined)[] = [
  FinishReason.SAFETY,
  FinishReason.RECITATION,
  FinishReason.BLOCKLIST,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.SPII,
]

// The part of the Gemini SDK this adapter uses. Tests pass in a fake with this shape.
export interface GeminiClient {
  models: {
    generateContent: (
      params: GenerateContentParameters,
    ) => Promise<GenerateContentResponse>
  }
}

// The real client, with the key from server/.env. The SDK makes one attempt unless told to
// retry; attempts: 1 says so plainly, because the runner does its own retrying so that
// every attempt is counted in spend_log.
function createRealClient(): GeminiClient {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: TIMEOUT_MS, retryOptions: { attempts: 1 } },
  })
}

// Turns Gemini's finish reason into the four the debate uses. A prompt Google blocks
// outright comes back with no candidate at all and a block reason, which counts as refused.
function toFinishReason(
  response: GenerateContentResponse,
): TurnReply['finishReason'] {
  const candidate = response.candidates?.[0]
  if (!candidate) {
    return response.promptFeedback?.blockReason ? 'refused' : 'error'
  }
  if (candidate.finishReason === FinishReason.STOP) {
    return 'stop'
  }
  if (candidate.finishReason === FinishReason.MAX_TOKENS) {
    return 'length'
  }
  return REFUSED.includes(candidate.finishReason) ? 'refused' : 'error'
}

// Turns the SDK's errors into a ProviderError the runner understands. Rate limits, server
// errors, lost connections and timeouts can be retried; anything else can't. Google's
// errors carry no retry-after header, so the runner's own wait applies.
function toProviderError(error: unknown): ProviderError {
  if (error instanceof ApiError) {
    const retryable = error.status === 429 || error.status >= 500
    return new ProviderError(
      `Gemini ${error.status}: ${error.message}`,
      error.status,
      retryable,
    )
  }
  const message = error instanceof Error ? error.message : String(error)
  const lostConnection =
    error instanceof TypeError ||
    (error instanceof Error &&
      (error.name === 'AbortError' || error.name === 'TimeoutError'))
  return new ProviderError(`Gemini: ${message}`, null, lostConnection)
}

// Makes the Gemini bot's adapter. It sends the rules as the system instruction, the whole
// turn as one message, the token ceiling (which includes thinking) and the shared
// reasoning effort as a thinking level. No temperature is sent to any bot. The client is
// only made on the first reply, so building the adapter never needs an API key.
// `getClient` defaults to the real SDK. Tests pass in a fake.
export function createGeminiReply(
  modelId: string,
  getClient: () => GeminiClient = createRealClient,
): ReplyFunction {
  let client: GeminiClient | null = null

  return async (request) => {
    const settings = {
      model: modelId,
      maxOutputTokens: request.maxTokens,
      thinkingConfig: { thinkingLevel: THINKING_LEVELS[REASONING_EFFORT] },
    }
    const params: GenerateContentParameters = {
      model: settings.model,
      contents: request.userPrompt,
      config: {
        systemInstruction: request.systemPrompt,
        maxOutputTokens: settings.maxOutputTokens,
        thinkingConfig: settings.thinkingConfig,
      },
    }

    let response: GenerateContentResponse
    try {
      client ??= getClient()
      response = await client.models.generateContent(params)
    } catch (error) {
      throw toProviderError(error)
    }

    const finishReason = toFinishReason(response)
    // The reply's text, leaving out any thinking parts Gemini sends back.
    const text =
      finishReason === 'refused'
        ? ''
        : (response.candidates?.[0]?.content?.parts ?? [])
            .filter((part) => !part.thought)
            .map((part) => part.text ?? '')
            .join('')

    // Gemini reports thinking apart from the reply, so nothing needs taking away.
    const usage = response.usageMetadata
    const thoughts = usage?.thoughtsTokenCount

    return {
      text: text.trim(),
      inputTokens: usage?.promptTokenCount ?? 0,
      outputTokens: usage?.candidatesTokenCount ?? 0,
      reasoningTokens: typeof thoughts === 'number' ? thoughts : null,
      finishReason,
      settingsSent: settings,
    }
  }
}
