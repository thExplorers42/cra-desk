// Run the matching engine over the downloaded real data (data/raw) and print
// which firmware versions each recently exploited vulnerability affects.
// Usage: node scripts/prototype.mjs [sinceDate]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseSbom, kernelVersionOf } from '../app/src/engine/sbom.js';
import { assessComponent } from '../app/src/engine/match.js';
import { assessKernelExposure } from '../app/src/engine/exposure.js';

const root = new URL('../data/raw/', import.meta.url).pathname;
const since = process.argv[2] || '2026-09-11';
const kev = JSON.parse(readFileSync(join(root, 'kev/known_exploited_vulnerabilities.json'), 'utf8'));
const kevById = new Map(kev.vulnerabilities.map((v) => [v.cveID, v]));
const nvdItems = new Map();
for (const f of ['kevdate.json', 'kernel-haskev.json']) {
  for (const v of JSON.parse(readFileSync(join(root, 'nvd', f), 'utf8')).vulnerabilities) nvdItems.set(v.cve.id, v.cve);
}
const cve5 = (id) => (existsSync(join(root, 'cve', `${id}.json`)) ? JSON.parse(readFileSync(join(root, 'cve', `${id}.json`), 'utf8')) : null);

const firmwares = readdirSync(join(root, 'openwrt'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, text: readFileSync(join(root, 'openwrt', f), 'utf8') }))
  .filter((x) => x.text.length > 0)
  .map(({ f, text }) => {
    const sbom = parseSbom(text);
    return { id: f.replace('.bom.cdx.json', ''), sbom, kernel: kernelVersionOf(sbom.components), names: sbom.components.map((c) => c.name) };
  });

console.log(`Firmware SBOMs: ${firmwares.length}`);
for (const fw of firmwares) console.log(`  ${fw.id.padEnd(28)} kernel ${fw.kernel}  components ${fw.sbom.stats.total}  with CPE ${fw.sbom.components.filter((c) => c.cpeKey).length}`);

const recent = kev.vulnerabilities.filter((v) => v.dateAdded >= since);
console.log(`\nKEV entries added since ${since}: ${recent.length} (catalog ${kev.catalogVersion}, ${kev.count} total)`);
let missingNvd = 0;
const hits = [];
for (const k of recent) {
  const item = nvdItems.get(k.cveID);
  if (!item) { missingNvd++; continue; }
  const rec = cve5(k.cveID);
  for (const fw of firmwares) {
    const seen = new Set();
    for (const c of fw.sbom.components) {
      if (!c.cpeKey || seen.has(c.cpeKey)) continue;
      const r = assessComponent(c, { nvd: item, cve5: rec });
      if (!r) continue;
      seen.add(c.cpeKey);
      let exposure = null;
      if (c.cpeKey === 'linux:linux_kernel' && r.status === 'affected') {
        const desc = `${k.shortDescription} ${(rec && rec.containers.cna.descriptions[0].value) || (item.descriptions || [])[0]?.value || ''}`;
        exposure = assessKernelExposure(r.programFiles, fw.names, desc);
      }
      hits.push({ cve: k.cveID, kevDate: k.dateAdded, product: `${k.vendorProject} ${k.product}`, fw: fw.id, component: `${c.name} ${c.matchVersion}`, status: r.status, basis: r.basis, fixedIn: r.fixedIn, conflict: r.conflict, exposure: exposure && `${exposure.presence}${exposure.suggestion ? ' -> ' + exposure.suggestion : ''}` });
    }
  }
}
console.log(`KEV entries without NVD data in the local snapshot: ${missingNvd}`);
const byCve = new Map();
for (const h of hits) { if (!byCve.has(h.cve)) byCve.set(h.cve, []); byCve.get(h.cve).push(h); }
for (const [id, list] of byCve) {
  const any = list.some((h) => h.status === 'affected');
  console.log(`\n${id} (KEV ${list[0].kevDate}) ${list[0].product}${any ? '' : '  [no firmware affected]'}`);
  for (const h of list) console.log(`  ${h.fw.padEnd(28)} ${h.component.padEnd(22)} ${h.status.padEnd(13)} ${h.basis.padEnd(4)} fix ${String(h.fixedIn || '-').padEnd(9)} ${h.conflict ? 'CONFLICT ' : ''}${h.exposure || ''}`);
}
