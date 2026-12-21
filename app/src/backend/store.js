// Forge key-value storage: settings, firmware component index, exploited index, sync state.
import { kvs, WhereConditions } from '@forge/kvs';
import { chunkIndex } from '../engine/kevindex.js';
import snapshot from '../data/kev-index.json';

/**
 * Storage keys allow letters, digits and : . _ - # and spaces. Firmware keys carry an "@" and a
 * free-text version, so other characters are written as #<hex>#, which keeps keys unique.
 */
export const safeKeyPart = (s) => String(s).replace(/[^a-zA-Z0-9._-]/g, (c) => `#${c.codePointAt(0).toString(16)}#`);

const K = {
  config: 'config',
  firmwareList: 'fw:list',
  firmware: (id) => `fw:${safeKeyPart(id)}`,
  syncState: 'sync:state',
  indexMeta: 'kix:meta',
  indexChunk: (n) => `kix:${n}`,
  caseOf: (cve) => `case:${cve}`,
  caseDoc: (issueId) => `cdoc:${issueId}`,
  cve5: (cve) => `cve5:${cve}`,
  job: (id) => `job:${id}`,
  reporting: 'open:reporting',
  fixVersion: (versionId) => `fixver:${versionId}`,
  tours: (accountId) => `tour:${safeKeyPart(accountId)}`,
};

/* ---------------------------------------------------------------- config -- */

export async function getConfig() {
  return (await kvs.get(K.config)) || {};
}

export async function saveConfig(cfg) {
  await kvs.set(K.config, { ...cfg, updatedAt: new Date().toISOString() });
  return cfg;
}

export async function updateConfig(patch) {
  const cfg = await getConfig();
  const next = typeof patch === 'function' ? patch(cfg) : { ...cfg, ...patch };
  return saveConfig(next);
}

/* -------------------------------------------------------------- firmware -- */

/**
 * Firmware are stored compactly: components as [name, version, cpeKey, matchVersion].
 * The engine works on the expanded form.
 */
export function compactFirmware(fw) {
  return { ...fw, components: (fw.components || []).map((c) => [c.name, c.version || null, c.cpeKey || null, c.matchVersion || null]) };
}

export function expandFirmware(fw) {
  return { ...fw, components: (fw.components || []).map(([name, version, cpeKey, matchVersion]) => ({ name, version, cpeKey, matchVersion })) };
}

export async function listFirmwareIds() {
  return (await kvs.get(K.firmwareList)) || [];
}

export async function saveFirmware(fw) {
  await kvs.set(K.firmware(fw.key), compactFirmware(fw));
  const ids = await listFirmwareIds();
  if (!ids.includes(fw.key)) await kvs.set(K.firmwareList, [...ids, fw.key]);
}

export async function removeFirmware(key) {
  await kvs.delete(K.firmware(key));
  await kvs.set(K.firmwareList, (await listFirmwareIds()).filter((k) => k !== key));
}

export async function loadFirmware({ expand = true } = {}) {
  const ids = await listFirmwareIds();
  if (!ids.length) return [];
  const out = [];
  for (let i = 0; i < ids.length; i += 20) {
    const res = await kvs.batchGet(ids.slice(i, i + 20).map((key) => ({ key: K.firmware(key) })));
    for (const r of res.successfulKeys || []) out.push(expand ? expandFirmware(r.value) : r.value);
  }
  const order = new Map(ids.map((k, i) => [K.firmware(k), i]));
  return out.sort((a, b) => order.get(K.firmware(a.key)) - order.get(K.firmware(b.key)));
}

export async function getFirmware(key) {
  const v = await kvs.get(K.firmware(key));
  return v ? expandFirmware(v) : null;
}

/* --------------------------------------------------- exploited-CVE index -- */

/** Store an index in chunks (KVS values are limited to 240 KiB). */
export async function saveIndex(index) {
  const chunks = chunkIndex(index);
  const dir = {};
  chunks.forEach((c, n) => {
    for (const k of Object.keys(c.products)) (dir[k] = dir[k] || []).push(n);
  });
  for (let n = 0; n < chunks.length; n += 1) await kvs.set(K.indexChunk(n), chunks[n].products);
  const old = await kvs.get(K.indexMeta);
  await kvs.set(K.indexMeta, { builtAt: index.builtAt, source: index.source, count: index.count, unanalysed: index.unanalysed || [], chunks: chunks.length, dir, cves: index.cves || [] });
  if (old && old.chunks > chunks.length) for (let n = chunks.length; n < old.chunks; n += 1) await kvs.delete(K.indexChunk(n));
}

/**
 * The exploited index for the given products (or all of it). Falls back to the
 * snapshot bundled with the app when the nightly refresh has not run yet.
 */
export async function loadIndex(cpeKeys = null) {
  const meta = await kvs.get(K.indexMeta);
  if (!meta) {
    const byProduct = {};
    for (const k of cpeKeys || Object.keys(snapshot.byProduct)) if (snapshot.byProduct[k]) byProduct[k] = snapshot.byProduct[k];
    return { ...snapshot, byProduct, origin: 'bundled snapshot' };
  }
  const wanted = cpeKeys ? [...new Set(cpeKeys.flatMap((k) => meta.dir[k] || []))] : [...Array(meta.chunks).keys()];
  const byProduct = {};
  for (const n of wanted) {
    const products = (await kvs.get(K.indexChunk(n))) || {};
    for (const [k, list] of Object.entries(products)) {
      if (cpeKeys && !cpeKeys.includes(k)) continue;
      byProduct[k] = [...(byProduct[k] || []), ...list];
    }
  }
  return { builtAt: meta.builtAt, source: meta.source, count: meta.count, unanalysed: meta.unanalysed, cves: meta.cves, byProduct, origin: 'nightly refresh' };
}

