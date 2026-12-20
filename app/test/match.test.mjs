import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assessWithNvd, assessWithCve5, assessComponent, STATUS } from '../src/engine/match.js';

const json = (p) => JSON.parse(readFileSync(new URL(`./fixtures/${p}`, import.meta.url), 'utf8'));
const cve = (id) => json(`cve/${id}.json`);
const nvd = (id) => json(`nvd/${id}.json`).vulnerabilities[0].cve;
const kernel = (v) => ({ name: 'kernel', cpeKey: 'linux:linux_kernel', matchVersion: v });

// Fixed versions published by the Linux kernel CNA for CVE-2026-52910:
// 5.10.259, 5.15.210, 6.1.176, 6.6.143, 6.12.94, 6.18.36, 7.0.13 (introduced in 4.5).
const CASES_52910 = [
  ['5.15.167', STATUS.AFFECTED, '5.15.210'],
  ['5.15.189', STATUS.AFFECTED, '5.15.210'],
  ['6.6.73', STATUS.AFFECTED, '6.6.143'],
  ['6.6.110', STATUS.AFFECTED, '6.6.143'],
  ['6.6.144', STATUS.NOT_AFFECTED, '6.6.143'],
  ['6.12.71', STATUS.AFFECTED, '6.12.94'],
  ['6.12.122', STATUS.NOT_AFFECTED, '6.12.94'],
  ['4.4.302', STATUS.NOT_AFFECTED, null],
];

test('CVE-2026-52910 from the kernel CNA record (CVE JSON 5)', () => {
  const rec = cve('CVE-2026-52910');
  for (const [v, status, fix] of CASES_52910) {
    const r = assessWithCve5(kernel(v), rec);
    assert.equal(r.status, status, `${v}: ${r.explanation}`);
    if (fix) assert.equal(r.fixedIn, fix, `${v} fix`);
    assert.deepEqual(r.programFiles, ['net/core/filter.c']);
  }
});

test('CVE-2026-52910 from NVD agrees with the CNA record', () => {
  const item = nvd('CVE-2026-52910');
  for (const [v, status, fix] of CASES_52910) {
    const r = assessWithNvd(kernel(v), item);
    assert.equal(r.status, status, `${v}: ${r.explanation}`);
    if (fix) assert.equal(r.fixedIn, fix, `${v} fix`);
  }
  // NVD also lists 7.1 release candidates by exact CPE
  assert.equal(assessWithNvd(kernel('7.1-rc1'), item).status, STATUS.AFFECTED);
});

test('combined verdict explains itself and records corroboration', () => {
  const r = assessComponent(kernel('5.15.189'), { nvd: nvd('CVE-2026-52910'), cve5: cve('CVE-2026-52910') });
  assert.equal(r.status, STATUS.AFFECTED);
  assert.equal(r.basis, 'cve5');
  assert.equal(r.fixedIn, '5.15.210');
  assert.equal(r.conflict, false);
  assert.equal(r.corroboration.status, STATUS.AFFECTED);
  assert.match(r.explanation, /kernel 5\.15\.189 is affected/);
});

test('CVE-2026-53266: two affected blocks (backports and mainline)', () => {
  const rec = cve('CVE-2026-53266');
  assert.equal(assessWithCve5(kernel('5.15.189'), rec).status, STATUS.AFFECTED);
  assert.equal(assessWithCve5(kernel('6.6.144'), rec).status, STATUS.NOT_AFFECTED);
  assert.equal(assessWithCve5(kernel('6.12.71'), rec).fixedIn, '6.12.94');
  assert.equal(assessWithCve5(kernel('5.4.80'), rec).status, STATUS.AFFECTED); // backport range 5.4.73 <= v < 5.5
  assert.equal(assessWithCve5(kernel('5.4.10'), rec).status, STATUS.NOT_AFFECTED);
});

test('CVE-2025-39682 only affects kernels from 6.0', () => {
  const rec = cve('CVE-2025-39682');
  assert.equal(assessWithCve5(kernel('5.15.189'), rec).status, STATUS.NOT_AFFECTED);
  assert.equal(assessWithCve5(kernel('6.6.73'), rec).status, STATUS.AFFECTED);
  assert.equal(assessWithCve5(kernel('6.6.110'), rec).status, STATUS.NOT_AFFECTED);
});

test('a coarse CNA range loses to NVD and the disagreement is flagged', () => {
  // The CNA record for CVE-2024-1086 says 3.15 <= v < 6.8 (custom versions);
  // NVD has precise per-branch fixes (5.15.149 for the 5.15 branch).
  const r = assessComponent(kernel('5.15.167'), { nvd: nvd('CVE-2024-1086'), cve5: cve('CVE-2024-1086') });
  assert.equal(r.basis, 'nvd');
  assert.equal(r.status, STATUS.NOT_AFFECTED);
  assert.equal(r.conflict, true);
  assert.equal(r.corroboration.status, STATUS.AFFECTED);
});

test('OpenSSH letter-suffix versions (CVE-2026-123158, affected below 10.6p2)', () => {
  const rec = cve('CVE-2026-123158');
  const ssh = (v) => ({ name: 'openssh-server', cpeKey: 'openbsd:openssh', matchVersion: v });
  assert.equal(assessWithCve5(ssh('9.9p1'), rec).status, STATUS.AFFECTED);
  assert.equal(assessWithCve5(ssh('10.6p1'), rec).status, STATUS.AFFECTED);
  assert.equal(assessWithCve5(ssh('10.6p2'), rec).status, STATUS.NOT_AFFECTED);
});

test('unrelated products and missing versions', () => {
  const dnsmasq = { name: 'dnsmasq', cpeKey: 'thekelleys:dnsmasq', matchVersion: '2.90' };
  assert.equal(assessWithCve5(dnsmasq, cve('CVE-2026-52910')), null);
  assert.equal(assessWithNvd(dnsmasq, nvd('CVE-2026-52910')), null);
  assert.equal(assessWithCve5({ ...kernel(null) }, cve('CVE-2026-52910')).status, STATUS.UNKNOWN);
  const snapshot = assessWithNvd(kernel('2023-09-08-e5ccbfc6'), nvd('CVE-2026-52910'));
  assert.equal(snapshot.status, STATUS.UNKNOWN);
});
