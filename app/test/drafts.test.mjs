import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draftStage, formatDateTime, SRP_FIELDS } from '../src/engine/drafts.js';
import { toEuCode } from '../src/engine/eu.js';

const ctx = {
  type: 'aev',
  manufacturer: { name: 'Nordhafen Networks GmbH (fictional demo maker)', mainEstablishment: 'DE' },
  timeZone: 'Europe/Berlin',
  cve: {
    id: 'CVE-2026-52910',
    euvdId: 'EUVD-2026-38034',
    componentLabel: 'Linux kernel',
    vulnerabilityName: 'Linux Kernel BPF Reuseport Race Condition Vulnerability',
    description: 'A race condition in the BPF reuseport mechanism can result in use-after-free and memory corruption.',
    cvss: { score: 7.8, vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H', source: 'EUVD' },
    listedBy: ['CISA KEV', 'EU KEV'],
  },
  product: { name: 'Branch Router', productType: 'Important' },
  versions: [
    { version: '2.8', status: 'on_market', markets: ['DE', 'PL', 'CZ'], componentVersion: '5.15.167', fixedIn: '5.15.210' },
    { version: '3.0', status: 'on_market', markets: ['DE', 'PL', 'CZ', 'SK', 'AT'], componentVersion: '6.12.71', fixedIn: '6.12.94' },
  ],
  awarenessAt: '2026-12-22T09:12:00Z',
  evidence: 'Customer report CRA-7: routers on firmware 3.0 rooted; exploit binary found.',
  fix: { firmwareVersion: '3.1', task: 'CRA2-1', componentVersion: '6.12.122' },
};

const field = (s, id) => s.fields.find((f) => f.id === id);

test('early warning: required fields filled from the case and Assets, in SRP order', () => {
  const s = draftStage('ew', ctx);
  assert.deepEqual(s.missing, []);
  assert.equal(s.ready, true);
  assert.equal(field(s, '1').value, 'Actively Exploited Vulnerability');
  assert.equal(field(s, '2').value, 'Branch Router 2.8 and 3.0: actively exploited Linux kernel vulnerability CVE-2026-52910');
  assert.equal(field(s, '5').value, 'Austria, Czechia, Germany, Poland, Slovakia');
  assert.match(field(s, '5').source, /^Assets: Branch Router firmware 2.8 and 3.0/);
  assert.equal(field(s, '7').value, '2.8 and 3.0');
  assert.equal(field(s, 'v26').value, '22 Dec 2026, 10:12 CET (09:12 UTC)');
  assert.equal(field(s, 'v26').requirement, 'Mandatory');
  assert.equal(field(s, '13').value, 'Yes');
  assert.match(field(s, '3').value, /^CVE-2026-52910 \(EUVD-2026-38034\) in the Linux kernel \(5\.15\.167, 6\.12\.71\) of Branch Router firmware 2\.8 and 3\.0 is actively exploited\./);
  // SRP order is kept
  const order = SRP_FIELDS.map((f) => f.id);
  const ids = s.fields.map((f) => f.id);
  assert.deepEqual([...ids].sort((a, b) => order.indexOf(a) - order.indexOf(b)), ids);
  // severe-incident fields never appear on an AEV
  assert.ok(!ids.some((id) => id.startsWith('i')));
});

test('72 h notification needs general information; the draft has it', () => {
  const s = draftStage('notification', ctx);
  assert.equal(field(s, 'v21').requirement, 'Required');
  assert.match(field(s, 'v21').value, /Fixed upstream in Linux kernel 5\.15\.210, 6\.12\.94\./);
  assert.equal(s.ready, true);
});

test('final report lists what is still missing until the fix is released', () => {
  let s = draftStage('final', ctx);
  assert.ok(s.missing.includes('Date when corrective or mitigating measure has been available'));
  assert.ok(s.missing.includes('Description of the impact of the vulnerability'));
  assert.equal(s.ready, false);
  s = draftStage('final', {
    ...ctx,
    fix: { ...ctx.fix, availableAt: '2027-01-08T14:00:00Z' },
    overrides: { v25: { value: 'Local privilege escalation to root on the router.', origin: 'agent', by: 'Dana Weber' }, '17': { value: 'Update to firmware 3.1.', origin: 'person', by: 'Dana Weber' } },
  });
  assert.equal(field(s, 'v22').value, '8 Jan 2027, 15:00 CET (14:00 UTC)');
  assert.equal(field(s, 'v25').origin, 'agent');
  assert.match(field(s, 'v25').source, /agent/);
  assert.equal(field(s, '13'), undefined); // not part of the final report
  assert.deepEqual(s.missing, []);
});

test('edits win over drafts, are labelled, and length limits are checked', () => {
  const long = 'x'.repeat(256);
  const s = draftStage('ew', { ...ctx, overrides: { '2': { value: long, origin: 'person', by: 'Dana Weber' } } });
  const title = field(s, '2');
  assert.equal(title.overLimit, true);
  assert.equal(title.length, 256);
  assert.equal(title.source, 'Edited');
  assert.equal(title.editedBy, 'Dana Weber');
  assert.equal(title.origin, 'person');
  assert.match(title.appDraft, /^Branch Router/);
  assert.equal(s.ready, false);
  assert.deepEqual(s.overLimit, ['Title']);
});

test('severe incident uses the SI fields', () => {
  const s = draftStage('ew', { ...ctx, type: 'si', suspectedMalicious: 'Yes' });
  assert.equal(field(s, '1').value, 'Severe Incident');
  assert.equal(field(s, 'i31').value, 'Yes');
  assert.ok(field(s, 'i37'));
  assert.ok(!s.fields.some((f) => f.id.startsWith('v')));
});

test('date formatting and Member State codes', () => {
  assert.equal(formatDateTime('2026-07-01T08:00:00Z', 'Europe/Berlin'), '1 Jul 2026, 10:00 CEST (08:00 UTC)');
  assert.equal(formatDateTime('2026-07-01T08:00:00Z'), '1 Jul 2026, 08:00 UTC');
  assert.equal(toEuCode('de'), 'DE');
  assert.equal(toEuCode('Germany'), 'DE');
  assert.equal(toEuCode('EL'), 'GR');
  assert.equal(toEuCode('CH'), null);
});
