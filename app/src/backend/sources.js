// Public vulnerability data. GET requests only; nothing about the customer leaves Atlassian.
//
//  - EUVD exploited list (ENISA): CISA KEV + EU KEV, with EUVD IDs
//  - CISA Known Exploited Vulnerabilities catalog (CC0): names and short descriptions
//  - NVD CVE API 2.0: CPE configurations. This product uses the NVD API but is not endorsed or certified by the NVD.
//  - CVE Program records (CVE JSON 5): the CNA's own affected versions and source files
import { fetch } from '@forge/api';

export const URLS = {
  euvdKev: 'https://euvdservices.enisa.europa.eu/api/kev/dump',
  cisaKev: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
  nvd: 'https://services.nvd.nist.gov/rest/json/cves/2.0',
  cveOrg: 'https://cveawg.mitre.org/api/cve/',
};

export const ATTRIBUTION = [
  'Exploited lists: EUVD (ENISA) and the CISA Known Exploited Vulnerabilities catalog (CC0).',
  'This product uses the NVD API but is not endorsed or certified by the NVD.',
  'CVE records: CVE Program (cve.org); © The MITRE Corporation, used under the CVE Terms of Use.',
  'SBOMs of the demo product line: OpenWrt Project, downloads.openwrt.org.',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, { retries = 2, what = url } = {}) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'CRA-Desk (Atlassian Forge app)' } });
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
      last = new Error(`${what}: HTTP ${res.status}`);
      if (res.status === 403 || res.status === 429 || res.status >= 500) {
        await sleep(3000 * (attempt + 1));
        continue;
      }
      throw last;
    } catch (e) {
      last = e;
      if (attempt < retries) await sleep(1500 * (attempt + 1));
    }
  }
  throw last;
}

/** [{cveId, euvdId, dateAdded, sources:['cisa_kev'|'eukev_kev']}] */
export async function getEuvdExploited() {
  const d = await getJson(URLS.euvdKev, { what: 'EUVD exploited list' });
  return (Array.isArray(d) ? d : d && (d.items || d.content)) || [];
}

/** { catalogVersion, dateReleased, vulnerabilities:[{cveID, vendorProject, product, vulnerabilityName, dateAdded, shortDescription, ...}] } */
export async function getCisaKev() {
  return getJson(URLS.cisaKev, { what: 'CISA KEV' });
}

/** The NVD "cve" object for one CVE, or null. */
export async function getNvdCve(cveId) {
  const d = await getJson(`${URLS.nvd}?cveId=${encodeURIComponent(cveId)}`, { what: `NVD ${cveId}` });
  return d && d.vulnerabilities && d.vulnerabilities[0] ? d.vulnerabilities[0].cve : null;
}

/** One page of every CVE that NVD flags as known exploited. */
export async function getNvdKevPage(startIndex = 0, resultsPerPage = 500) {
  return getJson(`${URLS.nvd}?hasKev&resultsPerPage=${resultsPerPage}&startIndex=${startIndex}`, { what: 'NVD exploited list', retries: 3 });
}

/** CVE JSON 5 record, reduced to what the matcher needs (the full kernel records are large). */
export async function getCveRecord(cveId) {
  const d = await getJson(`${URLS.cveOrg}${encodeURIComponent(cveId)}`, { what: `CVE record ${cveId}` });
  return d ? reduceCve5(d) : null;
}

export function reduceCve5(d) {
  const cna = (d.containers && d.containers.cna) || {};
  const metrics = [];
  for (const m of [...(cna.metrics || []), ...((d.containers.adp || []).flatMap((a) => a.metrics || []))]) {
    const v = m.cvssV3_1 || m.cvssV3_0 || m.cvssV4_0;
    if (v && v.baseScore !== undefined) metrics.push({ score: v.baseScore, vector: v.vectorString || null, severity: v.baseSeverity || null });
  }
  return {
    cveMetadata: { cveId: d.cveMetadata.cveId, assignerShortName: d.cveMetadata.assignerShortName, datePublished: d.cveMetadata.datePublished || null },
    containers: {
      cna: {
        title: cna.title || null,
        descriptions: (cna.descriptions || []).filter((x) => String(x.lang || '').startsWith('en')).slice(0, 1).map((x) => ({ lang: x.lang, value: String(x.value).slice(0, 3000) })),
        affected: (cna.affected || []).map((a) => ({
          vendor: a.vendor,
          product: a.product,
          defaultStatus: a.defaultStatus,
          programFiles: a.programFiles || [],
          cpes: a.cpes || [],
          versions: (a.versions || []).filter((v) => v.versionType !== 'git'),
        })),
      },
    },
    cvss: metrics[0] || null,
  };
}
