// Who may use which Rovo action and MCP tool. The actions read and write as the app, so Early Warning
// checks the person asking against their own Jira permissions on the two CRA projects:
// it answers only with what that person can already see in Jira, and writes only where they can edit.

/** What each action needs. read-either: the case project or the firmware project. */
export const ACTION_NEEDS = {
  'check-exposure': 'read-either',
  'release-gate': 'read-either',
  'list-deadlines': 'read-cases',
  'get-case': 'read-cases',
  'find-cases': 'read-cases',
  'draft-srp-fields': 'read-cases',
  'save-field-draft': 'edit-cases',
  'record-decision': 'edit-cases',
  'link-evidence': 'edit-cases',
  'plan-fix': 'edit-cases-and-plan',
};

/** The same rules for the screens: reading the overview, and changing a case in the panel. */
export const SCREEN_NEEDS = {
  'screen-read': 'read-cases',
  'screen-write': 'edit-cases',
  'screen-plan': 'edit-cases-and-plan',
};

const ONLY_WHAT_YOU_SEE = 'Early Warning answers only with what you can already see in Jira.';
export const NO_CALLER = 'Early Warning could not tell who is asking, so it shares nothing. Ask in Rovo chat on this site, or from an MCP client signed in to it.';

/**
 * accountId: the person asking (null when the call carries none).
 * perms: { browseService, editService, browseFirmware, createFirmware } from Jira's permission check.
 * projects: { service, firmware } project keys, for the messages.
 * Returns { allow, caseData, reason }. caseData false: answer from firmware data only, without cases.
 */
export function accessVerdict(name, accountId, perms, projects) {
  const need = ACTION_NEEDS[name] || SCREEN_NEEDS[name] || 'read-cases';
  if (!accountId) return { allow: false, caseData: false, reason: NO_CALLER };
  const p = perms || {};
  if (need === 'edit-cases' || need === 'edit-cases-and-plan') {
    if (p.editService && need === 'edit-cases-and-plan' && !p.createFirmware) {
      return { allow: false, caseData: false, reason: `You need permission to create work items in ${projects.firmware || 'the firmware project'} for this. ${ONLY_WHAT_YOU_SEE}` };
    }
    if (p.editService) return { allow: true, caseData: true };
    return { allow: false, caseData: false, reason: `You need permission to edit work items in ${projects.service} for this. ${ONLY_WHAT_YOU_SEE}` };
  }
  if (p.browseService) return { allow: true, caseData: true };
  if (need === 'read-either' && p.browseFirmware) return { allow: true, caseData: false };
  const where = need === 'read-either' && projects.firmware ? `${projects.service} or ${projects.firmware}` : projects.service;
  return { allow: false, caseData: false, reason: `You need access to ${where} in Jira for this. ${ONLY_WHAT_YOU_SEE}` };
}
