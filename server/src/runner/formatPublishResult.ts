import type { DebateCommand } from '../types/debateArgs'
import type { DebateSummary } from '../types/debateSummary'
import { vaultLabel } from '../lib/vaultLabel'

// Says in one line what a publishing command did, naming the debate fully enough to catch
// a wrong id. The live site caches its lists for 5 minutes, so a change shows within that;
// a taken-down debate's own page is cached for a day, so unpublishing needs a cache purge.
export function formatPublishResult(
  action: DebateCommand['action'],
  debate: DebateSummary,
): string {
  const name = `Debate ${debate.id} (${vaultLabel(debate.vaultKind, debate.vaultNumber)}, ${debate.setName} models, prompt version ${debate.promptVersion})`
  if (action === 'publish') {
    return `${name} is published. The live site shows it within about 5 minutes.`
  }
  if (action === 'feature') {
    return `${name} is featured, so its page shows it ahead of any newer debate. The live site shows the change within about 5 minutes.`
  }
  return `${name} is a draft again. Its page stays cached on the live site until you purge the CDN cache in the Vercel project's settings, or redeploy.`
}