export async function indexInfo() {
  const meta = await kvs.get(K.indexMeta);
  if (!meta) return { builtAt: snapshot.builtAt, count: snapshot.count, unanalysed: snapshot.unanalysed.length, origin: 'bundled snapshot' };
  return { builtAt: meta.builtAt, count: meta.count, unanalysed: (meta.unanalysed || []).length, origin: 'nightly refresh' };
}

/* ------------------------------------------------------------ sync state -- */

export async function getSyncState() {
  return (await kvs.get(K.syncState)) || { runs: [] };
}

export async function saveSyncState(s) {
  await kvs.set(K.syncState, s);
}

export async function getCaseKey(cveId) {
  return (await kvs.get(K.caseOf(cveId))) || null;
}

export async function setCaseKey(cveId, value) {
  await kvs.set(K.caseOf(cveId), value);
}

export async function listCaseKeys() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('case:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const r of page.results || []) out.push({ cveId: r.key.slice(5), ...r.value });
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

/** Case documents, keyed by issue id (stable when a work item moves). */
export async function getCaseDoc(issueId) {
  return (await kvs.get(K.caseDoc(issueId))) || null;
}

export async function setCaseDoc(issueId, doc) {
  await kvs.set(K.caseDoc(issueId), doc);
}

export async function getCaseDocs(issueIds) {
  const out = new Map();
  for (let i = 0; i < issueIds.length; i += 20) {
    const res = await kvs.batchGet(issueIds.slice(i, i + 20).map((id) => ({ key: K.caseDoc(id) })));
    for (const r of res.successfulKeys || []) out.set(r.key.slice(5), r.value);
  }
  return out;
}

export async function getCachedCve5(cveId) {
  return (await kvs.get(K.cve5(cveId))) || null;
}

export async function cacheCve5(cveId, record) {
  await kvs.set(K.cve5(cveId), record);
}

/* --------------------------------------------------------------- jobs -- */

export async function setJob(id, value) {
  await kvs.set(K.job(id), { ...value, updatedAt: new Date().toISOString() }, { ttl: { value: 7, unit: 'DAYS' } });
}

export async function getJob(id) {
  return (await kvs.get(K.job(id))) || null;
}

/* ------------------------------------------- cases with clocks running -- */

export async function getReporting() {
  return (await kvs.get(K.reporting)) || [];
}

/** Cases (and the product) a firmware-project version fixes: [{id, key, product}]. */
export async function getFixVersionCases(versionId) {
  return (await kvs.get(K.fixVersion(versionId))) || [];
}

export async function addFixVersionCase(versionId, entry) {
  const list = await getFixVersionCases(versionId);
  if (!list.some((x) => x.id === entry.id && x.product === entry.product)) await kvs.set(K.fixVersion(versionId), [...list, entry]);
}

/** [{id, key}] of cases with a running clock. */
export async function setReporting(list) {
  const seen = new Set();
  await kvs.set(K.reporting, list.filter((r) => r && r.id && !seen.has(r.id) && seen.add(r.id)));
}

/** Screens whose first-run tour this person has seen or skipped: ['panel', 'overview', 'admin']. */
export async function getSeenTours(accountId) {
  return (await kvs.get(K.tours(accountId))) || [];
}

export async function saveSeenTours(accountId, screens) {
  await kvs.set(K.tours(accountId), screens);
}

/* ------------------------------------------------------- demo reset only -- */

/**
 * Deletes every key this installation stored: settings, firmware, the exploited index, cases, drafts,
 * jobs. That is what uninstalling clears, without losing what an admin set on the installation (the
 * MCP tools switch). Only the development harness calls it. Works in rounds within a time budget, so
 * call it again until it answers done.
 */
export async function wipeAllStorage({ budgetMs = 15000 } = {}) {
  const started = Date.now();
  let deleted = 0;
  let retried = 0;
  while (Date.now() - started < budgetMs) {
    // Index chunks are large values, so read few at a time. Deleted keys drop out of later queries, though a
    // query can still list a key deleted a moment ago; the batch then refuses it and a plain delete (which
    // accepts a missing key) settles it.
    const page = await kvs.query().limit(20).getMany();
    const keys = (page.results || []).map((r) => r.key);
    if (!keys.length) return { deleted, retried, done: true };
    const res = await kvs.batchDelete(keys.map((key) => ({ key })));
    deleted += (res.successfulKeys || []).length;
    for (const f of res.failedKeys || []) {
      try {
        await kvs.delete(f.key);
        retried += 1;
      } catch (e) {
        throw new Error(`could not delete key ${f.key}: batch said ${f.error && f.error.code} ${f.error && f.error.message}; delete said ${e.message}`);
      }
    }
  }
  return { deleted, retried, done: false };
}
