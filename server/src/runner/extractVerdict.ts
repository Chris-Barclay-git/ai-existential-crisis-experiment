import type { ExtractedVerdict } from '../types/extractedVerdict'
import { fitToWordCap } from './fitToWordCap'

const VERDICT_WORD_CAP = 25

// A line that starts with "verdict:" in any capitals, with or without bold or italic marks
// around the label or the whole line: Verdict: ..., **Verdict:** ..., **Verdict**: ...,
// or **Verdict: ...**. The part after the colon is captured.
const VERDICT_LINE = /^\s*[*_]*\s*verdict\s*[*_]*\s*:\s*(.*)$/i

// Bold or italic marks left around the verdict itself, as in "**An indefensible trap.**".
const EMPHASIS_MARKS = /^[*_\s]+|[*_\s]+$/g

// Takes the verdict line off the end of a closing reply, so the home page slideshow can
// show it on its own. Bots are told to end with a line starting "Verdict:", but they write
// it in different ways, so any capitals and bold marks are accepted, and the last such line
// wins. The verdict is cut to 25 words. A reply with no verdict, or a "Verdict:" with
// nothing after it, gives a verdict of null, which the site shows as "No verdict".
export function extractVerdict(text: string): ExtractedVerdict {
  const lines = text.split('\n')
  let index = -1
  for (let i = lines.length - 1; i >= 0; i--) {
    if (VERDICT_LINE.test(lines[i])) {
      index = i
      break
    }
  }
  if (index === -1) {
    return { body: text.trim(), verdict: null, verdictWasShortened: false }
  }

  const said = (VERDICT_LINE.exec(lines[index])?.[1] ?? '').replace(
    EMPHASIS_MARKS,
    '',
  )
  const body = lines
    .filter((_, i) => i !== index)
    .join('\n')
    .trim()
  if (said === '') {
    return { body, verdict: null, verdictWasShortened: false }
  }

  const fitted = fitToWordCap(said, VERDICT_WORD_CAP)
  return {
    body,
    verdict: fitted.text,
    verdictWasShortened: fitted.wasShortened,
  }
}
