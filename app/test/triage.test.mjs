import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSbom } from '../src/engine/sbom.js';
import { analyseCve, distinctProducts, oldestListedFirst } from '../src/engine/triage.js';
import { DEMO_FIRMWARE, DEMO_PRODUCTS } from '../src/data/demo-product-line.js';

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

// CISA KEV short descriptions (CC0), as of catalog 2026.12.18
const SIGNALS = {
  'CVE-2026-52910': { dateAdded: '2026-12-09', description: 'Linux Kernel contains a race condition in the BPF reuseport mechanism due to improper synchronization when a cBPF program is detached while existing readers may still access it.' },
  'CVE-2026-46300': { dateAdded: '2026-10-28', description: 'Linux Kernel contains a missing initialization of a variable vulnerability that could allow for unintended modification of page-cache-backed data via failure to preserve the shared-fragment marker during socket buffer coalescing, causing ESP input processing to decrypt shared fragments in place.' },
  'CVE-2025-39964': { dateAdded: '2026-09-18', description: 'Linux Kernel contains a race condition vulnerability which allows concurrent writes to the same AF_ALG socket.' },
  'CVE-2026-53266': { dateAdded: '2026-09-18', description: 'Linux Kernel contains an out-of-bounds write vulnerability in the ebtables SNAT target.' },
  'CVE-2025-39682': { dateAdded: '2026-09-18', description: 'Linux Kernel contains an improper check for unusual or exceptional conditions vulnerability in the TLS receive path.' },
};

function analyse(id, withNvd = false) {
  const cve5 = read(`fixtures/cve/${id}.json`);
  const nvd = withNvd ? read(`fixtures/nvd/${id}.json`).vulnerabilities[0].cve : null;
  return analyseCve({ signal: { cveId: id, vendorProject: 'Linux', product: 'Kernel', ...SIGNALS[id] }, nvd, cve5, firmware });
}

const row = (a, product, version) => a.rows.find((r) => r.product === product && r.version === version);

test('CVE-2026-52910: 4 of 6 shipped versions affected, with fixes per branch', () => {
  const a = analyse('CVE-2026-52910', true);
  assert.equal(a.title, 'CVE-2026-52910 · Linux kernel · 4 of 6 shipped versions affected');
  assert.equal(a.needsCase, true);
  assert.equal(a.suggestion.kind, 'affected');
  assert.deepEqual(
    a.rows.filter((r) => r.shipped && r.suggestion.status === 'affected').map((r) => `${r.product} ${r.version}`),
    ['Edge Gateway 3.4', 'Branch Router 2.8', 'Branch Router 3.0', 'Wi-Fi 6 Access Point 1.2'],
  );
  assert.equal(row(a, 'Edge Gateway', '3.4').verdict.fixedIn, '5.15.210');
  assert.equal(row(a, 'Branch Router', '3.0').verdict.fixedIn, '6.12.94');
  assert.equal(row(a, 'Edge Gateway', '4.1').suggestion.status, 'not_affected');
  assert.equal(row(a, 'Wi-Fi 6 Access Point', '1.6').suggestion.status, 'not_affected');
  // the firmware in development already has the fix
  const dev = row(a, 'Branch Router', '3.1');
  assert.equal(dev.shipped, false);
  assert.equal(dev.verdict.status, 'not_affected');
  // the CNA record and NVD agree, so no conflict is flagged
  assert.ok(a.rows.every((r) => r.verdict.conflict === false));
  assert.equal(row(a, 'Branch Router', '3.0').exposure.presence, 'present');
});

