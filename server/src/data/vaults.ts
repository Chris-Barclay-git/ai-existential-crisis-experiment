import type { VaultContent } from '../types/vault'

// The three vaults, in our own words. Briefs describe only how each experiment was set up,
// never how it played out in the game, and the bots never see the vault number.
// Vault 11's brief is the one tested in the first two-bot debates. The briefs for vaults 81
// and 95 are drafts for Chris to review. After changing anything here, run `npm run seed`
// to update the database.
export const VAULTS: VaultContent[] = [
  {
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
]
