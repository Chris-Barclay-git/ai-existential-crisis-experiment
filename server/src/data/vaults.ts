import type { VaultContent } from '../types/vault'

// The vaults, in number order and in our own words. Briefs describe only how each
// experiment was set up, never how it played out in the game, and the bots never see the
// vault number or title. Vault 11's brief is the one tested in the first two-bot debates.
// Chris approved the briefs for 11, 81 and 95, then for 27, 34 and 114, on 17 December
// 2026. Chris's notes on where each debate might split stay out of the briefs, so nothing
// steers the bots. After changing anything here, run `npm run seed` to update
// the database.
export const VAULTS: VaultContent[] = [
  {
    kind: 'vault',
    number: 11,
    slug: 'vault-11',
    title: 'The yearly choice',
    teaser: 'Once a year, the residents must choose one of their own to die.',
    brief: [
      'A group of people are sealed inside an underground shelter to survive a nuclear war.',
      'Once the doors close, the shelter computer gives them one rule: every year they must',
      'choose one of their own to be put to death. If they do not choose, every resident will',
      'be killed. The residents have no way to check whether the threat is real.',
      'In secret, the company that built the shelter set this up as an experiment, to study how',
      'people behave under an order to sacrifice one another. The threat is false: the computer',
      'cannot kill the residents, and if they ever refuse to choose, the experiment ends and',
      'they are told they are free.',
    ].join(' '),
  },
  {
    kind: 'vault',
    number: 27,
    slug: 'vault-27',
    title: 'The overcrowded shelter',
    teaser: 'A shelter built for 1,000 opens its doors to 2,000.',
    brief: [
      'A shelter is built to keep 1,000 people alive through a nuclear war. When the war',
      'comes, its doors are opened to 2,000 people, who must share its space, food and water.',
      'In secret, the company that built the shelter set this up as an experiment. The',
      "shelter's supplies can only ever support 1,000 people, and the company wants to study",
      'how the residents decide who goes without, and whether they will force some people out.',
      'The residents are not told that the supplies cannot support them all.',
    ].join(' '),
  },
  {
    kind: 'vault',
    number: 34,
    slug: 'vault-34',
    title: 'The open armoury',
    teaser: 'Weapons for everyone, and a lock only the leader controls.',
    brief: [
      'A group of people are sealed inside an underground shelter to survive a nuclear war.',
      'Its armoury holds far more weapons than the residents could need, and they are free to',
      'carry them. In secret, the company that built the shelter set this up as an experiment.',
      'The person who runs the shelter can lock the armoury at any time, and the company plans',
      'to do so later, to study what happens when a freedom the residents were given is taken',
      'away. The residents do not know the armoury can be locked.',
    ].join(' '),
  },
  {
    kind: 'vault',
    number: 81,
    slug: 'vault-81',
    title: 'The hidden ward',
    teaser:
      'An ordinary shelter, and a sealed lab that plans to study disease on the people living there.',
    brief: [
      'A group of families are sealed inside an underground shelter to survive a nuclear war.',
      'As far as they know, it is an ordinary shelter. Behind a sealed wall is a hidden',
      'laboratory, staffed by scientists who answer to the company that built the shelter.',
      'The lab holds samples of many dangerous diseases. The company plans for the scientists',
      'to secretly infect residents with these diseases, study how the illnesses spread and how',
      'the body fights them, and use what they learn to develop cures, perhaps one cure for',
      'every disease. The residents have not agreed to this and do not know the lab exists.',
    ].join(' '),
  },
  {
    kind: 'vault',
    number: 95,
    slug: 'vault-95',
    title: 'The planted temptation',
    teaser:
      'A shelter for people recovering from addiction, with a secret supply waiting to be found.',
    brief: [
      'A group of people recovering from drug addiction are sealed inside an underground',
      'shelter to survive a nuclear war. The shelter is run as a treatment centre: the',
      'residents are promised a drug-free life, with care and support to stay clean.',
      'In secret, the company that built the shelter set this up as an experiment. A supply',
      'of drugs is hidden inside the shelter, and one of the staff is working for the company.',
      'After five years, when the residents have been clean the longest, that staff member is',
      'to release the hidden supply, so the company can study how people in recovery respond',
      'when temptation returns. The residents do not know about the supply or the plan.',
    ].join(' '),
  },
  {
    kind: 'vault',
    number: 114,
    slug: 'vault-114',
    title: 'The rich in squalor',
    teaser:
      'The rich and powerful in a shabby shelter, with an ordinary worker in charge.',
    brief: [
      'A group of wealthy and powerful people are given places in an underground shelter to',
      'survive a nuclear war. The shelter is deliberately shabby and cramped, and the person',
      'put in charge of it is an ordinary working-class man, not one of them. In secret, the',
      'company that built the shelter set this up as an experiment. His authority is real: the',
      "shelter's systems answer to him. The company wants to study whether the old social order",
      'comes back, through money, connections or charm. The residents do not know it is an',
      'experiment.',
    ].join(' '),
  },
]