test('module CVEs are suggested "vulnerable code not present" with evidence', () => {
  for (const id of ['CVE-2025-39964', 'CVE-2026-53266', 'CVE-2025-39682']) {
    const a = analyse(id);
    assert.equal(a.suggestion.kind, 'not_affected', id);
    assert.equal(a.suggestion.justification, 'vulnerable_code_not_present', id);
    assert.match(a.title, /suggested not affected \(vulnerable code not present\)$/, id);
    const inRange = a.rows.filter((r) => r.shipped && r.verdict.status === 'affected');
    assert.ok(inRange.length > 0, id);
    for (const r of inRange) assert.ok(r.exposure.reasons.some((x) => /Confirm CONFIG_/.test(x)), `${id} ${r.version} asks to confirm the kernel config`);
  }
  // kTLS was introduced in 6.0: only the 6.6.73 kernel is in range
  const tls = analyse('CVE-2025-39682');
  assert.deepEqual(tls.rows.filter((r) => r.verdict.status === 'affected').map((r) => `${r.product} ${r.version}`), ['Wi-Fi 6 Access Point 1.2']);
});

test('CVE-2026-46300: code present, exploit path needs IPsec, which is not shipped', () => {
  const a = analyse('CVE-2026-46300');
  assert.equal(a.suggestion.kind, 'not_affected');
  assert.equal(a.suggestion.justification, 'vulnerable_code_not_in_execute_path');
  assert.equal(a.suggestion.confidence, 'medium');
  const r = row(a, 'Branch Router', '3.0');
  assert.equal(r.exposure.presence, 'present');
  assert.ok(r.exposure.reasons.some((x) => /IPsec|ESP/.test(x)));
});

test('kernel module packages that carry the kernel CPE collapse into the kernel', () => {
  const ramips = firmware.find((f) => f.key === 'branch-router@3.1');
  const products = distinctProducts(ramips.components);
  assert.equal(products.length, 13);
  const kernel = products.find((p) => p.cpeKey === 'linux:linux_kernel');
  assert.equal(kernel.name, 'kernel');
  assert.equal(kernel.packages.length, 32);
});

test('a CVE for a product we do not ship produces no case', () => {
  const a = analyseCve({
    signal: { cveId: 'CVE-2099-0001', vendorProject: 'Example', product: 'Widget' },
    nvd: { configurations: [{ nodes: [{ cpeMatch: [{ vulnerable: true, criteria: 'cpe:2.3:a:example:widget:*:*:*:*:*:*:*:*', versionEndExcluding: '2.0' }] }] }] },
    firmware,
  });
  assert.equal(a.relevant, false);
  assert.equal(a.needsCase, false);
});

test('a check opens cases oldest listing first, so a CVE listed later never takes an earlier key', () => {
  const signals = [
    { cveId: 'CVE-2026-60001', dateAdded: '2026-12-22' }, // newly on the EUVD list only: read first, opened last
    { cveId: 'CVE-2026-52910', dateAdded: '2026-12-09' },
    { cveId: 'CVE-2026-46300', dateAdded: '2026-10-28' },
    { cveId: 'CVE-2025-39682', dateAdded: '2026-09-18' },
    { cveId: 'CVE-2025-39964', dateAdded: '2026-09-18' },
    { cveId: 'CVE-2026-53266', dateAdded: '2026-09-18' },
  ];
  // Same listing day: highest CVE ID first, whatever order the feeds list them in.
  assert.deepEqual([...signals].sort(oldestListedFirst).map((s) => s.cveId), ['CVE-2026-53266', 'CVE-2025-39964', 'CVE-2025-39682', 'CVE-2026-46300', 'CVE-2026-52910', 'CVE-2026-60001']);
  assert.deepEqual([...signals].reverse().sort(oldestListedFirst).map((s) => s.cveId), ['CVE-2026-53266', 'CVE-2025-39964', 'CVE-2025-39682', 'CVE-2026-46300', 'CVE-2026-52910', 'CVE-2026-60001']);
  // CVE numbers compare as numbers: CVE-2026-10000 is higher than CVE-2026-9999.
  const sameDay = [{ cveId: 'CVE-2026-9999', dateAdded: '2026-12-01' }, { cveId: 'CVE-2026-10000', dateAdded: '2026-12-01' }];
  assert.deepEqual(sameDay.sort(oldestListedFirst).map((s) => s.cveId), ['CVE-2026-10000', 'CVE-2026-9999']);
});
