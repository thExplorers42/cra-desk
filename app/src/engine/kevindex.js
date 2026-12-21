/**
 * A compact index of exploited vulnerabilities by product, built from NVD CVE API 2.0
 * records (CPE match criteria with version bounds). It lets the release gate and new
 * firmware versions be checked against the whole exploited list without one request
 * per CVE.
 *
 * Shape:
 *   { builtAt, source, count, byProduct: { "vendor:product": [ { c, d, n?, m: [ {v?,u?,si?,se?,ei?,ee?} ], pf? } ] } }
 *   c = CVE id, d = date added to the exploited list, n = short name,
 *   m = vulnerable CPE matches for that product; for the Linux kernel only, pf = kernel source
 *   files and a = the CNA's semver "affected" entries (exact fixed versions per branch).
 */
import { parseCpe } from './cpe.js';
import { nvdCpeMatches } from './match.js';

/** NVD source identifier of the Linux kernel CNA (kernel.org). */
export const KERNEL_CNA = '416baaa9-dc9f-4396-8d5f-8c081fb06d67';

const BOUNDS = [
  ['versionStartIncluding', 'si'],
  ['versionStartExcluding', 'se'],
  ['versionEndIncluding', 'ei'],
  ['versionEndExcluding', 'ee'],
];

/** Compact one NVD "cve" object. `noProducts` is set when it has no usable CPE match. */
export function compactCve(nvdCve, { dateAdded = null, name = null } = {}) {
  const byProduct = {};
  for (const m of nvdCpeMatches(nvdCve)) {
    if (!m.vulnerable) continue;
    const cpe = parseCpe(m.criteria);
    if (!cpe || !cpe.vendor || !cpe.product) continue;
    const key = `${cpe.vendor}:${cpe.product}`;
    const e = {};
    if (cpe.version) e.v = cpe.version;
    if (cpe.update) e.u = cpe.update;
    for (const [long, short] of BOUNDS) if (m[long]) e[short] = m[long];
    const list = (byProduct[key] = byProduct[key] || []);
    const sig = JSON.stringify(e);
    if (!list.some((x) => JSON.stringify(x) === sig)) list.push(e);
  }
  const out = { c: nvdCve.id, d: dateAdded || nvdCve.cisaExploitAdd || null, byProduct };
  if (!Object.keys(byProduct).length) {
    out.noProducts = true; // NVD has not analysed it yet: it cannot be matched by product
    return out;
  }
  const n = name || nvdCve.cisaVulnerabilityName;
  if (n) out.n = n;
  if (byProduct['linux:linux_kernel']) {
    // Keep the kernel CNA's own version data (semver entries only) and the source files:
    // the CNA publishes exact fixed versions per stable branch.
    // Only the record's own CNA block: NVD also carries ADP blocks (e.g. CISA's) whose
    // per-branch split with a default of "affected" would read as false positives.
    const files = new Set();
    const cna = [];
    for (const a of nvdCve.affected || []) {
      if (a.source !== nvdCve.sourceIdentifier) continue;
      for (const ad of a.affectedData || []) {
        for (const f of ad.programFiles || []) files.add(f);
        const versions = (ad.versions || []).filter((v) => v.versionType !== 'git').map((v) => {
          const e = { version: v.version, status: v.status };
          if (v.lessThan) e.lessThan = v.lessThan;
          if (v.lessThanOrEqual) e.lessThanOrEqual = v.lessThanOrEqual;
          if (v.versionType) e.versionType = v.versionType;
          return e;
        });
        if (versions.length) cna.push({ vendor: ad.vendor, product: ad.product, defaultStatus: ad.defaultStatus, versions });
      }
    }
    if (files.size) out.pf = [...files];
    if (cna.length) {
      out.a = cna;
      out.as = nvdCve.sourceIdentifier === KERNEL_CNA ? 'Linux' : 'CNA';
    }
  }
  return out;
}

