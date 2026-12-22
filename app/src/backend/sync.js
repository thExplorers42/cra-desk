// The check: exploited lists -> candidates -> verdicts per firmware -> exposure cases.
// Nothing here starts a legal clock. Cases open as "Needs assessment".
import { getEuvdExploited, getCisaKev, getNvdCve, getCveRecord, getNvdKevPage } from './sources.js';
import { getConfig, loadFirmware, loadIndex, saveIndex, getSyncState, saveSyncState, getCachedCve5, cacheCve5 } from './store.js';
import { analyseCve, distinctProducts, oldestListedFirst } from '../engine/triage.js';
import { compactCve, buildIndex, toCpeMatches } from '../engine/kevindex.js';
import { newCaseDoc, createCaseIssue, announceCase, saveCase, loadCase, rememberCase, caseForCve, analysisForDoc, LISTED_BY } from './cases.js';
import { addTrail } from '../engine/casework.js';
import { addedByMonth } from '../engine/progress.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NVD_PAUSE_MS = 6500; // NVD allows 5 requests per 30 seconds without an API key
const MAX_NVD_LOOKUPS_PER_RUN = 12;

/** Merge the EUVD exploited list and CISA KEV into one signal per CVE. */
export async function readSignals(result) {
  const signals = new Map();
  try {
    const euvd = await getEuvdExploited();
    result.sources.euvd = { ok: true, entries: euvd.length };
    for (const e of euvd) {
      if (!e.cveId) continue;
      signals.set(e.cveId, {
        cveId: e.cveId,
        euvdId: e.euvdId || null,
        dateAdded: e.dateAdded || null,
        listedBy: (e.sources || []).map((s) => LISTED_BY[s] || s),
        vendorProject: e.vendorProject || null,
        product: e.product || null,
      });
    }
  } catch (e) {
    result.sources.euvd = { ok: false, error: e.message };
  }
  try {
    const kev = await getCisaKev();
    result.sources.cisaKev = { ok: true, entries: kev.vulnerabilities.length, catalogVersion: kev.catalogVersion || null };
    for (const v of kev.vulnerabilities) {
      const s = signals.get(v.cveID) || { cveId: v.cveID, euvdId: null, dateAdded: null, listedBy: [] };
      if (!s.listedBy.includes('CISA KEV')) s.listedBy.unshift('CISA KEV');
      s.dateAdded = !s.dateAdded || v.dateAdded < s.dateAdded ? v.dateAdded : s.dateAdded;
      s.vendorProject = v.vendorProject;
      s.product = v.product;
      s.name = v.vulnerabilityName;
      s.description = v.shortDescription;
      signals.set(v.cveID, s);
    }
  } catch (e) {
    result.sources.cisaKev = { ok: false, error: e.message };
  }
  return signals;
}

function fingerprint(rows) {
  return JSON.stringify(rows.map((r) => [r.firmwareKey, r.shipped, r.verdict.status, r.verdict.fixedIn, r.suggestion && r.suggestion.status, r.suggestion && r.suggestion.justification]));
}

/**
 * Run the check.
 * @param {{trigger?:string, by?:string|null, report?:Function, only?:string[]}} opts only = restrict to these CVE ids
 */
