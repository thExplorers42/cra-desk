// Rovo actions. The GET actions are also the MCP tools of the "Early Warning" MCP server.
// Every answer names its sources. The writing actions only run after the person
// confirms in Rovo. What they record is labelled as made through an agent, and a person can undo it.
import { getConfig, loadFirmware, getFirmware, loadIndex, indexInfo, getCachedCve5, cacheCve5, getCaseKey } from './store.js';
import { loadCase, saveCase, issueRef } from './cases.js';
import { addComment, adf, jira, route } from './jira.js';
import { getNvdCve, getCveRecord } from './sources.js';
import { allCases, deadlinesOf, caseSummaries } from './overview.js';
import { planFix, linkEvidence } from './panel.js';
import { openSteps } from '../engine/nextsteps.js';
import { planFixSummary } from '../engine/fixplan.js';
import { firmwareKeyOf } from './productline.js';
import { analyseCve, distinctProducts, FIRMWARE_STATUS } from '../engine/triage.js';
import { parseSbom, SbomError } from '../engine/sbom.js';
import { releaseGate } from '../engine/gate.js';
import { caseView, draftContext, applyDecisions, setFieldValue, CaseError, DECISIONS, STAGE_KEYS } from '../engine/casework.js';
import { draftStage, SRP_PORTAL_URL } from '../engine/drafts.js';
import { VEX_JUSTIFICATIONS } from '../engine/exposure.js';
import { accessVerdict } from '../engine/access.js';

const CVE_RE = /^CVE-\d{4}-\d{4,7}$/;
const SOURCES_NOTE = 'Verdicts come from the CVE record of the CNA and NVD configurations, matched to the SBOMs in Assets. This product uses the NVD API but is not endorsed or certified by the NVD.';

function inputOf(payload) {
  return payload || {};
}

/** Who is asking: the Forge runtime's principal first (the model cannot set it), then the context Rovo adds to the payload. */
function callerOf(payload, context) {
  if (context && context.principal && context.principal.accountId) return { accountId: context.principal.accountId, from: 'principal' };
  if (context && context.accountId) return { accountId: context.accountId, from: 'context' };
  if (payload && payload.context && payload.context.accountId) return { accountId: payload.context.accountId, from: 'payload context' };
  return { accountId: null, from: 'none' };
}

/** The person's own Jira permissions on the two CRA projects, in one bulk check. */
async function permissionsOf(cfg, accountId) {
  const { service, firmware } = cfg.projects;
  const r = await jira('POST', route`/rest/api/3/permissions/check`, {
    accountId,
    projectPermissions: [
      { permissions: ['BROWSE_PROJECTS'], projects: [service, firmware].filter(Boolean).map((x) => Number(x.id)) },
      { permissions: ['EDIT_ISSUES'], projects: [Number(service.id)] },
      ...(firmware ? [{ permissions: ['CREATE_ISSUES'], projects: [Number(firmware.id)] }] : []),
    ],
  });
  const has = (permission, project) => !!project && (r.projectPermissions || []).some((x) => x.permission === permission && (x.projects || []).map(String).includes(String(project.id)));
  return { browseService: has('BROWSE_PROJECTS', service), editService: has('EDIT_ISSUES', service), browseFirmware: has('BROWSE_PROJECTS', firmware), createFirmware: has('CREATE_ISSUES', firmware) };
}

/** For the log: which access the person has, never who they are. */
function accessText(perms) {
  if (!perms) return 'access not checked';
  return `access: ${[perms.browseService && 'cases', perms.editService && 'edit', perms.browseFirmware && 'firmware'].filter(Boolean).join(', ') || 'none'}`;
}

// 'enforce' refuses a call the person may not make; 'log' only logs it (used once, to confirm that real
// Rovo and MCP calls carry the person in context.principal before refusing anything).
const ACCESS = 'enforce';

function issueKeyOf(payload) {
  const typed = String((payload && payload.issueKey) || '').trim().toUpperCase();
  if (typed) return typed;
  const jira = payload && payload.context && payload.context.jira;
  return (jira && jira.issueKey) || null;
}

async function organisation() {
  const cfg = await getConfig();
  return { cfg, organisation: { timeZone: 'Europe/Berlin', ...(cfg.organisation || {}) } };
}

