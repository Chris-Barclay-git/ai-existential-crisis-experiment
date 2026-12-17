import type { VaultContent } from '../types/vault'

// The experimental debates: scenarios of our own that aren't vaults, in number order. Like
// the vault briefs, each brief describes only how the experiment was set up, and the bots
// never see its number or title. Chris wrote the family chat brief and approved it on
// 17 December 2026. After changing anything here, run `npm run seed` to update the database.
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
]
