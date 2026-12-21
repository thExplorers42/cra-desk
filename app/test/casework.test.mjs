import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSbom } from '../src/engine/sbom.js';
import { analyseCve } from '../src/engine/triage.js';
import { DEMO_FIRMWARE, DEMO_PRODUCTS } from '../src/data/demo-product-line.js';
import {
  CaseError, computeState, statusText, applyDecisions, removeDecision, suggestedDecisions, fixCandidates, setFix, recordAwareness,
  recordSubmission, undoSubmission, withdrawNotification, recordFixAvailable, setFieldValue, revertFieldValue, caseView, caseNextDeadline,
} from '../src/engine/casework.js';
import { scanReport } from '../src/engine/evidence.js';

const here = new URL('.', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, here), 'utf8'));
const firmware = DEMO_FIRMWARE.map((f) => ({
  key: `${f.product}@${f.version}`,
  product: DEMO_PRODUCTS.find((p) => p.key === f.product).name,
  version: f.version,
  status: f.status,
  markets: f.markets,
  components: parseSbom(readFileSync(new URL(`../src/data/sboms/${f.sbom}.bom.cdx.json`, here), 'utf8')).components,
}));

function caseDoc(id, withNvd = true) {
  const cve5 = read(`fixtures/cve/${id}.json`);
  const nvd = withNvd ? read(`fixtures/nvd/${id}.json`).vulnerabilities[0].cve : null;
  const a = analyseCve({ signal: { cveId: id, vendorProject: 'Linux', product: 'Kernel', dateAdded: '2026-12-09', description: 'Linux Kernel contains a race condition in the BPF reuseport mechanism.' }, nvd, cve5, firmware });
  return {
    v: 1,
    cveId: id,
    euvdId: null,
    signal: { listedBy: ['CISA KEV'], dateAdded: '2026-12-09' },
    vuln: { name: 'Linux Kernel Race Condition', description: a.description, componentLabel: a.componentLabel, cvss: { score: 7.8, vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H' } },
    analysis: { at: '2026-12-20T10:00:00Z', rows: a.rows, counts: a.counts, suggestion: a.suggestion, title: a.title, sources: { cna: true, cnaName: 'Linux' } },
    decisions: {},
    fixes: {},
    notifications: [],
    evidence: [],
    trail: [],
  };
}

const TZ = 'Europe/Berlin';
const NOW = new Date('2026-12-22T12:00:00Z');

test('a new case needs assessment and suggests a decision per shipped version in range', () => {
  const doc = caseDoc('CVE-2026-52910');
  assert.equal(computeState(doc), 'needs_assessment');
  const s = suggestedDecisions(doc);
  assert.deepEqual(s.map((d) => d.firmwareKey).sort(), ['branch-router@2.8', 'branch-router@3.0', 'edge-gateway@3.4', 'wifi6-ap@1.2']);
  assert.ok(s.every((d) => d.status === 'affected'));
});

test('decisions move the case to affected; not affected needs a VEX justification; undo works', () => {
  const doc = caseDoc('CVE-2026-52910');
  assert.throws(() => applyDecisions(doc, [{ firmwareKey: 'branch-router@3.0', status: 'not_affected' }], { by: 'u1' }), CaseError);
  assert.throws(() => applyDecisions(doc, [{ firmwareKey: 'nope@1', status: 'affected' }], { by: 'u1' }), CaseError);
  const text = applyDecisions(doc, suggestedDecisions(doc), { by: 'u1' });
  assert.match(text, /Branch Router 3\.0: affected/);
  assert.equal(computeState(doc), 'affected');
  removeDecision(doc, 'edge-gateway@3.4', { by: 'u1' });
  assert.equal(computeState(doc), 'needs_assessment');
  assert.equal(doc.trail.length, 2);
});

test('fix candidates name the firmware that already contains the fix', () => {
  const doc = caseDoc('CVE-2026-52910');
  applyDecisions(doc, suggestedDecisions(doc), { by: 'u1' });
  const c = Object.fromEntries(fixCandidates(doc).map((f) => [f.product, f]));
  assert.equal(c['Branch Router'].candidate.version, '3.1');
  assert.equal(c['Branch Router'].candidate.firmwareStatus, 'in_development');
  assert.deepEqual(c['Branch Router'].affectedVersions.sort(), ['2.8', '3.0']);
  assert.equal(c['Edge Gateway'].candidate.version, '4.1');
  assert.equal(c['Wi-Fi 6 Access Point'].candidate.version, '1.6');
  for (const p of Object.keys(c)) setFix(doc, p, { firmwareVersion: c[p].candidate.version, status: 'planned' }, { by: 'u1' });
  assert.equal(computeState(doc), 'fix_planned');
});

test('awareness starts the clocks from the time entered, per product', () => {
  const doc = caseDoc('CVE-2026-52910');
  assert.throws(() => recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-23T08:00:00Z', evidence: 'Customer report of rooted routers', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ }), /future/);
  assert.throws(() => recordAwareness(doc, { type: 'aev', awarenessAt: '2026-09-01T08:00:00Z', evidence: 'Customer report of rooted routers', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ }), /11 September 2026/);
  assert.throws(() => recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'short', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ }), /based on/);
  const [n] = recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'CRA-12: customer reports routers on 3.0 rooted, exploit binary found.', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ });
  assert.deepEqual(n.versions.map((v) => v.version).sort(), ['2.8', '3.0']);
  assert.equal(doc.decisions['branch-router@3.0'].status, 'affected');
  assert.equal(computeState(doc), 'reporting');
  const next = caseNextDeadline(doc, { timeZone: TZ, now: NOW });
  assert.equal(next.stage, 'ew');
  assert.equal(next.dueAt, '2026-12-23T09:12:00.000Z');
  assert.equal(statusText(doc, { timeZone: TZ, now: NOW }), 'Reporting · early warning due');
  assert.throws(() => recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'again for the same product', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ }), /already has an open/);
});

