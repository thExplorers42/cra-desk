/**
 * Turn one exploited CVE and the product line into a case analysis: one row per
 * firmware version, an explained verdict, code-presence evidence for the kernel,
 * and an overall suggestion. The suggestion is only a suggestion: a person confirms.
 */
import { assessComponent, STATUS } from './match.js';
import { assessKernelExposure, VEX_JUSTIFICATIONS } from './exposure.js';

export const FIRMWARE_STATUS = Object.freeze({
  on_market: 'On the market',
  end_of_support: 'Support ended',
  in_development: 'In development',
});

/** Shipped firmware still counts after support ends (reporting continues, Guidance para 210). */
export function isShipped(fw) {
  return fw.status === 'on_market' || fw.status === 'end_of_support';
}

const PRODUCT_LABELS = {
  'linux:linux_kernel': 'Linux kernel',
  'w1.fi:hostapd': 'hostapd',
  'thekelleys:dnsmasq': 'dnsmasq',
  'dropbear_ssh_project:dropbear_ssh': 'Dropbear SSH',
  'busybox:busybox': 'BusyBox',
  'openbsd:openssh': 'OpenSSH',
  'openssl:openssl': 'OpenSSL',
  'arm:mbed_tls': 'Mbed TLS',
  'zlib:zlib': 'zlib',
};

export function productLabel(cpeKey, signal = {}) {
  if (PRODUCT_LABELS[cpeKey]) return PRODUCT_LABELS[cpeKey];
  if (signal.vendorProject && signal.product) return `${signal.vendorProject} ${signal.product}`;
  if (!cpeKey) return 'Unknown component';
  const [, product] = cpeKey.split(':');
  return product.replace(/_/g, ' ');
}

/**
 * Distinct identified components of a firmware, one per vendor:product + version.
 * Many OpenWrt kernel-module packages carry the kernel CPE; they collapse into the
 * kernel itself, and the number of packages behind each entry is kept.
 */
export function distinctProducts(components = []) {
  const map = new Map();
  for (const c of components) {
    if (!c.cpeKey) continue;
    const key = `${c.cpeKey}@${c.matchVersion || ''}`;
    const cur = map.get(key);
    if (!cur) map.set(key, { cpeKey: c.cpeKey, matchVersion: c.matchVersion || null, name: c.name, version: c.version || c.matchVersion || null, packages: [c.name] });
    else {
      cur.packages.push(c.name);
      if (c.name === 'kernel') cur.name = 'kernel'; // the kernel package names the group
    }
  }
  return [...map.values()];
}

function rowSuggestion(verdict, exposure) {
  if (!verdict) return null;
  if (verdict.status === STATUS.NOT_AFFECTED) {
    return { status: 'not_affected', justification: 'vulnerable_code_not_present', basis: 'version', confidence: 'high', text: 'Not affected: the version is outside the affected range.' };
  }
  if (verdict.status === STATUS.UNKNOWN) {
    return { status: 'under_investigation', justification: null, basis: 'unknown', confidence: 'none', text: 'Needs a manual check.' };
  }
  if (exposure && exposure.suggestion) {
    return {
      status: 'not_affected',
      justification: exposure.suggestion,
      basis: 'code',
      confidence: exposure.confidence,
      text: `Suggested: not affected (${VEX_JUSTIFICATIONS[exposure.suggestion].toLowerCase()}).`,
    };
  }
  return { status: 'affected', justification: null, basis: 'version', confidence: exposure && exposure.presence === 'present' ? 'high' : 'medium', text: 'Affected: the version is inside the affected range.' };
}

/**
 * The order in which a check opens cases: oldest listing first; on the same listing day, the highest CVE ID first.
 * A CVE listed later opens a later case, so on a fresh site the existing keys stay the same, and the order never
 * depends on how a feed sorts its file.
 */
export function oldestListedFirst(a, b) {
  return String(a.dateAdded).localeCompare(String(b.dateAdded)) || String(b.cveId).localeCompare(String(a.cveId), 'en', { numeric: true });
}

/**
 * @param {object} input
 * @param {object} input.signal { cveId, euvdId?, dateAdded, sources?, vendorProject?, product?, name?, description? }
 * @param {object} [input.nvd] NVD API 2.0 "cve" object
 * @param {object} [input.cve5] CVE JSON 5 record
 * @param {Array<object>} input.firmware [{ key, product, version, status, markets?, components }]
 */
