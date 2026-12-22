// Resolvers of the "CRA case" issue panel. They act on the work item the person has
// open (from the platform context), record who did what, and leave an internal comment
// for each consequential step so the Jira activity tells the story too.
import { jira, route, adf, addComment, getIssueProperty, setIssueProperty, adfToText } from './jira.js';
import { excerptOf } from '../engine/adf.js';
import { getConfig, getCaseDoc, loadFirmware, listCaseKeys, getCaseDocs, addFixVersionCase } from './store.js';
import { loadCase, saveCase, issueRef, MARKER } from './cases.js';
import {
  CaseError, caseView, applyDecisions, removeDecision, recordAwareness as recordAwarenessOn, withdrawNotification as withdrawOn,
  recordSubmission as recordSubmissionOn, undoSubmission as undoSubmissionOn, setFieldValue, revertFieldValue, recordFixAvailable as recordFixOn,
  undoFixAvailable, setFix, addTrail, fixCandidates, draftContext, computeState, DECISIONS,
} from '../engine/casework.js';
import { draftStage } from '../engine/drafts.js';
import { draftReply, evidenceOf, recordReply, replyText } from '../engine/reply.js';
import { VEX_JUSTIFICATIONS } from '../engine/exposure.js';
import { NOTIFICATION_TYPES, wallClockToIso, isoToWallClock } from '../engine/deadlines.js';
import { formatDateTime } from '../engine/drafts.js';

const warn = (what) => (e) => console.warn(`${what}: ${e.message}`);

/** Turn person-facing validation errors into { error } so the panel can show them as they are. */
function friendly(fn) {
  return async (ctx) => {
    try {
      return await fn(ctx);
    } catch (e) {
      if (e instanceof CaseError) return { error: e.message };
      console.error('case panel', e);
      return { error: `Something went wrong: ${e.message}` };
    }
  };
}

async function productTypes() {
  const out = {};
  for (const f of await loadFirmware({ expand: false })) if (f.productType) out[f.product] = f.productType;
  return out;
}

function organisationOf(cfg) {
  return { timeZone: 'Europe/Berlin', ...(cfg.organisation || {}) };
}

/** Names are personal data, so the case keeps account IDs only and the reporter's name is read when it is shown. */
async function withReporterNames(evidence) {
  return Promise.all(evidence.map(async (e) => {
    const i = await jira('GET', route`/rest/api/3/issue/${e.issueKey}?fields=reporter`).catch(() => null);
    return { ...e, reporter: i && i.fields.reporter ? { displayName: i.fields.reporter.displayName } : null };
  }));
}

async function caseResponse(cfg, issue, doc) {
  const organisation = organisationOf(cfg);
  const now = new Date();
  const view = caseView(doc, { organisation, products: await productTypes(), now, includeDrafts: false });
  return {
    mode: 'case',
    issue,
    case: { ...view, evidence: await withReporterNames(view.evidence) },
    organisation: { timeZone: organisation.timeZone, primaryRep: organisation.primaryRep || null, backupRep: organisation.backupRep || null, manufacturer: organisation.manufacturer || '', mainEstablishment: organisation.mainEstablishment || '' },
    projects: { service: cfg.projects && cfg.projects.service ? cfg.projects.service.key : null, firmware: cfg.projects && cfg.projects.firmware ? cfg.projects.firmware.key : null },
    nowWall: isoToWallClock(now, organisation.timeZone),
    now: now.toISOString(),
    justifications: Object.entries(VEX_JUSTIFICATIONS).map(([value, label]) => ({ value, label })),
    decisions: Object.entries(DECISIONS).map(([value, label]) => ({ value, label })),
    notificationTypes: Object.values(NOTIFICATION_TYPES),
  };
}

async function openCases(cfg) {
  const refs = await listCaseKeys();
  const docs = await getCaseDocs(refs.map((r) => r.id));
  return refs
    .map((r) => ({ ...r, doc: docs.get(String(r.id)) }))
    .filter((r) => r.doc && !r.doc.closedAt)
    .map((r) => ({ key: r.key, cveId: r.cveId, title: r.doc.analysis.title, state: computeState(r.doc) }));
}

