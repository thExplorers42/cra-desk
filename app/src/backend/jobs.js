// Long work runs in an async consumer (up to 15 minutes) and reports progress to
// storage, where the admin page reads it.
import { Queue } from '@forge/events';
import { setJob, getJob } from './store.js';
import { runSetup } from './setup.js';
import { loadDemoProductLine, upsertFirmware, ensureProduct } from './productline.js';
import { runCheck, refreshIndex } from './sync.js';
import { getConfig } from './store.js';
import { parseSbom } from '../engine/sbom.js';

const queue = new Queue({ key: 'cra-jobs' });

export const QUEUE_NOT_READY = 'CRA Desk is still starting on this site: its job queue is not ready yet. Try again in a minute.';

/**
 * Push with retries. Right after an install or an update the platform can answer "No consumer found"
 * (HTTP 400) for a minute or two; @forge/events reports that only as "400 Bad Request".
 */
async function pushWithRetry(event, delays = [1000, 2000, 3000, 5000]) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await queue.push(event);
    } catch (e) {
      const transient = /^(400|429|5\d\d)\b/.test(String(e.message)) || /No consumer found|rate limit/i.test(String(e.message));
      if (!transient || attempt >= delays.length) throw e;
      console.warn(`queue push: ${e.message}; retrying in ${delays[attempt]} ms`);
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}

export async function startJob(type, payload = {}, by = null, { beforePush } = {}) {
  const id = `${type}-${Date.now().toString(36)}`;
  await setJob(id, { id, type, state: 'queued', steps: [], by, startedAt: new Date().toISOString() });
  if (beforePush) await beforePush(id);
  try {
    await pushWithRetry({ body: { id, type, payload, by }, concurrency: { key: 'cra-jobs', limit: 1 } });
  } catch (e) {
    console.error(`job ${id} could not be queued`, e);
    await setJob(id, { id, type, state: 'failed', steps: [], by, startedAt: new Date().toISOString(), finishedAt: new Date().toISOString(), error: QUEUE_NOT_READY });
    throw new Error(QUEUE_NOT_READY);
  }
  return id;
}

export { getJob };

function summarise(type, r) {
  if (type === 'setup') {
    const key = r && r.projects && r.projects.service ? r.projects.service.key : 'the service project';
    return { text: `Setup complete. JSM gives every new service project two SLAs, "Time to first response" and "Time to resolution". They are not CRA deadlines: CRA Desk's clocks are in the case panel, the CRA next deadline field and the CRA overview. If the SLAs distract, remove them in ${key} under Space settings › SLAs.` };
  }
  if (!r) return null;
  if (type === 'check' || type === 'demo' || type === 'nightly') {
    const c = r.check || r;
    if (c.skipped) return { text: c.skipped };
    return {
      text: `${c.created.length} case${c.created.length === 1 ? '' : 's'} opened, ${c.updated.length} updated, ${c.unchanged.length} unchanged. ${c.candidates} exploited CVEs added since ${c.since} were checked against ${c.firmware} firmware versions.`,
      created: c.created,
      updated: c.updated,
      errors: c.errors,
    };
  }
  if (type === 'refresh-index') return { text: `Exploited index rebuilt: ${r.count} CVEs (${r.unanalysed} without product data in NVD).` };
  if (type === 'add-firmware') return { text: `${r.product} ${r.version} added (${r.sbomStats.total} packages, ${r.sbomStats.identified} with an identifier).` };
  return null;
}

/** Consumer for the "cra-jobs" queue. */
export async function runJob(event) {
  const { id, type, payload = {}, by } = event.body || {};
  const steps = [];
  const startedAt = new Date().toISOString();
  const report = async (msg) => {
    steps.push({ at: new Date().toISOString(), msg });
    await setJob(id, { id, type, state: 'running', steps, by, startedAt });
  };
  console.log(`job ${id} started`);
  try {
    let result;
    if (type === 'ping') {
      result = null;
    } else if (type === 'setup') {
      await runSetup({ accountId: by, serviceKey: payload.serviceKey, firmwareKey: payload.firmwareKey, report });
    } else if (type === 'demo') {
      await loadDemoProductLine({ report });
      result = { check: await runCheck({ trigger: 'after demo load', by, report }) };
    } else if (type === 'check') {
      result = await runCheck({ trigger: payload.trigger || 'manual', by, report });
    } else if (type === 'refresh-index') {
      result = await refreshIndex({ report });
    } else if (type === 'nightly') {
      try {
        await refreshIndex({ report });
      } catch (e) {
        await report(`Index refresh failed (${e.message}); checking with the stored index`);
      }
      result = { check: await runCheck({ trigger: 'scheduled', by: null, report }) };
    } else if (type === 'add-firmware') {
      const cfg = await getConfig();
      const sbom = parseSbom(payload.sbomText);
      if (payload.newProduct) {
        await ensureProduct(cfg, payload.productName, payload.productType);
        await report(`Product ${payload.productName} ready in Assets`);
      }
      result = await upsertFirmware(cfg, { productName: payload.productName, version: payload.version, status: payload.status, markets: payload.markets || [], sbom, builtFrom: payload.builtFrom || 'Uploaded SBOM' });
      await report(`${payload.productName} ${payload.version} saved in Assets`);
      result.check = await runCheck({ trigger: `new firmware ${payload.productName} ${payload.version}`, by, report });
      result = { ...result, components: undefined };
    } else {
      throw new Error(`Unknown job type ${type}`);
    }
    await setJob(id, { id, type, state: 'done', steps, by, startedAt, finishedAt: new Date().toISOString(), summary: summarise(type, result) });
    console.log(`job ${id} done`);
  } catch (e) {
    console.error(`job ${id} failed`, e);
    await setJob(id, { id, type, state: 'failed', steps, by, startedAt, finishedAt: new Date().toISOString(), error: e.message });
  }
}
