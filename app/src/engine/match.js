/**
 * Decide whether an SBOM component falls inside the affected version ranges of a
 * vulnerability. Two data sources are supported, both public:
 *
 *  - NVD CVE API 2.0 "configurations" (CPE match criteria with version bounds)
 *  - CVE JSON 5 records from the CVE Program (the CNA's "affected" block)
 *
 * Every verdict carries the exact rule that produced it, so the UI can show
 * "kernel 5.15.189 is inside 5.11 <= v < 5.15.210 (NVD)" instead of a bare flag.
 */
import { parseCpe } from './cpe.js';
import { compareVersions, isComparable, lessThanOrEqualWildcard, branchOf } from './version.js';

export const STATUS = Object.freeze({ AFFECTED: 'affected', NOT_AFFECTED: 'not_affected', UNKNOWN: 'unknown' });

/* ------------------------------------------------------------------ NVD -- */

/** All CPE match entries in an NVD CVE item (flattened), keeping the vulnerable flag. */
export function nvdCpeMatches(nvdCve) {
  const out = [];
  for (const conf of nvdCve.configurations || []) {
    for (const node of conf.nodes || []) {
      if (node.negate) continue;
      for (const m of node.cpeMatch || []) out.push(m);
    }
  }
  return out;
}

function describeRange(m) {
  const lo = m.versionStartIncluding ? `${m.versionStartIncluding} ≤ v` : m.versionStartExcluding ? `${m.versionStartExcluding} < v` : 'v';
  const hi = m.versionEndExcluding ? ` < ${m.versionEndExcluding}` : m.versionEndIncluding ? ` ≤ ${m.versionEndIncluding}` : '';
  return `${lo}${hi}`;
}

function inRange(version, m) {
  const bounds = [m.versionStartIncluding, m.versionStartExcluding, m.versionEndIncluding, m.versionEndExcluding].filter(Boolean);
  for (const b of bounds) if (!isComparable(version, b)) return null; // cannot order
  if (m.versionStartIncluding && compareVersions(version, m.versionStartIncluding) < 0) return false;
  if (m.versionStartExcluding && compareVersions(version, m.versionStartExcluding) <= 0) return false;
  if (m.versionEndIncluding && compareVersions(version, m.versionEndIncluding) > 0) return false;
  if (m.versionEndExcluding && compareVersions(version, m.versionEndExcluding) >= 0) return false;
  return true;
}

/**
 * Evaluate one component against an NVD CVE item.
 * @param {{cpeKey:string, matchVersion:string}} component
 * @param {object} nvdCve the "cve" object of an NVD API 2.0 vulnerability
 */
export function assessWithNvd(component, nvdCve) {
  return assessWithCpeMatches(component, nvdCpeMatches(nvdCve).filter((m) => m.vulnerable), 'nvd');
}

/**
 * Evaluate one component against a list of vulnerable CPE match entries
 * (NVD shape: criteria, versionStartIncluding, ..., versionEndExcluding).
 * Used for live NVD records and for the compact exploited-product index.
 */
export function assessWithCpeMatches(component, matches, basis = 'nvd') {
  const relevant = matches
    .map((m) => ({ m, cpe: parseCpe(m.criteria) }))
    .filter((x) => x.cpe && `${x.cpe.vendor}:${x.cpe.product}` === component.cpeKey);

  if (relevant.length === 0) return null; // the source says nothing about this product
  const v = component.matchVersion;
  if (!v) return verdict(STATUS.UNKNOWN, basis, 'The SBOM gives no version for this component.');

  let undecidable = null;
  for (const { m, cpe } of relevant) {
    if (cpe.version) {
      // exact version criterion, optionally with an update such as rc1
      const exact = cpe.update ? `${cpe.version}-${cpe.update}` : cpe.version;
      if (!isComparable(v, exact)) { undecidable = m; continue; }
      if (compareVersions(v, exact) === 0) {
        return verdict(STATUS.AFFECTED, basis, `${component.name} ${v} is listed as vulnerable (${m.criteria}).`, { criteria: m.criteria });
      }
      continue;
    }
    const r = inRange(v, m);
    if (r === null) { undecidable = m; continue; }
    if (r) {
      return verdict(STATUS.AFFECTED, basis, `${component.name} ${v} is inside the affected range ${describeRange(m)}.`, {
        criteria: m.criteria,
        range: pickRange(m),
        fixedIn: m.versionEndExcluding || null,
      });
    }
  }
  if (undecidable) {
    return verdict(STATUS.UNKNOWN, basis, `${component.name} ${v} cannot be compared with the version ranges (${describeRange(undecidable)}). Check it by hand.`);
  }
  const fix = fixForBranch(v, relevant.map((x) => x.m));
  return verdict(STATUS.NOT_AFFECTED, basis, `${component.name} ${v} is outside every affected range${fix ? ` (fixed from ${fix} on this branch)` : ''}.`, { fixedIn: fix });
}

