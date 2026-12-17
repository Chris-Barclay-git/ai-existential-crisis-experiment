// One bot's reply after it has been fitted into its turn: what gets saved as its message.
export interface FittedReply {
  text: string // the reply as shown, ending with "Verdict: ..." on a closing turn
  verdict: string | null // closing turns only; null when there is none
  words: number // words in `text`, the verdict line included
  wasShortened: boolean // true when anything had to be cut
}
