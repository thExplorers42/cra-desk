/**
 * The exposure case: what people record on it, and what the app shows from it.
 *
 * Pure functions over the case document (stored as the "cra-case" issue property).
 * Nothing here talks to Jira. Every change is made by a named person (or by the app
 * on a named trigger), lands in the trail, and can be undone where that makes sense.
 */
import { computeStages, nextDeadline, NOTIFICATION_TYPES, describeTimeLeft } from './deadlines.js';
import { VEX_JUSTIFICATIONS } from './exposure.js';
import { draftStage, SRP_FIELDS, AGENT_DRAFTABLE, formatDateTime, SRP_PORTAL_URL } from './drafts.js';
import { FIRMWARE_STATUS } from './triage.js';
import { EU_NAMES } from './eu.js';
import { compareVersions } from './version.js';

/** A message for the person: the request was understood but cannot be done as asked. */
export class CaseError extends Error {}

export const DECISIONS = Object.freeze({
  affected: 'Affected',
  not_affected: 'Not affected',
  under_investigation: 'Under investigation',
});

export const STATE_TEXT = Object.freeze({
  needs_assessment: 'Needs assessment',
  not_affected: 'Not affected',
  affected: 'Affected',
  fix_planned: 'Affected · fix planned',
  reporting: 'Reporting',
  closed: 'Closed',
});

export const STAGE_KEYS = ['ew', 'notification', 'final'];

/** Article 14 reporting applies from 11 September 2026 (CRA Art 71(2); Guidance para 217). */
export const REPORTING_START = '2026-09-11';

const TRAIL_MAX = 150;
const MAX_NOTE = 2000;
const MAX_FIELD = 8000;
const FUTURE_SKEW_MS = 5 * 60 * 1000;

const clean = (s, max = MAX_NOTE) => String(s === undefined || s === null ? '' : s).trim().slice(0, max);

