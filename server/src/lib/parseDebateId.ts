// Reads a debate id from a page address: a whole number above 0, written plainly, such as
// "12". Anything else, like "12abc", "-1", "1.5" or "0", gives null, so the route answers 400.
export function parseDebateId(text: string): number | null {
  if (!/^[1-9]\d{0,8}$/.test(text)) {
    return null
  }
  return Number(text)
}