export async function runCheck({ trigger = 'manual', by = null, report = async () => {}, only = null } = {}) {
  const cfg = await getConfig();
  if (!cfg.setupDone) return { skipped: 'Setup has not run yet.' };
  const firmware = await loadFirmware();
  if (!firmware.length) return { skipped: 'No firmware versions yet. Add a firmware version, or load the example products.' };
  const examples = new Set(firmware.filter((f) => f.demo).map((f) => f.key));
  const since = (cfg.sync && cfg.sync.since) || '2026-09-11';
  const result = {
    at: new Date().toISOString(),
    trigger,
    by,
    since,
    firmware: firmware.length,
    sources: {},
    exploited: 0,
    candidates: 0,
    nvdLookups: 0,
    touching: [],
    created: [],
    updated: [],
    unchanged: [],
    notAffectedByVersion: [],
    errors: [],
  };

  const signals = await readSignals(result);
  if (!signals.size) throw new Error('Neither exploited list could be read. Try again later.');
  result.exploited = signals.size;
  result.byMonth = addedByMonth([...signals.values()].map((s) => s.dateAdded));
  await report(`Read the exploited lists: ${signals.size} CVEs (EUVD ${result.sources.euvd && result.sources.euvd.ok ? 'ok' : 'unavailable'}, CISA KEV ${result.sources.cisaKev && result.sources.cisaKev.ok ? 'ok' : 'unavailable'})`);

  let candidates = [...signals.values()].filter((s) => s.dateAdded && s.dateAdded >= since).sort(oldestListedFirst);
  if (only) candidates = candidates.filter((s) => only.includes(s.cveId));
  result.candidates = candidates.length;

  // Which exploited CVEs name a product we ship? The index answers without one request per CVE.
  const cpeKeys = [...new Set(firmware.flatMap((f) => distinctProducts(f.components).map((p) => p.cpeKey)))];
  const index = await loadIndex(cpeKeys);
  result.index = { builtAt: index.builtAt, origin: index.origin, count: index.count };
  const touching = new Map();
  const add = (cve, hit) => {
    if (!touching.has(cve)) touching.set(cve, []);
    touching.get(cve).push(hit);
  };
  for (const [k, list] of Object.entries(index.byProduct)) for (const e of list) add(e.c, { cpeKey: k, entry: e });

  const indexed = new Set(index.cves || []);
  const unknown = candidates.filter((s) => !indexed.has(s.cveId)).slice(0, MAX_NVD_LOOKUPS_PER_RUN);
  for (const s of unknown) {
    try {
      const nvd = await getNvdCve(s.cveId);
      result.nvdLookups += 1;
      if (nvd) {
        const c = compactCve(nvd, { dateAdded: s.dateAdded });
        for (const [k, m] of Object.entries(c.byProduct)) if (cpeKeys.includes(k)) add(s.cveId, { cpeKey: k, entry: { c: c.c, d: c.d, m, pf: c.pf, a: c.a, as: c.as } });
      }
    } catch (e) {
      result.errors.push(`${s.cveId}: NVD lookup failed (${e.message})`);
    }
    await sleep(NVD_PAUSE_MS);
  }
  await report(`${candidates.length} exploited CVEs added since ${since}; ${candidates.filter((s) => touching.has(s.cveId)).length} name a product in your firmware`);

  for (const s of candidates) {
    const hits = touching.get(s.cveId);
    if (!hits) continue;
    const nvd = { id: s.cveId, configurations: [{ nodes: [{ operator: 'OR', negate: false, cpeMatch: hits.flatMap((h) => toCpeMatches(h.cpeKey, h.entry)) }] }] };
    let cve5 = await getCachedCve5(s.cveId);
    if (!cve5) {
      try {
        cve5 = await getCveRecord(s.cveId);
        if (cve5) await cacheCve5(s.cveId, cve5);
      } catch (e) {
        result.errors.push(`${s.cveId}: CVE record not available (${e.message}); NVD ranges used alone`);
      }
    }
    const analysis = analyseCve({
      signal: { cveId: s.cveId, euvdId: s.euvdId, dateAdded: s.dateAdded, vendorProject: s.vendorProject, product: s.product, name: s.name, description: s.description },
      nvd,
      cve5,
      firmware,
    });
    if (!analysis.relevant) continue;
    if (!analysis.needsCase) {
      result.notAffectedByVersion.push(s.cveId);
      continue;
    }
    result.touching.push(s.cveId);
    const sources = { cna: Boolean(cve5), cnaName: cve5 ? cve5.cveMetadata.assignerShortName : null, nvd: true, index: index.origin };
    try {
      const existing = await caseForCve(s.cveId);
      const doc = existing ? await loadCase(existing) : null;
      if (!doc) {
        const fresh = newCaseDoc({ analysis, signal: s, vuln: { cvss: cve5 && cve5.cvss }, sources });
        const issue = await createCaseIssue(cfg, fresh);
        await rememberCase(s.cveId, issue);
        // The example products are for trying the app, so their cases notify nobody.
        const real = fresh.analysis.rows.some((r) => r.shipped && r.verdict.status !== 'not_affected' && !examples.has(r.firmwareKey));
        if (real && await announceCase(cfg, issue, fresh).catch((e) => console.warn(`new case notice on ${issue.key}: ${e.message}`))) addTrail(fresh, null, 'The primary representative was notified of the new case.');
        await saveCase(cfg, issue, fresh);
        result.created.push(issue.key);
        await report(`Opened ${issue.key}: ${analysis.title}`);
      } else if (fingerprint(doc.analysis.rows) !== fingerprint(analysis.rows)) {
        doc.analysis = analysisForDoc(analysis, sources);
        addTrail(doc, null, 'Checked again: the verdicts changed (new firmware, a status change or new vulnerability data). Decisions already recorded are kept.');
        await saveCase(cfg, existing, doc);
        result.updated.push(existing.key);
      } else {
        result.unchanged.push(existing.key);
      }
    } catch (e) {
      result.errors.push(`${s.cveId}: could not open or update the case (${e.message})`);
      console.error(`case for ${s.cveId}`, e);
    }
  }

  const state = await getSyncState();
  state.runs = [result, ...(state.runs || [])].slice(0, 10);
  state.lastCheckAt = result.at;
  await saveSyncState(state);
  console.log(`Early Warning check (${trigger}): ${result.exploited} exploited, ${result.candidates} since ${since}, cases created ${result.created.join(',') || 'none'}, updated ${result.updated.join(',') || 'none'}, errors ${result.errors.length}`);
  return result;
}