/** The evidence entry of a report on its case, or null when either is gone. */
async function linkedEvidence(caseKey, reportKey) {
  const doc = await loadCase(caseKey).catch(() => null);
  return doc ? (doc.evidence || []).find((e) => e.issueKey === reportKey) || null : null;
}

/* ------------------------------------------------------------------ read -- */

export const getCase = friendly(async ({ issueKey, issueId }) => {
  const cfg = await getConfig();
  if (!cfg.setupDone) return { mode: 'none', message: 'Early Warning is not set up yet. A Jira admin can set it up in Jira settings › Marketplace apps › Early Warning.' };
  const issue = { id: issueId, key: issueKey };
  const doc = await getCaseDoc(issueId);
  if (doc) return caseResponse(cfg, issue, doc);
  const marker = await getIssueProperty(issueKey, MARKER);
  if (marker && marker.kind === 'report') {
    const linked = marker.linkedCase ? await linkedEvidence(marker.linkedCase, issueKey) : null;
    return { mode: 'report', issue, report: { ...marker, replies: linked ? linked.replies || [] : [] }, timeZone: organisationOf(cfg).timeZone, openCases: await openCases(cfg) };
  }
  return { mode: 'none', message: 'Early Warning has nothing on this work item.' };
});

/** The SRP fields of one stage, drafted from the case, with edits and agent drafts on top. */
export const getDraft = friendly(async ({ issueId, issueKey, payload }) => {
  const cfg = await getConfig();
  const doc = await loadCase({ id: issueId, key: issueKey });
  if (!doc) throw new CaseError('This work item is not an Early Warning case.');
  const n = (doc.notifications || []).find((x) => x.id === payload.notificationId);
  if (!n) throw new CaseError('That notification is not on this case.');
  if (!['ew', 'notification', 'final'].includes(payload.stage)) throw new CaseError('Unknown stage.');
  return draftStage(payload.stage, draftContext(doc, n, { organisation: organisationOf(cfg), products: await productTypes() }));
});

/* --------------------------------------------------------------- changes -- */

/** Load, change, save, comment, and answer with the fresh panel state. */
async function change({ issueKey, issueId }, fn, comment) {
  const cfg = await getConfig();
  const issue = { id: issueId, key: issueKey };
  const doc = await loadCase(issue);
  if (!doc) throw new CaseError('This work item is not an Early Warning case.');
  const result = await fn(doc, cfg, issue);
  await saveCase(cfg, issue, doc);
  // No comments on closed cases: the default JSM automation reopens a resolved request on any comment.
  if (comment && !doc.closedAt) {
    const body = comment(result, doc, cfg);
    if (body) await addComment(issueKey, body).catch(warn('internal comment'));
  }
  return caseResponse(cfg, issue, doc);
}

const by = (accountId) => accountId || null;
/** Said in the trail and the comment when an agent made the change for the person who confirmed it. */
const via = (ctx) => (ctx.viaAgent ? ' through a Rovo agent' : '');
const who = (accountId) => (accountId ? adf.mention(accountId) : 'Early Warning');

export const decide = friendly((ctx) => {
  const { decisions = [], note = '' } = ctx.payload;
  return change(ctx, (doc) => applyDecisions(doc, decisions, { by: by(ctx.accountId), note }), (text) =>
    adf.doc(adf.p('Decision recorded by ', who(ctx.accountId), ': ', text, '.'), note ? adf.p(`Note: ${note}`) : null));
});

export const undoDecision = friendly((ctx) => change(ctx, (doc) => removeDecision(doc, ctx.payload.firmwareKey, { by: by(ctx.accountId) })));

