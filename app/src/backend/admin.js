// Resolvers for the admin page "Early Warning".
import { getConfig, saveConfig, updateConfig, loadFirmware, getSyncState, indexInfo, loadIndex, getJob as readJob } from './store.js';
import { startJob, getJob } from './jobs.js';
import { ATTRIBUTION } from './sources.js';
import { parseSbom, SbomError } from '../engine/sbom.js';
import { releaseGate } from '../engine/gate.js';
import { distinctProducts } from '../engine/triage.js';
import { isValidTimeZone } from '../engine/deadlines.js';
import { EU_NAMES, toEuCode } from '../engine/eu.js';
import { findObjects, readObject } from './assets.js';

export function siteUrlPath(cfg) {
  return cfg.projects && cfg.projects.service ? `/jira/servicedesk/projects/${cfg.projects.service.key}/queues` : null;
}

export async function adminStatus() {
  const cfg = await getConfig();
  const firmware = await loadFirmware({ expand: false });
  const sync = await getSyncState();
  let products = [];
  if (cfg.assets) {
    try {
      products = (await findObjects(cfg.assets, 'product')).map((o) => readObject(cfg.assets, 'product', o)).map((p) => ({ name: p.label, objectKey: p.objectKey, productType: p.productType || null }));
    } catch (e) {
      console.warn(`products: ${e.message}`);
    }
  }
  let lastJob = cfg.lastJobId ? await readJob(cfg.lastJobId) : null;
  if (lastJob && lastJob.state !== 'queued' && lastJob.state !== 'running' && Date.now() - Date.parse(lastJob.finishedAt || lastJob.updatedAt || 0) > 10 * 60 * 1000) lastJob = null;
  return {
    lastJob,
    setupDone: Boolean(cfg.setupDone),
    demoLoaded: Boolean(cfg.demoLoaded),
    projects: cfg.projects || null,
    assets: cfg.assets ? { schemaId: cfg.assets.schemaId, schemaKey: cfg.assets.schemaKey } : null,
    fieldsFound: Boolean(cfg.fields && cfg.fields.status && cfg.fields.deadline),
    organisation: cfg.organisation || null,
    since: (cfg.sync && cfg.sync.since) || '2026-09-11',
    firmware: firmware.map((f) => ({
      key: f.key,
      product: f.product,
      version: f.version,
      status: f.status,
      markets: f.markets || [],
      kernel: f.kernel,
      builtFrom: f.builtFrom,
      sbomStats: f.sbomStats,
      objectKey: f.objectKey,
      demo: f.demo,
    })),
    products,
    lastRuns: (sync.runs || []).slice(0, 5).map((r) => ({
      at: r.at,
      trigger: r.trigger,
      since: r.since,
      exploited: r.exploited,
      candidates: r.candidates,
      touching: r.touching,
      created: r.created,
      updated: r.updated,
      notAffectedByVersion: r.notAffectedByVersion,
      sources: r.sources,
      errors: r.errors,
      byMonth: r.byMonth || null,
      index: r.index || null,
    })),
    index: await indexInfo(),
    memberStates: Object.entries(EU_NAMES).map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name)),
    attribution: ATTRIBUTION,
  };
}

export async function saveOrganisation(payload, accountId) {
  const cfg = await getConfig();
  const org = { ...(cfg.organisation || {}) };
  if (payload.manufacturer !== undefined) org.manufacturer = String(payload.manufacturer || '').trim().slice(0, 200);
  if (payload.mainEstablishment !== undefined) {
    const code = toEuCode(payload.mainEstablishment);
    if (payload.mainEstablishment && !code) throw new Error('Choose an EU Member State for the main establishment.');
    org.mainEstablishment = code;
  }
  if (payload.timeZone !== undefined) {
    if (!isValidTimeZone(payload.timeZone)) throw new Error('Choose a valid time zone, for example Europe/Berlin.');
    org.timeZone = payload.timeZone;
  }
  if (payload.primaryRep !== undefined) org.primaryRep = payload.primaryRep || null;
  if (payload.backupRep !== undefined) org.backupRep = payload.backupRep || null;
  cfg.organisation = org;
  if (payload.since !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.since)) throw new Error('The start date must look like 2026-09-11.');
    cfg.sync = { ...(cfg.sync || {}), since: payload.since };
  }
  cfg.organisationUpdatedBy = accountId || null;
  await saveConfig(cfg);
  return org;
}

const JOB_TYPES = new Set(['setup', 'demo', 'check', 'refresh-index', 'add-firmware']);

export async function startAdminJob({ type, payload = {} }, accountId) {
  if (!JOB_TYPES.has(type)) throw new Error('Unknown action.');
  const cfg = await getConfig();
  if (type !== 'setup' && !cfg.setupDone) throw new Error('Run setup first.');
  if (type === 'add-firmware') {
    const productName = String(payload.productName || '').trim();
    const version = String(payload.version || '').trim();
    if (!productName || !version) throw new Error('Choose a product and enter a firmware version.');
    if (!payload.sbomText) throw new Error('Choose an SBOM file (CycloneDX or SPDX JSON).');
    const sbom = parseSbom(payload.sbomText); // fail fast with a plain message
    if (!sbom.components.length) throw new Error('The SBOM lists no components.');
    payload.markets = (payload.markets || []).map(toEuCode).filter(Boolean);
    payload.productName = productName;
    payload.version = version;
    if (payload.newProduct && !['Default', 'Important', 'Critical'].includes(payload.productType)) payload.productType = 'Default';
  }
  const jobId = await startJob(type, payload, accountId, { beforePush: (id) => updateConfig((c) => ({ ...c, lastJobId: id })) });
  return { jobId };
}

export async function jobStatus({ id }) {
  return getJob(id);
}

/** Release gate preview for an SBOM file chosen on the admin page. */
export async function previewGate({ sbomText }) {
  let sbom;
  try {
    sbom = parseSbom(sbomText);
  } catch (e) {
    if (e instanceof SbomError) return { error: e.message };
    throw e;
  }
  const keys = distinctProducts(sbom.components).map((p) => p.cpeKey);
  const index = await loadIndex(keys);
  const gate = releaseGate(sbom, index);
  console.log(`release gate (admin page): ${gate.result}, ${gate.findings.length} findings, ${gate.review.length} to review`);
  return { ...gate, origin: index.origin };
}
