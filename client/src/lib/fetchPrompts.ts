import type { DebatePrompts } from '../types/debatePrompts'

// Asks our own server for everything the bots were sent in a debate, for "What this bot
// saw". Any failure becomes one plain message, since the visitor can only try again.
// `fetchFunction` defaults to the real fetch; tests pass in a fake one.
export async function fetchPrompts(
  debateId: number,
  fetchFunction: typeof fetch = fetch,
): Promise<DebatePrompts> {
  const failed = new Error(
    'Could not load what this bot saw right now. Please try again soon.',
  )
  let response: Response
  try {
    response = await fetchFunction(`/api/debates/${debateId}/prompts`)
  } catch {
    throw failed
  }
  if (!response.ok) {
    throw failed
  }
  return (await response.json()) as DebatePrompts
}
