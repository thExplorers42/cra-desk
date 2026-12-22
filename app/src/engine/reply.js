/**
 * The answer to a customer who reported a problem: is their firmware affected, what they can do now,
 * and which version fixes it. Drafted only from decisions and fixes recorded on the case. A person edits
 * it and sends it; nothing here sends anything.
 */
import { CaseError, addTrail, decisionOf, fixCandidates } from './casework.js';
import { namedFirmware } from './evidence.js';

export const REPLY_MAX = 5000;

const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const plain = (s) => String(s || '').trim();

/** What the case says about one firmware version today: affected, not_affected or checking. */
function standing(doc, row) {
  if (row.verdict.status === 'not_affected') return 'not_affected';
  const d = decisionOf(doc, row.firmwareKey);
  return d && d.status !== 'under_investigation' ? d.status : 'checking';
}

/** The advice for users a person or the agent wrote on the notification of this product, if any. */
function writtenAdvice(doc, product) {
  const n = (doc.notifications || []).find((x) => x.productName === product);
  const o = (n && n.overrides) || {};
  return plain((o['17'] && o['17'].value) || (o['14'] && o['14'].value));
}

function fixFor(doc, product) {
  const f = fixCandidates(doc).find((x) => x.product === product);
  if (!f) return null;
  if (f.fix && f.fix.firmwareVersion) return { version: f.fix.firmwareVersion, available: Boolean(f.fix.availableAt), basis: f.fix.availableAt ? 'fix recorded as available' : 'fix planned' };
  if (f.candidate && f.candidate.firmwareStatus !== 'in_development') return { version: f.candidate.version, available: true, basis: 'on the market and not affected' };
  return null;
}

/**
 * @param {object} doc case document
 * @param {{reportText:string, manufacturer?:string}} opts reportText = summary and description of the report
 * @returns {{text:string, basis:string[], toCheck:string[]}} basis = what each statement rests on; toCheck = what a person should add
 */
export function draftReply(doc, { reportText, manufacturer = '' }) {
  const shipped = ((doc.analysis && doc.analysis.rows) || []).filter((r) => r.shipped);
  const named = namedFirmware(reportText, shipped);
  const rows = named.rows.length ? named.rows : shipped.filter((r) => r.verdict.status !== 'not_affected');
  const label = doc.vuln && doc.vuln.componentLabel ? ` in the ${doc.vuln.componentLabel}` : '';
  const products = [...new Set(rows.map((r) => r.product))];
  const body = [];
  const basis = [];
  const toCheck = [];
  if (!named.rows.length) toCheck.push('The report names no firmware version you ship, so the draft covers every version on this case.');
  else if (!named.versions) toCheck.push(`The report names no version, so the draft covers every shipped version of ${and(products)}.`);

  for (const product of products) {
    const of = (s) => rows.filter((r) => r.product === product && standing(doc, r) === s).map((r) => r.version);
    const affected = of('affected');
    const safe = of('not_affected');
    const checking = of('checking');
    if (affected.length) {
      body.push(`${product} firmware ${and(affected)} ${affected.length > 1 ? 'are' : 'is'} affected by ${doc.cveId}, a vulnerability${label} that is being actively exploited.`);
      basis.push(`${product} ${and(affected)}: decided affected`);
      const fix = fixFor(doc, product);
      const advice = writtenAdvice(doc, product);
      if (fix && fix.available) body.push(`What to do now: update to firmware ${fix.version}, which fixes it.`);
      else if (advice) body.push(`What to do now: ${advice}`);
      else toCheck.push(`Say what ${product} users can do until the fix is out. Nothing is written on the case yet.`);
      if (fix && !fix.available) body.push(`Firmware ${fix.version} will fix it. We will write to you here as soon as it is available.`);
      if (!fix) toCheck.push(`No fix is recorded for ${product}.`);
      if (fix) basis.push(`Firmware ${fix.version}: ${fix.basis}`);
    }
    if (safe.length) {
      body.push(`${product} firmware ${and(safe)} ${safe.length > 1 ? 'are' : 'is'} not affected by ${doc.cveId}.`);
      basis.push(`${product} ${and(safe)}: not affected`);
    }
    if (checking.length) {
      body.push(`We are still checking ${product} firmware ${and(checking)} for ${doc.cveId}. We will write to you here as soon as we know.`);
      basis.push(`${product} ${and(checking)}: not decided yet`);
    }
  }
  const text = [
    'Hello,',
    'Thank you for your report. We checked it against the contents of our firmware.',
    ...body,
    'If you have questions or see anything else unusual, please reply here.',
    plain(manufacturer),
  ].filter(Boolean).join('\n\n');
  return { text, basis, toCheck };
}

/** The evidence entry a reply belongs to. */
export function evidenceOf(doc, reportKey) {
  const e = (doc.evidence || []).find((x) => x.issueKey === reportKey);
  if (!e) throw new CaseError(`${reportKey || 'That report'} is not linked to this case. Link it as evidence first.`);
  return e;
}

/** Check the text a person is about to send. */
export function replyText(value) {
  const text = plain(value);
  if (text.length < 20) throw new CaseError('Write the reply first.');
  if (text.length > REPLY_MAX) throw new CaseError(`The reply is too long: ${text.length} of ${REPLY_MAX} characters.`);
  return text;
}

/** Note on the case that a reply was sent. The text itself stays on the customer's request. */
export function recordReply(doc, reportKey, { by, now = new Date() } = {}) {
  const e = evidenceOf(doc, reportKey);
  const at = new Date(now).toISOString();
  e.replies = [...(e.replies || []), { at, by: by || null }].slice(-20);
  addTrail(doc, by, `Answered the customer on ${reportKey}.`);
  return at;
}