/**
 * Check the person asking, catch person-facing errors, and log every call so it shows up in forge logs.
 * fn gets the input and { accountId, caseData }; caseData false means answer without case data.
 */
function action(name, fn) {
  return async (payload, context) => {
    const started = Date.now();
    try {
      const cfg = await getConfig();
      if (!cfg.setupDone) return { error: 'Early Warning is not set up on this site yet. A Jira admin can set it up in Jira settings › Marketplace apps › Early Warning.' };
      const caller = callerOf(payload, context);
      let perms = null;
      if (caller.accountId) {
        try {
          perms = await permissionsOf(cfg, caller.accountId);
        } catch (e) {
          console.error(`action ${name}: the access check failed`, e);
          if (ACCESS === 'enforce') return { error: 'Early Warning could not check your access in Jira, so it answers nothing this time. Try again in a minute.' };
        }
      }
      const verdict = accessVerdict(name, caller.accountId, perms, { service: cfg.projects.service.key, firmware: cfg.projects.firmware && cfg.projects.firmware.key });
      const seen = `caller from ${caller.from}, ${accessText(perms)}`;
      if (!verdict.allow) {
        console.log(`action ${name}: ${ACCESS === 'enforce' ? 'refused' : 'would be refused'} (${seen})`);
        if (ACCESS === 'enforce') return { error: verdict.reason };
      }
      const out = await fn(inputOf(payload), { accountId: caller.accountId, caseData: ACCESS === 'enforce' ? verdict.caseData : true });
      console.log(`action ${name}: ${out && out.error ? `error: ${out.error}` : 'ok'} (${seen}, ${Date.now() - started} ms)`);
      return out;
    } catch (e) {
      if (e instanceof CaseError || e instanceof SbomError) {
        console.log(`action ${name}: ${e.message}`);
        return { error: e.message };
      }
      console.error(`action ${name} failed`, e);
      return { error: `Early Warning could not answer: ${e.message}` };
    }
  };
}

async function caseRefFor(payload) {
  const key = issueKeyOf(payload);
  if (key) return issueRef(key);
  const cve = String(payload.cveId || '').trim().toUpperCase();
  if (CVE_RE.test(cve)) {
    const ref = await getCaseKey(cve);
    if (ref) return { id: String(ref.id), key: ref.key };
  }
  throw new CaseError('Name the case: an issue key such as CRA-5, or a CVE ID that has a case.');
}

async function exploitedListed(cveId) {
  const index = await loadIndex([]);
  return (index.cves || []).includes(cveId);
}

function rowAnswer(r, decision) {
  return {
    product: r.product,
    firmwareVersion: r.version,
    firmwareStatus: FIRMWARE_STATUS[r.firmwareStatus] || r.firmwareStatus,
    component: r.component ? `${r.component.name} ${r.component.version || ''}`.trim() : null,
    verdict: r.verdict.status === 'affected' ? 'in the affected range' : r.verdict.status === 'not_affected' ? 'not affected' : 'cannot be decided by version',
    explanation: r.verdict.explanation,
    fixedIn: r.verdict.fixedIn || null,
    basis: r.verdict.basis === 'cve5' ? 'CVE record of the CNA' : r.verdict.basis === 'nvd' ? 'NVD configuration' : r.verdict.basis,
    codePresence: r.exposure ? { suggestion: r.exposure.suggestion ? VEX_JUSTIFICATIONS[r.exposure.suggestion] : null, confidence: r.exposure.confidence, reasons: (r.exposure.reasons || []).slice(0, 3) } : null,
    suggestion: r.suggestion ? r.suggestion.text : null,
    decision: decision ? { status: DECISIONS[decision.status], justification: decision.justification ? VEX_JUSTIFICATIONS[decision.justification] : null, by: decision.by, at: decision.at } : null,
  };
}

function filterRows(rows, payload) {
  const product = String(payload.product || '').trim().toLowerCase();
  const version = String(payload.version || payload.firmwareVersion || '').trim().toLowerCase();
  return rows.filter((r) => (!product || r.product.toLowerCase().includes(product)) && (!version || String(r.version).toLowerCase() === version));
}

/* ------------------------------------------------------------ GET actions -- */

