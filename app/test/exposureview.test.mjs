import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exposureLine, shortVerdict, sharedCodeReason } from '../src/engine/exposureview.js';

const here = new URL('.', import.meta.url);
const rowsOf = (name) => JSON.parse(readFileSync(new URL(`fixtures/ui/${name}.json`, here), 'utf8')).case.rows;
const exploited = rowsOf('panel-assess'); // CVE-2026-52910, as the live site answered it
const ebtables = rowsOf('panel-closed'); // CVE-2026-53266: in range, but no ebtables in any SBOM

test('the Exposure tab summary counts shipped versions by verdict, then the ones not shipped', () => {
  assert.equal(exposureLine(exploited), '4 in range · 2 have the fix · 1 not shipped yet');
  assert.equal(exposureLine(ebtables), '4 in range without the vulnerable code · 2 have the fix · 1 not shipped yet');
});

test('each version gets one short verdict; a version outside the range is not called fixed unless it has the fix', () => {
  const by = (rows, product, version) => rows.find((r) => r.product === product && r.version === version);
  assert.equal(shortVerdict(by(exploited, 'Branch Router', '3.0')), 'Fixed in kernel 6.12.94');
  assert.equal(shortVerdict(by(exploited, 'Branch Router', '3.1')), 'Includes the fix (kernel 6.12.94)');
  const older = { component: { name: 'kernel', version: '5.4.10' }, verdict: { status: 'not_affected', fixedIn: '5.15.210' } };
  assert.equal(shortVerdict(older), 'Outside the affected range');
  assert.equal(shortVerdict({ component: { name: 'kernel', version: '6.1.5' }, verdict: { status: 'affected', fixedIn: null } }), 'No fixed version listed yet');
  assert.equal(shortVerdict({ component: { name: 'busybox' }, verdict: { status: 'unknown' } }), 'Check by hand');
});

test('the code-presence reason is said once only when every version in range shares it', () => {
  assert.match(sharedCodeReason(exploited), /^net\/core\/filter\.c is core networking/);
  assert.match(sharedCodeReason(ebtables), /no ebtables \(bridge firewall\) module package is in the SBOM/);
  const mixed = exploited.map((r, i) => (r.exposure && i === 0 ? { ...r, exposure: { ...r.exposure, reasons: ['Another reason.'] } } : r));
  assert.equal(sharedCodeReason(mixed), null);
});
