// One-click setup. Every step checks what already exists, so running setup again
// continues where it stopped and never duplicates anything.
import { getAppContext } from '@forge/api';
import { jira, jiraOrNull, route, EXPERIMENTAL } from './jira.js';
import { getConfig, saveConfig } from './store.js';
import { ensureAssetsModel, getWorkspaceId, ASSETS_NEEDED } from './assets.js';

export class SetupError extends Error {}

// A customer service desk fits a product maker's vulnerability intake best (customers and researchers
// report problems with products); the IT and business desks are fallbacks on sites without it.
const SERVICE_TEMPLATES = [
  'com.atlassian.servicedesk:simplified-external-service-desk',
  'com.atlassian.servicedesk:simplified-general-service-desk-it',
  'com.atlassian.servicedesk:simplified-general-service-desk-business',
  'com.atlassian.servicedesk:simplified-it-service-management',
];
const SOFTWARE_TEMPLATES = ['com.pyxis.greenhopper.jira:gh-simplified-kanban-classic', 'com.pyxis.greenhopper.jira:gh-simplified-scrum-classic'];

export const REQUEST_TYPE = {
  name: 'Exposure case',
  description: 'An exploited vulnerability that touches firmware you ship. Opened by Early Warning.',
  helpText: 'Internal: opened by Early Warning. Not shown on the portal.',
};

const DEFAULTS = {
  service: { key: 'CRA', name: 'CRA vulnerability desk' },
  firmware: { key: 'CRA2', name: 'CRA firmware releases' },
};

/** The Assets workspace, checked before anything is created, so a site without Assets is left untouched. */
async function assetsWorkspace(cfg) {
  if (cfg.assets && cfg.assets.workspaceId) return cfg.assets.workspaceId;
  try {
    return await getWorkspaceId();
  } catch (e) {
    if (e.status === 429 || e.status >= 500) throw e; // a passing problem, not a missing product
    throw new SetupError(`${ASSETS_NEEDED} Nothing was created.`);
  }
}

function validKey(k) {
  return /^[A-Z][A-Z0-9]{1,9}$/.test(k);
}

/** Find the two app-owned custom fields by their module keys. */
export async function findAppFields() {
  const { appAri } = getAppContext();
  const appId = String(appAri).split('/').pop();
  const fields = await jira('GET', route`/rest/api/3/field`);
  const mine = (moduleKey) => fields.find((f) => f.schema && typeof f.schema.custom === 'string' && f.schema.custom.includes(appId) && f.schema.custom.endsWith(`/static/${moduleKey}`));
  const status = mine('cra-status');
  const deadline = mine('cra-next-deadline');
  const requestType = fields.find((f) => f.schema && f.schema.custom === 'com.atlassian.servicedesk:vp-origin');
  if (!requestType) throw new SetupError('Jira Service Management is needed on this site.');
  return { status: status ? status.id : null, deadline: deadline ? deadline.id : null, requestType: requestType.id };
}

async function projectById(id) {
  return id ? jiraOrNull('GET', route`/rest/api/3/project/${id}?expand=issueTypes`) : null;
}

async function ensureProject({ known, key, name, typeKey, templates, leadAccountId, description, role }) {
  const existing = await projectById(known && known.id);
  if (existing) return existing;
  const byKey = await jiraOrNull('GET', route`/rest/api/3/project/${key}?expand=issueTypes`);
  if (byKey) {
    const marker = await jiraOrNull('GET', route`/rest/api/3/project/${byKey.id}/properties/cra-desk`);
    if (marker && marker.value && marker.value.role === role) return byKey; // ours, from an earlier setup
    throw new SetupError(`A project with key ${key} already exists and was not created by Early Warning. Choose another key.`);
  }
  let lastError;
  for (const template of templates) {
    try {
      const created = await jira('POST', route`/rest/api/3/project`, {
        key,
        name,
        projectTypeKey: typeKey,
        projectTemplateKey: template,
        leadAccountId,
        assigneeType: 'UNASSIGNED',
        description,
      });
      await jira('PUT', route`/rest/api/3/project/${created.id}/properties/cra-desk`, { role, template, createdAt: new Date().toISOString() });
      return jira('GET', route`/rest/api/3/project/${created.id}?expand=issueTypes`);
    } catch (e) {
      lastError = e;
      if (![400, 404, 409, 422].includes(e.status)) throw e; // try the next template
    }
  }
  throw new SetupError(`Could not create project ${key}: ${lastError ? lastError.message : 'no template worked'}`);
}

