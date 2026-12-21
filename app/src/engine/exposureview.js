// What the Exposure tab says about a case's rows, kept small so the case panel can use it
// without the matching engine: a one-line summary, a short verdict per version, and the
// code-presence reason when all versions in range share it.
import { compareVersions, isComparable } from './version.js';

/** Whether this version already contains the fix the record names (not just outside the range). */
function hasFix(r) {
  const v = r.component && r.component.version;
  const fix = r.verdict && r.verdict.fixedIn;
  return Boolean(v && fix && isComparable(v, fix) && compareVersions(v, fix) >= 0);
}

/** The Exposure tab in one line, e.g. "4 in range · 2 have the fix · 1 not shipped yet". */
export function exposureLine(rows) {
  const shipped = rows.filter((r) => r.shipped);
  const inRange = shipped.filter((r) => r.verdict.status === 'affected');
  const codeAbsent = inRange.filter((r) => r.suggestion && r.suggestion.status === 'not_affected').length;
  const outside = shipped.filter((r) => r.verdict.status === 'not_affected');
  const withFix = outside.filter(hasFix).length;
  const unknown = shipped.filter((r) => r.verdict.status === 'unknown').length;
  const notShipped = rows.length - shipped.length;
  return [
    inRange.length - codeAbsent && `${inRange.length - codeAbsent} in range`,
    codeAbsent && `${codeAbsent} in range without the vulnerable code`,
    withFix && `${withFix} ${withFix === 1 ? 'has' : 'have'} the fix`,
    outside.length - withFix && `${outside.length - withFix} outside the range`,
    unknown && `${unknown} to check by hand`,
    notShipped && `${notShipped} not shipped yet`,
  ].filter(Boolean).join(' · ');
}

/** One short verdict per firmware version. The full rule and its source stay in verdict.explanation. */
export function shortVerdict(r) {
  const name = (r.component && r.component.name) || 'component';
  const fix = r.verdict.fixedIn;
  if (r.verdict.status === 'affected') return fix ? `Fixed in ${name} ${fix}` : 'No fixed version listed yet';
  if (r.verdict.status === 'not_affected') return hasFix(r) ? `Includes the fix (${name} ${fix})` : 'Outside the affected range';
  return 'Check by hand';
}

/** The code-presence reason, when every version in range has the same one: then it is said once, above the table. */
export function sharedCodeReason(rows) {
  const reasons = rows.map((r) => r.exposure && r.exposure.reasons && r.exposure.reasons[0]).filter(Boolean);
  return reasons.length > 1 && reasons.every((x) => x === reasons[0]) ? reasons[0] : null;
}

/** A quote that was cut off, ended at its last whole sentence. */
export function wholeSentences(text) {
  const t = String(text || '');
  if (!/(\.\.\.|…)$/.test(t)) return t;
  const whole = t.replace(/(\.\.\.|…)$/, '').match(/^[\s\S]*[.?!](?=\s)/);
  return whole ? `${whole[0]} …` : t;
}