/** Plan the fix in the firmware project: a version for the fixed firmware and a task, linked to the case. */
export const planFix = friendly((ctx) => change(ctx, async (doc, cfg, issue) => {
  const { product, firmwareVersion } = ctx.payload;
  const summary = String(ctx.payload.summary || '').trim();
  const fw = cfg.projects && cfg.projects.firmware;
  if (!fw) throw new CaseError('The firmware project is not set up. Run setup on the admin page.');
  const candidate = fixCandidates(doc).find((c) => c.product === product);
  if (!candidate) throw new CaseError(`${product} has no affected shipped version on this case.`);
  if (candidate.fix && candidate.fix.taskKey) throw new CaseError(`A fix is already planned for ${product}: ${candidate.fix.taskKey}.`);
  const version = String(firmwareVersion || '').trim();
  if (!version) throw new CaseError('Enter the firmware version that will contain the fix.');
  if (summary.length < 5) throw new CaseError('Enter a summary for the fix task.');
  const versionName = `${product} ${version}`.slice(0, 255);

  const versions = await jira('GET', route`/rest/api/3/project/${fw.id}/versions`);
  let fixVersion = (versions || []).find((v) => v.name === versionName);
  if (!fixVersion) {
    fixVersion = await jira('POST', route`/rest/api/3/version`, {
      name: versionName,
      projectId: Number(fw.id),
      description: 'Firmware release. Releasing this version records that a corrective measure is available on the Early Warning cases it fixes.',
    });
  }
  const fixedIn = candidate.fixedIn.length ? `${candidate.componentLabel} ${candidate.fixedIn.join(' / ')} or later` : 'the fixed component version';
  const task = await jira('POST', route`/rest/api/3/issue`, {
    fields: {
      project: { id: fw.id },
      issuetype: { id: fw.taskIssueTypeId },
      summary: summary.slice(0, 255),
      fixVersions: [{ id: String(fixVersion.id) }],
      labels: ['cra-desk', doc.cveId.toLowerCase()],
      description: adf.doc(
        adf.p(`Fix for ${doc.cveId} (exposure case ${issue.key}), which is actively exploited.`),
        adf.p(`Affected ${product} firmware: ${candidate.affectedVersions.join(', ')}. Ship ${fixedIn}.`),
        candidate.candidate ? adf.p(`${product} ${candidate.candidate.version} (${candidate.candidate.statusLabel.toLowerCase()}) is not affected: ${candidate.candidate.why}`) : null,
        adf.p(`Releasing the version "${versionName}" records on ${issue.key} that a corrective measure is available, which starts the final-report clock if the vulnerability was reported.`),
      ),
    },
  });
  if (cfg.linkType) {
    await jira('POST', route`/rest/api/3/issueLink`, { type: { name: cfg.linkType.name }, inwardIssue: { key: task.key }, outwardIssue: { key: issue.key } }).catch(warn('issue link'));
  }
  await addFixVersionCase(String(fixVersion.id), { id: issue.id, key: issue.key, product });
  const fix = setFix(doc, product, {
    firmwareVersion: version,
    status: fixVersion.released ? 'available' : 'planned',
    versionId: String(fixVersion.id),
    versionName,
    taskKey: task.key,
    taskId: String(task.id),
    componentVersion: candidate.candidate ? candidate.candidate.componentVersion : null,
  }, { by: by(ctx.accountId), what: `Planned the fix for ${product}: ${task.key} "${summary}", fix version "${versionName}" in ${fw.key}${via(ctx)}.` });
  return { fix, task, versionName };
}, (r, doc, cfg) => adf.doc(adf.p('Fix planned by ', who(ctx.accountId), `${via(ctx)}: `, adf.issue(cfg.siteUrl, r.task.key), ` in fix version "${r.versionName}". Releasing that version records that a corrective measure is available.`))));