function pickRange(m) {
  const r = {};
  for (const k of ['versionStartIncluding', 'versionStartExcluding', 'versionEndIncluding', 'versionEndExcluding']) if (m[k]) r[k] = m[k];
  return r;
}

/** The versionEndExcluding of the range on the same major.minor branch, if any. */
function fixForBranch(version, matches) {
  const b = branchOf(version);
  for (const m of matches) {
    if (m.versionEndExcluding && branchOf(m.versionEndExcluding) === b) return m.versionEndExcluding;
  }
  return null;
}

/* ------------------------------------------------------------- CVE JSON 5 -- */

const PRODUCT_ALIASES = {
  // cpeKey: names a CNA may use as vendor / product in CVE JSON 5 records
  'linux:linux_kernel': { vendors: ['linux', 'the linux kernel organization'], products: ['linux', 'kernel', 'linux kernel'] },
  'openbsd:openssh': { vendors: ['openbsd'], products: ['openssh'] },
  'openssl:openssl': { vendors: ['openssl'], products: ['openssl'] },
};

function norm(s) {
  return String(s || '').toLowerCase().replace(/[_\-]+/g, ' ').trim();
}

function cnaEntryMatches(entry, component) {
  const alias = PRODUCT_ALIASES[component.cpeKey];
  const vendor = norm(entry.vendor);
  const product = norm(entry.product);
  if (Array.isArray(entry.cpes)) {
    for (const c of entry.cpes) {
      const p = parseCpe(c);
      if (p && `${p.vendor}:${p.product}` === component.cpeKey) return true;
    }
  }
  if (alias) return alias.vendors.includes(vendor) && alias.products.includes(product);
  if (!component.cpeKey) return false;
  const [cv, cp] = component.cpeKey.split(':').map(norm);
  return product === cp && (vendor === cv || vendor === 'n/a' || vendor === '');
}

/**
 * Evaluate one CVE JSON 5 "affected" entry for a version, following the schema:
 * a version entry covers [version, lessThan) or [version, lessThanOrEqual], or
 * the single version when no upper bound is given; anything not covered takes
 * defaultStatus. Git-typed ranges are skipped (they need commit ancestry).
 */
export function cve5EntryStatus(entry, version) {
  for (const ve of entry.versions || []) {
    if (ve.versionType === 'git') continue;
    const start = ve.version;
    if (start === undefined) continue;
    if (ve.lessThan || ve.lessThanOrEqual) {
      const startOk = start === '0' || (isComparable(version, start) && compareVersions(version, start) >= 0);
      if (!startOk) continue;
      let endOk;
      if (ve.lessThan) endOk = ve.lessThan === '*' || (isComparable(version, ve.lessThan) && compareVersions(version, ve.lessThan) < 0);
      else endOk = lessThanOrEqualWildcard(version, ve.lessThanOrEqual);
      if (endOk) return { status: ve.status, rule: ve };
    } else if (isComparable(version, start) && compareVersions(version, start) === 0) {
      return { status: ve.status, rule: ve };
    }
  }
  return { status: entry.defaultStatus || 'unknown', rule: null };
}

