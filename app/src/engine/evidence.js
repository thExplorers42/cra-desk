/**
 * Read a customer or researcher report and find the exposure case it may be evidence
 * for. Only a suggestion: a person links it (or dismisses it) in the case panel.
 */

const CVE_RE = /\bCVE-\d{4}-\d{4,7}\b/gi;

/** Words that point at exploitation in the field, not just a question about a CVE. */
export const EXPLOITATION_WORDS = [
  'exploited', 'exploit', 'exploiting', 'rooted', 'root shell', 'reverse shell', 'compromised', 'compromise', 'backdoor', 'botnet',
  'malware', 'ransomware', 'cryptominer', 'miner', 'attacker', 'attack', 'intrusion', 'breach', 'hacked', 'unauthorised access',
  'unauthorized access', 'privilege escalation', 'payload', 'c2', 'command and control', 'implant', 'persistence', 'webshell',
];

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** "Branch Router" matches "branch router", "Branch-Router", "BranchRouter". */
function productPattern(name) {
  const words = String(name).trim().split(/\s+/).map(escapeRe);
  return new RegExp(`\\b${words.join('[\\s_-]?')}\\b`, 'i');
}

/** Firmware versions written near a product name or after "firmware", "fw", "version" or "v". */
function versionsNear(text, name, versions) {
  const found = new Set();
  for (const v of versions) {
    const ve = escapeRe(v);
    const near = new RegExp(`${productPattern(name).source}[^\\n.;]{0,40}?(?:firmware|fw|version|ver\\.?|v)?\\s*${ve}(?![\\d.])`, 'i');
    const after = new RegExp(`\\b(?:firmware|fw|version|ver\\.?|v)\\s*${ve}(?![\\d.])`, 'i');
    if (near.test(text) || after.test(text)) found.add(v);
  }
  return [...found];
}

/**
 * The firmware a report names, among the given rows ({product, version}).
 * @returns {{rows:Array, versions:boolean}} rows of the named versions, else of the named products; versions = whether it named any
 */
export function namedFirmware(text, rows) {
  const body = String(text || '');
  const ofProducts = rows.filter((r) => productPattern(r.product).test(body));
  const exact = ofProducts.filter((r) => versionsNear(body, r.product, [r.version]).length);
  return { rows: exact.length ? exact : ofProducts, versions: exact.length > 0 };
}

export function exploitationWords(text) {
  const lower = ` ${String(text).toLowerCase()} `;
  return EXPLOITATION_WORDS.filter((w) => new RegExp(`(^|[^a-z])${escapeRe(w)}([^a-z]|$)`).test(lower));
}

/**
 * @param {string} text summary and description of the report
 * @param {Array<{id:string, key:string, cveId:string, closed?:boolean, rows:Array<{product:string, version:string, affected:boolean}>}>} cases
 * @returns {null | {caseId, caseKey, cveId, strength:'strong'|'medium', reasons:string[], words:string[], products:string[], versions:string[]}}
 */
export function scanReport(text, cases) {
  const body = String(text || '');
  if (!body.trim()) return null;
  const cves = [...new Set((body.match(CVE_RE) || []).map((c) => c.toUpperCase()))];
  const words = exploitationWords(body);
  const open = cases.filter((c) => !c.closed);
  const scored = [];
  for (const c of open) {
    const reasons = [];
    let score = 0;
    if (cves.includes(c.cveId)) {
      score += 10;
      reasons.push(`mentions ${c.cveId}`);
    }
    const products = [...new Set(c.rows.map((r) => r.product))];
    const hitProducts = products.filter((p) => productPattern(p).test(body));
    const hitVersions = [];
    for (const p of hitProducts) {
      const affectedVersions = c.rows.filter((r) => r.product === p && r.affected).map((r) => r.version);
      const v = versionsNear(body, p, affectedVersions);
      if (v.length) {
        score += 4;
        hitVersions.push(...v.map((x) => `${p} ${x}`));
      } else if (affectedVersions.length) {
        score += 1;
      }
    }
    if (hitProducts.length) reasons.push(`names ${hitProducts.join(', ')}${hitVersions.length ? ` (affected firmware ${hitVersions.join(', ')})` : ''}`);
    if (words.length && score > 0) {
      score += 2;
      reasons.push(`describes exploitation ("${words.slice(0, 4).join('", "')}")`);
    }
    if (score >= 5) scored.push({ caseId: c.id, caseKey: c.key, cveId: c.cveId, score, reasons, words, products: hitProducts, versions: hitVersions });
  }
  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  // Two cases equally likely on product and version alone: do not guess.
  if (scored[1] && scored[1].score === best.score && best.score < 10) return null;
  const { score, ...rest } = best;
  // A CVE named together with signs of exploitation is a strong pointer; anything else is a lead.
  return { ...rest, strength: score >= 12 ? 'strong' : 'medium' };
}