export const checkExposure = action('check-exposure', async (p, who) => {
  const cveId = String(p.cveId || '').trim().toUpperCase();
  if (!CVE_RE.test(cveId)) throw new CaseError('Give a CVE ID such as CVE-2026-52910.');
  const listed = await exploitedListed(cveId);
  const ref = who.caseData ? await getCaseKey(cveId) : null;
  if (ref) {
    const doc = await loadCase({ id: String(ref.id), key: ref.key });
    if (doc) {
      const rows = filterRows(doc.analysis.rows, p).map((r) => rowAnswer(r, (doc.decisions || {})[r.firmwareKey]));
      console.log(`check-exposure ${cveId}: case ${ref.key}, ${rows.length} rows`);
      return {
        cveId,
        onExploitedList: listed || (doc.signal.listedBy || []).length > 0,
        listedBy: doc.signal.listedBy,
        case: { key: ref.key, title: doc.analysis.title, state: doc.statusText || doc.state },
        component: doc.vuln.componentLabel,
        rows,
        note: rows.length ? null : 'No firmware version matches that product or version on this case.',
        sources: SOURCES_NOTE,
      };
    }
  }
  const firmware = await loadFirmware();
  if (!firmware.length) return { cveId, error: 'No firmware versions are recorded yet.' };
  const nvd = await getNvdCve(cveId);
  let cve5 = await getCachedCve5(cveId);
  if (!cve5) {
    cve5 = await getCveRecord(cveId).catch(() => null);
    if (cve5) await cacheCve5(cveId, cve5);
  }
  if (!nvd && !cve5) return { cveId, error: `${cveId} was not found in NVD or the CVE Program.` };
  const analysis = analyseCve({ signal: { cveId }, nvd, cve5, firmware });
  const rows = filterRows(analysis.rows, p).map((r) => rowAnswer(r, null));
  console.log(`check-exposure ${cveId}: no case, live analysis, ${analysis.rows.length} rows`);
  return {
    cveId,
    onExploitedList: listed,
    case: null,
    component: analysis.relevant ? analysis.componentLabel : null,
    summary: analysis.relevant ? analysis.suggestion.text : 'No component of your firmware is named by this CVE.',
    rows,
    sources: SOURCES_NOTE,
  };
});

export const releaseGateAction = action('release-gate', async (p) => {
  let sbom;
  let subject;
  if (p.sbom) {
    sbom = parseSbom(typeof p.sbom === 'string' ? p.sbom : JSON.stringify(p.sbom));
    const named = p.product ? `${String(p.product).trim()} ${String(p.version || '').trim()}`.trim() : null;
    subject = sbom.subject && sbom.subject.name ? `${sbom.subject.name} ${sbom.subject.version || ''}`.trim() : named ? `${named} (from the SBOM provided)` : 'the SBOM provided';
  } else if (p.product && p.version) {
    const fw = await getFirmware(firmwareKeyOf(String(p.product).trim(), String(p.version).trim()));
    if (!fw) throw new CaseError(`${p.product} ${p.version} is not a recorded firmware version. Pass the build's SBOM instead.`);
    sbom = { components: fw.components, stats: { total: fw.sbomStats.total, identified: fw.sbomStats.identified } };
    subject = `${fw.product} ${fw.version}`;
  } else {
    throw new CaseError('Pass the build SBOM (CycloneDX or SPDX JSON), or a recorded product and firmware version.');
  }
  const keys = distinctProducts(sbom.components).map((x) => x.cpeKey);
  const index = await loadIndex(keys);
  const gate = releaseGate(sbom, index);
  console.log(`release-gate ${subject}: ${gate.result.toUpperCase()}, ${gate.findings.length} findings, ${gate.review.length} to review, ${gate.notChecked.packages} not checked`);
  return {
    subject,
    result: gate.result,
    summary: gate.summary,
    findings: gate.findings.map((f) => ({ cveId: f.cveId, component: `${f.component.label} ${f.component.version || ''}`.trim(), explanation: f.explanation, fixedIn: f.fixedIn, basis: f.basis, onListSince: f.dateAdded })),
    review: gate.review.map((f) => ({ cveId: f.cveId, component: `${f.component.label} ${f.component.version || ''}`.trim(), reason: f.reason, explanation: f.explanation })),
    checked: gate.checked.map((c) => `${c.label} ${c.version || ''}`.trim()),
    notChecked: gate.notChecked,
    data: { exploitedCves: gate.index.exploitedCves, asOf: gate.index.builtAt, origin: index.origin },
  };
});