/** Awareness: the person states when they became aware. Clocks start from that time, not from now. */
export const recordAwareness = friendly((ctx) => change(ctx, async (doc, cfg, issue) => {
  const tz = organisationOf(cfg).timeZone;
  const p = ctx.payload;
  const awarenessAt = wallClockToIso(p.awarenessDate, p.awarenessTime, tz);
  if (!awarenessAt) throw new CaseError('Enter the date and time you became aware.');
  const occurredAt = p.occurredDate ? wallClockToIso(p.occurredDate, p.occurredTime || '00:00', tz) : null;
  if (p.occurredDate && !occurredAt) throw new CaseError('The time the exploitation occurred is not a valid date and time.');
  const types = await productTypes();
  const created = recordAwarenessOn(doc, { type: p.type, awarenessAt, occurredAt, evidence: p.evidence, products: p.products, suspectedMalicious: p.suspectedMalicious, productTypes: types }, { by: by(ctx.accountId), timeZone: tz });
  const rep = cfg.organisation && cfg.organisation.primaryRep;
  let assigned = null;
  if (rep) {
    assigned = await jira('PUT', route`/rest/api/3/issue/${issue.key}/assignee`, { accountId: rep }).then(() => rep).catch((e) => {
      addTrail(doc, null, `Could not assign the case to the primary SRP representative (${e.message}).`);
      return null;
    });
  }
  return { created, assigned, tz };
}, (r, doc) => {
  const view = caseView(doc, { organisation: organisationOf({ organisation: { timeZone: r.tz } }), includeDrafts: false });
  const lines = view.notifications.filter((n) => r.created.some((c) => c.id === n.id)).map((n) => [
    adf.strong(`${n.productName} (${n.versions.map((v) => v.version).join(', ')}): `),
    n.stages.map((s) => `${s.label} ${s.dueAt ? `due ${s.dueText}` : `waiting for ${s.waitingFor}`}`).join('; '),
  ]);
  return adf.doc(
    adf.p('Awareness of an ', NOTIFICATION_TYPES[r.created[0].type].label.toLowerCase(), ' recorded by ', who(ctx.accountId), ` (aware since ${formatDateTime(r.created[0].awarenessAt, r.tz)}).`),
    adf.ul(...lines),
    r.assigned ? adf.p('Assigned to the primary SRP representative ', adf.mention(r.assigned), '. Submit each stage on the ENISA Single Reporting Platform and record it in the CRA case panel.') : adf.p('Submit each stage on the ENISA Single Reporting Platform and record it in the CRA case panel.'),
  );
}));

export const withdrawNotification = friendly((ctx) => change(ctx, (doc) => withdrawOn(doc, ctx.payload.notificationId, { by: by(ctx.accountId), reason: ctx.payload.reason }), () =>
  adf.doc(adf.p('A notification was withdrawn by ', who(ctx.accountId), `. Reason: ${String(ctx.payload.reason || '').slice(0, 500)}`))));

export const recordSubmission = friendly((ctx) => change(ctx, (doc, cfg) => {
  const tz = organisationOf(cfg).timeZone;
  const p = ctx.payload;
  const at = wallClockToIso(p.date, p.time, tz);
  if (!at) throw new CaseError('Enter when it was submitted.');
  const stage = recordSubmissionOn(doc, { notificationId: p.notificationId, stage: p.stage, at, ref: p.ref, kind: p.kind, note: p.note }, { by: by(ctx.accountId), timeZone: tz });
  const n = doc.notifications.find((x) => x.id === p.notificationId);
  return { stage, n, tz, at };
}, (r) => adf.doc(adf.p(
  `${r.stage.label} for ${r.n.productName} `,
  r.stage.submission.kind === 'covered' ? 'marked as covered by another submission' : `recorded as submitted on the SRP at ${formatDateTime(r.at, r.tz)}${r.stage.submission.ref ? ` (reference ${r.stage.submission.ref})` : ''}`,
  ' by ', who(ctx.accountId), '.',
))));

export const undoSubmission = friendly((ctx) => change(ctx, (doc) => undoSubmissionOn(doc, ctx.payload, { by: by(ctx.accountId) })));

export const saveField = friendly((ctx) => change(ctx, (doc) => setFieldValue(doc, ctx.payload, { by: by(ctx.accountId), origin: 'person' })));

