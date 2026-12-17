import type { Debate } from '../types/debate'

// Asks our own server for the debate a vault's page shows, by the vault's address name,
// such as "vault-11". If it fails, the error says in plain words what the visitor should
// know. `fetchFunction` defaults to the real fetch; tests pass in a fake one.
export async function fetchDebate(
  slug: string,
  fetchFunction: typeof fetch = fetch,
): Promise<Debate> {
  let response: Response
  try {
    response = await fetchFunction(
      `/api/vaults/${encodeURIComponent(slug)}/debate`,
    )
  } catch {
    throw new Error(
      'Could not load the debate right now. Please try again soon.',
    )
  }
  if (response.status === 404 || response.status === 400) {
    throw new Error('This vault has no published debate yet.')
  }
  if (!response.ok) {
    throw new Error(
      'Could not load the debate right now. Please try again soon.',
    )
  }
  return (await response.json()) as Debate
}
