/**
 * Version comparison for the version strings found in SBOMs, NVD CPE match
 * criteria and CVE JSON 5 records.
 *
 * Handles numeric dotted versions (5.15.167), letter suffixes (9.9p1),
 * dates (2022.82) and pre-release markers (6.8-rc1). It is deliberately
 * conservative: when two versions cannot be ordered meaningfully
 * (for example a git-date-hash such as "2023-09-08-e5ccbfc6" against "2.10"),
 * isComparable() returns false and callers must treat the result as unknown.
 */

const PRE_RELEASE = /^(rc|alpha|beta|pre|dev)$/i;

/** Split a version into numeric and alphabetic tokens. */
export function tokenize(version) {
  if (version === null || version === undefined) return [];
  const s = String(version).trim().toLowerCase();
  const tokens = [];
  const re = /(\d+)|([a-z]+)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (m[1] !== undefined) tokens.push({ n: Number(m[1]) });
    else tokens.push({ s: m[2] });
  }
  return tokens;
}

/**
 * A version is "plain" when it starts with a number and has no hash-like
 * segment. Versions such as "2023-09-08-e5ccbfc6" or "git-24.067.01746-69867db"
 * are snapshots that cannot be ordered against upstream release numbers.
 */
export function isPlainVersion(version) {
  if (version === null || version === undefined) return false;
  const s = String(version).trim();
  if (!/^\d/.test(s)) return false;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return false; // date snapshot, e.g. 2023-09-08-e5ccbfc6
  const segments = s.split(/[.\-_+~]/);
  // a git hash segment, e.g. "69867db" in git-24.067.01746-69867db
  if (segments.some((seg) => /^[0-9a-f]{7,}$/i.test(seg) && /[a-f]/i.test(seg))) return false;
  return true;
}

export function isComparable(a, b) {
  return isPlainVersion(a) && isPlainVersion(b);
}

/**
 * Compare two versions. Returns -1, 0 or 1.
 * Numeric tokens compare numerically; a pre-release token (rc, beta, ...)
 * sorts before the release it precedes: 6.8-rc1 < 6.8 < 6.8.1.
 * Other letter tokens sort after numbers at the same position: 9.9 < 9.9p1.
 */
export function compareVersions(a, b) {
  const ta = tokenize(a);
  const tb = tokenize(b);
  const len = Math.max(ta.length, tb.length);
  for (let i = 0; i < len; i++) {
    const x = ta[i];
    const y = tb[i];
    if (x === undefined && y === undefined) return 0;
    if (x === undefined) return y.s !== undefined && PRE_RELEASE.test(y.s) ? 1 : -1;
    if (y === undefined) return x.s !== undefined && PRE_RELEASE.test(x.s) ? -1 : 1;
    if (x.n !== undefined && y.n !== undefined) {
      if (x.n !== y.n) return x.n < y.n ? -1 : 1;
      continue;
    }
    if (x.s !== undefined && y.s !== undefined) {
      if (x.s !== y.s) return x.s < y.s ? -1 : 1;
      continue;
    }
    // number vs letters at the same position
    if (x.n !== undefined) return PRE_RELEASE.test(y.s) ? 1 : -1;
    return PRE_RELEASE.test(x.s) ? -1 : 1;
  }
  return 0;
}

/**
 * Compare a version against an upper bound that may end in a wildcard,
 * as used by CVE JSON 5 "lessThanOrEqual": "5.15.*".
 * Returns true when version <= bound.
 */
export function lessThanOrEqualWildcard(version, bound) {
  if (bound === '*') return true;
  const b = String(bound);
  if (b.endsWith('.*')) {
    const prefix = b.slice(0, -2);
    const pt = tokenize(prefix);
    const vt = tokenize(version).slice(0, pt.length);
    const cmp = compareVersions(vt.map(tokenToString).join('.'), prefix);
    return cmp <= 0;
  }
  return compareVersions(version, b) <= 0;
}

function tokenToString(t) {
  return t.n !== undefined ? String(t.n) : t.s;
}

/** Major.minor branch of a version, e.g. "5.15" for "5.15.189". */
export function branchOf(version, depth = 2) {
  const nums = tokenize(version).filter((t) => t.n !== undefined).slice(0, depth);
  return nums.map((t) => t.n).join('.');
}