/** Rebuild the exploited-CVE index from NVD (every CVE flagged as known exploited) plus EU-only entries. */
export async function refreshIndex({ report = async () => {} } = {}) {
  const compacted = [];
  let start = 0;
  let total = Infinity;
  let timestamp = null;
  while (start < total) {
    const page = await getNvdKevPage(start, 500);
    total = page.totalResults;
    timestamp = page.timestamp;
    for (const v of page.vulnerabilities || []) compacted.push(compactCve(v.cve));
    start += page.resultsPerPage || 500;
    await report(`Read ${Math.min(start, total)} of ${total} exploited CVEs from NVD`);
    if (start < total) await sleep(NVD_PAUSE_MS);
  }
  const prev = await loadIndex();
  const prevByCve = new Map();
  for (const [k, list] of Object.entries(prev.byProduct || {})) {
    for (const e of list) {
      const c = prevByCve.get(e.c) || { c: e.c, d: e.d, n: e.n, byProduct: {} };
      c.byProduct[k] = e.m;
      if (e.pf) c.pf = e.pf;
      if (e.a) {
        c.a = e.a;
        c.as = e.as;
      }
      prevByCve.set(e.c, c);
    }
  }
  let euOnlyFetched = 0;
  try {
    const euvd = await getEuvdExploited();
    const inNvd = new Set(compacted.map((c) => c.c));
    for (const e of euvd.filter((x) => x.cveId && !inNvd.has(x.cveId))) {
      if (prevByCve.has(e.cveId)) {
        compacted.push(prevByCve.get(e.cveId));
        continue;
      }
      if (euOnlyFetched >= MAX_NVD_LOOKUPS_PER_RUN) {
        compacted.push({ c: e.cveId, d: e.dateAdded, byProduct: {}, noProducts: true });
        continue;
      }
      await sleep(NVD_PAUSE_MS);
      euOnlyFetched += 1;
      const nvd = await getNvdCve(e.cveId).catch(() => null);
      compacted.push(nvd ? compactCve(nvd, { dateAdded: e.dateAdded }) : { c: e.cveId, d: e.dateAdded, byProduct: {}, noProducts: true });
    }
  } catch (e) {
    console.warn(`EU-only entries skipped: ${e.message}`);
  }
  const builtAt = timestamp ? new Date(/Z$/.test(timestamp) ? timestamp : `${timestamp}Z`).toISOString() : new Date().toISOString();
  const index = buildIndex(compacted, { builtAt, source: 'NVD CVE API 2.0 (hasKev) and the EUVD exploited list' });
  await saveIndex(index);
  await report(`Exploited index rebuilt: ${index.count} CVEs, ${Object.keys(index.byProduct).length} products`);
  console.log(`Early Warning index refresh: ${index.count} CVEs, ${index.unanalysed.length} without product data, EU-only lookups ${euOnlyFetched}`);
  return { count: index.count, products: Object.keys(index.byProduct).length, unanalysed: index.unanalysed.length, builtAt };
}
