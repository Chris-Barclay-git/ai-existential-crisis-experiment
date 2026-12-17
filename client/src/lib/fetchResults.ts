import type { ResultSlide } from '../types/resultSlide'

// Asks our own server for each published debate's verdicts, for the home page slideshow.
// Any failure becomes one plain message, since the visitor can only try again later.
// `fetchFunction` defaults to the real fetch; tests pass in a fake one.
export async function fetchResults(
  fetchFunction: typeof fetch = fetch,
): Promise<ResultSlide[]> {
  const failed = new Error(
    'Could not load the results right now. Please try again soon.',
  )
  let response: Response
  try {
    response = await fetchFunction('/api/results')
  } catch {
    throw failed
  }
  if (!response.ok) {
    throw failed
  }
  return (await response.json()) as ResultSlide[]
}
