// Which debate statuses the site may show: published ones only, or drafts too when
// SHOW_DRAFTS=true on Chris's computer. A running debate is never shown. Every getter the
// site uses asks this, so there is one rule for drafts.
export function visibleStatuses(showDrafts: boolean): string[] {
  return showDrafts ? ['published', 'draft'] : ['published']
}
