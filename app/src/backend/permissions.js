// The app reads and writes as itself, so before it acts for a person it asks Jira what that person may do.
import { jira, route } from './jira.js';
import { getConfig } from './store.js';
import { accessVerdict } from '../engine/access.js';

/** The person's own Jira permissions on the two CRA projects, in one bulk check. */
export async function permissionsOf(cfg, accountId) {
  const { service, firmware } = cfg.projects;
  const r = await jira('POST', route`/rest/api/3/permissions/check`, {
    accountId,
    projectPermissions: [
      { permissions: ['BROWSE_PROJECTS'], projects: [service, firmware].filter(Boolean).map((x) => Number(x.id)) },
      { permissions: ['EDIT_ISSUES'], projects: [Number(service.id)] },
      ...(firmware ? [{ permissions: ['CREATE_ISSUES'], projects: [Number(firmware.id)] }] : []),
    ],
  });
  const has = (permission, project) => !!project && (r.projectPermissions || []).some((x) => x.permission === permission && (x.projects || []).map(String).includes(String(project.id)));
  return { browseService: has('BROWSE_PROJECTS', service), editService: has('EDIT_ISSUES', service), browseFirmware: has('BROWSE_PROJECTS', firmware), createFirmware: has('CREATE_ISSUES', firmware) };
}

/**
 * Guard for the case panel and the overview. need is an entry of SCREEN_NEEDS in access.js.
 * Returns null when the person may go on, or { error } to show them. If the check itself fails, nothing runs.
 */
export async function refusal(need, accountId) {
  const cfg = await getConfig();
  if (!cfg.setupDone) return null; // nothing to protect yet; the screens say how to set the app up
  let perms = null;
  if (accountId) {
    try {
      perms = await permissionsOf(cfg, accountId);
    } catch (e) {
      console.error('screen: the access check failed', e);
      return { error: 'Early Warning could not check your access in Jira, so it changed nothing. Try again in a minute.' };
    }
  }
  const v = accessVerdict(need, accountId, perms, { service: cfg.projects.service.key, firmware: cfg.projects.firmware && cfg.projects.firmware.key });
  return v.allow ? null : { error: v.reason };
}