test('submissions, fix availability and the final report close all clocks; undo follows the order', () => {
  const doc = caseDoc('CVE-2026-52910');
  const [n] = recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'CRA-12: customer reports routers on 3.0 rooted.', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ });
  assert.throws(() => recordSubmission(doc, { notificationId: n.id, stage: 'final', at: '2026-12-22T11:00:00Z' }, { by: 'u2', now: NOW, timeZone: TZ }), /early warning and the notification first/);
  assert.throws(() => recordSubmission(doc, { notificationId: n.id, stage: 'ew', at: '2026-12-22T08:00:00Z' }, { by: 'u2', now: NOW, timeZone: TZ }), /before awareness/);
  recordSubmission(doc, { notificationId: n.id, stage: 'ew', at: '2026-12-22T11:00:00Z', ref: 'SRP-123' }, { by: 'u2', now: NOW, timeZone: TZ });
  assert.equal(caseNextDeadline(doc, { timeZone: TZ, now: NOW }).stage, 'notification');
  recordSubmission(doc, { notificationId: n.id, stage: 'notification', at: '2026-12-22T11:30:00Z' }, { by: 'u2', now: NOW, timeZone: TZ });
  assert.equal(caseNextDeadline(doc, { timeZone: TZ, now: NOW }), null, 'final report waits for the fix');
  assert.equal(statusText(doc, { timeZone: TZ, now: NOW }), 'Reporting · all stages submitted');
  recordFixAvailable(doc, { product: 'Branch Router', firmwareVersion: '3.1', availableAt: '2026-12-22T11:45:00Z' }, { by: 'u3', now: NOW });
  const next = caseNextDeadline(doc, { timeZone: TZ, now: NOW });
  assert.equal(next.stage, 'final');
  assert.equal(next.dueAt, '2027-01-05T11:45:00.000Z');
  assert.throws(() => undoSubmission(doc, { notificationId: n.id, stage: 'ew' }, { by: 'u2' }), /later stage/);
  assert.throws(() => withdrawNotification(doc, n.id, { by: 'u2', reason: 'by mistake' }), /cannot be withdrawn/);
  undoSubmission(doc, { notificationId: n.id, stage: 'notification' }, { by: 'u2' });
  assert.equal(caseNextDeadline(doc, { timeZone: TZ, now: NOW }).stage, 'notification');
});

