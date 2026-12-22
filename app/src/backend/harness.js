// Development test harness: lets scripts/harness.sh drive the same backend functions the admin
// page, the case panel, the CRA overview and Rovo call, so the golden journey can be tested end to
// end on a real site without a browser.
//
// It is inert unless the CRA_HARNESS_KEY environment variable is set (forge variables set --encrypt) and
// the caller sends the same key in the x-cra-harness header; otherwise it answers 404 to everyone. A web
// trigger also has no URL until the developer creates one with the Forge CLI for one installation. The key
// is set in development. It was set in production only while our own demo site ran the production build for
// the demo film; a variable covers every installation of its environment, so it is unset in production
// (and production redeployed) before judging. See BLOCKERS.md.
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { __requestAtlassianAsApp } from '@forge/api';
import { adminStatus, saveOrganisation, startAdminJob, previewGate } from './admin.js';
import { getConfig, getJob, getCaseDoc, getReporting, getSyncState, wipeAllStorage } from './store.js';
import { issueRef } from './cases.js';
import { runReminders } from './reminders.js';
import { startJob } from './jobs.js';
import { getOverview, checkNow } from './overview.js';
import * as panel from './panel.js';
import * as actions from './actions.js';

const header = (req, name) => {
  const k = Object.keys(req.headers || {}).find((h) => h.toLowerCase() === name);
  return k ? String([].concat(req.headers[k])[0] ?? '') : '';
};

function sameSecret(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const PANEL = new Set(['getCase', 'getDraft', 'decide', 'undoDecision', 'planFix', 'recordAwareness', 'withdrawNotification', 'recordSubmission', 'undoSubmission', 'saveField', 'revertField', 'recordFixAvailable', 'undoFix', 'linkEvidence', 'getReply', 'sendReply', 'dismissSuggestion', 'closeCase', 'reopenCase']);
const ACTIONS = {
  'check-exposure': actions.checkExposure,
  'release-gate': actions.releaseGateAction,
  'list-deadlines': actions.listDeadlines,
  'get-case': actions.getCaseAction,
  'find-cases': actions.findCases,
  'draft-srp-fields': actions.draftFields,
  'save-field-draft': actions.saveFieldDraft,
  'record-decision': actions.recordDecision,
  'link-evidence': actions.linkEvidenceAction,
  'plan-fix': actions.planFixAction,
};

const OPS = {
  status: () => adminStatus(),
  config: () => getConfig(),
  org: (b) => saveOrganisation(b.org || {}, b.accountId),
  job: (b) => startAdminJob({ type: b.type, payload: b.payload || {} }, b.accountId),
  // Starts a no-op job: answers once the job queue accepts pushes (new installs take a minute or two).
  'queue-ping': async () => ({ jobId: await startJob('ping', {}, null) }),
  'job-status': (b) => getJob(b.id),
  gate: (b) => previewGate({ sbomText: b.sbomText }),
  overview: () => getOverview(),
  'check-now': (b) => checkNow({ accountId: b.accountId }),
  sync: () => getSyncState(),
  reporting: () => getReporting(),
  reminders: (b) => runReminders({ now: b.now ? new Date(b.now) : new Date() }),
  doc: async (b) => getCaseDoc((await issueRef(b.issueKey)).id),
  panel: async (b) => {
    if (!PANEL.has(b.fn)) throw new Error(`unknown panel function ${b.fn}`);
    const issue = await issueRef(b.issueKey);
    return panel[b.fn]({ issueKey: issue.key, issueId: issue.id, accountId: b.accountId || null, payload: b.payload || {} });
  },
  // Raw queue push, to see the platform's full answer when a push is refused.
  'push-debug': async (b) => {
    const event = { body: { id: `ping-${Date.now().toString(36)}`, type: 'ping' } };
    if (b.concurrency) event.concurrency = { key: 'cra-jobs', limit: 1 };
    const body = { queueName: 'cra-jobs', jobId: randomUUID(), type: 'avi:forge:app:event', schema: 'ari:cloud:ecosystem::forge/app-event-2', payload: [event], time: new Date().toISOString() };
    const r = await __requestAtlassianAsApp('/webhook/queue/publish/{contextAri}/{environmentId}/{appId}/{appVersion}', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    return { status: r.status, text: (await r.text()).slice(0, 2000) };
  },
  // scripts/demo-reset.sh: clears the app's storage as an uninstall would, keeping the installation.
  'wipe-storage': (b) => {
    if (b.confirm !== 'wipe') throw new Error('send "confirm": "wipe" to delete all Early Warning storage');
    return wipeAllStorage();
  },
  // Rovo passes the action inputs plus a context; the account is the person chatting.
  action: (b) => {
    const fn = ACTIONS[b.name];
    if (!fn) throw new Error(`unknown action ${b.name}`);
    return fn({ ...(b.payload || {}), context: { accountId: b.accountId || null, ...(b.context || {}) } }, { accountId: b.accountId || null });
  },
};

const reply = (statusCode, value) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(value),
});

export async function harness(req) {
  const key = process.env.CRA_HARNESS_KEY;
  if (!key || key.length < 32 || !sameSecret(header(req, 'x-cra-harness'), key)) return reply(404, { error: 'not found' });
  let body;
  try {
    body = JSON.parse(String(req.body || '{}'));
  } catch {
    return reply(400, { error: 'body is not JSON' });
  }
  const op = OPS[body.op];
  if (!op) return reply(400, { error: `unknown op ${body.op}` });
  const started = Date.now();
  try {
    const result = await op(body);
    console.log(`harness ${body.op}${body.fn ? ` ${body.fn}` : ''}${body.name ? ` ${body.name}` : ''}: ok (${Date.now() - started} ms)`);
    return reply(200, result ?? null);
  } catch (e) {
    console.error(`harness ${body.op} failed`, e);
    return reply(500, { error: e.message, stack: String(e.stack || '').split('\n').slice(0, 6) });
  }
}
