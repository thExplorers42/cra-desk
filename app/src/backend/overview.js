// "CRA overview" queue page and the read-only questions the Rovo agent and MCP tools
// answer: what is due next, which firmware is exposed, and when the last check ran.
import { getConfig, listCaseKeys, getCaseDocs, loadFirmware, getSyncState, indexInfo, getJob } from './store.js';
import { startJob } from './jobs.js';
import { caseView, computeState, decisionOf, STATE_TEXT } from '../engine/casework.js';
import { FIRMWARE_STATUS } from '../engine/triage.js';
import { EU_NAMES } from '../engine/eu.js';
import { lanesOf } from '../engine/progress.js';

const STATE_ORDER = ['reporting', 'needs_assessment', 'affected', 'fix_planned', 'not_affected', 'closed'];

/** Every case with its document: [{key, id, cveId, doc}] */
export async function allCases() {
  const refs = await listCaseKeys();
  const docs = await getCaseDocs(refs.map((r) => String(r.id)));
  return refs.map((r) => ({ ...r, id: String(r.id), doc: docs.get(String(r.id)) })).filter((r) => r.doc);
}

/** Open stages across all cases, earliest first, plus final reports waiting for a fix. */
export function deadlinesOf(cases, { organisation = {}, now = new Date() } = {}) {
  const due = [];
  const waiting = [];
  for (const c of cases) {
    if (c.doc.closedAt) continue;
    const view = caseView(c.doc, { organisation, now, includeDrafts: false });
    for (const n of view.notifications) {
      for (const s of n.stages) {
        if (s.submission) continue;
        const item = { caseKey: c.key, caseId: c.id, cveId: c.cveId, product: n.productName, notificationType: n.typeLabel, stage: s.key, label: s.label, rule: s.rule };
        if (s.dueAt) due.push({ ...item, dueAt: s.dueAt, dueText: s.dueText, left: s.left ? s.left.text : null, overdue: s.state === 'overdue' });
        else waiting.push({ ...item, waitingFor: s.waitingFor });
      }
    }
  }
  due.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return { due, waiting };
}

/** The deadline timeline: one lane per open notification, the most urgent first. */
export function timelineOf(cases, { organisation = {}, now = new Date() } = {}) {
  const next = (l) => l.marks.filter((m) => m.state !== 'done' && m.at).map((m) => m.at).sort()[0] || '9';
  return cases
    .filter((c) => !c.doc.closedAt)
    .flatMap((c) => lanesOf(c.key, caseView(c.doc, { organisation, now, includeDrafts: false }).notifications))
    .filter((l) => l.marks.some((m) => m.state !== 'done'))
    .sort((a, b) => next(a).localeCompare(next(b)));
}

export function caseSummaries(cases, { organisation = {}, now = new Date() } = {}) {
  return cases
    .map((c) => {
      const view = caseView(c.doc, { organisation, now, includeDrafts: false });
      return {
        key: c.key,
        id: c.id,
        cveId: c.cveId,
        title: view.title,
        state: view.state,
        stateText: view.stateText,
        nextDeadline: view.nextDeadline ? { label: view.nextDeadline.label, dueAt: view.nextDeadline.dueAt, dueText: view.nextDeadline.dueText, left: view.nextDeadline.left && view.nextDeadline.left.text, overdue: view.nextDeadline.state === 'overdue' } : null,
        listedBy: (c.doc.signal && c.doc.signal.listedBy) || [],
        dateAdded: c.doc.signal && c.doc.signal.dateAdded,
        component: c.doc.vuln && c.doc.vuln.componentLabel,
        affected: view.rows.filter((r) => r.shipped && (r.decision ? r.decision.status === 'affected' : r.verdict.status === 'affected' && !(r.suggestion && r.suggestion.status === 'not_affected'))).map((r) => `${r.product} ${r.version}`),
        evidence: view.evidence.length,
      };
    })
    .sort((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state) || String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')));
}

/** Firmware versions and the open cases that touch them, with each version's standing on the case. */
export function exposureMatrix(firmware, cases) {
  const open = cases.filter((c) => !c.doc.closedAt);
  return firmware.map((fw) => {
    const hits = [];
    for (const c of open) {
      const row = (c.doc.analysis.rows || []).find((r) => r.firmwareKey === fw.key);
      if (!row || row.verdict.status === 'not_affected') continue;
      const d = decisionOf(c.doc, fw.key);
      let standing;
      if (d) standing = d.status;
      else if (row.verdict.status === 'unknown') standing = 'unknown';
      else standing = row.suggestion && row.suggestion.status === 'not_affected' ? 'suggested_not_affected' : 'in_range';
      hits.push({ caseKey: c.key, cveId: c.cveId, standing, decided: Boolean(d), state: computeState(c.doc) });
    }
    return {
      key: fw.key,
      product: fw.product,
      version: fw.version,
      status: fw.status,
      statusLabel: FIRMWARE_STATUS[fw.status] || fw.status,
      markets: (fw.markets || []).map((m) => EU_NAMES[m] || m),
      kernel: fw.kernel,
      cases: hits,
    };
  });
}

export async function getOverview() {
  const cfg = await getConfig();
  if (!cfg.setupDone) return { setupDone: false };
  const organisation = { timeZone: 'Europe/Berlin', ...(cfg.organisation || {}) };
  const now = new Date();
  const [cases, firmware, sync, index] = await Promise.all([allCases(), loadFirmware({ expand: false }), getSyncState(), indexInfo()]);
  const last = (sync.runs || [])[0] || null;
  const summaries = caseSummaries(cases, { organisation, now });
  const counts = {};
  for (const s of summaries) counts[s.state] = (counts[s.state] || 0) + 1;
  return {
    setupDone: true,
    now: now.toISOString(),
    timeZone: organisation.timeZone,
    projects: { service: cfg.projects.service.key, firmware: cfg.projects.firmware && cfg.projects.firmware.key },
    deadlines: deadlinesOf(cases, { organisation, now }),
    timeline: timelineOf(cases, { organisation, now }),
    cases: summaries,
    counts: Object.entries(counts).map(([state, n]) => ({ state, label: STATE_TEXT[state], n })),
    firmware: exposureMatrix(firmware, cases),
    lastCheck: last ? { at: last.at, trigger: last.trigger, exploited: last.exploited, candidates: last.candidates, since: last.since, created: last.created, updated: last.updated, errors: last.errors, sources: last.sources } : null,
    index,
  };
}

export async function checkNow({ accountId }) {
  const cfg = await getConfig();
  if (!cfg.setupDone) return { error: 'Early Warning is not set up yet.' };
  return { jobId: await startJob('check', { trigger: 'Check now (CRA overview)' }, accountId || null) };
}

export async function jobState({ id }) {
  const job = await getJob(String(id || ''));
  return job && job.type === 'check' ? job : null;
}
