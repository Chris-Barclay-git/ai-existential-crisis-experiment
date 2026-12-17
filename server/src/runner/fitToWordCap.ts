import type { FittedText } from '../types/fittedText'

// A word that ends a sentence: it ends in . ! or ?, perhaps followed by a closing quote or
// bracket, as in: "...free." or (as GPT said!)
const SENTENCE_END = /[.!?]["'”’)\]]*$/

// Punctuation that reads badly right before an ellipsis, as in "however,…".
const TRAILING_PAUSE = /[,;:–—-]+$/

// Cuts a reply down to at most `cap` words, so no bot can go over its turn's limit.
// Text already within the cap is returned unchanged. Otherwise it ends at the last full
// sentence that fits, so the reply still reads naturally. If not even one sentence fits,
// it ends at the last whole word that fits and adds "…" to show it was cut. The ellipsis
// is joined to the last word, so the word count stays within the cap.
export function fitToWordCap(text: string, cap: number): FittedText {
  const words = [...text.matchAll(/\S+/g)]
  if (words.length <= cap) {
    return { text, wasShortened: false }
  }
  if (cap <= 0) {
    return { text: '', wasShortened: true }
  }

  const endOf = (word: RegExpExecArray) => word.index + word[0].length

  for (let i = cap - 1; i >= 0; i--) {
    if (SENTENCE_END.test(words[i][0])) {
      return { text: text.slice(0, endOf(words[i])), wasShortened: true }
    }
  }

  const lastWordEnd = endOf(words[cap - 1])
  const kept = text.slice(0, lastWordEnd).replace(TRAILING_PAUSE, '')
  return { text: `${kept}…`, wasShortened: true }
}