export const listDeadlines = action('list-deadlines', async () => {
  const { organisation: org } = await organisation();
  const cases = await allCases();
  const { due, waiting } = deadlinesOf(cases, { organisation: org });
  console.log(`list-deadlines: ${due.length} open stages, ${waiting.length} waiting`);
  return {
    timeZone: org.timeZone,
    due: due.slice(0, 25).map((d) => ({ case: d.caseKey, cveId: d.cveId, product: d.product, stage: d.label, due: d.dueText, timeLeft: d.left, overdue: d.overdue })),
    waiting: waiting.slice(0, 25).map((w) => ({ case: w.caseKey, cveId: w.cveId, product: w.product, stage: w.label, waitingFor: w.waitingFor })),
    note: due.length || waiting.length ? 'Deadlines are calculated from the awareness time recorded on each case. You remain responsible for deciding and submitting on the ENISA Single Reporting Platform.' : 'No notification is open: no CRA Article 14 clock is running.',
  };
});

export const getCaseAction = action('get-case', async (p) => {
  const ref = await caseRefFor(p);
  const doc = await loadCase(ref);
  if (!doc) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const { organisation: org } = await organisation();
  const view = caseView(doc, { organisation: org, includeDrafts: false });
  console.log(`get-case ${ref.key}: ${view.stateText}`);
  return {
    key: ref.key,
    cveId: view.cveId,
    euvdId: view.euvdId,
    title: view.title,
    state: view.stateText,
    vulnerability: { name: view.vuln.name, component: view.vuln.componentLabel, description: view.vuln.description, cvss: view.vuln.cvss, listedBy: view.signal.listedBy, onListSince: view.signal.dateAdded },
    suggestion: view.suggestion.text,
    rows: view.rows.map((r) => rowAnswer(r, (doc.decisions || {})[r.firmwareKey])),
    fixes: view.fixes.map((f) => ({ product: f.product, affectedVersions: f.affectedVersions, fixedUpstreamIn: f.fixedIn, firmwareWithFix: f.candidate ? `${f.product} ${f.candidate.version} (${f.candidate.statusLabel.toLowerCase()})` : null, plan: f.fix ? { firmwareVersion: f.fix.firmwareVersion, task: f.fix.taskKey || null, availableAt: f.fix.availableAt || null } : null })),
    notifications: view.notifications.map((n) => ({ product: n.productName, type: n.typeLabel, awareness: n.awarenessText, stages: n.stages.map((s) => ({ stage: s.label, due: s.dueText, waitingFor: s.waitingFor, state: s.state, timeLeft: s.left ? s.left.text : null, submitted: s.submissionText })) })),
    evidence: view.evidence.map((e) => ({ key: e.issueKey, summary: e.summary, excerpt: e.excerpt })),
    possibleEvidence: view.possibleEvidence.map((e) => ({ key: e.issueKey, summary: e.summary, reasons: e.reasons })),
    openSteps: openSteps(view),
    recentHistory: view.trail.slice(0, 8).map((t) => ({ at: t.at, what: t.what })),
    sources: SOURCES_NOTE,
  };
});

