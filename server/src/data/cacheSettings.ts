// How long Vercel's CDN may keep each kind of answer. The vault list and each vault's
// debate can change when a debate is published, so the CDN keeps them for 5 minutes, then serves its
// old copy for up to a week while it fetches a fresh one, so a visitor never waits on the
// database waking up. Errors are never kept.
export const LIST_CACHE = 'public, s-maxage=300, stale-while-revalidate=604800'
export const NO_STORE = 'no-store'

// A published debate and its prompts never change, so the CDN keeps them for a day. Taking
// one down needs a cache purge in Vercel (the --unpublish command says so).
export const DEBATE_CACHE =
  'public, s-maxage=86400, stale-while-revalidate=604800'
