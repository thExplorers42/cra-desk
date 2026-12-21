// An exposure case is a JSM request (internal request type "Exposure case"). The case
// document (verdicts, decisions, notifications, trail) is kept in app storage under the
// issue id; a small summary rides on the work item as the "cra-desk" issue property
// (the case panel's display condition), and the app fields "CRA status" and
// "CRA next deadline" mirror it for queues and JQL. Key steps are also internal comments.
import { jira, route, adf, setIssueProperty, setAppFieldValue } from './jira.js';
import { getCaseKey, setCaseKey, getReporting, setReporting, getCaseDoc, setCaseDoc } from './store.js';
import { VEX_JUSTIFICATIONS } from '../engine/exposure.js';
import { addTrail, computeState, statusText, caseNextDeadline, STATE_TEXT } from '../engine/casework.js';

/** Small marker property: the CRA case panel shows on work items that carry it. */
export const MARKER = 'cra-desk';
export const LABEL = 'cra-desk';

export { STATE_TEXT };

export const LISTED_BY = { cisa_kev: 'CISA KEV', eukev_kev: 'EU KEV' };

/** Keep the case document well under the 32 KB issue-property limit. */
function trimRow(r) {
  return {
    firmwareKey: r.firmwareKey,
    product: r.product,
    version: r.version,
    firmwareStatus: r.firmwareStatus,
    shipped: r.shipped,
    markets: r.markets,
    component: r.component,
    verdict: {
      status: r.verdict.status,
      basis: r.verdict.basis,
      explanation: String(r.verdict.explanation || '').slice(0, 400),
      fixedIn: r.verdict.fixedIn,
      conflict: r.verdict.conflict,
      corroboration: r.verdict.corroboration ? { basis: r.verdict.corroboration.basis, status: r.verdict.corroboration.status } : null,
    },
    exposure: r.exposure ? { presence: r.exposure.presence, suggestion: r.exposure.suggestion, confidence: r.exposure.confidence, reasons: (r.exposure.reasons || []).slice(0, 4).map((x) => String(x).slice(0, 300)) } : null,
    suggestion: r.suggestion,
  };
}

export function analysisForDoc(analysis, sources) {
  return {
    at: new Date().toISOString(),
    rows: analysis.rows.map(trimRow),
    counts: analysis.counts,
    suggestion: analysis.suggestion,
    title: analysis.title,
    sources,
  };
}

export function newCaseDoc({ analysis, signal, vuln, sources }) {
  const doc = {
    v: 1,
    cveId: analysis.cveId,
    euvdId: analysis.euvdId || signal.euvdId || null,
    signal: { listedBy: signal.listedBy || [], dateAdded: signal.dateAdded || null, firstSeenAt: new Date().toISOString() },
    vuln: {
      name: analysis.vulnerabilityName || null,
      description: String(analysis.description || '').slice(0, 1200),
      componentLabel: analysis.componentLabel,
      cvss: vuln.cvss || null,
    },
    analysis: analysisForDoc(analysis, sources),
    decisions: {},
    fixes: {},
    notifications: [],
    evidence: [],
    possibleEvidence: [],
    reminders: [],
    trail: [],
  };
  addTrail(doc, null, `Opened by the CRA Desk check: ${analysis.cveId} is on the exploited list (${(signal.listedBy || []).join(', ') || 'exploited list'}${signal.dateAdded ? `, added ${signal.dateAdded}` : ''}) and touches firmware you ship. No legal clock has started.`);
  return doc;
}

/* ------------------------------------------------------------- the issue -- */

function rowLine(r, label) {
  const fw = `${r.product} ${r.version}${r.component && r.component.version ? ` (${label || r.component.name} ${r.component.version})` : ''}`;
  if (r.verdict.status === 'not_affected') return [adf.strong(`${fw}: not affected. `), r.verdict.explanation];
  if (r.verdict.status === 'unknown') return [adf.strong(`${fw}: needs a manual check. `), r.verdict.explanation];
  const s = r.suggestion && r.suggestion.status === 'not_affected' ? ` Suggested: not affected (${VEX_JUSTIFICATIONS[r.suggestion.justification].toLowerCase()}).` : '';
  return [adf.strong(`${fw}: in the affected range. `), r.verdict.explanation, s];
}

