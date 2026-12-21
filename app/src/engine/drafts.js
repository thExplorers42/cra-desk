/**
 * Draft the fields of an ENISA Single Reporting Platform (SRP) notification, in the
 * order and with the names of the SRP Glossary v1.7 (27 Nov 2026).
 *
 * Every value carries its source. A person can edit any value; edits win over drafts
 * and are labelled as such. Nothing here submits anything: the SRP has no API, and a
 * person submits on the SRP portal.
 */
import { EU_NAMES } from './eu.js';

export const SRP_PORTAL_URL = 'https://portal.cra-srp.enisa.europa.eu/';

const REQ = { mand: 'Mandatory', req: 'Required', opt: 'Optional', req_if: 'Required if available' };

/** applies: both | aev | si; req per stage: ew / notification / final */
export const SRP_FIELDS = [
  { id: '1', label: 'Notification type', applies: 'both', req: { ew: 'req' }, kind: 'choice', options: ['Actively Exploited Vulnerability', 'Severe Incident'] },
  { id: '2', label: 'Title', applies: 'both', req: { ew: 'req' }, max: 255 },
  { id: '3', label: 'Summary', applies: 'both', req: { ew: 'req' }, max: 4000, multiline: true },
  { id: '4', label: 'Manufacturer name', applies: 'both', req: { ew: 'req' }, note: 'Filled in by the SRP from your registration. Shown here to check.' },
  { id: '5', label: 'Member States where the product is available', applies: 'both', req: { ew: 'req' }, kind: 'list' },
  { id: '6', label: 'Product name', applies: 'both', req: { ew: 'req' }, max: 255 },
  { id: '7', label: 'Product version', applies: 'both', req: { ew: 'req' }, max: 255 },
  { id: '8', label: 'Product type', applies: 'both', req: { ew: 'opt' }, kind: 'choice', options: ['Default', 'Important', 'Critical'] },
  { id: '11', label: 'End of the support indicator', applies: 'both', req: { ew: 'opt' }, kind: 'choice', options: ['Yes', 'No'] },
  { id: '12', label: 'Component name', applies: 'both', req: { ew: 'opt' } },
  { id: '13', label: 'Mitigating measure expected shortly', applies: 'both', req: { ew: 'opt' }, kind: 'choice', options: ['Yes', 'No', 'Already exists'] },
  { id: '14', label: 'User action able to reduce impact', applies: 'both', req: { ew: 'opt' }, multiline: true },
  { id: '15', label: 'Considered sensitivity of information', applies: 'both', req: { ew: 'opt', notification: 'opt' }, max: 255 },
  { id: '16', label: 'Corrective or mitigating measures taken', applies: 'both', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: '17', label: 'Corrective or mitigating measures that users can take', applies: 'both', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: '18', label: 'Attack vector', applies: 'both', req: { notification: 'opt' } },
  { id: 'v19', label: 'CVE ID', applies: 'aev', req: { ew: 'opt' } },
  { id: 'v20', label: 'EUVD ID', applies: 'aev', req: { ew: 'opt' } },
  { id: 'v21', label: 'General information', applies: 'aev', req: { ew: 'opt', notification: 'req' }, multiline: true },
  { id: 'v22', label: 'Date when corrective or mitigating measure has been available', applies: 'aev', req: { ew: 'opt', notification: 'opt', final: 'req' }, kind: 'datetime' },
  { id: 'v23', label: 'Details about the security update/corrective measure available', applies: 'aev', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'v24', label: 'Description of the severity of the vulnerability', applies: 'aev', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'v25', label: 'Description of the impact of the vulnerability', applies: 'aev', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'v26', label: 'Date and time when you became aware of the actively exploited vulnerability', applies: 'aev', req: { ew: 'mand' }, kind: 'datetime' },
  { id: 'v26a', label: 'Date and time when the actively exploited vulnerability occurred', applies: 'aev', req: { ew: 'opt' }, kind: 'datetime' },
  { id: 'v27', label: 'Malicious actor that has exploited/is exploiting the vulnerability', applies: 'aev', req: { ew: 'opt', notification: 'opt', final: 'req_if' }, max: 100 },
  { id: 'i31', label: 'Incident is suspected of unlawful or malicious acts', applies: 'si', req: { ew: 'req' }, kind: 'choice', options: ['Yes', 'No', 'Unknown'] },
  { id: 'i32', label: 'General information about the nature of the incident', applies: 'si', req: { ew: 'opt', notification: 'req' }, multiline: true },
  { id: 'i33', label: 'Applied and ongoing mitigation measures', applies: 'si', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'i34', label: 'Detailed description of the severity of the incident', applies: 'si', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'i35', label: 'Detailed description of the impact of the incident', applies: 'si', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'i36', label: 'Type of threat or root cause that is likely to have triggered the incident', applies: 'si', req: { ew: 'opt', notification: 'opt', final: 'req' }, multiline: true },
  { id: 'i37', label: 'Date and time when you became aware of the incident', applies: 'si', req: { ew: 'mand' }, kind: 'datetime' },
  { id: 'i38', label: 'Date and time when the incident occurred', applies: 'si', req: { ew: 'opt', notification: 'opt' }, kind: 'datetime' },
  { id: 'i39', label: 'Initial assessment of the incident', applies: 'si', req: { ew: 'opt', notification: 'req' }, multiline: true },
  { id: '40', label: 'AR note', applies: 'both', req: { ew: 'opt', notification: 'opt', final: 'opt' }, multiline: true },
];

