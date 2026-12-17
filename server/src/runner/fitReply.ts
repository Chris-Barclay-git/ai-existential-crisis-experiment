import type { FittedReply } from '../types/fittedReply'
import { countWords } from './countWords'
import { extractVerdict } from './extractVerdict'
import { fitToWordCap } from './fitToWordCap'

// Fits one bot's reply into the words it may use this turn (`cap`: the lower of the turn
// cap and its words left). On a closing turn the verdict is taken out first and kept, and
// the rest of the reply is fitted into the words left after it, so a long closing loses
// its middle, not its verdict. The verdict line, label included, counts toward the cap.
// If even the verdict is too long, it is cut to fit and the rest is dropped.
export function fitReply(
  text: string,
  cap: number,
  isClosing: boolean,
): FittedReply {
  if (!isClosing) {
    const fitted = fitToWordCap(text.trim(), cap)
    return {
      text: fitted.text,
      verdict: null,
      words: countWords(fitted.text),
      wasShortened: fitted.wasShortened,
    }
  }

  const { body, verdict, verdictWasShortened } = extractVerdict(text)
  if (verdict === null) {
    const fitted = fitToWordCap(body, cap)
    return {
      text: fitted.text,
      verdict: null,
      words: countWords(fitted.text),
      wasShortened: fitted.wasShortened,
    }
  }

  // The label "Verdict:" is one word of the line.
  const roomForVerdict = cap - 1
  const verdictFits = countWords(verdict) <= roomForVerdict
  const finalVerdict = verdictFits
    ? verdict
    : fitToWordCap(verdict, roomForVerdict).text
  const verdictLine = finalVerdict === '' ? '' : `Verdict: ${finalVerdict}`

  const fittedBody = verdictFits
    ? fitToWordCap(body, cap - countWords(verdictLine))
    : { text: '', wasShortened: body !== '' }
  const finalText = [fittedBody.text, verdictLine]
    .filter((part) => part !== '')
    .join('\n\n')

  return {
    text: finalText,
    verdict: finalVerdict === '' ? null : finalVerdict,
    words: countWords(finalText),
    wasShortened:
      fittedBody.wasShortened || verdictWasShortened || !verdictFits,
  }
}