async function findServiceDesk(projectId) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    let start = 0;
    for (;;) {
      const page = await jira('GET', route`/rest/servicedeskapi/servicedesk?start=${start}&limit=50`);
      const sd = (page.values || []).find((s) => String(s.projectId) === String(projectId));
      if (sd) return String(sd.id);
      if (page.isLastPage !== false) break;
      start += 50;
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  throw new SetupError('The service project was created, but its service desk is not ready yet. Run setup again in a minute.');
}

function pickIssueType(project, names) {
  const types = (project.issueTypes || []).filter((t) => !t.subtask);
  for (const n of names) {
    const t = types.find((x) => x.name.toLowerCase() === n.toLowerCase());
    if (t) return t;
  }
  return types[0];
}

async function ensureRequestType(serviceDeskId, issueTypeId) {
  const list = await jira('GET', route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype?limit=100`, undefined, { headers: EXPERIMENTAL });
  const found = (list.values || []).find((r) => r.name === REQUEST_TYPE.name);
  if (found) return String(found.id);
  const created = await jira('POST', route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype`, { issueTypeId: String(issueTypeId), ...REQUEST_TYPE }, { headers: EXPERIMENTAL });
  return String(created.id);
}

async function linkTypeId() {
  const r = await jira('GET', route`/rest/api/3/issueLinkType`);
  const t = (r.issueLinkTypes || []).find((x) => x.name === 'Relates') || (r.issueLinkTypes || [])[0];
  return t ? { id: t.id, name: t.name } : null;
}

/**
 * Show the two read-only app fields ("CRA status", "CRA next deadline") on the view screen of the
 * case issue type, so agents see them on the work item and can add them as queue columns.
 * Only screens that belong to the service project alone are changed: the issue type screen scheme
 * must be used by this project only, the screen scheme by that scheme only, and the screen name must
 * start with the project key (Jira names the screens it creates for a project that way).
 */
async function showFieldsOnCaseScreen(project, issueTypeId, fieldIds) {
  const its = await jira('GET', route`/rest/api/3/issuetypescreenscheme/project?projectId=${project.id}`);
  const entry = (its.values || [])[0];
  if (!entry || (entry.projectIds || []).map(String).join() !== String(project.id)) return 'the screens are shared with other projects';
  const schemeId = String(entry.issueTypeScreenScheme.id);
  const mapping = await jira('GET', route`/rest/api/3/issuetypescreenscheme/mapping?issueTypeScreenSchemeId=${schemeId}`);
  const m = (mapping.values || []).find((x) => String(x.issueTypeId) === String(issueTypeId)) || (mapping.values || []).find((x) => x.issueTypeId === 'default');
  if (!m) return 'no screen scheme for the case issue type';
  const ss = await jira('GET', route`/rest/api/3/screenscheme?id=${m.screenSchemeId}&expand=issueTypeScreenSchemes`);
  const scheme = (ss.values || [])[0];
  const users = scheme && scheme.issueTypeScreenSchemes ? (scheme.issueTypeScreenSchemes.values || []).map((x) => String(x.id)) : [];
  if (!scheme || users.some((id) => id !== schemeId)) return 'the screen scheme is shared with other projects';
  const screenId = scheme.screens.view || scheme.screens.default;
  const screens = await jira('GET', route`/rest/api/3/screens?id=${screenId}`);
  const screen = (screens.values || [])[0];
  if (!screen || !String(screen.name).startsWith(`${project.key}: `)) return 'the view screen is not specific to this project';
  const tabs = await jira('GET', route`/rest/api/3/screens/${screenId}/tabs`);
  if (!tabs.length) return 'the view screen has no tab';
  const tabId = tabs[0].id;
  const present = new Set((await jira('GET', route`/rest/api/3/screens/${screenId}/tabs/${tabId}/fields`)).map((f) => f.id));
  for (const fieldId of fieldIds.filter(Boolean)) {
    if (!present.has(fieldId)) await jira('POST', route`/rest/api/3/screens/${screenId}/tabs/${tabId}/fields`, { fieldId });
  }
  return null;
}