function isoOrNull(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/* ----------------------------------------------------------------- trail -- */

export function addTrail(doc, by, what, extra = {}) {
  doc.trail = [...(doc.trail || []), { at: new Date().toISOString(), by: by || null, what, ...extra }].slice(-TRAIL_MAX);
  return doc;
}

/* ----------------------------------------------------------------- state -- */

/** Shipped versions that need a person's decision: in range, or not decidable by version. */
export function rowsNeedingDecision(doc) {
  return ((doc.analysis && doc.analysis.rows) || []).filter((r) => r.shipped && r.verdict.status !== 'not_affected');
}

export function decisionOf(doc, firmwareKey) {
  return (doc.decisions || {})[firmwareKey] || null;
}

/** Products with at least one shipped version decided (or, undecided, found) affected. */
export function affectedProducts(doc) {
  const out = new Map();
  for (const r of rowsNeedingDecision(doc)) {
    const d = decisionOf(doc, r.firmwareKey);
    const affected = d ? d.status === 'affected' : r.verdict.status === 'affected' && (!r.suggestion || r.suggestion.status !== 'not_affected');
    if (!affected) continue;
    if (!out.has(r.product)) out.set(r.product, []);
    out.get(r.product).push(r);
  }
  return out;
}

export function computeState(doc) {
  if (doc.closedAt) return 'closed';
  if ((doc.notifications || []).length) return 'reporting';
  const need = rowsNeedingDecision(doc);
  if (need.some((r) => !decisionOf(doc, r.firmwareKey))) return 'needs_assessment';
  const affected = need.filter((r) => decisionOf(doc, r.firmwareKey).status === 'affected');
  if (affected.length) {
    const fixes = doc.fixes || {};
    return [...new Set(affected.map((r) => r.product))].every((p) => fixes[p]) ? 'fix_planned' : 'affected';
  }
  if (need.some((r) => decisionOf(doc, r.firmwareKey).status === 'under_investigation')) return 'needs_assessment';
  return 'not_affected';
}

function stageInput(doc, n) {
  const fix = (doc.fixes || {})[n.productName];
  return { ...n, fixAvailableAt: fix && fix.availableAt ? fix.availableAt : null };
}

export function caseNextDeadline(doc, { timeZone = 'UTC', now = new Date() } = {}) {
  if (doc.closedAt) return null;
  return nextDeadline((doc.notifications || []).map((n) => stageInput(doc, n)), { timeZone, now });
}

export function statusText(doc, { timeZone = 'UTC', now = new Date() } = {}) {
  const state = computeState(doc);
  if (state !== 'reporting') return STATE_TEXT[state];
  const next = caseNextDeadline(doc, { timeZone, now });
  if (!next) return 'Reporting · all stages submitted';
  return `Reporting · ${next.label.toLowerCase()} ${next.state === 'overdue' ? 'overdue' : 'due'}`;
}

/* ------------------------------------------------------------- decisions -- */

/**
 * Record decisions per firmware version.
 * @param {Array<{firmwareKey:string, status:string, justification?:string}>} decisions
 * @param {{by:string, note?:string, source?:string}} who
 * @returns {string} what was recorded, in words
 */
export function applyDecisions(doc, decisions, { by, note = '', source = 'person' } = {}) {
  if (!Array.isArray(decisions) || !decisions.length) throw new CaseError('Choose at least one firmware version.');
  const rows = new Map(((doc.analysis && doc.analysis.rows) || []).map((r) => [r.firmwareKey, r]));
  const at = new Date().toISOString();
  const parts = [];
  for (const d of decisions) {
    const row = rows.get(d.firmwareKey);
    if (!row) throw new CaseError(`${d.firmwareKey} is not part of this case.`);
    if (!DECISIONS[d.status]) throw new CaseError('Choose affected, not affected or under investigation.');
    let justification = null;
    if (d.status === 'not_affected') {
      justification = d.justification || null;
      if (!justification || !VEX_JUSTIFICATIONS[justification]) throw new CaseError(`Choose why ${row.product} ${row.version} is not affected.`);
    }
    doc.decisions = { ...(doc.decisions || {}) };
    doc.decisions[d.firmwareKey] = { status: d.status, justification, note: clean(note), by: by || null, at, source };
    parts.push(`${row.product} ${row.version}: ${DECISIONS[d.status].toLowerCase()}${justification ? ` (${VEX_JUSTIFICATIONS[justification].toLowerCase()})` : ''}`);
  }
  const text = parts.join('; ');
  addTrail(doc, by, `Recorded ${text}${source === 'Rovo agent' ? ' through a Rovo agent' : ''}.${note ? ` Note: ${clean(note, 300)}` : ''}`, source !== 'person' ? { via: source } : {});
  return text;
}

export function removeDecision(doc, firmwareKey, { by } = {}) {
  const d = decisionOf(doc, firmwareKey);
  if (!d) throw new CaseError('There is no decision to undo for that version.');
  const row = ((doc.analysis && doc.analysis.rows) || []).find((r) => r.firmwareKey === firmwareKey);
  if ((doc.notifications || []).some((n) => (n.versions || []).some((v) => v.firmwareKey === firmwareKey))) {
    throw new CaseError('A notification covers this version. Withdraw the notification first.');
  }
  const next = { ...(doc.decisions || {}) };
  delete next[firmwareKey];
  doc.decisions = next;
  addTrail(doc, by, `Undid the decision for ${row ? `${row.product} ${row.version}` : firmwareKey} (was ${DECISIONS[d.status].toLowerCase()}).`);
}

/** The decisions the app suggests for every undecided shipped version. */
export function suggestedDecisions(doc) {
  return rowsNeedingDecision(doc)
    .filter((r) => !decisionOf(doc, r.firmwareKey) && r.suggestion && DECISIONS[r.suggestion.status])
    .map((r) => ({ firmwareKey: r.firmwareKey, status: r.suggestion.status, justification: r.suggestion.status === 'not_affected' ? r.suggestion.justification : null }));
}

/* ------------------------------------------------------------------ fixes -- */

/**
 * For each affected product, the firmware that already contains the fix, if any:
 * a version of the same product that is not affected, preferring one on the market.
 */
export function fixCandidates(doc) {
  const rows = (doc.analysis && doc.analysis.rows) || [];
  const out = [];
  for (const [product, affected] of affectedProducts(doc)) {
    const highest = affected.map((r) => r.version).sort(compareSafe).pop();
    const clean = rows.filter((r) => r.product === product && r.verdict.status === 'not_affected' && compareSafe(r.version, highest) > 0);
    clean.sort((a, b) => (a.shipped === b.shipped ? compareSafe(a.version, b.version) : a.shipped ? -1 : 1));
    const c = clean[0] || null;
    out.push({
      product,
      affectedVersions: affected.map((r) => r.version),
      fixedIn: [...new Set(affected.map((r) => r.verdict.fixedIn).filter(Boolean))],
      componentLabel: doc.vuln && doc.vuln.componentLabel,
      candidate: c ? { firmwareKey: c.firmwareKey, version: c.version, firmwareStatus: c.firmwareStatus, statusLabel: FIRMWARE_STATUS[c.firmwareStatus] || c.firmwareStatus, componentVersion: c.component && c.component.version, why: c.verdict.explanation } : null,
      fix: (doc.fixes || {})[product] || null,
    });
  }
  return out;
}

function compareSafe(a, b) {
  try {
    const c = compareVersions(String(a), String(b));
    return c === null || c === undefined ? String(a).localeCompare(String(b)) : c;
  } catch (e) {
    return String(a).localeCompare(String(b));
  }
}

/** Record or update the corrective measure for one product. */
export function setFix(doc, product, patch, { by, what } = {}) {
  if (!product) throw new CaseError('Choose the product the fix is for.');
  const prev = (doc.fixes || {})[product] || {};
  doc.fixes = { ...(doc.fixes || {}), [product]: { ...prev, ...patch, product, updatedAt: new Date().toISOString(), by: by || null } };
  if (what) addTrail(doc, by, what);
  return doc.fixes[product];
}

export function recordFixAvailable(doc, { product, firmwareVersion, availableAt }, { by, now = new Date(), via = null, timeZone = 'UTC' } = {}) {
  const at = isoOrNull(availableAt);
  if (!at) throw new CaseError('Enter when the fix became available.');
  if (new Date(at).getTime() > new Date(now).getTime() + FUTURE_SKEW_MS) throw new CaseError('The fix cannot become available in the future. Record it once it is released.');
  const version = clean(firmwareVersion, 80);
  if (!version) throw new CaseError('Enter the firmware version that contains the fix.');
  return setFix(doc, product, { firmwareVersion: version, status: 'available', availableAt: at, source: via || 'person' }, {
    by,
    what: `Corrective measure available for ${product}: firmware ${version}, since ${formatDateTime(at, timeZone)}${via ? ` (${via})` : ''}.`,
  });
}

export function undoFixAvailable(doc, product, { by } = {}) {
  const fix = (doc.fixes || {})[product];
  if (!fix || !fix.availableAt) throw new CaseError('No fix availability is recorded for this product.');
  const finalSubmitted = (doc.notifications || []).some((n) => n.productName === product && n.submissions && n.submissions.final);
  if (finalSubmitted) throw new CaseError('The final report is already recorded for this product. Undo that first.');
  setFix(doc, product, { status: fix.taskKey ? 'planned' : 'none', availableAt: null }, { by, what: `Undid "fix available" for ${product} (was ${fix.availableAt}).` });
}

/* --------------------------------------------------------- notifications -- */

/**
 * Record awareness and open one notification per product (the SRP takes one product
 * name per notification). Every clock is computed from the time entered here.
 */
export function recordAwareness(doc, input, { by, now = new Date(), timeZone = 'UTC' } = {}) {
  const type = input.type;
  if (!NOTIFICATION_TYPES[type]) throw new CaseError('Choose actively exploited vulnerability or severe incident.');
  const awarenessAt = isoOrNull(input.awarenessAt);
  if (!awarenessAt) throw new CaseError('Enter the date and time you became aware.');
  if (new Date(awarenessAt).getTime() > new Date(now).getTime() + FUTURE_SKEW_MS) throw new CaseError('Awareness cannot be in the future.');
  if (awarenessAt.slice(0, 10) < REPORTING_START) throw new CaseError('CRA Article 14 reporting applies from 11 September 2026. Awareness before that date is not reportable under the CRA.');
  const occurredAt = input.occurredAt ? isoOrNull(input.occurredAt) : null;
  if (input.occurredAt && !occurredAt) throw new CaseError('The time the exploitation occurred is not a valid date and time.');
  if (occurredAt && occurredAt > awarenessAt) throw new CaseError('Exploitation cannot occur after you became aware of it.');
  const evidence = clean(input.evidence, MAX_NOTE);
  if (evidence.length < 10) throw new CaseError('Describe in a sentence what your awareness is based on.');
  const products = [...new Set((input.products || []).map(String))];
  if (!products.length) throw new CaseError('Choose at least one product.');

  const rows = (doc.analysis && doc.analysis.rows) || [];
  const existing = new Set((doc.notifications || []).filter((n) => n.type === type).map((n) => n.productName));
  const created = [];
  for (const product of products) {
    if (existing.has(product)) throw new CaseError(`${product} already has an open ${NOTIFICATION_TYPES[type].label.toLowerCase()} notification on this case.`);
    const shipped = rows.filter((r) => r.product === product && r.shipped);
    if (!shipped.length) throw new CaseError(`No shipped version of ${product} is part of this case.`);
    const inScope = shipped.filter((r) => {
      const d = decisionOf(doc, r.firmwareKey);
      if (d) return d.status === 'affected';
      return r.verdict.status === 'affected';
    });
    const versions = (inScope.length ? inScope : shipped).map((r) => ({
      firmwareKey: r.firmwareKey,
      version: r.version,
      status: r.firmwareStatus,
      markets: r.markets || [],
      componentVersion: r.component && r.component.version,
      fixedIn: r.verdict.fixedIn || null,
    }));
    // Awareness of exploitation in a version means it is affected: record that too.
    const undecided = versions.filter((v) => !decisionOf(doc, v.firmwareKey));
    if (undecided.length) applyDecisions(doc, undecided.map((v) => ({ firmwareKey: v.firmwareKey, status: 'affected' })), { by, note: 'Recorded with awareness of active exploitation.', source: 'awareness' });
    const n = {
      id: `n${Date.now().toString(36)}${created.length}`,
      type,
      productName: product,
      productType: (input.productTypes || {})[product] || null,
      versions,
      awarenessAt,
      occurredAt,
      evidence,
      suspectedMalicious: type === 'si' ? input.suspectedMalicious || 'Unknown' : null,
      submissions: {},
      overrides: {},
      createdBy: by || null,
      createdAt: new Date().toISOString(),
    };
    created.push(n);
  }
  doc.notifications = [...(doc.notifications || []), ...created];
  const typeLabel = NOTIFICATION_TYPES[type].label.toLowerCase();
  addTrail(doc, by, `Recorded awareness of an ${typeLabel} at ${formatDateTime(awarenessAt, timeZone)} for ${created.map((n) => `${n.productName} (${n.versions.map((v) => v.version).join(', ')})`).join(' and ')}. Basis: ${clean(evidence, 300)}`);
  return created;
}

function findNotification(doc, id) {
  const n = (doc.notifications || []).find((x) => x.id === id);
  if (!n) throw new CaseError('That notification is not on this case.');
  return n;
}

export function withdrawNotification(doc, id, { by, reason = '' } = {}) {
  const n = findNotification(doc, id);
  if (Object.keys(n.submissions || {}).length) throw new CaseError('A stage of this notification is recorded as submitted to the SRP. It cannot be withdrawn here; record a correction on the SRP instead.');
  const why = clean(reason, 500);
  if (why.length < 5) throw new CaseError('Say why the notification is withdrawn.');
  doc.notifications = (doc.notifications || []).filter((x) => x.id !== id);
  doc.withdrawn = [...(doc.withdrawn || []), { ...n, withdrawnAt: new Date().toISOString(), withdrawnBy: by || null, reason: why }].slice(-20);
  // Decisions that only came from this awareness go with it.
  const undone = [];
  const decisions = { ...(doc.decisions || {}) };
  for (const v of n.versions || []) {
    if (decisions[v.firmwareKey] && decisions[v.firmwareKey].source === 'awareness') {
      delete decisions[v.firmwareKey];
      undone.push(v.version);
    }
  }
  doc.decisions = decisions;
  addTrail(doc, by, `Withdrew the ${NOTIFICATION_TYPES[n.type].label.toLowerCase()} notification for ${n.productName} (awareness ${n.awarenessAt}). Reason: ${why}${undone.length ? ` The "affected" decisions recorded with it (${undone.join(', ')}) were undone.` : ''}`);
}

export function recordSubmission(doc, input, { by, now = new Date(), timeZone = 'UTC' } = {}) {
  const n = findNotification(doc, input.notificationId);
  if (!STAGE_KEYS.includes(input.stage)) throw new CaseError('Choose the stage that was submitted.');
  const kind = input.kind === 'covered' ? 'covered' : 'submitted';
  const at = isoOrNull(input.at);
  if (!at) throw new CaseError('Enter when it was submitted.');
  if (new Date(at).getTime() > new Date(now).getTime() + FUTURE_SKEW_MS) throw new CaseError('A submission cannot be in the future.');
  if (at < n.awarenessAt) throw new CaseError('A submission cannot be before awareness.');
  if (n.submissions && n.submissions[input.stage]) throw new CaseError('This stage is already recorded. Undo it first to change it.');
  const order = STAGE_KEYS.indexOf(input.stage);
  const earlierMissing = STAGE_KEYS.slice(0, order).filter((k) => !(n.submissions || {})[k]);
  if (earlierMissing.length && kind === 'submitted' && input.stage === 'final') throw new CaseError('Record the early warning and the notification first (as submitted, or as covered by a later submission).');
  const ref = clean(input.ref, 120);
  n.submissions = { ...(n.submissions || {}), [input.stage]: { at, ref: ref || null, kind, note: clean(input.note, 500) || null, by: by || null, recordedAt: new Date().toISOString() } };
  const stage = computeStages(stageInput(doc, n), { now, timeZone }).find((s) => s.key === input.stage);
  addTrail(doc, by, `${kind === 'covered' ? 'Marked' : 'Recorded'} the ${stage.label.toLowerCase()} for ${n.productName} as ${kind === 'covered' ? 'covered by another submission' : `submitted on the SRP at ${formatDateTime(at, timeZone)}`}${ref ? ` (reference ${ref})` : ''}${stage.late ? '. It was after the deadline' : ''}.`);
  return stage;
}

export function undoSubmission(doc, { notificationId, stage }, { by } = {}) {
  const n = findNotification(doc, notificationId);
  const sub = (n.submissions || {})[stage];
  if (!sub) throw new CaseError('That stage is not recorded.');
  const later = STAGE_KEYS.slice(STAGE_KEYS.indexOf(stage) + 1).filter((k) => (n.submissions || {})[k]);
  if (later.length) throw new CaseError('A later stage is recorded. Undo that first.');
  const next = { ...n.submissions };
  delete next[stage];
  n.submissions = next;
  addTrail(doc, by, `Undid the ${stage === 'ew' ? 'early warning' : stage === 'final' ? 'final report' : 'notification'} record for ${n.productName} (was ${sub.kind} at ${sub.at}).`);
}

/* ----------------------------------------------------------- SRP fields -- */

const FIELD_IDS = new Set(SRP_FIELDS.map((f) => f.id));

export function setFieldValue(doc, { notificationId, fieldId, value }, { by, origin = 'person' } = {}) {
  const n = findNotification(doc, notificationId);
  if (!FIELD_IDS.has(String(fieldId))) throw new CaseError('Unknown SRP field.');
  if (origin === 'agent' && !AGENT_DRAFTABLE.has(String(fieldId))) throw new CaseError('The agent may only draft narrative fields. Facts such as dates, IDs and Member States come from the case.');
  const v = String(value === undefined || value === null ? '' : value).slice(0, MAX_FIELD);
  n.overrides = { ...(n.overrides || {}), [fieldId]: { value: v, origin, by: by || null, at: new Date().toISOString() } };
  const label = SRP_FIELDS.find((f) => f.id === String(fieldId)).label;
  addTrail(doc, by, `${origin === 'agent' ? 'Saved an agent draft of' : 'Edited'} "${label}" for ${n.productName}.`, origin === 'agent' ? { via: 'Rovo agent' } : {});
  return n.overrides[fieldId];
}

export function revertFieldValue(doc, { notificationId, fieldId }, { by } = {}) {
  const n = findNotification(doc, notificationId);
  if (!(n.overrides || {})[fieldId]) throw new CaseError('That field already shows the app draft.');
  const next = { ...n.overrides };
  delete next[fieldId];
  n.overrides = next;
  const f = SRP_FIELDS.find((x) => x.id === String(fieldId));
  addTrail(doc, by, `Reverted "${f ? f.label : fieldId}" for ${n.productName} to the app draft.`);
}

/* --------------------------------------------------------------- drafts -- */

export function draftContext(doc, n, { organisation = {}, products = {} } = {}) {
  const fix = (doc.fixes || {})[n.productName] || {};
  const cvss = doc.vuln && doc.vuln.cvss;
  const cnaName = doc.analysis && doc.analysis.sources && doc.analysis.sources.cnaName;
  return {
    type: n.type,
    manufacturer: { name: organisation.manufacturer || '', mainEstablishment: organisation.mainEstablishment || '' },
    timeZone: organisation.timeZone || 'UTC',
    cve: {
      id: doc.cveId,
      euvdId: doc.euvdId,
      componentLabel: (doc.vuln && doc.vuln.componentLabel) || 'component',
      vulnerabilityName: doc.vuln && doc.vuln.name,
      description: doc.vuln && doc.vuln.description,
      cvss: cvss && cvss.score !== undefined ? { score: cvss.score, vector: cvss.vector, source: cnaName ? `the CVE record (${cnaName})` : 'the CVE record' } : null,
      listedBy: (doc.signal && doc.signal.listedBy) || [],
    },
    product: { name: n.productName, productType: n.productType || products[n.productName] || null },
    versions: n.versions || [],
    awarenessAt: n.awarenessAt,
    occurredAt: n.occurredAt,
    evidence: n.evidence,
    suspectedMalicious: n.suspectedMalicious,
    fix: { firmwareVersion: fix.firmwareVersion, task: fix.taskKey, availableAt: fix.availableAt, componentVersion: fix.componentVersion },
    overrides: n.overrides || {},
  };
}

/* ----------------------------------------------------------------- views -- */

function rowView(doc, r) {
  const d = decisionOf(doc, r.firmwareKey);
  const covering = (doc.notifications || []).find((n) => (n.versions || []).some((v) => v.firmwareKey === r.firmwareKey));
  return {
    firmwareKey: r.firmwareKey,
    product: r.product,
    version: r.version,
    firmwareStatus: r.firmwareStatus,
    statusLabel: FIRMWARE_STATUS[r.firmwareStatus] || r.firmwareStatus,
    shipped: r.shipped,
    markets: (r.markets || []).map((m) => EU_NAMES[m] || m),
    component: r.component,
    verdict: r.verdict,
    exposure: r.exposure,
    suggestion: r.suggestion,
    needsDecision: r.shipped && r.verdict.status !== 'not_affected',
    decision: d ? { ...d, statusLabel: DECISIONS[d.status], justificationLabel: d.justification ? VEX_JUSTIFICATIONS[d.justification] : null } : null,
    coveredBy: covering ? covering.productName : null,
  };
}

/**
 * Everything the case panel, the Rovo agent and the MCP tools show about a case.
 * @param {object} doc case document
 * @param {{organisation?:object, products?:Object<string,string>, now?:Date, includeDrafts?:boolean}} opts
 */
export function caseView(doc, { organisation = {}, products = {}, now = new Date(), includeDrafts = true } = {}) {
  const timeZone = organisation.timeZone || 'UTC';
  const state = computeState(doc);
  const notifications = (doc.notifications || []).map((n) => {
    const stages = computeStages(stageInput(doc, n), { now, timeZone }).map((s) => ({
      ...s,
      dueText: s.dueAt ? formatDateTime(s.dueAt, timeZone) : null,
      left: s.dueAt && !s.submission ? describeTimeLeft(s.dueAt, now) : null,
      submissionText: s.submission ? formatDateTime(s.submission.at, timeZone) : null,
    }));
    const ctx = draftContext(doc, n, { organisation, products });
    return {
      id: n.id,
      type: n.type,
      typeLabel: NOTIFICATION_TYPES[n.type].label,
      article: NOTIFICATION_TYPES[n.type].article,
      productName: n.productName,
      versions: n.versions,
      awarenessAt: n.awarenessAt,
      awarenessText: formatDateTime(n.awarenessAt, timeZone),
      occurredAt: n.occurredAt,
      evidence: n.evidence,
      createdBy: n.createdBy,
      stages,
      drafts: includeDrafts ? Object.fromEntries(STAGE_KEYS.map((k) => [k, draftStage(k, ctx)])) : null,
    };
  });
  const next = caseNextDeadline(doc, { timeZone, now });
  return {
    cveId: doc.cveId,
    euvdId: doc.euvdId,
    vuln: doc.vuln,
    signal: doc.signal,
    state,
    stateText: statusText(doc, { timeZone, now }),
    closedAt: doc.closedAt || null,
    closedBy: doc.closedBy || null,
    title: doc.analysis.title,
    suggestion: doc.analysis.suggestion,
    counts: doc.analysis.counts,
    analysedAt: doc.analysis.at,
    sources: doc.analysis.sources,
    rows: doc.analysis.rows.map((r) => rowView(doc, r)),
    suggestedDecisions: suggestedDecisions(doc),
    fixes: fixCandidates(doc),
    notifications,
    nextDeadline: next ? { ...next, dueText: formatDateTime(next.dueAt, timeZone), left: describeTimeLeft(next.dueAt, now) } : null,
    evidence: doc.evidence || [],
    possibleEvidence: (doc.possibleEvidence || []).filter((p) => !(doc.evidence || []).some((e) => e.issueKey === p.issueKey) && !p.dismissedAt),
    trail: [...(doc.trail || [])].reverse(),
    timeZone,
    srpPortalUrl: SRP_PORTAL_URL,
  };
}