/** Fields the agent may draft (narrative text). Facts such as dates and IDs are never drafted by the agent. */
export const AGENT_DRAFTABLE = new Set(['3', '14', '16', '17', '18', 'v21', 'v23', 'v24', 'v25', 'i32', 'i33', 'i34', 'i35', 'i36', 'i39']);

/** "21 Dec 2026, 10:00 CET (09:00 UTC)" */
export function formatDateTime(iso, timeZone = 'UTC') {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const local = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).format(d);
  if (timeZone === 'UTC') return local;
  const utc = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return `${local} (${utc} UTC)`;
}

function listVersions(versions) {
  const v = versions.map((x) => x.version);
  if (v.length <= 1) return v.join('');
  return `${v.slice(0, -1).join(', ')} and ${v[v.length - 1]}`;
}

function memberStates(versions) {
  const set = new Set();
  for (const v of versions) for (const m of v.markets || []) set.add(m);
  return [...set].sort((a, b) => (EU_NAMES[a] || a).localeCompare(EU_NAMES[b] || b));
}

/**
 * The facts a notification draws on.
 * @typedef {object} DraftContext
 * @property {'aev'|'si'} type
 * @property {{name:string, mainEstablishment?:string}} manufacturer
 * @property {string} timeZone
 * @property {{id:string, euvdId?:string, componentLabel:string, vulnerabilityName?:string, description?:string, cvss?:{score:number, vector?:string, source:string}, epss?:number, listedBy?:string[], dateAdded?:string}} [cve]
 * @property {{name:string, productType?:string}} product
 * @property {Array<{version:string, status:string, markets:string[], componentVersion?:string, fixedIn?:string}>} versions
 * @property {string} awarenessAt
 * @property {string} [occurredAt]
 * @property {string} [evidence] what the awareness is based on (person's text)
 * @property {string} [suspectedMalicious] Yes | No | Unknown (SI)
 * @property {{firmwareVersion?:string, task?:string, plannedFor?:string, availableAt?:string, componentVersion?:string}} [fix]
 * @property {Object<string, {value:string, origin:string, by?:string, at?:string}>} [overrides]
 */

