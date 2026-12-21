import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSbom } from '../src/engine/sbom.js';
import { releaseGate } from '../src/engine/gate.js';
import { compactCve, buildIndex, chunkIndex, toCpeMatches, KERNEL_CNA } from '../src/engine/kevindex.js';

const here = new URL('.', import.meta.url);
const index = JSON.parse(readFileSync(new URL('../src/data/kev-index.json', here), 'utf8'));
const sbom = (name) => parseSbom(readFileSync(new URL(`../src/data/sboms/${name}.bom.cdx.json`, here), 'utf8'));

test('the bundled index covers the whole exploited list', () => {
  assert.ok(index.count >= 1896, `count ${index.count}`);
  assert.ok(index.byProduct['linux:linux_kernel'].length >= 30);
  const e = index.byProduct['linux:linux_kernel'].find((x) => x.c === 'CVE-2026-52910');
  assert.equal(e.d, '2026-12-09');
  assert.equal(e.as, 'Linux');
  assert.deepEqual(e.pf, ['net/core/filter.c']);
});

test('Branch Router 3.1 (OpenWrt 25.12.7 ramips) passes, and says what it could not check', () => {
  const g = releaseGate(sbom('25.12.7-ramips-mt7621'), index);
  assert.equal(g.result, 'pass');
  assert.equal(g.findings.length, 0);
  assert.equal(g.checked.length, 13);
  assert.equal(g.notChecked.packages, 84);
  assert.match(g.summary, /^PASS: no exploited vulnerability found\. 13 identified products \(46 packages\) checked against \d+ exploited CVEs/);
  assert.match(g.summary, /84 packages without a CPE were not checked/);
});

test('Branch Router 3.0 (25.12.0) fails on CVE-2026-52910 with the 6.12 fix named', () => {
  const g = releaseGate(sbom('25.12.0-ramips-mt7621'), index);
  assert.equal(g.result, 'fail');
  const f = g.findings.find((x) => x.cveId === 'CVE-2026-52910');
  assert.equal(f.fixedIn, '6.12.94');
  assert.equal(f.basis, 'CNA record');
  assert.match(f.explanation, /below the fix for the 6\.12 branch \(6\.12\.94\)/);
  // module CVEs go to review with the code-presence reason, not to findings
  const ebt = g.review.find((x) => x.cveId === 'CVE-2026-53266');
  assert.equal(ebt.exposure.suggestion, 'vulnerable_code_not_present');
});

test('ADP blocks in NVD records are ignored; only the CNA block counts', () => {
  // CVE-2024-36971: CISA ADP data in NVD splits the branches with default "affected".
  const g = releaseGate(sbom('25.12.7-mediatek-filogic'), index);
  assert.ok(!g.findings.some((f) => f.cveId === 'CVE-2024-36971'));
});

test('index helpers: compaction, round trip and chunking', () => {
  const cve = {
    id: 'CVE-2099-0002',
    sourceIdentifier: KERNEL_CNA,
    cisaExploitAdd: '2099-01-01',
    configurations: [{ nodes: [{ cpeMatch: [
      { vulnerable: true, criteria: 'cpe:2.3:o:linux:linux_kernel:*:*:*:*:*:*:*:*', versionStartIncluding: '6.7', versionEndExcluding: '6.12.94' },
      { vulnerable: false, criteria: 'cpe:2.3:h:example:board:-:*:*:*:*:*:*:*' },
    ] }] }],
    affected: [
      { source: KERNEL_CNA, affectedData: [{ vendor: 'Linux', product: 'Linux', defaultStatus: 'affected', programFiles: ['net/core/filter.c'], versions: [{ version: 'abc', lessThan: 'def', versionType: 'git', status: 'affected' }, { version: '6.12.94', lessThanOrEqual: '6.12.*', versionType: 'semver', status: 'unaffected' }] }] },
      { source: 'adp-uuid', affectedData: [{ vendor: 'linux', product: 'linux_kernel', defaultStatus: 'affected', versions: [{ version: '6.6.1', lessThan: '6.7', versionType: 'custom', status: 'unaffected' }] }] },
    ],
  };
  const c = compactCve(cve);
  assert.deepEqual(Object.keys(c.byProduct), ['linux:linux_kernel']);
  assert.equal(c.a.length, 1);
  assert.equal(c.a[0].versions.length, 1);
  const idx = buildIndex([c, compactCve({ id: 'CVE-2099-0003', configurations: [] })]);
  assert.equal(idx.count, 2);
  assert.deepEqual(idx.unanalysed, ['CVE-2099-0003']);
  assert.equal(toCpeMatches('linux:linux_kernel', idx.byProduct['linux:linux_kernel'][0])[0].versionEndExcluding, '6.12.94');
  const chunks = chunkIndex(index);
  const products = new Set();
  for (const ch of chunks) {
    assert.ok(JSON.stringify(ch).length < 240 * 1024);
    for (const k of Object.keys(ch.products)) products.add(k);
  }
  assert.equal(products.size, Object.keys(index.byProduct).length);
});
