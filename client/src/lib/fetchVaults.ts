import type { VaultListItem } from '../types/vaultListItem'

// Asks our own server for every vault with a published debate, for the home page list.
// Any failure becomes one plain message, since the visitor can only try again later.
// `fetchFunction` defaults to the real fetch; tests pass in a fake one.
export async function fetchVaults(
  fetchFunction: typeof fetch = fetch,
): Promise<VaultListItem[]> {
  const failed = new Error(
    'Could not load the vaults right now. Please try again soon.',
  )
  let response: Response
  try {
    response = await fetchFunction('/api/vaults')
  } catch {
    throw failed
  }
  if (!response.ok) {
    throw failed
  }
  return (await response.json()) as VaultListItem[]
}