export function assessWithCve5(component, cveRecord) {
  const cna = cveRecord && cveRecord.containers && cveRecord.containers.cna;
  if (!cna) return null;
  const entries = (cna.affected || []).filter((e) => cnaEntryMatches(e, component));
  if (entries.length === 0) return null;
  const v = component.matchVersion;
  if (!v) return verdict(STATUS.UNKNOWN, 'cve5', 'The SBOM gives no version for this component.');

  const results = entries.map((e) => ({ e, ...cve5EntryStatus(e, v) }));
  const affected = results.find((r) => r.status === 'affected');
  const files = [...new Set(entries.flatMap((e) => e.programFiles || []))];
  const fixedIn = fixFromCve5(entries, v);
  if (affected) {
    const how = affected.rule
      ? describeCve5Rule(affected.rule)
      : fixedIn
        ? `below the fix for the ${branchOf(v)} branch (${fixedIn})`
        : `affected by default, and no fix is listed for the ${branchOf(v)} branch`;
    return verdict(STATUS.AFFECTED, 'cve5', `${component.name} ${v} is affected according to the ${cveRecord.cveMetadata.assignerShortName || 'CNA'} record: ${how}.`, { programFiles: files, fixedIn });
  }
  if (results.every((r) => r.status === 'unaffected')) {
    return verdict(STATUS.NOT_AFFECTED, 'cve5', `${component.name} ${v} is marked unaffected in the ${cveRecord.cveMetadata.assignerShortName || 'CNA'} record${fixedIn ? ` (fixed from ${fixedIn})` : ''}.`, { programFiles: files, fixedIn });
  }
  return verdict(STATUS.UNKNOWN, 'cve5', `The CVE record does not say whether ${component.name} ${v} is affected.`, { programFiles: files });
}

function describeCve5Rule(r) {
  if (r.lessThan) return `${r.version} ≤ v < ${r.lessThan}`;
  if (r.lessThanOrEqual) return `${r.version} ≤ v ≤ ${r.lessThanOrEqual}`;
  return `version ${r.version}`;
}

/** First "unaffected" range start on the component's branch = the fixed version. */
function fixFromCve5(entries, version) {
  const b = branchOf(version);
  for (const e of entries) {
    for (const ve of e.versions || []) {
      if (ve.status === 'unaffected' && ve.lessThanOrEqual && ve.lessThanOrEqual !== '*' && branchOf(ve.version) === b) return ve.version;
    }
  }
  return null;
}

/* ---------------------------------------------------------------- combine -- */

/**
 * Combine both sources. The Linux kernel CNA publishes precise per-branch fix
 * versions, so a CVE JSON 5 verdict from a semver-typed record wins over NVD
 * when both exist; otherwise NVD (analysed CPE ranges) is preferred.
 */
export function assessComponent(component, { nvd, cve5 } = {}) {
  const a = nvd ? assessWithNvd(component, nvd) : null;
  const b = cve5 ? assessWithCve5(component, cve5) : null;
  const preciseCna = cve5 && (cve5.containers.cna.affected || []).some((e) => (e.versions || []).some((v) => v.versionType === 'semver'));
  let primary = a && a.status !== STATUS.UNKNOWN ? a : b || a;
  if (preciseCna && b && b.status !== STATUS.UNKNOWN) primary = b;
  if (!primary) return null;
  const other = primary === a ? b : a;
  const programFiles = (b && b.programFiles) || [];
  const fixedIn = primary.fixedIn || (other && other.fixedIn) || null;
  const conflict = other && other.status !== STATUS.UNKNOWN && primary.status !== STATUS.UNKNOWN && other.status !== primary.status;
  return { ...primary, fixedIn, programFiles, corroboration: other ? { basis: other.basis, status: other.status, explanation: other.explanation } : null, conflict: Boolean(conflict) };
}

function verdict(status, basis, explanation, extra = {}) {
  return { status, basis, explanation, ...extra };
}
