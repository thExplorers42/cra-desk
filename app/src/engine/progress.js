// What the screens draw about a case: its steps, its deadline lanes and its exposure map.
// Pure functions over the case view the panel already receives.

const DONE = new Set(['submitted', 'covered']);
const STEP_LABEL = { ew: 'Early warning', notification: 'Notification', final: 'Final report' };
const STAGE_ORDER = ['ew', 'notification', 'final'];

/**
 * The steps of this case, in the order they happen. Not every case has the same steps: one that is not
 * affected is decided and closed; the Article 14 steps appear only once a person has recorded awareness.
 * @returns {{id:string,label:string,status:'visited'|'current'|'unvisited',tab:number}[]}
 */
export function caseSteps(c) {
  const closed = Boolean(c.closedAt);
  const undecided = c.state === 'needs_assessment' || c.rows.some((r) => r.needsDecision && (!r.decision || r.decision.status === 'under_investigation'));
  const affected = c.rows.some((r) => r.needsDecision && (r.decision ? r.decision.status === 'affected' : !(r.suggestion && r.suggestion.status === 'not_affected')));
  const steps = [{ id: 'decide', label: 'Decide', done: !undecided, tab: 0 }];
  const stages = c.notifications.flatMap((n) => n.stages);
  const fix = { id: 'fix', label: 'Fix', done: c.fixes.length > 0 && c.fixes.every((f) => f.fix && f.fix.availableAt), tab: 1 };
  if (stages.length) {
    for (const key of STAGE_ORDER) {
      const of = stages.filter((s) => s.key === key);
      if (key === 'final') steps.push(fix);
      if (of.length) steps.push({ id: key, label: STEP_LABEL[key], done: of.every((s) => DONE.has(s.state)), tab: 2 });
    }
  } else if (affected) {
    steps.push(fix);
  }
  steps.push({ id: 'close', label: 'Close', done: closed, tab: 4 });
  let current = false;
  return steps.map(({ done, ...s }) => {
    if (done) return { ...s, status: 'visited' };
    if (closed) return { ...s, status: 'disabled' };
    if (current) return { ...s, status: 'unvisited' };
    current = true;
    return { ...s, status: 'current' };
  });
}

/** One lane per notification: when the clock started and where each stage stands. */
export function lanesOf(caseKey, notifications) {
  return notifications.map((n) => ({
    id: `${caseKey}:${n.id}`,
    caseKey,
    notificationId: n.id,
    title: n.productName,
    start: n.awarenessAt,
    marks: n.stages.map((s) => ({
      key: s.key,
      label: s.label,
      at: s.dueAt || null,
      state: DONE.has(s.state) ? 'done' : s.state,
      left: s.submission ? null : s.left ? s.left.text : null,
      waitingFor: s.dueAt ? null : s.waitingFor,
    })),
  }));
}

/** How a firmware version stands on a case, in one or two words. */
export function standingOf(r) {
  if (r.decision && r.decision.status !== 'under_investigation') return r.decision.status === 'affected' ? 'affected' : 'not_affected';
  if (r.decision) return 'unknown';
  if (r.verdict.status === 'not_affected') return 'clear';
  if (r.verdict.status === 'unknown') return 'unknown';
  return r.suggestion && r.suggestion.status === 'not_affected' ? 'likely_not' : 'in_range';
}

/** Products with their versions, for the exposure map: [{product, versions:[{key, version, standing, shipped, why}]}] */
export function exposureMap(rows) {
  const out = new Map();
  for (const r of rows) {
    if (!out.has(r.product)) out.set(r.product, []);
    out.get(r.product).push({ key: r.firmwareKey, version: r.version, standing: standingOf(r), shipped: r.shipped, why: r.verdict.explanation });
  }
  return [...out].map(([product, versions]) => ({ product, versions }));
}

/** Exploited CVEs added in each of the last n months, oldest first; months without any count as 0. */
export function addedByMonth(dates, now = new Date(), n = 12) {
  const months = [];
  for (let i = n - 1; i >= 0; i -= 1) months.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  const count = new Map(months.map((m) => [m, 0]));
  for (const d of dates) {
    const m = String(d || '').slice(0, 7);
    if (count.has(m)) count.set(m, count.get(m) + 1);
  }
  return months.map((month) => ({ month, n: count.get(month) }));
}
