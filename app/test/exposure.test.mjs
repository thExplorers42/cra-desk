import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSbom } from '../src/engine/sbom.js';
import { assessKernelExposure } from '../src/engine/exposure.js';

const json = (p) => JSON.parse(readFileSync(new URL(`./fixtures/${p}`, import.meta.url), 'utf8'));
const names = (file) => parseSbom(json(`sbom/${file}`)).components.map((c) => c.name);
const files = (id) => [...new Set(json(`cve/${id}.json`).containers.cna.affected.flatMap((e) => e.programFiles || []))];
const description = (id) => json(`cve/${id}.json`).containers.cna.descriptions[0].value;

const GATEWAY = '23.05.6-bcm27xx-bcm2711.bom.cdx.json';

test('core networking code is present in every kernel (BPF reuseport, CVE-2026-52910)', () => {
  const r = assessKernelExposure(files('CVE-2026-52910'), names(GATEWAY), description('CVE-2026-52910'));
  assert.equal(r.presence, 'present');
  assert.equal(r.suggestion, null);
  assert.match(r.reasons[0], /net\/core\/filter\.c is core networking/);
});

test('ebtables is not shipped: suggest "vulnerable code not present" (CVE-2026-53266)', () => {
  const r = assessKernelExposure(files('CVE-2026-53266'), names(GATEWAY));
  assert.equal(r.presence, 'absent');
  assert.equal(r.suggestion, 'vulnerable_code_not_present');
  assert.match(r.reasons.join(' '), /CONFIG_BRIDGE_NF_EBTABLES/);
});

test('kTLS and AF_ALG are optional modules (CVE-2025-39682, CVE-2025-39964)', () => {
  assert.equal(assessKernelExposure(files('CVE-2025-39682'), names(GATEWAY)).suggestion, 'vulnerable_code_not_present');
  assert.equal(assessKernelExposure(files('CVE-2025-39964'), names(GATEWAY)).suggestion, 'vulnerable_code_not_present');
  // ... but present when the firmware ships the module package
  const withUserCrypto = [...names(GATEWAY), 'kmod-crypto-user'];
  const r = assessKernelExposure(files('CVE-2025-39964'), withUserCrypto);
  assert.equal(r.presence, 'present');
  assert.equal(r.suggestion, null);
});

test('built-in code reached only through an optional subsystem (skbuff + ESP, CVE-2026-46300)', () => {
  const r = assessKernelExposure(files('CVE-2026-46300'), names(GATEWAY), description('CVE-2026-46300'));
  assert.equal(r.presence, 'present');
  assert.equal(r.suggestion, 'vulnerable_code_not_in_execute_path');
  assert.equal(r.confidence, 'medium');
  const withIpsec = assessKernelExposure(files('CVE-2026-46300'), [...names(GATEWAY), 'kmod-ipsec', 'kmod-ipsec4'], description('CVE-2026-46300'));
  assert.equal(withIpsec.suggestion, null);
});

test('no file list or no module packages: no suggestion', () => {
  assert.equal(assessKernelExposure([], names(GATEWAY)).presence, 'unknown');
  const r = assessKernelExposure(['net/tls/tls_sw.c'], ['busybox', 'kernel']);
  assert.equal(r.presence, 'unknown');
  assert.equal(r.suggestion, null);
});
