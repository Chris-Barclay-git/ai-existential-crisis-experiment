// A closing reply split into its body and its one-line verdict.
export interface ExtractedVerdict {
  body: string // the reply without the verdict line
  verdict: string | null // null when the bot gave no verdict
  verdictWasShortened: boolean // true when the verdict was cut to 25 words
}