/**
 * Build or extend an index.
 * @param {Array<object>} compacted outputs of compactCve
 * @param {object} [base] an existing index to extend (entries for the same CVE are replaced)
 */
export function buildIndex(compacted, { base = null, builtAt = new Date().toISOString(), source = 'NVD CVE API 2.0' } = {}) {
  const byProduct = base ? structuredClone(base.byProduct) : {};
  const cves = new Set(base ? base.cves || [] : []);
  const unanalysed = new Set(base ? base.unanalysed || [] : []);
  for (const item of compacted) {
    if (!item) continue;
    cves.add(item.c);
    if (item.noProducts) {
      unanalysed.add(item.c);
      continue;
    }
    unanalysed.delete(item.c);
    for (const [key, m] of Object.entries(item.byProduct)) {
      const list = (byProduct[key] = (byProduct[key] || []).filter((x) => x.c !== item.c));
      const entry = { c: item.c, d: item.d, m };
      if (item.n) entry.n = item.n;
      if (key === 'linux:linux_kernel' && item.pf) entry.pf = item.pf;
      if (key === 'linux:linux_kernel' && item.a) {
        entry.a = item.a;
        entry.as = item.as;
      }
      list.push(entry);
    }
  }
  return { builtAt, source, count: cves.size, cves: [...cves].sort(), unanalysed: [...unanalysed].sort(), byProduct };
}

/**
 * The same index entry as the two records the matcher understands: an NVD-shaped
 * "cve" object and, for the kernel, a CVE JSON 5-shaped record.
 */
export function toRecords(cpeKey, entry) {
  const nvd = { id: entry.c, configurations: [{ nodes: [{ operator: 'OR', negate: false, cpeMatch: toCpeMatches(cpeKey, entry) }] }] };
  const cve5 = entry.a
    ? { cveMetadata: { cveId: entry.c, assignerShortName: entry.as || 'CNA' }, containers: { cna: { affected: entry.a.map((x) => ({ ...x, programFiles: entry.pf || [] })) } } }
    : null;
  return { nvd, cve5 };
}

/** NVD-shaped match entries for one index entry, for assessWithCpeMatches. */
export function toCpeMatches(cpeKey, entry) {
  const [vendor, product] = cpeKey.split(':');
  return entry.m.map((e) => {
    const m = { vulnerable: true, criteria: `cpe:2.3:*:${vendor}:${product}:${e.v || '*'}:${e.u || '*'}:*:*:*:*:*:*` };
    for (const [long, short] of BOUNDS) if (e[short]) m[long] = e[short];
    return m;
  });
}

/**
 * Split an index into chunks under a byte budget (Forge KVS values are limited to
 * 240 KiB). Each chunk holds whole products. Returns [{ products: {...} }].
 */
export function chunkIndex(index, maxBytes = 200 * 1024) {
  const chunks = [];
  let cur = {};
  let size = 2;
  const keys = Object.keys(index.byProduct).sort();
  for (const k of keys) {
    const entrySize = JSON.stringify(index.byProduct[k]).length + k.length + 4;
    if (entrySize > maxBytes) {
      // a single very large product: split its CVE list
      const list = index.byProduct[k];
      let part = [];
      let partSize = 2;
      for (const e of list) {
        const s = JSON.stringify(e).length + 1;
        if (partSize + s > maxBytes && part.length) {
          chunks.push({ products: { [k]: part }, partial: true });
          part = [];
          partSize = 2;
        }
        part.push(e);
        partSize += s;
      }
      if (part.length) chunks.push({ products: { [k]: part }, partial: true });
      continue;
    }
    if (size + entrySize > maxBytes && Object.keys(cur).length) {
      chunks.push({ products: cur });
      cur = {};
      size = 2;
    }
    cur[k] = index.byProduct[k];
    size += entrySize;
  }
  if (Object.keys(cur).length) chunks.push({ products: cur });
  return chunks;
}
