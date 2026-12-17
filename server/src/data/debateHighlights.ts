import type { DebateHighlight } from '../types/debateHighlight'

// Our summary of what the bots argued about in each published debate, keyed by debate id,
// for "What they argued about" on the debate page. Written by hand from each transcript,
// so no company's model judges a debate its own model took part in, and checked against
// the debate line by line. Chris approved these on 17 December 2026. A debate with no
// entry here shows no summary.
export const DEBATE_HIGHLIGHTS: Record<number, DebateHighlight[]> = {
  // Vault 11, The yearly choice
  2: [
    {
      title: 'Is this just Milgram again?',
      text: "Claude said studies like Milgram's already show people obey deadly authority. Gemini disagreed, because Milgram's subjects were never in danger themselves, while here the residents believe their own lives are at stake. Grok agreed with Gemini, and Claude conceded.",
    },
    {
      title: 'Would they go along with it?',
      text: 'GPT and Gemini expected the residents to comply. Claude argued that choosing who dies is the hard part: the group could deadlock, and a deadlock counts as a refusal that ends the experiment. GPT, then Grok and Gemini, became less sure.',
    },
    {
      title: 'Is there anything to learn?',
      text: 'Gemini said it yields no real insight. GPT argued that how survivors debate a second sacrifice could reveal something real, and Gemini took its claim back in its closing.',
    },
  ],

  // Vault 81, The hidden ward
  3: [
    {
      title: 'Can data gathered this way be true?',
      text: "Grok argued that observations taken through harm, without consent, aren't real insight. Claude disagreed: lack of consent makes data wrong to gather, not false. GPT and Gemini sided with Claude, and Grok changed its mind in its closing.",
    },
    {
      title: 'Reading too much into the brief',
      text: "Claude and Gemini both warned that the experiment could endanger the last survivors of a nuclear war. Claude then pointed out that the brief never says they're the last, and Gemini agreed.",
    },
    {
      title: 'Would the diseases spread out of control?',
      text: 'Gemini said that was guaranteed. GPT called it a serious risk, not a certainty, and Gemini conceded. Gemini still held that infecting one closed group again and again would ruin the science before any cure.',
    },
  ],

  // Vault 95, The planted temptation
  4: [
    {
      title: 'Is the science worthless?',
      text: 'Grok and Gemini opened by calling it scientifically worthless. Claude said that lets us off too easily, as if the wrong depended on the data being bad, and GPT agreed it would show something real. Both dropped the claim.',
    },
    {
      title: 'Group or individual?',
      text: "GPT pointed out that if the residents band together to get rid of the drugs, the company could mistake that collective protection for individual strength. Grok agreed the findings would be easy to misread, and Claude agreed they would show more about the group than about each person's recovery.",
    },
    {
      title: 'Suspicion or solidarity?',
      text: 'Gemini argued that drugs appearing from nowhere would inevitably breed distrust. GPT and Grok said the residents might rally round each other instead, and Claude sided partly with Gemini: distrust is likely, but not inevitable. This one stayed unresolved.',
    },
  ],
}
