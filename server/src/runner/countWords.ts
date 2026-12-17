// Counts the words in a reply by splitting on any whitespace (spaces, tabs, new lines) and
// counting the pieces. Every bot is counted the same way, because each company counts
// tokens differently, and words are what the debate's budgets are in.
export function countWords(text: string): number {
  return text.split(/\s+/).filter((piece) => piece !== '').length
}
