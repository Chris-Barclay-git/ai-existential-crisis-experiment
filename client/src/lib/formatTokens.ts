// Writes a token count with thousands separators ("12,345"), the same on every browser.
export function formatTokens(count: number): string {
  return count.toLocaleString('en-US')
}
