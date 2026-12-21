/**
 * Release gate: check a firmware SBOM against the exploited-vulnerability index before
 * it ships. The answer is pass, review or fail, with the evidence for each finding and
 * a plain list of what could not be checked.
 */
import { assessComponent, STATUS } from './match.js';
import { assessKernelExposure, VEX_JUSTIFICATIONS } from './exposure.js';
import { distinctProducts, productLabel } from './triage.js';
import { toRecords } from './kevindex.js';

/**
 * @param {{components:Array<object>, stats?:object}} sbom output of parseSbom
 * @param {object} index exploited index (see kevindex.js)
 * @returns {{result:'pass'|'review'|'fail', summary:string, findings:object[], review:object[], checked:object[], notChecked:object, index:object}}
 */
export function releaseGate(sbom, index) {
  const components = sbom.components || [];
  const names = components.map((c) => c.name);
  const products = distinctProducts(components);
  const findings = [];
  const review = [];
  const checked = [];

  for (const p of products) {
    const entries = (index.byProduct && index.byProduct[p.cpeKey]) || [];
    for (const e of entries) {
      const { nvd, cve5 } = toRecords(p.cpeKey, e);
      const v = assessComponent({ name: p.name, cpeKey: p.cpeKey, matchVersion: p.matchVersion }, { nvd, cve5 });
      if (!v || v.status === STATUS.NOT_AFFECTED) continue;
      const base = {
        cveId: e.c,
        dateAdded: e.d || null,
        vulnerabilityName: e.n || null,
        component: { label: productLabel(p.cpeKey), name: p.name, version: p.version, cpeKey: p.cpeKey, packages: p.packages.length },
        explanation: v.explanation,
        basis: v.basis === 'cve5' ? 'CNA record' : 'NVD',
        fixedIn: v.fixedIn || null,
      };
      if (v.status === STATUS.UNKNOWN) {
        review.push({ ...base, reason: 'version cannot be compared' });
        continue;
      }
      let exposure = null;
      if (p.cpeKey === 'linux:linux_kernel') {
        exposure = assessKernelExposure(v.programFiles && v.programFiles.length ? v.programFiles : e.pf || [], names, e.n || '');
      }
      if (exposure && exposure.suggestion) {
        review.push({
          ...base,
          reason: `in range, but ${VEX_JUSTIFICATIONS[exposure.suggestion].toLowerCase()} is likely`,
          exposure: { presence: exposure.presence, suggestion: exposure.suggestion, confidence: exposure.confidence, reasons: exposure.reasons },
        });
      } else {
        findings.push({ ...base, exposure: exposure ? { presence: exposure.presence, reasons: exposure.reasons } : null });
      }
    }
    checked.push({ label: productLabel(p.cpeKey), name: p.name, version: p.version, cpeKey: p.cpeKey, packages: p.packages.length, exploitedCvesForProduct: entries.length });
  }

  const unidentified = components.filter((c) => !c.cpeKey);
  const notChecked = {
    packages: unidentified.length,
    examples: unidentified.slice(0, 12).map((c) => `${c.name}${c.version ? ` ${c.version}` : ''}`),
    reason: 'No CPE in the SBOM, so these packages cannot be matched to vulnerability records.',
    exploitedWithoutProductData: (index.unanalysed || []).length,
  };
  const identifiedPackages = components.length - unidentified.length;
  const result = findings.length ? 'fail' : review.length ? 'review' : 'pass';
  const asOf = index.builtAt ? String(index.builtAt).slice(0, 10) : 'unknown date';
  const scope = `${products.length} identified products (${identifiedPackages} packages) checked against ${index.count} exploited CVEs (data as of ${asOf}).`;
  let summary;
  if (result === 'fail') summary = `FAIL: ${findings.length} exploited vulnerabilit${findings.length === 1 ? 'y' : 'ies'} affect this build: ${[...new Set(findings.map((f) => f.cveId))].join(', ')}. ${scope}`;
  else if (result === 'review') summary = `REVIEW: no confirmed finding, but ${review.length} item${review.length === 1 ? '' : 's'} need a person: ${[...new Set(review.map((f) => f.cveId))].join(', ')}. ${scope}`;
  else summary = `PASS: no exploited vulnerability found. ${scope}`;
  if (notChecked.packages) summary += ` ${notChecked.packages} packages without a CPE were not checked.`;
  if (notChecked.exploitedWithoutProductData) summary += ` ${notChecked.exploitedWithoutProductData} exploited CVEs have no product data in NVD yet.`;

  return {
    result,
    summary,
    findings,
    review,
    checked,
    notChecked,
    index: { builtAt: index.builtAt || null, source: index.source || null, exploitedCves: index.count || 0 },
  };
}