/** All app drafts, keyed by field id: { value, source } (value may be empty). */
export function draftValues(ctx) {
  const d = {};
  const set = (id, value, source) => {
    d[id] = { value: value === undefined || value === null ? '' : String(value), source };
  };
  const cve = ctx.cve || {};
  const versions = ctx.versions || [];
  const productName = ctx.product ? ctx.product.name : '';
  const versionText = listVersions(versions);
  const states = memberStates(versions);
  const assets = `Assets: ${productName} firmware ${versionText}`;
  const fix = ctx.fix || {};
  const compVersions = [...new Set(versions.map((v) => v.componentVersion).filter(Boolean))];

  set('1', ctx.type === 'si' ? 'Severe Incident' : 'Actively Exploited Vulnerability', 'Recorded awareness');
  if (ctx.type === 'si') {
    set('2', `${productName} ${versionText}: severe incident${cve.id ? ` involving ${cve.id}` : ''}`, 'Case and Assets');
  } else {
    set('2', `${productName} ${versionText}: actively exploited ${cve.componentLabel || 'component'} vulnerability ${cve.id || ''}`.trim(), 'Case and Assets');
  }

  const summary = [];
  if (ctx.type === 'aev') {
    summary.push(`${cve.id}${cve.euvdId ? ` (${cve.euvdId})` : ''} in the ${cve.componentLabel}${compVersions.length ? ` (${compVersions.join(', ')})` : ''} of ${productName} firmware ${versionText} is actively exploited.`);
  } else {
    summary.push(`Severe incident affecting ${productName} firmware ${versionText}.`);
  }
  if (cve.vulnerabilityName) summary.push(`Listed as "${cve.vulnerabilityName}".`);
  if (ctx.evidence) summary.push(`Basis: ${/[.!?]$/.test(ctx.evidence.trim()) ? ctx.evidence.trim() : `${ctx.evidence.trim()}.`}`);
  if (fix.firmwareVersion) {
    summary.push(fix.availableAt ? `Corrective firmware ${fix.firmwareVersion} is available since ${formatDateTime(fix.availableAt, ctx.timeZone)}.` : `Corrective firmware ${fix.firmwareVersion} is in preparation${fix.componentVersion ? ` (${cve.componentLabel} ${fix.componentVersion})` : ''}.`);
  }
  set('3', summary.join(' '), 'Case, Assets and the exploited-list entry');
  set('4', ctx.manufacturer ? ctx.manufacturer.name : '', 'Early Warning settings');
  set('5', states.map((s) => EU_NAMES[s] || s).join(', '), `${assets} (EU markets)`);
  set('6', productName, assets);
  set('7', versionText, assets);
  set('8', ctx.product && ctx.product.productType ? ctx.product.productType : '', `Assets: ${productName}`);
  set('11', versions.length ? (versions.some((v) => v.status === 'end_of_support') ? 'Yes' : 'No') : '', `${assets} (status)`);
  set('12', compVersions.length ? `${cve.componentLabel} ${compVersions.join(', ')}` : cve.componentLabel || '', 'SBOM in Assets');
  set('13', fix.availableAt ? 'Already exists' : fix.firmwareVersion ? 'Yes' : '', fix.task ? `Fix task ${fix.task}` : 'No fix recorded');
  set('14', '', 'Write this, or ask the agent for a draft');
  set('15', '', 'Your judgement');
  const measures = [];
  if (fix.firmwareVersion) {
    measures.push(fix.availableAt
      ? `Released firmware ${fix.firmwareVersion}${fix.componentVersion ? ` with ${cve.componentLabel} ${fix.componentVersion}` : ''}.`
      : `Preparing firmware ${fix.firmwareVersion}${fix.componentVersion ? ` with ${cve.componentLabel} ${fix.componentVersion}` : ''}${fix.plannedFor ? `, planned for ${fix.plannedFor}` : ''}.`);
  }
  set('16', measures.join(' '), fix.task ? `Fix task ${fix.task}` : 'No fix recorded');
  set('17', fix.availableAt ? `Update to firmware ${fix.firmwareVersion}.` : '', fix.availableAt ? 'Released fix version' : 'Write this, or ask the agent for a draft');
  set('18', '', 'Write this, or ask the agent for a draft');

  if (ctx.type === 'aev') {
    set('v19', cve.id || '', cve.listedBy && cve.listedBy.length ? `Exploited list (${cve.listedBy.join(', ')})` : 'Case');
    set('v20', cve.euvdId || '', 'EUVD');
    const general = [];
    if (cve.description) general.push(cve.description);
    if (versions.length) general.push(`Affected: ${productName} firmware ${versions.map((v) => `${v.version}${v.componentVersion ? ` (${cve.componentLabel} ${v.componentVersion})` : ''}`).join(', ')}.`);
    const fixes = [...new Set(versions.map((v) => v.fixedIn).filter(Boolean))];
    if (fixes.length) general.push(`Fixed upstream in ${cve.componentLabel} ${fixes.join(', ')}.`);
    set('v21', general.join(' '), 'Exploited-list description, CVE record and Assets');
    set('v22', fix.availableAt ? formatDateTime(fix.availableAt, ctx.timeZone) : '', fix.availableAt ? 'Fix version release' : 'No fix released yet');
    set('v23', fix.firmwareVersion ? `Firmware ${fix.firmwareVersion}${fix.componentVersion ? ` updates the ${cve.componentLabel} to ${fix.componentVersion}` : ''}.` : '', fix.task ? `Fix task ${fix.task}` : 'No fix recorded');
    const sev = [];
    if (cve.cvss && cve.cvss.score !== undefined) sev.push(`CVSS base score ${cve.cvss.score}${cve.cvss.vector ? ` (${cve.cvss.vector})` : ''}, from ${cve.cvss.source}.`);
    sev.push('Exploitation is confirmed in the affected product.');
    set('v24', sev.join(' '), cve.cvss ? cve.cvss.source : 'Case');
    set('v25', '', 'Write this, or ask the agent for a draft');
    set('v26', formatDateTime(ctx.awarenessAt, ctx.timeZone), 'Recorded awareness');
    set('v26a', ctx.occurredAt ? formatDateTime(ctx.occurredAt, ctx.timeZone) : '', ctx.occurredAt ? 'Recorded awareness' : 'Not known');
    set('v27', '', 'Your evidence, if available');
  } else {
    set('i31', ctx.suspectedMalicious || '', 'Recorded awareness');
    set('i32', '', 'Write this, or ask the agent for a draft');
    set('i33', measures.join(' '), fix.task ? `Fix task ${fix.task}` : 'No fix recorded');
    set('i34', '', 'Write this, or ask the agent for a draft');
    set('i35', '', 'Write this, or ask the agent for a draft');
    set('i36', '', 'Write this, or ask the agent for a draft');
    set('i37', formatDateTime(ctx.awarenessAt, ctx.timeZone), 'Recorded awareness');
    set('i38', ctx.occurredAt ? formatDateTime(ctx.occurredAt, ctx.timeZone) : '', ctx.occurredAt ? 'Recorded awareness' : 'Not known');
    set('i39', ctx.evidence || '', 'Recorded awareness (basis)');
  }
  set('40', '', 'Optional');
  return d;
}

