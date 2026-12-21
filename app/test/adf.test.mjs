import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adf, adfProblems, adfToText } from '../src/engine/adf.js';
import { caseDescription } from '../src/engine/casetext.js';
import { parseSbom } from '../src/engine/sbom.js';
import { analyseCve } from '../src/engine/triage.js';
import { DEMO_FIRMWARE, DEMO_PRODUCTS } from '../src/data/demo-product-line.js';

const here = new URL('.', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, here), 'utf8'));
const firmware = DEMO_FIRMWARE.map((f) => ({
  key: `${f.product}@${f.version}`,
  product: DEMO_PRODUCTS.find((p) => p.key === f.product).name,
  version: f.version,
  status: f.status,
  shipped: f.status !== 'in_development',
  markets: f.markets,
  components: parseSbom(readFileSync(new URL(`../src/data/sboms/${f.sbom}.bom.cdx.json`, here), 'utf8')).components,
}));

test('a bullet item given as an array of parts stays one paragraph', () => {
  const list = adf.ul([adf.strong('Edge Gateway 3.4: '), 'in range'], 'plain', null, []);
  assert.equal(list.content.length, 2);
  assert.equal(list.content[0].content[0].type, 'paragraph');
  assert.equal(list.content[0].content[0].content.length, 2);
  assert.deepEqual(adfProblems(adf.doc(list)), []);
});

test('the structural check catches what Jira rejects', () => {
  const bad = { type: 'doc', version: 1, content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'text', text: 'x' }] }] }] };
  assert.ok(adfProblems(bad).some((p) => /not allowed in listItem/.test(p)));
  assert.ok(adfProblems(adf.doc(adf.p({ type: 'text', text: '' }))).some((p) => /empty text/.test(p)));
  assert.ok(adfProblems(adf.doc({ type: 'bulletList', content: [] })).some((p) => /is empty/.test(p)));
  assert.deepEqual(adfProblems(adf.doc(adf.p('Hi ', adf.mention('abc'), ' see ', adf.issue('https://example.test', 'CRA-1')))), []);
});

test('case descriptions of the demo CVEs are valid ADF and say no clock has started', () => {
  for (const id of ['CVE-2026-52910', 'CVE-2026-53266', 'CVE-2025-39964', 'CVE-2025-39682', 'CVE-2026-46300']) {
    const cve5 = read(`fixtures/cve/${id}.json`);
    let nvd = null;
    try { nvd = read(`fixtures/nvd/${id}.json`).vulnerabilities[0].cve; } catch { /* CNA record only */ }
    const a = analyseCve({ signal: { cveId: id, vendorProject: 'Linux', product: 'Kernel', dateAdded: '2026-12-09' }, nvd, cve5, firmware });
    const doc = {
      cveId: id,
      euvdId: 'EUVD-2026-1',
      signal: { listedBy: ['CISA KEV', 'EU KEV'], dateAdded: '2026-12-09' },
      vuln: { name: 'Linux Kernel issue', description: a.description, componentLabel: a.componentLabel },
      analysis: { rows: a.rows, suggestion: a.suggestion, title: a.title },
    };
    const d = caseDescription(doc);
    assert.deepEqual(adfProblems(d), [], id);
    assert.match(adfToText(d), /No legal clock has started/);
  }
});

test('excerpt: drops the greeting and ends at a word', async () => {
  const { excerptOf } = await import('../src/engine/adf.js');
  const report = 'Hello,\n\nTwo of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root and outbound connections to an address we do not know.';
  assert.equal(excerptOf(report, 400), 'Two of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root and outbound connections to an address we do not know.');
  const short = excerptOf(report, 60);
  assert.equal(short, 'Two of our Branch Router units running firmware 3.0 were…');
  assert.ok(short.length <= 61);
  assert.equal(excerptOf('Dear CRA team, our gateway was rooted.'), 'Our gateway was rooted.');
  assert.equal(excerptOf('Hi there! Exploit seen.'), 'Exploit seen.');
  assert.equal(excerptOf('Highly likely exploited.'), 'Highly likely exploited.');
  assert.equal(excerptOf(''), '');
});
