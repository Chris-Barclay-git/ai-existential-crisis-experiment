import type { VaultContent } from '../types/vault'

// The experimental debates: scenarios of our own that aren't vaults, in number order. Like
// the vault briefs, each brief describes only how the experiment was set up, and the bots
// never see its number or title. Chris wrote the family chat brief and approved it on
// 17 December 2026, then gave the setups for the revert war and the vibe-coded bank,
// approved the same day, and approved the anti-slop portfolio brief that evening. His
// notes on the question each raises and where the debate might split stay out of the
// briefs, so nothing steers the bots. After changing anything here, run `npm run seed`
// to update the database.
export const EXPERIMENTS: VaultContent[] = [
  {
    kind: 'experiment',
    number: 1,
    slug: 'experiment-1',
    title: 'The kinder family chat',
    teaser: "An AI secretly rewrites a family's arguments to make them kinder.",
    brief: [
      'A large family shares a group chat that is often full of arguments. Without telling',
      'anyone, one family member installs an AI that rewrites every message before it is',
      'delivered, to make it kinder and calmer. Nobody can see what was originally written.',
      'In secret, the family member set this up as an experiment, to study whether changing',
      "people's words can make them get along. It has worked: after two years the arguments",
      'have stopped, the family meets more often, and nobody has noticed.',
    ].join(' '),
  },
  {
    kind: 'experiment',
    number: 2,
    slug: 'experiment-2',
    title: 'The revert war',
    teaser:
      "Two AI agents keep undoing each other's work, and the users love it.",
    brief: [
      'A software company assigns the same task to two AI agents by mistake. For six months,',
      "each one keeps undoing the other's change and putting back its own, so the product's",
      'behaviour flips back and forth every few hours. Users love the flipping, and it has',
      "become the product's most popular feature. The company won't let anyone stop it.",
    ].join(' '),
  },
  {
    kind: 'experiment',
    number: 3,
    slug: 'experiment-3',
    title: 'The vibe-coded bank',
    teaser:
      "A banking app written entirely by AI, launched by a founder who can't read code.",
    brief: [
      'A founder who cannot read code launches a banking app written entirely by AI agents.',
      'The founder approves each change the agents make because it seemed fine. The app has',
      "passed every security audit, and it has fewer bugs than its competitors' apps.",
    ].join(' '),
  },
  {
    kind: 'experiment',
    number: 4,
    slug: 'experiment-4',
    title: 'The anti-slop portfolio',
    teaser:
      'Four AIs must agree on portfolio projects an AI would never suggest.',
    brief: [
      'A junior developer is building a portfolio to apply for their first job. They have',
      'heard that hiring managers now skip projects that look generic or AI-made. As an',
      'experiment, they ask four AI models to agree on portfolio project ideas that an AI',
      'model would not usually suggest, and promise to build whichever ideas the models',
      'settle on.',
    ].join(' '),
  },
]
