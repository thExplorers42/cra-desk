/**
 * Parse an SBOM document (CycloneDX JSON 1.2-1.6 or SPDX 2.x JSON) into a flat
 * list of components. Only the facts needed for vulnerability matching are kept:
 * name, version, CPE, purl, licences and the document's own reference.
 */
import { parseCpe, cpeKey } from './cpe.js';

export class SbomError extends Error {}

export function parseSbom(input) {
  let doc = input;
  if (typeof input === 'string') {
    try {
      doc = JSON.parse(input);
    } catch (e) {
      throw new SbomError('The file is not valid JSON. Upload a CycloneDX or SPDX JSON document.');
    }
  }
  if (!doc || typeof doc !== 'object') throw new SbomError('The file is empty.');
  if (doc.bomFormat === 'CycloneDX') return parseCycloneDx(doc);
  if (typeof doc.spdxVersion === 'string') return parseSpdx(doc);
  throw new SbomError('Unsupported SBOM format. Early Warning reads CycloneDX JSON and SPDX 2.x JSON.');
}

function parseCycloneDx(doc) {
  const out = [];
  const walk = (list) => {
    for (const c of list || []) {
      out.push(componentFromCdx(c));
      if (Array.isArray(c.components)) walk(c.components); // nested assemblies
    }
  };
  walk(doc.components);
  const meta = doc.metadata || {};
  return finish({
    format: 'CycloneDX',
    specVersion: String(doc.specVersion || ''),
    serialNumber: doc.serialNumber || null,
    createdAt: meta.timestamp || null,
    subject: meta.component ? { name: meta.component.name, version: meta.component.version || null } : null,
    components: out,
  });
}

function componentFromCdx(c) {
  const licences = [];
  for (const l of c.licenses || []) {
    if (l.license && (l.license.id || l.license.name)) licences.push(l.license.id || l.license.name);
    else if (l.expression) licences.push(l.expression);
  }
  return {
    ref: c['bom-ref'] || null,
    type: c.type || null,
    supplier: (c.supplier && c.supplier.name) || c.publisher || null,
    name: String(c.name || '').trim(),
    version: c.version !== undefined && c.version !== null ? String(c.version) : null,
    cpe: c.cpe || null,
    purl: c.purl || null,
    licences,
  };
}

function parseSpdx(doc) {
  const out = [];
  for (const p of doc.packages || []) {
    let cpe = null;
    let purl = null;
    for (const r of p.externalRefs || []) {
      const t = String(r.referenceType || '').toLowerCase();
      if (!cpe && (t === 'cpe23type' || t === 'cpe22type')) cpe = r.referenceLocator;
      if (!purl && t === 'purl') purl = r.referenceLocator;
    }
    const licence = p.licenseConcluded && p.licenseConcluded !== 'NOASSERTION' ? p.licenseConcluded : p.licenseDeclared;
    out.push({
      ref: p.SPDXID || null,
      type: p.primaryPackagePurpose ? p.primaryPackagePurpose.toLowerCase() : null,
      supplier: p.supplier || null,
      name: String(p.name || '').trim(),
      version: p.versionInfo ? String(p.versionInfo) : null,
      cpe,
      purl,
      licences: licence && licence !== 'NOASSERTION' ? [licence] : [],
    });
  }
  return finish({
    format: 'SPDX',
    specVersion: doc.spdxVersion,
    serialNumber: doc.documentNamespace || null,
    createdAt: (doc.creationInfo && doc.creationInfo.created) || null,
    subject: doc.name ? { name: doc.name, version: null } : null,
    components: out,
  });
}

function finish(sbom) {
  // Drop unnamed entries and exact duplicates (same name, version and CPE).
  const seen = new Set();
  const components = [];
  for (const c of sbom.components) {
    if (!c.name) continue;
    const parsed = c.cpe ? parseCpe(c.cpe) : null;
    const key = `${c.name}@${c.version}|${c.cpe || ''}|${c.purl || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    components.push({
      ...c,
      cpeKey: parsed ? cpeKey(parsed) : null,
      // The version used for matching: the component version, or the CPE version.
      matchVersion: c.version || (parsed && parsed.version) || null,
    });
  }
  const identified = components.filter((c) => c.cpeKey || c.purl).length;
  return { ...sbom, components, stats: { total: components.length, identified } };
}

/** Kernel version of a firmware, if its SBOM lists a Linux kernel. */
export function kernelVersionOf(components) {
  const k = components.find((c) => c.cpeKey === 'linux:linux_kernel') || components.find((c) => c.name === 'kernel' || c.name === 'linux' || c.name === 'linux-kernel');
  return k ? k.matchVersion : null;
}
