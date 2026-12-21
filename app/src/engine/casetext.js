// Text Early Warning writes on case work items. Pure (no Forge calls), so the ADF can be unit-tested.
import { adf } from './adf.js';
import { VEX_JUSTIFICATIONS } from './exposure.js';

function rowLine(r, label) {
  const fw = `${r.product} ${r.version}${r.component && r.component.version ? ` (${label || r.component.name} ${r.component.version})` : ''}`;
  if (r.verdict.status === 'not_affected') return [adf.strong(`${fw}: not affected. `), r.verdict.explanation];
  if (r.verdict.status === 'unknown') return [adf.strong(`${fw}: needs a manual check. `), r.verdict.explanation];
  const s = r.suggestion && r.suggestion.status === 'not_affected' ? ` Suggested: not affected (${VEX_JUSTIFICATIONS[r.suggestion.justification].toLowerCase()}).` : '';
  return [adf.strong(`${fw}: in the affected range. `), r.verdict.explanation, s];
}

/** The description of the case work item: why it was opened, the verdicts, the suggestion and the sources. */
export function caseDescription(doc) {
  const rows = doc.analysis.rows;
  const shipped = rows.filter((r) => r.shipped);
  const dev = rows.filter((r) => !r.shipped);
  const listed = doc.signal.listedBy.length ? doc.signal.listedBy.join(' and ') : 'the exploited list';
  const sourcesLinks = [
    adf.link('CVE record', `https://www.cve.org/CVERecord?id=${doc.cveId}`),
    ' · ',
    adf.link('NVD', `https://nvd.nist.gov/vuln/detail/${doc.cveId}`),
  ];
  if (doc.euvdId) sourcesLinks.push(' · ', adf.link('EUVD', `https://euvd.enisa.europa.eu/vulnerability/${doc.euvdId}`));
  if (doc.signal.listedBy.includes('CISA KEV')) sourcesLinks.push(' · ', adf.link('CISA KEV', 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'));
  return adf.doc(
    adf.panel('info', adf.p(
      `Early Warning opened this case because ${doc.cveId} is listed by ${listed}${doc.signal.dateAdded ? ` (added ${doc.signal.dateAdded})` : ''} and touches firmware you ship. `,
      adf.strong('No legal clock has started.'),
      ' Being on an exploited list is a signal to assess, not a reporting obligation. If you find it is exploited in your product, record when you became aware in the CRA case panel.',
    )),
    doc.vuln.name ? adf.p(adf.strong(doc.vuln.name)) : null,
    doc.vuln.description ? adf.p(doc.vuln.description.slice(0, 600)) : null,
    adf.heading(3, 'Firmware you ship'),
    shipped.length ? adf.ul(...shipped.map((r) => rowLine(r, doc.vuln.componentLabel))) : adf.p('No firmware you ship is in the affected range.'),
    dev.length ? adf.heading(3, 'Firmware in development') : null,
    dev.length ? adf.ul(...dev.map((r) => rowLine(r, doc.vuln.componentLabel))) : null,
    adf.heading(3, 'Suggestion'),
    adf.p(doc.analysis.suggestion.text, ' A person confirms every decision in the CRA case panel.'),
    adf.p('Sources: ', ...sourcesLinks, '. This product uses the NVD API but is not endorsed or certified by the NVD.'),
  );
}