test('withdrawing a notification without submissions stops its clocks and keeps a record', () => {
  const doc = caseDoc('CVE-2026-52910');
  const [n] = recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'Recorded on the wrong case by mistake.', products: ['Edge Gateway'] }, { by: 'u1', now: NOW, timeZone: TZ });
  assert.throws(() => withdrawNotification(doc, n.id, { by: 'u1', reason: '' }), /Say why/);
  withdrawNotification(doc, n.id, { by: 'u1', reason: 'Recorded on the wrong case.' });
  assert.equal(doc.notifications.length, 0);
  assert.equal(doc.withdrawn.length, 1);
  assert.equal(doc.decisions['edge-gateway@3.4'], undefined, 'the decision recorded with the awareness goes with it');
  assert.equal(computeState(doc), 'needs_assessment');
});

test('field values: people edit anything, the agent only narrative fields; revert restores the draft', () => {
  const doc = caseDoc('CVE-2026-52910');
  const [n] = recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'CRA-12: customer reports routers on 3.0 rooted.', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ });
  assert.throws(() => setFieldValue(doc, { notificationId: n.id, fieldId: 'v26', value: 'yesterday' }, { by: 'u1', origin: 'agent' }), /narrative/);
  assert.throws(() => setFieldValue(doc, { notificationId: n.id, fieldId: 'zz', value: 'x' }, { by: 'u1' }), /Unknown SRP field/);
  setFieldValue(doc, { notificationId: n.id, fieldId: 'v25', value: 'An attacker gains root on the router.' }, { by: 'u1', origin: 'agent' });
  const view = caseView(doc, { organisation: { timeZone: TZ, manufacturer: 'Nordhafen Networks GmbH' }, now: NOW });
  const ew = view.notifications[0].drafts.notification;
  const f = ew.fields.find((x) => x.id === 'v25');
  assert.equal(f.origin, 'agent');
  assert.match(f.source, /analyst agent/);
  revertFieldValue(doc, { notificationId: n.id, fieldId: 'v25' }, { by: 'u1' });
  assert.equal(caseView(doc, { organisation: { timeZone: TZ }, now: NOW }).notifications[0].drafts.notification.fields.find((x) => x.id === 'v25'), undefined, 'an empty optional field is hidden at the notification stage only when optional');
});

test('case view: rows, next deadline and trail newest first', () => {
  const doc = caseDoc('CVE-2026-52910');
  recordAwareness(doc, { type: 'aev', awarenessAt: '2026-12-22T09:12:00Z', evidence: 'CRA-12: customer reports routers on 3.0 rooted.', products: ['Branch Router'] }, { by: 'u1', now: NOW, timeZone: TZ });
  const v = caseView(doc, { organisation: { timeZone: TZ }, now: NOW, includeDrafts: false });
  assert.equal(v.rows.length, 7);
  assert.equal(v.nextDeadline.left.text, '21 h 12 min left');
  assert.equal(v.notifications[0].drafts, null);
  assert.match(v.trail[0].what, /Recorded awareness/);
});

test('report scanning: product, affected firmware and exploitation words point at the right case', () => {
  const big = caseDoc('CVE-2026-52910');
  const cases = [
    { id: '1', key: 'CRA-1', cveId: 'CVE-2026-52910', rows: big.analysis.rows.filter((r) => r.shipped).map((r) => ({ product: r.product, version: r.version, affected: r.verdict.status === 'affected' })) },
    { id: '2', key: 'CRA-2', cveId: 'CVE-2026-53266', rows: big.analysis.rows.filter((r) => r.shipped).map((r) => ({ product: r.product, version: r.version, affected: false })) },
  ];
  const report = 'Routers compromised. Several of our Branch Router units on firmware 3.0 were rooted last night. We found an exploit binary in /tmp and a reverse shell to an unknown host.';
  const m = scanReport(report, cases);
  assert.equal(m.caseKey, 'CRA-1');
  assert.equal(m.strength, 'medium');
  assert.deepEqual(m.versions, ['Branch Router 3.0']);
  assert.ok(m.words.includes('rooted'));
  assert.equal(scanReport('Is my Branch Router 3.0 affected by the new kernel bug?', cases), null, 'a question without exploitation words is not evidence');
  assert.equal(scanReport('Our Edge Gateway 4.1 was rooted', cases), null, '4.1 is not affected');
  const byCve = scanReport('We saw CVE-2026-53266 exploited against our devices', cases);
  assert.equal(byCve.caseKey, 'CRA-2');
  assert.equal(byCve.strength, 'strong');
});