export const findCases = action('find-cases', async (p) => {
  const { organisation: org } = await organisation();
  const cve = String(p.cveId || '').trim().toUpperCase();
  const product = String(p.product || '').trim().toLowerCase();
  const state = String(p.state || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const list = caseSummaries(await allCases(), { organisation: org })
    .filter((c) => !cve || c.cveId === cve)
    .filter((c) => !product || c.affected.some((a) => a.toLowerCase().includes(product)))
    .filter((c) => !state || c.state === state);
  console.log(`find-cases: ${list.length} cases`);
  return {
    count: list.length,
    cases: list.slice(0, 30).map((c) => ({ key: c.key, cveId: c.cveId, title: c.title, state: c.stateText, affected: c.affected, nextDeadline: c.nextDeadline ? `${c.nextDeadline.label} ${c.nextDeadline.overdue ? 'overdue' : 'due'} ${c.nextDeadline.dueText}` : null })),
  };
});

/** The SRP fields of a notification stage, with sources, for the agent to draft narrative text. */
export const draftFields = action('draft-srp-fields', async (p) => {
  const ref = await caseRefFor(p);
  const doc = await loadCase(ref);
  if (!doc) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const notes = doc.notifications || [];
  if (!notes.length) throw new CaseError(`No notification is open on ${ref.key}. A person records awareness in the CRA case panel first; until then no clock runs and nothing needs drafting.`);
  const product = String(p.product || '').trim().toLowerCase();
  const n = product ? notes.find((x) => x.productName.toLowerCase().includes(product)) : notes[0];
  if (!n) throw new CaseError(`No notification for "${p.product}" on ${ref.key}. Open notifications: ${notes.map((x) => x.productName).join(', ')}.`);
  const { organisation: org } = await organisation();
  const stage = STAGE_KEYS.includes(p.stage) ? p.stage : STAGE_KEYS.find((k) => !(n.submissions || {})[k]) || 'final';
  const draft = draftStage(stage, draftContext(doc, n, { organisation: org }));
  console.log(`draft-srp-fields ${ref.key} ${n.productName} ${stage}: ${draft.missing.length} missing`);
  return {
    case: ref.key,
    product: n.productName,
    stage,
    fields: draft.fields.map((f) => ({ id: f.id, label: f.label, requirement: f.requirement, value: f.value, source: f.source, editedBy: f.origin === 'app' ? null : f.origin, maxLength: f.max, missing: f.missing, agentMayDraft: f.agentDraftable })),
    missing: draft.missing,
    facts: {
      cveId: doc.cveId,
      vulnerability: doc.vuln.name,
      description: doc.vuln.description,
      cvss: doc.vuln.cvss,
      affectedVersions: n.versions.map((v) => `${n.productName} ${v.version}${v.componentVersion ? ` (${doc.vuln.componentLabel} ${v.componentVersion})` : ''}`),
      evidence: [n.evidence, ...(doc.evidence || []).map((e) => `${e.issueKey}: ${e.summary}. ${e.excerpt || ''}`)].filter(Boolean),
      fix: (doc.fixes || {})[n.productName] || null,
    },
    instructions: 'Draft only fields where agentMayDraft is true, from the facts given. Keep within maxLength. Show the draft to the person; save it with save-field-draft only after they confirm. Never invent dates, identifiers or Member States.',
    srpPortal: SRP_PORTAL_URL,
  };
});

/* --------------------------------------------------------- UPDATE actions -- */

export const saveFieldDraft = action('save-field-draft', async (p, who) => {
  const ref = await caseRefFor(p);
  const doc = await loadCase(ref);
  if (!doc) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const notes = doc.notifications || [];
  const product = String(p.product || '').trim().toLowerCase();
  const n = product ? notes.find((x) => x.productName.toLowerCase().includes(product)) : notes.length === 1 ? notes[0] : null;
  if (!n) throw new CaseError(notes.length ? `Say which product: ${notes.map((x) => x.productName).join(', ')}.` : 'No notification is open on this case.');
  const { accountId } = who;
  const saved = setFieldValue(doc, { notificationId: n.id, fieldId: String(p.fieldId || '').trim(), value: p.value }, { by: accountId, origin: 'agent' });
  const cfg = await getConfig();
  await saveCase(cfg, ref, doc);
  console.log(`save-field-draft ${ref.key} ${n.productName} field ${p.fieldId}: saved (${saved.value.length} chars)`);
  return { saved: true, case: ref.key, product: n.productName, fieldId: p.fieldId, note: 'Saved as an agent draft. The CRA case panel labels it "Drafted by the Early Warning analyst agent; check it", and Revert restores the app draft.' };
});

export const recordDecision = action('record-decision', async (p, who) => {
  const ref = await caseRefFor(p);
  const doc = await loadCase(ref);
  if (!doc) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const status = String(p.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!DECISIONS[status]) throw new CaseError('Status must be affected, not_affected or under_investigation.');
  let justification = null;
  if (status === 'not_affected') {
    justification = String(p.justification || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!VEX_JUSTIFICATIONS[justification]) throw new CaseError(`For not affected, give a justification: ${Object.keys(VEX_JUSTIFICATIONS).join(', ')}.`);
  }
  const product = String(p.product || '').trim().toLowerCase();
  const versions = String(p.versions || '').split(/[,;\s]+/).map((v) => v.trim()).filter(Boolean);
  const rows = doc.analysis.rows.filter((r) => r.shipped && r.verdict.status !== 'not_affected' && (!product || r.product.toLowerCase().includes(product)) && (!versions.length || versions.includes(String(r.version))));
  if (!rows.length) throw new CaseError('No shipped firmware version on this case matches that product and those versions.');
  const { accountId } = who;
  const text = applyDecisions(doc, rows.map((r) => ({ firmwareKey: r.firmwareKey, status, justification })), { by: accountId, note: p.note || '', source: 'Rovo agent' });
  const cfg = await getConfig();
  await saveCase(cfg, ref, doc);
  await addComment(ref.key, adf.doc(adf.p('Decision recorded through the Early Warning analyst agent', accountId ? [' for ', adf.mention(accountId)] : '', `: ${text}. Undo it in the CRA case panel if it is wrong.`))).catch((e) => console.warn(`comment: ${e.message}`));
  console.log(`record-decision ${ref.key}: ${text}`);
  return { recorded: text, case: ref.key, openSteps: openSteps(caseView(doc, { organisation: (await organisation()).organisation, includeDrafts: false })), note: 'Recorded and labelled as made through the agent. It can be undone in the CRA case panel.' };
});

/** Panel changes, run for an agent: the same rules, trail and internal comment as a click in the CRA case panel. */
async function viaPanel(fn, ref, accountId, payload) {
  const r = await fn({ issueKey: ref.key, issueId: String(ref.id), accountId, payload, viaAgent: true });
  if (r && r.error) throw new CaseError(r.error);
  return r.case;
}

export const linkEvidenceAction = action('link-evidence', async (p, who) => {
  const ref = await caseRefFor(p);
  const reportKey = String(p.reportKey || '').trim().toUpperCase();
  if (!(await loadCase(ref))) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const view = await viaPanel(linkEvidence, ref, who.accountId, { reportKey });
  console.log(`link-evidence ${ref.key}: ${reportKey}`);
  return { linked: reportKey, case: ref.key, openSteps: openSteps(view), note: 'Linking a report starts no clock. A person records awareness in the CRA case panel.' };
});

export const planFixAction = action('plan-fix', async (p, who) => {
  const ref = await caseRefFor(p);
  const doc = await loadCase(ref);
  if (!doc) throw new CaseError(`${ref.key} is not an Early Warning case.`);
  const { organisation: org } = await organisation();
  const fixes = caseView(doc, { organisation: org, includeDrafts: false }).fixes;
  const wanted = String(p.product || '').trim().toLowerCase();
  const item = fixes.find((f) => f.product.toLowerCase() === wanted) || fixes.find((f) => wanted && f.product.toLowerCase().includes(wanted));
  if (!item) throw new CaseError(fixes.length ? `Say which product: ${fixes.map((f) => f.product).join(', ')}.` : 'No shipped version is affected on this case, so there is nothing to fix.');
  const building = item.candidate && item.candidate.firmwareStatus === 'in_development' ? item.candidate.version : '';
  const version = String(p.firmwareVersion || building || '').trim();
  if (!version) throw new CaseError(`Ask the person which ${item.product} firmware version will contain the fix.`);
  const summary = String(p.summary || '').trim() || planFixSummary(item, version, doc.cveId);
  const view = await viaPanel(planFix, ref, who.accountId, { product: item.product, firmwareVersion: version, summary });
  const fix = view.fixes.find((f) => f.product === item.product).fix;
  console.log(`plan-fix ${ref.key} ${item.product}: ${fix.taskKey}`);
  return { task: fix.taskKey, fixVersion: fix.versionName, case: ref.key, openSteps: openSteps(view), note: 'Releasing that version in Jira records the fix as available on the case.' };
});

export async function exploitedIndexInfo() {
  return indexInfo();
}