export function analyseCve({ signal, nvd = null, cve5 = null, firmware = [] }) {
  const description = [signal.description, cve5Description(cve5)].filter(Boolean).join(' ');
  const rows = [];
  let matchedKey = null;

  for (const fw of firmware) {
    const products = distinctProducts(fw.components);
    for (const p of products) {
      const verdict = assessComponent({ name: p.name, cpeKey: p.cpeKey, matchVersion: p.matchVersion }, { nvd, cve5 });
      if (!verdict) continue; // the CVE says nothing about this product
      matchedKey = matchedKey || p.cpeKey;
      let exposure = null;
      if (p.cpeKey === 'linux:linux_kernel' && verdict.status === STATUS.AFFECTED) {
        exposure = assessKernelExposure(verdict.programFiles || [], (fw.components || []).map((c) => c.name), description);
      }
      rows.push({
        firmwareKey: fw.key,
        product: fw.product,
        version: fw.version,
        firmwareStatus: fw.status,
        shipped: isShipped(fw),
        markets: fw.markets || [],
        component: { name: p.name, version: p.version, cpeKey: p.cpeKey, packages: p.packages.length },
        verdict: {
          status: verdict.status,
          basis: verdict.basis,
          explanation: verdict.explanation,
          fixedIn: verdict.fixedIn || null,
          conflict: Boolean(verdict.conflict),
          corroboration: verdict.corroboration || null,
        },
        exposure: exposure ? { presence: exposure.presence, suggestion: exposure.suggestion, confidence: exposure.confidence, reasons: exposure.reasons } : null,
        suggestion: rowSuggestion(verdict, exposure),
      });
    }
  }

  const label = productLabel(matchedKey, signal);
  const summary = summarise(rows);
  const title = caseTitle(signal.cveId, label, summary);
  return {
    cveId: signal.cveId,
    euvdId: signal.euvdId || null,
    componentLabel: label,
    vulnerabilityName: signal.name || (cve5 && cve5.containers && cve5.containers.cna && cve5.containers.cna.title) || null,
    description: signal.description || cve5Description(cve5) || null,
    rows,
    counts: summary.counts,
    suggestion: summary.suggestion,
    relevant: rows.length > 0,
    needsCase: rows.some((r) => r.verdict.status !== STATUS.NOT_AFFECTED),
    title,
  };
}

function cve5Description(cve5) {
  const d = cve5 && cve5.containers && cve5.containers.cna && (cve5.containers.cna.descriptions || []).find((x) => x.lang && x.lang.startsWith('en'));
  if (!d) return null;
  // The kernel CNA prefixes every description with the same sentence; drop it.
  return d.value.replace(/^In the Linux kernel, the following vulnerability has been resolved:\s*/i, '').trim();
}

/** Counts over shipped firmware, and the overall suggestion. */
export function summarise(rows) {
  const shipped = rows.filter((r) => r.shipped);
  const inRange = shipped.filter((r) => r.verdict.status === STATUS.AFFECTED);
  const affected = shipped.filter((r) => r.suggestion && r.suggestion.status === 'affected');
  const codeAbsent = inRange.filter((r) => r.suggestion && r.suggestion.status === 'not_affected');
  const unknown = shipped.filter((r) => r.verdict.status === STATUS.UNKNOWN);
  const inDevelopmentAffected = rows.filter((r) => !r.shipped && r.suggestion && r.suggestion.status === 'affected');
  const counts = {
    shipped: shipped.length,
    inRange: inRange.length,
    affected: affected.length,
    codeAbsent: codeAbsent.length,
    unknown: unknown.length,
    notAffectedByVersion: shipped.filter((r) => r.verdict.status === STATUS.NOT_AFFECTED).length,
    inDevelopmentAffected: inDevelopmentAffected.length,
  };

  let suggestion;
  if (affected.length) {
    suggestion = { kind: 'affected', justification: null, text: `${affected.length} of ${shipped.length} shipped versions affected.`, confidence: 'high' };
  } else if (unknown.length) {
    suggestion = { kind: 'unknown', justification: null, text: `${unknown.length} of ${shipped.length} shipped versions need a manual check.`, confidence: 'none' };
  } else if (codeAbsent.length) {
    const justs = [...new Set(codeAbsent.map((r) => r.suggestion.justification))];
    const justification = justs.length === 1 ? justs[0] : 'vulnerable_code_not_present';
    const conf = codeAbsent.some((r) => r.suggestion.confidence !== 'high') ? 'medium' : 'high';
    suggestion = {
      kind: 'not_affected',
      justification,
      text: `Suggested: not affected (${VEX_JUSTIFICATIONS[justification].toLowerCase()}) for the ${codeAbsent.length} shipped version${codeAbsent.length === 1 ? '' : 's'} in range.`,
      confidence: conf,
    };
  } else if (inDevelopmentAffected.length) {
    suggestion = { kind: 'in_development', justification: null, text: 'Only firmware in development is affected. Fix it before release.', confidence: 'high' };
  } else {
    suggestion = { kind: 'not_affected', justification: 'vulnerable_code_not_present', text: 'No shipped version is in the affected range.', confidence: 'high' };
  }
  return { counts, suggestion };
}

export function caseTitle(cveId, label, { counts, suggestion }) {
  let tail;
  if (suggestion.kind === 'affected') tail = `${counts.affected} of ${counts.shipped} shipped versions affected`;
  else if (suggestion.kind === 'unknown') tail = 'needs a manual check';
  else if (suggestion.kind === 'in_development') tail = 'firmware in development affected';
  else if (counts.codeAbsent) tail = `suggested not affected (${VEX_JUSTIFICATIONS[suggestion.justification].toLowerCase()})`;
  else tail = 'not affected';
  return `${cveId} · ${label} · ${tail}`.slice(0, 255);
}
