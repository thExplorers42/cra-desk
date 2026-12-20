import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCpe, cpeKey } from '../src/engine/cpe.js';
import { parseSbom, kernelVersionOf, SbomError } from '../src/engine/sbom.js';

const fixture = (p) => readFileSync(new URL(`./fixtures/${p}`, import.meta.url), 'utf8');

test('CPE 2.2 URIs as written by OpenWrt', () => {
  const c = parseCpe('cpe:/o:linux:linux_kernel:5.15.167');
  assert.deepEqual(c, { part: 'o', vendor: 'linux', product: 'linux_kernel', version: '5.15.167', update: undefined });
  assert.equal(cpeKey('cpe:/a:thekelleys:dnsmasq:2.90'), 'thekelleys:dnsmasq');
});

test('CPE 2.3 strings, including escaped characters and wildcards', () => {
  const c = parseCpe('cpe:2.3:o:linux:linux_kernel:7.1:rc1:*:*:*:*:*:*');
  assert.equal(c.version, '7.1');
  assert.equal(c.update, 'rc1');
  assert.equal(parseCpe('cpe:2.3:o:linux:linux_kernel:*:*:*:*:*:*:*:*').version, undefined);
  const escaped = parseCpe('cpe:2.3:a:acme:widget\\:pro:1.0:*:*:*:*:*:*:*');
  assert.equal(escaped.product, 'widget:pro');
  assert.equal(parseCpe('not a cpe'), null);
});

test('real OpenWrt CycloneDX SBOM: components, CPEs and kernel version', () => {
  const sbom = parseSbom(fixture('sbom/23.05.6-bcm27xx-bcm2711.bom.cdx.json'));
  assert.equal(sbom.format, 'CycloneDX');
  assert.ok(sbom.stats.total > 100, `expected >100 components, got ${sbom.stats.total}`);
  assert.equal(kernelVersionOf(sbom.components), '5.15.189');
  const dnsmasq = sbom.components.find((c) => c.name === 'dnsmasq');
  assert.equal(dnsmasq.cpeKey, 'thekelleys:dnsmasq');
  assert.equal(dnsmasq.matchVersion, '2.90');
  assert.ok(sbom.components.some((c) => c.name === 'kmod-nft-core'));
});

test('kernel versions across releases', () => {
  assert.equal(kernelVersionOf(parseSbom(fixture('sbom/24.10.8-bcm27xx-bcm2711.bom.cdx.json')).components), '6.6.144');
  assert.equal(kernelVersionOf(parseSbom(fixture('sbom/25.12.0-ramips-mt7621.bom.cdx.json')).components), '6.12.71');
});

test('SPDX 2.3 JSON with CPE and purl references', () => {
  const spdx = {
    spdxVersion: 'SPDX-2.3',
    name: 'gateway-fw',
    documentNamespace: 'https://example.invalid/spdx/gw',
    creationInfo: { created: '2026-12-01T00:00:00Z' },
    packages: [
      { SPDXID: 'SPDXRef-k', name: 'linux', versionInfo: '6.6.110', licenseConcluded: 'GPL-2.0-only', externalRefs: [{ referenceCategory: 'SECURITY', referenceType: 'cpe23Type', referenceLocator: 'cpe:2.3:o:linux:linux_kernel:6.6.110:*:*:*:*:*:*:*' }] },
      { SPDXID: 'SPDXRef-o', name: 'openssl', versionInfo: '3.0.15', licenseConcluded: 'NOASSERTION', licenseDeclared: 'Apache-2.0', externalRefs: [{ referenceCategory: 'PACKAGE-MANAGER', referenceType: 'purl', referenceLocator: 'pkg:generic/openssl@3.0.15' }] },
    ],
  };
  const sbom = parseSbom(JSON.stringify(spdx));
  assert.equal(sbom.format, 'SPDX');
  assert.equal(kernelVersionOf(sbom.components), '6.6.110');
  assert.deepEqual(sbom.components[1].licences, ['Apache-2.0']);
  assert.equal(sbom.stats.identified, 2);
});

test('unreadable files get a plain-language error', () => {
  assert.throws(() => parseSbom('{oops'), SbomError);
  assert.throws(() => parseSbom('{"hello":"world"}'), /Unsupported SBOM format/);
});