export function caseDescription(doc) {
  const rows = doc.analysis.rows;
  const shipped = rows.filter((r) => r.shipped);
  const dev = rows.filter((r) => !r.shipped);
  const listed = doc.signal.listedBy.length ? doc.signal.listedBy.join(' and ') : 'the exploited list';
  const sourcesLinks = [
    adf.link('CVE record', `https://www.cve.org/CVERecord?id=${doc.cveId}`),
    ' · ',
    adf.link('NVD', `https://nvd.nist.gov/vuln/detail/${doc.cveId}`),
  ];
  if (doc.euvdId) sourcesLinks.push(' · ', adf.link('EUVD', `https://euvd.enisa.europa.eu/vulnerability/${doc.euvdId}`));
  if (doc.signal.listedBy.includes('CISA KEV')) sourcesLinks.push(' · ', adf.link('CISA KEV', 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'));
  return adf.doc(
    adf.panel('info', adf.p(
      `CRA Desk opened this case because ${doc.cveId} is listed by ${listed}${doc.signal.dateAdded ? ` (added ${doc.signal.dateAdded})` : ''} and touches firmware you ship. `,
      adf.strong('No legal clock has started.'),
      ' Being on an exploited list is a signal to assess, not a reporting obligation. If you find it is exploited in your product, record when you became aware in the CRA case panel.',
    )),
    doc.vuln.name ? adf.p(adf.strong(doc.vuln.name)) : null,
    doc.vuln.description ? adf.p(doc.vuln.description.slice(0, 600)) : null,
    adf.heading(3, 'Firmware you ship'),
    adf.ul(...shipped.map((r) => rowLine(r, doc.vuln.componentLabel))),
    dev.length ? adf.heading(3, 'Firmware in development') : null,
    dev.length ? adf.ul(...dev.map((r) => rowLine(r, doc.vuln.componentLabel))) : null,
    adf.heading(3, 'Suggestion'),
    adf.p(doc.analysis.suggestion.text, ' A person confirms every decision in the CRA case panel.'),
    adf.p('Sources: ', ...sourcesLinks, '. This product uses the NVD API but is not endorsed or certified by the NVD.'),
  );
}

/** Create the JSM request for a case. */
export async function createCaseIssue(cfg, doc) {
  const s = cfg.projects.service;
  const fields = {
    project: { id: s.id },
    issuetype: { id: s.caseIssueTypeId },
    summary: doc.analysis.title.slice(0, 255),
    description: caseDescription(doc),
    labels: [LABEL, doc.cveId.toLowerCase()],
    [cfg.fields.requestType]: String(cfg.requestTypeId),
  };
  const properties = [{ key: MARKER, value: { kind: 'case', cveId: doc.cveId } }];
  const created = await jira('POST', route`/rest/api/3/issue`, { fields, properties });
  return { id: String(created.id), key: created.key };
}

/** The case document of a work item ({id, key} or a key), or null. */
export async function loadCase(issue) {
  const id = issue && typeof issue === 'object' && issue.id ? String(issue.id) : (await issueRef(issue)).id;
  const doc = await getCaseDoc(id);
  return doc && doc.v ? doc : null;
}

/**
 * Save the case document and mirror it onto the work item: the marker property, the two
 * app fields, and the list of cases with running clocks for the hourly reminders.
 */
export async function saveCase(cfg, issue, doc) {
  const tz = (cfg.organisation && cfg.organisation.timeZone) || 'UTC';
  doc.state = computeState(doc);
  doc.statusText = statusText(doc, { timeZone: tz });
  const next = caseNextDeadline(doc, { timeZone: tz });
  doc.nextDeadline = next;
  doc.updatedAt = new Date().toISOString();
  await setCaseDoc(issue.id, doc);
  await setIssueProperty(issue.key, MARKER, {
    kind: 'case',
    cveId: doc.cveId,
    state: doc.state,
    statusText: doc.statusText,
    nextDeadline: next ? next.dueAt : null,
    products: [...new Set((doc.notifications || []).map((n) => n.productName))],
    updatedAt: doc.updatedAt,
  });
  const ops = [];
  if (cfg.fields && cfg.fields.status) ops.push(setAppFieldValue(cfg.fields.status, [issue.id], doc.statusText).catch((e) => console.warn(`CRA status field: ${e.message}`)));
  if (cfg.fields && cfg.fields.deadline) ops.push(setAppFieldValue(cfg.fields.deadline, [issue.id], next ? next.dueAt : null).catch((e) => console.warn(`CRA next deadline field: ${e.message}`)));
  await Promise.all(ops);
  const reporting = await getReporting();
  const has = reporting.some((r) => r.id === issue.id);
  const clocks = doc.state === 'reporting' && next;
  if (clocks && !has) await setReporting([...reporting, { id: issue.id, key: issue.key }]);
  if (!clocks && has) await setReporting(reporting.filter((r) => r.id !== issue.id));
  return doc;
}

export async function issueRef(issueIdOrKey) {
  const i = await jira('GET', route`/rest/api/3/issue/${issueIdOrKey}?fields=summary,status,assignee,project,issuetype`);
  return { id: String(i.id), key: i.key, summary: i.fields.summary, status: i.fields.status && i.fields.status.name, statusCategory: i.fields.status && i.fields.status.statusCategory && i.fields.status.statusCategory.key, assignee: i.fields.assignee ? { accountId: i.fields.assignee.accountId, displayName: i.fields.assignee.displayName } : null, projectKey: i.fields.project && i.fields.project.key };
}

export async function caseForCve(cveId) {
  return getCaseKey(cveId);
}

export async function rememberCase(cveId, issue) {
  await setCaseKey(cveId, { key: issue.key, id: issue.id });
}
