// A piece of text after it has been fitted into a word cap.
export interface FittedText {
  text: string
  wasShortened: boolean // true when words had to be cut off
}
