// Splits a saved reply into its paragraphs and its verdict, so the page can show the
// verdict on its own line. A closing turn is saved as its text, a blank line, then
// "Verdict: ...", and the verdict is also saved on its own; when the text ends with that
// line, it is taken off. Paragraphs are split at blank lines.
export function splitVerdict(
  text: string,
  verdict: string | null,
): { paragraphs: string[]; verdict: string | null } {
  let body = text
  if (verdict !== null) {
    const line = `Verdict: ${verdict}`
    if (body.trimEnd().endsWith(line)) {
      body = body.trimEnd().slice(0, -line.length)
    }
  }
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
  return { paragraphs, verdict }
}