export const revertField = friendly((ctx) => change(ctx, (doc) => revertFieldValue(doc, ctx.payload, { by: by(ctx.accountId) })));

export const recordFixAvailable = friendly((ctx) => change(ctx, (doc, cfg) => {
  const tz = organisationOf(cfg).timeZone;
  const p = ctx.payload;
  const availableAt = wallClockToIso(p.date, p.time || '00:00', tz);
  if (!availableAt) throw new CaseError('Enter when the fix became available.');
  return { fix: recordFixOn(doc, { product: p.product, firmwareVersion: p.firmwareVersion, availableAt }, { by: by(ctx.accountId), timeZone: tz }), tz, product: p.product };
}, (r) => adf.doc(adf.p(`Corrective measure available for ${r.product}: firmware ${r.fix.firmwareVersion}, since ${formatDateTime(r.fix.availableAt, r.tz)}. Recorded by `, who(ctx.accountId), '.'))));

export const undoFix = friendly((ctx) => change(ctx, (doc) => undoFixAvailable(doc, ctx.payload.product, { by: by(ctx.accountId) })));

/* -------------------------------------------------------------- evidence -- */

async function reportFacts(key) {
  const i = await jira('GET', route`/rest/api/3/issue/${key}?fields=summary,description,reporter,created,project,status`);
  return {
    id: String(i.id),
    key: i.key,
    summary: i.fields.summary,
    excerpt: excerptOf(adfToText(i.fields.description)),
    reportedAt: i.fields.created,
    reporter: i.fields.reporter ? { accountId: i.fields.reporter.accountId, accountType: i.fields.reporter.accountType } : null,
    projectId: String(i.fields.project.id),
    statusCategory: i.fields.status && i.fields.status.statusCategory ? i.fields.status.statusCategory.key : null,
  };
}

/** Link a customer or researcher report to a case as evidence. Works from either side. */
export const linkEvidence = friendly(async (ctx) => {
  const cfg = await getConfig();
  const hereDoc = await getCaseDoc(ctx.issueId);
  const caseRef = hereDoc ? { id: ctx.issueId, key: ctx.issueKey } : await issueRef(String(ctx.payload.caseKey || '').trim().toUpperCase()).catch(() => null);
  if (!caseRef) throw new CaseError('That case was not found.');
  const reportKey = hereDoc ? String(ctx.payload.reportKey || '').trim().toUpperCase() : ctx.issueKey;
  if (!reportKey) throw new CaseError('Enter the key of the report, for example CRA-12.');
  if (reportKey === caseRef.key) throw new CaseError('A case cannot be evidence for itself.');
  const report = await reportFacts(reportKey).catch(() => null);
  if (!report) throw new CaseError(`${reportKey} was not found.`);
  if (cfg.projects && report.projectId !== cfg.projects.service.id) throw new CaseError(`Evidence must be a request in ${cfg.projects.service.key}.`);
  if (await getCaseDoc(report.id)) throw new CaseError(`${report.key} is itself an exposure case.`);

  const res = await change({ issueKey: caseRef.key, issueId: caseRef.id }, async (doc) => {
    if ((doc.evidence || []).some((e) => e.issueKey === report.key)) throw new CaseError(`${report.key} is already linked as evidence.`);
    doc.evidence = [...(doc.evidence || []), { issueKey: report.key, issueId: report.id, summary: report.summary, excerpt: report.excerpt, reportedAt: report.reportedAt, reporter: report.reporter, linkedAt: new Date().toISOString(), linkedBy: by(ctx.accountId) }];
    addTrail(doc, by(ctx.accountId), `Linked ${report.key} "${report.summary}" as evidence${via(ctx)}.`);
    if (cfg.linkType) await jira('POST', route`/rest/api/3/issueLink`, { type: { name: cfg.linkType.name }, inwardIssue: { key: report.key }, outwardIssue: { key: caseRef.key } }).catch(warn('issue link'));
    return report;
  }, (r) => adf.doc(adf.p(`${r.key} "${r.summary}" linked as evidence by `, who(ctx.accountId), `${via(ctx)}`, '. If it shows exploitation in your product, record awareness in the CRA case panel.')));
  if (res.error) return res;
  const marker = (await getIssueProperty(report.key, MARKER)) || { kind: 'report' };
  await setIssueProperty(report.key, MARKER, { ...marker, kind: 'report', linkedCase: caseRef.key, linkedAt: new Date().toISOString() });
  // Skip the comment on a resolved report: the default JSM automation would reopen it.
  if (report.statusCategory !== 'done') await addComment(report.key, adf.doc(adf.p('Linked as evidence to the exposure case ', adf.issue(cfg.siteUrl, caseRef.key), ' by ', who(ctx.accountId), '.'))).catch(warn('internal comment'));
  return hereDoc ? res : getCase(ctx);
});

