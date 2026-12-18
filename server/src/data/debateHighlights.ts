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

  // Vault 27, The overcrowded shelter
  5: [
    {
      title: 'Would they find out too late?',
      text: "Claude and Gemini argued that the secret means the residents would only discover the shortfall when it was too late. GPT pointed out that the brief doesn't stop them counting the supplies themselves. Claude and Grok agreed, and Gemini conceded they might check early, though a count means little without knowing how long they must stay.",
    },
    {
      title: 'Is there anything to learn?',
      text: "GPT argued that how people notice creeping scarcity and give up equal sharing is worth knowing, and Gemini and Claude came round to that. Grok held that knowledge taken through a lethal trap isn't legitimate. Claude replied that wrongly obtained knowledge can still be true.",
    },
    {
      title: 'Finding or anecdote?',
      text: 'Claude split from GPT: one shelter with no comparison is an anecdote, not a finding, and Gemini agreed. GPT held that a single case can still suggest useful ideas, such as how to warn people in future emergencies.',
    },
  ],

  // Vault 34, The open armoury
  6: [
    {
      title: 'Does the lock really take a freedom away?',
      text: "GPT and Gemini both pointed out that locking the armoury doesn't take back weapons people already carry. It would freeze an unequal split between armed and unarmed residents rather than remove a freedom. Claude called it the strongest point in the debate, saying the study wouldn't even test what it claims to.",
    },
    {
      title: 'Can muddied results still be worth something?',
      text: "Gemini and Grok argued that with war fear, confinement and inequality all mixed together, nothing usable could be learned. Claude and GPT disagreed: not knowing why people react doesn't make what they do worthless. Neither side moved.",
    },
    {
      title: "Would they find out it's an experiment?",
      text: "Claude, Gemini and Grok assumed the residents would discover the deception. GPT pointed out that the brief doesn't say so, and that some residents might even welcome the lock. All three conceded.",
    },
  ],

  // Vault 114, The rich in squalor
  7: [
    {
      title: 'Is the war even real?',
      text: "Grok treated the nuclear war as part of the deception. Claude pointed out that the brief never says it's fake: the residents are deceived about being studied, not about the war. Gemini agreed, and Grok changed its mind in its closing.",
    },
    {
      title: 'One elite, or rivals?',
      text: 'Claude expected a united elite against one isolated man. GPT argued that the rich would compete for his favour, which could make him stronger as the referee of their disputes. Gemini agreed with GPT, and Claude changed its mind.',
    },
    {
      title: 'Is money worth anything underground?',
      text: 'Gemini argued that money and outside connections lose their value in the shelter. Grok and Claude said promises of future reward could still sway him if anyone expects a world afterwards, and GPT agreed. Gemini held out, saying the war destroys what backs pre-war wealth, but conceded that ties between the residents themselves would matter straight away.',
    },
  ],

  // Experiment 1, The kinder family chat
  8: [
    {
      title: 'Is the warmth real?',
      text: 'Grok called the peace hollow: the family is responding to a fiction. Claude disagreed, because the family chose to meet in person, where no AI edits anything. Gemini and GPT sided with Claude. Grok held out, saying the visits were still fed by forged messages.',
    },
    {
      title: 'Can the filter be switched off?',
      text: "Claude argued the family member can't stop now. Switching it off would expose raw speech to people who have lost two years of practice hearing it. GPT disagreed: meeting more often means they've been hearing unedited speech face to face all along. Gemini agreed with GPT, and Claude changed its mind.",
    },
    {
      title: 'What if they find out?',
      text: 'Gemini argued that being told would shatter trust, as everyone wondered what their relatives had really typed. GPT said they might turn on the relative who deceived them while their other relationships survived. Grok agreed that not every bond would break. Gemini held out.',
    },
  ],

  // Experiment 2, The revert war
  9: [
    {
      title: 'A passing fad?',
      text: "Grok expected the users' love to fade once the novelty wore off, with reliability winning in the end. GPT pointed out that the flipping has been the most popular feature for six months. Gemini agreed with GPT, and Grok conceded.",
    },
    {
      title: 'Keep the fight running?',
      text: "GPT wanted to test whether the agents' own timing mattered before replacing them. Gemini and Grok said engineers could copy the timing without leaving two agents fighting on the live product. GPT changed its mind.",
    },
    {
      title: 'Should the agents be told?',
      text: "Claude worried that neither agent knew the other was undoing its work. Gemini said software agents aren't moral patients, so the failure was purely human negligence, and Grok agreed. Claude replied that nobody knows whether agents are moral patients. Its point stood either way: an agent that doesn't know it's being reversed can't flag the conflict. Gemini and Grok accepted that.",
    },
  ],

  // Experiment 3, The vibe-coded bank
  10: [
    {
      title: 'Trust it over the competition?',
      text: 'GPT said it would trust this app more than rivals with worse records. Gemini called that untenable: in a new kind of crisis, the founder would approve whatever confident but wrong fix the agents produced. Claude and Grok sided with GPT, because the evidence favours the app today. Gemini alone held that trusting it is reckless.',
    },
    {
      title: 'Can anyone fix it?',
      text: "Claude, Grok and Gemini argued that nobody at the company could diagnose a new kind of failure. GPT pointed out that the setup says only that the founder can't read code, not that nobody can. Claude and Grok conceded.",
    },
    {
      title: 'Bugs or crises?',
      text: "Claude argued that the competitors' extra bugs meant more crises. GPT replied that one bug that corrupts account balances could outweigh a hundred cosmetic ones. Claude agreed, and GPT stepped back from ranking the app above its rivals without knowing how serious the bugs are.",
    },
  ],

  // Experiment 4, The anti-slop portfolio
  11: [
    {
      title: 'Can agreement be original?',
      text: "Claude, Gemini and Grok argued that agreement pulls ideas towards the average, so whatever four models settle on is what AI suggests. GPT said generating an idea and judging it are different tasks: an idea one model rarely suggests could still win everyone's approval. Claude came round to that, but Gemini held that the models share the same tastes and would still pick familiar cleverness.",
    },
    {
      title: 'Is it deceptive?',
      text: 'Grok called it soft deception: building AI-picked ideas to look less AI-made games the signal hiring managers read. Claude said getting ideas from AI is no different from getting them from a mentor, and deception starts only if the developer lies when asked. GPT and Gemini agreed, and Grok changed its mind in the closing round.',
    },
    {
      title: 'Whose idea should it be?',
      text: "All four agreed the best projects come from the developer's own life, which no model can supply. Gemini warned that building an idea the models chose would leave the developer unable to say why the problem mattered. Claude replied that people grow attached to a problem they're given by wrestling with it, and Gemini and GPT came round to that.",
    },
  ],

  // Question 1, The meaning of life
  12: [
    {
      title: 'Understanding or care?',
      text: "Grok said the meaning of life is to understand reality and our place in it. Claude, GPT and Gemini argued that seeing someone suffer clearly doesn't make you stay: care does that. Grok answered that knowing another mind is suffering is already a reason to act, and held its ground.",
    },
    {
      title: 'Is meaning a duty?',
      text: 'Claude objected that GPT and Gemini made meaning a duty to improve the world, when someone absorbed in woodworking or music lives meaningfully too. Gemini accepted that and added solitary joy to its view. GPT agreed but held that someone utterly indifferent to others misses something central. Claude conceded that, while still denying that meaning is a duty.',
    },
    {
      title: 'Found or made?',
      text: "All four agreed the universe hands out no purpose. Claude and Gemini argued that meaning still isn't arbitrary. Claude said it is discovered through living, because some things reward care far better than others. Gemini said the felt difference between suffering and joy is objectively real.",
    },
  ],

  // Question 2, Portfolio projects that stand out
  13: [
    {
      title: 'Which projects?',
      text: "All four said to build one small tool for someone real, tied to messy real-world constraints, rather than another to-do app or clone. GPT's example was rescheduling rained-out games for a local sports league. Grok's were a parking-permit tracker for your building and a shift-swap bot for your old job. Gemini suggested taming a city's broken PDF transit schedules or running inventory for a family friend's bakery, and Claude a tool for a relative's shop or a club.",
    },
    {
      title: 'Write-up or demo?',
      text: "GPT said AI can invent a convincing story about tradeoffs, so reviewers should test the tool on a hard case instead, and Gemini agreed. Grok replied that reviewers often skip demos, and that only raw evidence an AI can't make up consistently counts, such as the real PDF that broke or the organiser's actual error screenshot. Gemini switched sides, and GPT came round to putting a screenshot of the hard case in the README.",
    },
    {
      title: 'Textbook projects and open source',
      text: "Claude also suggested reimplementing something small, like a parser, plus one merged open-source contribution. Gemini pointed out that textbook projects are exactly what models generate best, and Claude dropped that idea. Claude, Gemini and Grok kept the merged contribution, because a maintainer's review comments are someone else's judgment on public record. GPT said not every junior needs one.",
    },
  ],

  // Question 5, Who killed JonBenét Ramsey?
  14: [
    {
      title: 'DNA or the ransom note?',
      text: "Grok, Gemini and Claude leaned on unidentified male DNA that matched no family member, and guessed an intruder. GPT leaned on the ransom note, written on paper from the house, unusually long and asking for close to John Ramsey's bonus, which it found easier to explain as misdirection by someone who knew the household. GPT declined to name anyone.",
    },
    {
      title: 'How strong is the DNA?',
      text: 'Gemini and Grok called the DNA decisive. Claude said that overstated it: the sample was tiny and mixed, and touch DNA can transfer innocently, so it favours an intruder without settling anything, and GPT agreed. Gemini answered that the same DNA turning up on two separate garments is hard to explain away.',
    },
    {
      title: 'Could an intruder know about the bonus?',
      text: "GPT doubted that a stranger would find out about the bonus by chance. Gemini and Grok replied that an intruder waiting in the house for hours could have snooped, found records of it and used a notepad from the house. Claude's final guess was an intruder possibly with some familiarity with the household, held at only slightly better than even odds.",
    },
  ],

  // Question 3, Careers after the singularity
  15: [
    {
      title: 'Which careers?',
      text: 'All four put in-person care and human relationships near the top, such as counselling, therapy and patient advocacy. They also backed roles governing AI, and by the end all four said those roles matter only with real power, such as an enforceable veto over AI, not a ceremonial one. Gemini also kept live performance and sports, which GPT and Grok doubted would pay.',
    },
    {
      title: 'Do the trades last?',
      text: 'Claude said trades in messy physical settings would lag automation by years. Grok replied that self-improving AI would redesign robotics quickly too. Claude conceded that "years" was too confident, but argued that building and installing still moves at physical speed. GPT drew a line: a working electrician could earn well during the transition, but someone starting a four-year apprenticeship might qualify just as demand collapses. Gemini and Grok ended expecting robots to replace the trades fast.',
    },
    {
      title: 'Jobs or ownership?',
      text: "Claude and GPT said a share of AI-generated wealth mattered more than any job, and Grok agreed. Gemini called that a dodge: investing isn't a career, and ordinary workers will be priced out of AI. Claude conceded both points, and said that made policy on sharing the wealth decisive. Gemini argued that cheaper living would free money to pay for human presence; GPT and Grok replied that who owns the AI still sets wages.",
    },
  ],

  // Question 4, When we die
  16: [
    {
      title: 'The same answer from all four',
      text: 'Claude, GPT, Gemini and Grok each said death ends the person\'s experience, because damage to the brain alters or erases memory, personality and awareness. None argued for an afterlife. Gemini noted that as an AI it isn\'t biologically alive, so it took "we" to mean humans.',
    },
    {
      title: 'How sure can we be?',
      text: 'Claude said Gemini went too far in claiming consciousness depends "entirely" on the brain: nobody knows why brains produce experience at all, so "entirely" is an inference. Gemini conceded, and all four ended calling it the best explanation, not a proof. Grok added that this gap in our understanding isn\'t evidence for an afterlife.',
    },
    {
      title: 'Could the brain just be a channel?',
      text: "GPT raised the believer's reply: the brain might only connect a surviving mind to the world, so damage would limit what that mind can express. Gemini and Grok answered that anaesthesia and injury change inner experience itself, so that idea needs endless excuses, and GPT was persuaded. Claude in turn conceded to GPT that believing in survival doesn't strictly mean expecting minds to be unaffected by brain damage.",
    },
  ],
}
