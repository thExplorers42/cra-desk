// Product events: a new report on the portal, and a firmware version being released.
import { jira, route, adf, addComment, setIssueProperty, adfToText } from './jira.js';
import { getConfig, getCaseDoc, listCaseKeys, getCaseDocs, getFixVersionCases, loadFirmware, saveFirmware } from './store.js';
import { saveCase, MARKER } from './cases.js';
import { scanReport } from '../engine/evidence.js';
import { addTrail, decisionOf, recordFixAvailable, CaseError } from '../engine/casework.js';
import { formatDateTime } from '../engine/drafts.js';
import { updateObject, STATUS_LABELS } from './assets.js';

/** Open cases with, per firmware row, whether it counts as affected right now. */
async function casesForScan() {
  const refs = await listCaseKeys();
  const docs = await getCaseDocs(refs.map((r) => r.id));
  return refs
    .map((r) => ({ ref: r, doc: docs.get(String(r.id)) }))
    .filter((x) => x.doc)
    .map(({ ref, doc }) => ({
      id: String(ref.id),
      key: ref.key,
      cveId: doc.cveId,
      closed: Boolean(doc.closedAt),
      rows: (doc.analysis.rows || []).filter((r) => r.shipped).map((r) => {
        const d = decisionOf(doc, r.firmwareKey);
        const affected = d ? d.status === 'affected' : r.verdict.status === 'affected' && !(r.suggestion && r.suggestion.status === 'not_affected');
        return { product: r.product, version: r.version, affected };
      }),
    }));
}

/** avi:jira:created:issue (self-generated events are filtered out in the manifest). */
export async function onIssueCreated(event) {
  const cfg = await getConfig();
  const service = cfg.projects && cfg.projects.service;
  const issue = event && event.issue;
  if (!cfg.setupDone || !service || !issue) return;
  const projectId = issue.fields && issue.fields.project ? String(issue.fields.project.id) : null;
  if (projectId !== service.id) return;
  if (await getCaseDoc(String(issue.id))) return;

  const i = await jira('GET', route`/rest/api/3/issue/${issue.id}?fields=summary,description`);
  const text = `${i.fields.summary || ''}\n${adfToText(i.fields.description)}`;
  const match = scanReport(text, await casesForScan());
  if (!match) {
    console.log(`report ${i.key}: no matching exposure case`);
    return;
  }
  const suggestion = { caseId: match.caseId, caseKey: match.caseKey, cveId: match.cveId, strength: match.strength, reasons: match.reasons, words: match.words, at: new Date().toISOString() };
  await setIssueProperty(i.key, MARKER, { kind: 'report', suggestion });
  await addComment(i.key, adf.doc(
    adf.p(adf.strong('Early Warning: '), 'this report may be evidence for the exposure case ', adf.issue(cfg.siteUrl, match.caseKey), ` (${match.cveId}). It ${match.reasons.join('; ')}.`),
    adf.p('Open the CRA case panel to link it as evidence or dismiss the suggestion. Nothing has been recorded on the case yet.'),
  )).catch((e) => console.warn(`report comment: ${e.message}`));

  const doc = await getCaseDoc(match.caseId);
  if (doc) {
    doc.possibleEvidence = [...(doc.possibleEvidence || []).filter((p) => p.issueKey !== i.key), { issueKey: i.key, issueId: String(i.id), summary: i.fields.summary, reasons: match.reasons, strength: match.strength, at: suggestion.at }].slice(-20);
    addTrail(doc, null, `New report ${i.key} "${i.fields.summary}" may be evidence: it ${match.reasons.join('; ')}.`);
    await saveCase(cfg, { id: match.caseId, key: match.caseKey }, doc);
  }
  console.log(`report ${i.key}: suggested as evidence for ${match.caseKey} (${match.strength}: ${match.reasons.join('; ')})`);
}

/** avi:jira:released:version: the fix firmware is out, so a corrective measure is available. */
export async function onVersionReleased(event) {
  const cfg = await getConfig();
  const v = event && event.version;
  if (!cfg.setupDone || !v || !cfg.projects || !cfg.projects.firmware) return;
  if (String(v.projectId) !== cfg.projects.firmware.id) return;
  const tz = (cfg.organisation && cfg.organisation.timeZone) || 'UTC';
  const entries = await getFixVersionCases(String(v.id));
  const at = new Date().toISOString();
  const by = event.atlassianId || null;
  const done = [];
  for (const entry of entries) {
    const doc = await getCaseDoc(entry.id);
    if (!doc) continue;
    const fix = (doc.fixes || {})[entry.product];
    if (fix && fix.availableAt) continue;
    try {
      recordFixAvailable(doc, { product: entry.product, firmwareVersion: (fix && fix.firmwareVersion) || v.name, availableAt: at }, { by, via: `version "${v.name}" released in ${cfg.projects.firmware.key}`, timeZone: tz });
    } catch (e) {
      if (e instanceof CaseError) {
        console.warn(`fix available on ${entry.key}: ${e.message}`);
        continue;
      }
      throw e;
    }
    await saveCase(cfg, entry, doc);
    const reporting = (doc.notifications || []).filter((n) => n.productName === entry.product && n.type === 'aev');
    // A comment would reopen a closed case (default JSM automation), so closed cases only get the history entry.
    if (!doc.closedAt) await addComment(entry.key, adf.doc(
      adf.p(adf.strong('Corrective measure available: '), `version "${v.name}" was released in ${cfg.projects.firmware.key} at ${formatDateTime(at, tz)}.`),
      reporting.length
        ? adf.p(`The final report for ${entry.product} is now due 14 days after this time. Its due date is shown in the CRA case panel and the CRA next deadline field.`)
        : adf.p('No notification is open for this product, so no final-report clock starts. Consider telling users about the update (Art 14(8)).'),
    )).catch((e) => console.warn(`release comment: ${e.message}`));
    done.push(`${entry.key} (${entry.product})${reporting.length ? ', final report clock started' : ''}`);
  }

  // The released firmware is now on the market: update Assets and the matching index.
  const firmware = await loadFirmware();
  for (const fw of firmware) {
    if (`${fw.product} ${fw.version}` !== v.name || fw.status !== 'in_development') continue;
    await saveFirmware({ ...fw, status: 'on_market' });
    if (cfg.assets && fw.objectId) await updateObject(cfg.assets, 'firmware', fw.objectId, { status: STATUS_LABELS.on_market }).catch((e) => console.warn(`Assets status: ${e.message}`));
    done.push(`${fw.product} ${fw.version} is now on the market`);
  }
  console.log(`version released ${v.name}: ${done.length ? done.join('; ') : 'no Early Warning case waits for it'}`);
}