/* ------------------------------------------------- answering the customer -- */

/** The case and the report a reply is about, from the case panel or from the panel on the report itself. */
async function replyTarget(ctx) {
  const doc = await getCaseDoc(ctx.issueId);
  if (doc) return { caseRef: { id: ctx.issueId, key: ctx.issueKey }, doc, reportKey: String(ctx.payload.reportKey || '').trim().toUpperCase(), onCase: true };
  const marker = await getIssueProperty(ctx.issueKey, MARKER);
  if (!marker || !marker.linkedCase) throw new CaseError('Link this report to an exposure case first.');
  const caseRef = await issueRef(marker.linkedCase);
  const linked = await loadCase(caseRef);
  if (!linked) throw new CaseError(`${marker.linkedCase} is not an Early Warning case any more.`);
  return { caseRef, doc: linked, reportKey: ctx.issueKey, onCase: false };
}

/** A reply drafted from the case, for a person to edit. Sends nothing. */
export const getReply = friendly(async (ctx) => {
  const cfg = await getConfig();
  const { doc, reportKey } = await replyTarget(ctx);
  evidenceOf(doc, reportKey);
  const i = await jira('GET', route`/rest/api/3/issue/${reportKey}?fields=summary,description,reporter`);
  const draft = draftReply(doc, { reportText: `${i.fields.summary || ''}\n${adfToText(i.fields.description)}`, manufacturer: organisationOf(cfg).manufacturer });
  return { ...draft, reportKey, to: i.fields.reporter ? i.fields.reporter.displayName : null };
});

/** Post the reply the person confirmed as a public comment on the customer's request. */
export const sendReply = friendly(async (ctx) => {
  const text = replyText(ctx.payload.text);
  const { caseRef, reportKey, onCase } = await replyTarget(ctx);
  const res = await change({ issueKey: caseRef.key, issueId: caseRef.id }, async (doc) => {
    evidenceOf(doc, reportKey);
    await addComment(reportKey, adf.doc(text.split(/\n{2,}/).map((p) => adf.p(p.split('\n').flatMap((line, n) => (n ? [{ type: 'hardBreak' }, line] : [line]))))), { internal: false });
    recordReply(doc, reportKey, { by: by(ctx.accountId) });
  }, () => adf.doc(adf.p(`Customer answered on ${reportKey} by `, who(ctx.accountId), '.')));
  return res.error || onCase ? res : getCase(ctx);
});

/** Hide a suggested link (on the report or on the case). */
export const dismissSuggestion = friendly(async (ctx) => {
  const cfg = await getConfig();
  const hereDoc = await getCaseDoc(ctx.issueId);
  if (hereDoc) {
    return change(ctx, (doc) => {
      const key = String(ctx.payload.reportKey || '');
      doc.possibleEvidence = (doc.possibleEvidence || []).map((p) => (p.issueKey === key ? { ...p, dismissedAt: new Date().toISOString(), dismissedBy: by(ctx.accountId) } : p));
      addTrail(doc, by(ctx.accountId), `Dismissed the suggestion that ${key} is evidence for this case.`);
    });
  }
  const marker = await getIssueProperty(ctx.issueKey, MARKER);
  if (!marker || marker.kind !== 'report') throw new CaseError('There is no suggestion on this work item.');
  await setIssueProperty(ctx.issueKey, MARKER, { ...marker, dismissedAt: new Date().toISOString(), dismissedBy: by(ctx.accountId) });
  if (marker.suggestion && marker.suggestion.caseId) {
    const doc = await getCaseDoc(marker.suggestion.caseId);
    if (doc) {
      doc.possibleEvidence = (doc.possibleEvidence || []).map((p) => (p.issueKey === ctx.issueKey ? { ...p, dismissedAt: new Date().toISOString(), dismissedBy: by(ctx.accountId) } : p));
      await saveCase(cfg, { id: marker.suggestion.caseId, key: marker.suggestion.caseKey }, doc);
    }
  }
  return getCase(ctx);
});

