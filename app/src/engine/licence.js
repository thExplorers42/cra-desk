// The Marketplace copy of Early Warning is a paid app. Forge adds `license` to the context only there, so this
// is a no-op for the copy shared by install link. Without an active licence the app is read-only: a team can
// still read its cases, deadlines and drafts, and reminders for clocks that already run keep coming.
export const UNLICENSED = 'Early Warning has no active licence on this site, so nothing new can be recorded. Your cases, deadlines and drafts stay readable. A site admin can subscribe under Apps in Atlassian Administration.';

/** True only when Forge says the licence is not active. No licence object means the copy is not a paid one. */
export function unlicensed(context) {
  return !!(context && context.license && context.license.active === false);
}

/** Wrap a resolver that changes something. */
export const licensed = (fn) => async (req) => (unlicensed(req && req.context) ? { error: UNLICENSED } : fn(req));

/** Rovo actions that change something. */
export const WRITING_ACTIONS = new Set(['save-field-draft', 'record-decision', 'link-evidence', 'plan-fix']);
