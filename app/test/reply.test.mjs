import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftReply, recordReply, replyText } from '../src/engine/reply.js';
import { openSteps } from '../src/engine/nextsteps.js';

const row = (product, version, status, extra = {}) => ({ firmwareKey: `${product}@${version}`, product, version, shipped: true, firmwareStatus: 'on_market', verdict: { status }, ...extra });
const doc = () => ({
  cveId: 'CVE-2026-52910',
  vuln: { componentLabel: 'Linux kernel' },
  analysis: { rows: [row('Branch Router', '2.8', 'affected'), row('Branch Router', '3.0', 'affected'), row('Branch Router', '3.1', 'not_affected', { shipped: false, firmwareStatus: 'in_development' }), row('Edge Gateway', '4.0', 'affected')] },
  decisions: { 'Branch Router@2.8': { status: 'affected' }, 'Branch Router@3.0': { status: 'affected' }, 'Edge Gateway@4.0': { status: 'affected' } },
  fixes: {}, notifications: [], evidence: [{ issueKey: 'CRA-6' }], trail: [],
});
const reportText = 'Two of our Branch Router units running firmware 3.0 were compromised. A third unit on firmware 2.8 shows the same binary. CVE-2026-52910?';

test('reply: names only the reported product and versions, and points to a released fix', () => {
  const d = doc();
  d.fixes['Branch Router'] = { firmwareVersion: '3.1', availableAt: '2026-12-22T10:00:00Z' };
  const r = draftReply(d, { reportText, manufacturer: 'Nordhafen Networks GmbH' });
  assert.match(r.text, /Branch Router firmware 2\.8 and 3\.0 are affected by CVE-2026-52910/);
  assert.match(r.text, /update to firmware 3\.1, which fixes it/);
  assert.ok(!r.text.includes('Edge Gateway'), 'never tells a customer about products they did not ask about');
  assert.ok(r.text.endsWith('Nordhafen Networks GmbH'));
  assert.deepEqual(r.toCheck, []);
});

test('reply: before the fix it promises no date and asks a person for the advice it does not have', () => {
  const d = doc();
  d.fixes['Branch Router'] = { firmwareVersion: '3.1', availableAt: null };
  const r = draftReply(d, { reportText });
  assert.match(r.text, /Firmware 3\.1 will fix it\./);
  assert.ok(!/update to firmware/.test(r.text));
  assert.equal(r.toCheck.length, 1);
});

test('reply: an undecided version is "still checking", never affected', () => {
  const d = doc();
  d.decisions = {};
  const r = draftReply(d, { reportText });
  assert.match(r.text, /still checking Branch Router firmware 2\.8 and 3\.0/);
  assert.ok(!/(is|are) affected/.test(r.text));
});

test('reply: sending is recorded with the person and closes the open step; empty text and unlinked reports are refused', () => {
  const d = doc();
  const view = () => ({ rows: [{ decision: { status: 'under_investigation' } }], evidence: d.evidence });
  assert.ok(openSteps(view()).some((s) => s.step === 'Answer the customer on CRA-6' && !s.tool), 'only a person answers');
  recordReply(d, 'CRA-6', { by: 'acc-1' });
  assert.equal(d.evidence[0].replies[0].by, 'acc-1');
  assert.equal(openSteps(view()).length, 0);
  assert.throws(() => recordReply(d, 'CRA-7', {}), /not linked/);
  assert.throws(() => replyText('  '), /Write the reply/);
});