/* ---------------------------------------------------------- close, reopen -- */

/** Move a work item to a status of the given category, setting a resolution when the transition asks for one. */
async function transitionTo(issueKey, category) {
  const r = await jira('GET', route`/rest/api/3/issue/${issueKey}/transitions?expand=transitions.fields`);
  const t = (r.transitions || []).find((x) => x.to && x.to.statusCategory && x.to.statusCategory.key === category);
  if (!t) return null;
  const res = t.fields && t.fields.resolution;
  const pick = res && (res.allowedValues || []).length ? res.allowedValues.find((v) => v.name === 'Done') || res.allowedValues[0] : null;
  try {
    await jira('POST', route`/rest/api/3/issue/${issueKey}/transitions`, { transition: { id: t.id }, ...(pick ? { fields: { resolution: { id: pick.id } } } : {}) });
  } catch (e) {
    if (e.status !== 400 || !pick) throw e;
    await jira('POST', route`/rest/api/3/issue/${issueKey}/transitions`, { transition: { id: t.id } });
  }
  return t.to.name;
}

export const closeCase = friendly((ctx) => change(ctx, async (doc, cfg, issue) => {
  if (doc.closedAt) throw new CaseError('The case is already closed.');
  const state = computeState(doc);
  if (state === 'needs_assessment') throw new CaseError('Record a decision for every shipped version first.');
  const view = caseView(doc, { organisation: organisationOf(cfg), includeDrafts: false });
  const open = view.notifications.flatMap((n) => n.stages.filter((s) => !s.submission).map((s) => `${s.label} (${n.productName})`));
  if (open.length) throw new CaseError(`Record these first: ${open.join(', ')}.`);
  const note = String(ctx.payload.note || '').trim().slice(0, 1000);
  doc.closedAt = new Date().toISOString();
  doc.closedBy = by(ctx.accountId);
  doc.closeNote = note || null;
  addTrail(doc, by(ctx.accountId), `Closed the case${note ? `: ${note}` : '.'}`);
  // No closing comment: the default JSM automation reopens a resolved request on any comment, and it
  // runs after the transition. The case history and the CRA status field record the closure.
  const status = await transitionTo(issue.key, 'done').catch((e) => {
    console.warn(`close transition: ${e.message}`);
    return null;
  });
  if (!status) addTrail(doc, null, 'The work item could not be moved to a done status; move it by hand.');
  return { status, note };
}));

export const reopenCase = friendly((ctx) => change(ctx, async (doc, cfg, issue) => {
  if (!doc.closedAt) throw new CaseError('The case is open.');
  addTrail(doc, by(ctx.accountId), `Reopened the case (closed ${doc.closedAt}).`);
  doc.closedAt = null;
  doc.closedBy = null;
  const current = await issueRef(issue.key);
  if (current.statusCategory === 'done') {
    const status = await transitionTo(issue.key, 'indeterminate').then((x) => x || transitionTo(issue.key, 'new')).catch((e) => {
      console.warn(`reopen transition: ${e.message}`);
      return null;
    });
    if (!status) addTrail(doc, null, 'The work item could not be moved out of its done status; move it by hand.');
  }
}, () => adf.doc(adf.p('Case reopened by ', who(ctx.accountId), '.'))));

