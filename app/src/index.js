// Early Warning: Forge entry points. Each export is a function module in manifest.yml.
import Resolver from '@forge/resolver';
import { adminStatus, saveOrganisation, startAdminJob, jobStatus, previewGate } from './backend/admin.js';
import { runJob, startJob } from './backend/jobs.js';
import { runReminders } from './backend/reminders.js';
import { onIssueCreated, onVersionReleased } from './backend/events.js';
import * as panel from './backend/panel.js';
import * as overview from './backend/overview.js';
import * as actions from './backend/actions.js';
import { tourState, markTourSeen } from './backend/tour.js';
import { licensed } from './engine/licence.js';
import { refusal } from './backend/permissions.js';

// The admin page is one page in two places: Get started / Configure, and Jira settings > Apps.
const ADMIN_MODULES = new Set(['cra-desk-admin', 'cra-desk-settings']);

/** Admin resolvers only answer the admin page, which Jira shows to Jira admins only. */
function adminOnly(fn) {
  return async (req) => {
    if (!ADMIN_MODULES.has(req.context.moduleKey)) return { error: 'This action is only available on the Early Warning admin page.' };
    try {
      return await fn(req.payload || {}, req.context.accountId);
    } catch (e) {
      console.error('admin page', e);
      return { error: e.message };
    }
  };
}

/** Panel resolvers act on the work item the person is looking at, never on a key sent by the browser. */
function onIssue(fn) {
  return async (req) => {
    const issue = req.context.extension && req.context.extension.issue;
    if (!issue || !issue.key) throw new Error('Open a work item to use Early Warning here.');
    return fn({ issueKey: issue.key, issueId: String(issue.id), accountId: req.context.accountId, payload: req.payload || {} });
  };
}

/** Run fn only when the person asking may do this in Jira (see src/engine/access.js). */
const allowed = (need, fn) => async (req) => (await refusal(need, req.context.accountId)) || fn(req);

/** A change made in the case panel: an active licence (paid copy only) and edit access to the case project. */
const change = (fn, need = 'screen-write') => licensed(allowed(need, onIssue(fn)));

const resolver = new Resolver();
// admin page
resolver.define('adminStatus', adminOnly(() => adminStatus()));
resolver.define('saveOrganisation', licensed(adminOnly((p, accountId) => saveOrganisation(p, accountId))));
resolver.define('startJob', licensed(adminOnly((p, accountId) => startAdminJob(p, accountId))));
resolver.define('jobStatus', adminOnly((p) => jobStatus(p)));
resolver.define('previewGate', adminOnly((p) => previewGate(p)));
// issue panel
resolver.define('getCase', onIssue(panel.getCase));
resolver.define('getDraft', onIssue(panel.getDraft));
resolver.define('decide', change(panel.decide));
resolver.define('undoDecision', change(panel.undoDecision));
resolver.define('planFix', change(panel.planFix, 'screen-plan'));
resolver.define('recordAwareness', change(panel.recordAwareness));
resolver.define('withdrawNotification', change(panel.withdrawNotification));
resolver.define('recordSubmission', change(panel.recordSubmission));
resolver.define('undoSubmission', change(panel.undoSubmission));
resolver.define('saveField', change(panel.saveField));
resolver.define('revertField', change(panel.revertField));
resolver.define('recordFixAvailable', change(panel.recordFixAvailable));
resolver.define('undoFix', change(panel.undoFix));
resolver.define('linkEvidence', change(panel.linkEvidence));
resolver.define('getReply', allowed('screen-write', onIssue(panel.getReply)));
resolver.define('sendReply', change(panel.sendReply));
resolver.define('dismissSuggestion', change(panel.dismissSuggestion));
resolver.define('closeCase', change(panel.closeCase));
resolver.define('reopenCase', change(panel.reopenCase));
// queue page
resolver.define('overview', allowed('screen-read', async () => overview.getOverview()));
resolver.define('overviewCheckNow', licensed(allowed('screen-write', async (req) => overview.checkNow({ accountId: req.context.accountId }))));
resolver.define('overviewJob', allowed('screen-read', async (req) => overview.jobState(req.payload || {})));

// first-run tour, per person and screen
resolver.define('tour', async (req) => tourState({ accountId: req.context.accountId }));
resolver.define('tourSeen', async (req) => markTourSeen({ accountId: req.context.accountId, screen: req.payload && req.payload.screen }));

export const uiResolver = resolver.getDefinitions();

/** Async consumer for long jobs (setup, demo load, checks, index refresh). */
export const jobConsumer = async (event) => runJob(event);

/** Daily: refresh the exploited index, then check every firmware version. */
export const nightly = async () => {
  const id = await startJob('nightly', {}, null);
  console.log(`scheduled check queued (${id})`);
};

/** Hourly: reminders for notification stages that are due soon or overdue. */
export const hourly = async () => {
  const r = await runReminders();
  console.log(`reminders: ${r.sent} sent for ${r.cases} cases with running clocks`);
};

/** A new customer or researcher report: suggest the matching exposure case. */
export const issueCreated = async (event) => onIssueCreated(event);

/** A firmware version released in the firmware project: a corrective measure is available. */
export const versionReleased = async (event) => onVersionReleased(event);

// Rovo actions and MCP tools
export const actCheckExposure = actions.checkExposure;
export const actReleaseGate = actions.releaseGateAction;
export const actListDeadlines = actions.listDeadlines;
export const actGetCase = actions.getCaseAction;
export const actFindCases = actions.findCases;
export const actDraftFields = actions.draftFields;
export const actSaveFieldDraft = actions.saveFieldDraft;
export const actRecordDecision = actions.recordDecision;
export const actLinkEvidence = actions.linkEvidenceAction;
export const actPlanFix = actions.planFixAction;

// Development test harness (inert unless CRA_HARNESS_KEY is set; see src/backend/harness.js).
export { harness } from './backend/harness.js';