/**
 * Run setup. `report(step)` is called after each step so the admin page can show progress.
 */
export async function runSetup({ accountId, serviceKey, firmwareKey, report = async () => {} }) {
  const cfg = await getConfig();
  const sKey = String(serviceKey || (cfg.projects && cfg.projects.service && cfg.projects.service.key) || DEFAULTS.service.key).trim().toUpperCase();
  const fKey = String(firmwareKey || (cfg.projects && cfg.projects.firmware && cfg.projects.firmware.key) || DEFAULTS.firmware.key).trim().toUpperCase();
  if (!validKey(sKey) || !validKey(fKey)) throw new SetupError('Project keys must be 2 to 10 capital letters or digits and start with a letter.');
  if (sKey === fKey) throw new SetupError('The service project and the firmware project need different keys.');

  const fields = await findAppFields();
  const workspaceId = await assetsWorkspace(cfg);
  cfg.fields = fields;
  const info = await jira('GET', route`/rest/api/3/serverInfo`);
  cfg.siteUrl = String(info.baseUrl || '').replace(/\/$/, '') || null;
  await report('Found the Request Type field and the Early Warning fields');

  const service = await ensureProject({
    known: cfg.projects && cfg.projects.service,
    key: sKey,
    name: DEFAULTS.service.name,
    typeKey: 'service_desk',
    templates: SERVICE_TEMPLATES,
    leadAccountId: accountId,
    description: 'Exposure cases for exploited vulnerabilities in our firmware, customer and researcher reports, and CRA Article 14 notifications. Managed with Early Warning.',
    role: 'service',
  });
  const serviceDeskId = await findServiceDesk(service.id);
  // An exposure case is a product defect: "Bug" in the customer service template, "Task" elsewhere.
  const caseIssueType = pickIssueType(service, ['Bug', 'Task', 'Support', 'Submit a request or incident']);
  cfg.projects = { ...(cfg.projects || {}), service: { id: String(service.id), key: service.key, name: service.name, serviceDeskId, caseIssueTypeId: String(caseIssueType.id) } };
  await saveConfig(cfg);
  await report(`Service project ${service.key} ready`);

  cfg.requestTypeId = await ensureRequestType(serviceDeskId, caseIssueType.id);
  await saveConfig(cfg);
  await report(`Internal request type "${REQUEST_TYPE.name}" ready`);

  const notShown = await showFieldsOnCaseScreen(service, caseIssueType.id, [fields.status, fields.deadline]).catch((e) => e.message);
  await report(notShown ? `CRA status and CRA next deadline not added to the case screen (${notShown}); a Jira admin can add them` : 'CRA status and CRA next deadline shown on exposure cases');

  const firmware = await ensureProject({
    known: cfg.projects.firmware,
    key: fKey,
    name: DEFAULTS.firmware.name,
    typeKey: 'software',
    templates: SOFTWARE_TEMPLATES,
    leadAccountId: accountId,
    description: 'Firmware fix tasks and releases. A released version records that a corrective measure is available on the linked Early Warning cases.',
    role: 'firmware',
  });
  const taskType = pickIssueType(firmware, ['Task', 'Story']);
  cfg.projects.firmware = { id: String(firmware.id), key: firmware.key, name: firmware.name, taskIssueTypeId: String(taskType.id) };
  cfg.linkType = await linkTypeId();
  await saveConfig(cfg);
  await report(`Firmware project ${firmware.key} ready`);

  cfg.assets = await ensureAssetsModel({ ...(cfg.assets || {}), workspaceId });
  cfg.setupDone = true;
  cfg.setupAt = new Date().toISOString();
  cfg.organisation = cfg.organisation || { timeZone: 'Europe/Berlin', primaryRep: accountId || null, backupRep: null, manufacturer: '', mainEstablishment: '' };
  cfg.sync = cfg.sync || { since: '2026-09-11' };
  await saveConfig(cfg);
  await report(`Assets schema "${'Early Warning products'}" (${cfg.assets.schemaKey}) ready`);
  return cfg;
}
