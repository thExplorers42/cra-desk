// The first-run tour: which screens each person has already seen it on.
import { getSeenTours, saveSeenTours } from './store.js';

const SCREENS = new Set(['panel', 'overview', 'admin']);

export async function tourState({ accountId }) {
  return { seen: accountId ? await getSeenTours(accountId) : [...SCREENS] };
}

export async function markTourSeen({ accountId, screen }) {
  if (!accountId || !SCREENS.has(screen)) return { seen: [] };
  const seen = await getSeenTours(accountId);
  if (!seen.includes(screen)) await saveSeenTours(accountId, [...seen, screen]);
  return { seen: [...new Set([...seen, screen])] };
}
