#!/usr/bin/env node
/**
 * Build the bundled snapshot of the exploited-vulnerability index (app/src/data/kev-index.json).
 * The app rebuilds the same index every night from the same public sources; the snapshot
 * only makes the release gate work right after install.
 *
 * Sources (public, no keys):
 *   - NVD CVE API 2.0, every CVE flagged as known exploited (?hasKev)
 *   - EUVD exploited list dump (CISA KEV + EU KEV); EU-only entries are looked up in NVD one by one
 *
 * This product uses the NVD API but is not endorsed or certified by the NVD.
 *
 * Usage: node scripts/build-kev-index.mjs [--fetch]
 *   --fetch  download fresh NVD and EUVD data into data/raw first (about 4 minutes: NVD allows
 *            5 requests per 30 seconds without a key)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'data/raw');
const { compactCve, buildIndex } = await import(join(ROOT, 'app/src/engine/kevindex.js'));

const NVD = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const EUVD_DUMP = 'https://euvdservices.enisa.europa.eu/api/kev/dump';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fetchJson = async (url) => {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'cra-desk-index-builder' } });
    if (res.ok) return res.json();
    if (res.status === 403 || res.status === 429 || res.status >= 500) {
      await sleep(10000 * attempt);
      continue;
    }
    throw new Error(`${url} -> HTTP ${res.status}`);
  }
  throw new Error(`${url} kept failing`);
};

const fresh = process.argv.includes('--fetch');
mkdirSync(join(RAW, 'nvd/cve'), { recursive: true });
mkdirSync(join(RAW, 'euvd'), { recursive: true });

if (fresh) {
  console.log('Fetching NVD hasKev ...');
  const pages = [];
  let start = 0;
  for (;;) {
    const page = await fetchJson(`${NVD}?hasKev&resultsPerPage=2000&startIndex=${start}`);
    pages.push(...page.vulnerabilities);
    start += page.resultsPerPage;
    if (start >= page.totalResults) {
      writeFileSync(join(RAW, 'nvd/haskev-0.json'), JSON.stringify({ ...page, startIndex: 0, resultsPerPage: pages.length, vulnerabilities: pages }));
      break;
    }
    await sleep(6500);
  }
  console.log('Fetching the EUVD exploited list ...');
  writeFileSync(join(RAW, 'euvd/kev-dump.json'), JSON.stringify(await fetchJson(EUVD_DUMP)));
}

const nvdAll = JSON.parse(readFileSync(join(RAW, 'nvd/haskev-0.json'), 'utf8'));
const euvd = JSON.parse(readFileSync(join(RAW, 'euvd/kev-dump.json'), 'utf8'));
const inNvd = new Set(nvdAll.vulnerabilities.map((v) => v.cve.id));
const euvdDates = new Map(euvd.map((e) => [e.cveId, e.dateAdded]));

const compacted = nvdAll.vulnerabilities.map((v) => compactCve(v.cve));
const euOnly = euvd.filter((e) => e.cveId && !inNvd.has(e.cveId));
console.log(`NVD hasKev: ${inNvd.size} CVEs. EUVD entries not in it: ${euOnly.length}.`);
for (const e of euOnly) {
  const file = join(RAW, 'nvd/cve', `${e.cveId}.json`);
  if (!existsSync(file)) {
    if (!fresh) {
      console.log(`  ${e.cveId}: not cached; run with --fetch to include it`);
      continue;
    }
    writeFileSync(file, JSON.stringify(await fetchJson(`${NVD}?cveId=${e.cveId}`)));
    await sleep(6500);
  }
  const rec = JSON.parse(readFileSync(file, 'utf8'));
  const cve = rec.vulnerabilities && rec.vulnerabilities[0] && rec.vulnerabilities[0].cve;
  if (cve) compacted.push(compactCve(cve, { dateAdded: euvdDates.get(e.cveId) }));
  else compacted.push({ c: e.cveId, d: euvdDates.get(e.cveId), byProduct: {}, noProducts: true });
}

const index = buildIndex(compacted, { builtAt: new Date(nvdAll.timestamp + 'Z').toISOString(), source: 'NVD CVE API 2.0 (hasKev) and the EUVD exploited list' });
const out = join(ROOT, 'app/src/data/kev-index.json');
writeFileSync(out, JSON.stringify(index));
console.log(`Wrote ${out}: ${index.count} CVEs, ${Object.keys(index.byProduct).length} products, ${index.unanalysed.length} without product data, ${(JSON.stringify(index).length / 1024).toFixed(0)} KiB.`);