/**
 * The fields for one stage, in SRP order. Required fields always appear; optional
 * fields appear when they have a value.
 * @param {'ew'|'notification'|'final'} stage
 * @param {DraftContext} ctx
 */
export function draftStage(stage, ctx) {
  const drafts = draftValues(ctx);
  const overrides = ctx.overrides || {};
  const fields = [];
  for (const f of SRP_FIELDS) {
    if (f.applies !== 'both' && f.applies !== ctx.type) continue;
    const r = f.req[stage];
    if (!r) continue;
    const o = overrides[f.id];
    const draft = drafts[f.id] || { value: '', source: '' };
    const value = o ? String(o.value || '') : draft.value;
    if (r === 'opt' && !value) continue;
    const length = value.length;
    fields.push({
      id: f.id,
      label: f.label,
      requirement: REQ[r],
      required: r === 'mand' || r === 'req',
      kind: f.kind || 'text',
      options: f.options || null,
      multiline: Boolean(f.multiline),
      note: f.note || null,
      value,
      source: o ? (o.origin === 'agent' ? 'Drafted by the Early Warning analyst agent; check it' : 'Edited') : draft.source,
      editedBy: o ? o.by || null : null,
      origin: o ? o.origin || 'person' : 'app',
      appDraft: o ? draft.value : null,
      max: f.max || null,
      length,
      overLimit: Boolean(f.max && length > f.max),
      missing: (r === 'mand' || r === 'req') && !value.trim(),
      agentDraftable: AGENT_DRAFTABLE.has(f.id),
    });
  }
  const missing = fields.filter((f) => f.missing).map((f) => f.label);
  const overLimit = fields.filter((f) => f.overLimit).map((f) => f.label);
  return { stage, fields, missing, overLimit, ready: missing.length === 0 && overLimit.length === 0 };
}
