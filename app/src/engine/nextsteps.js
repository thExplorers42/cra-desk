// What is still open on an exposure case, in the order it happens. get-case answers with this list, so an
// agent can work a case step by step and knows which steps only a person may take.
import { planFixSummary } from './fixplan.js';

const AGENT = 'the agent, after the person confirms';
const PERSON = 'a person, in the CRA case panel';

/** @param view caseView() of the case. @returns {{step:string, who:string, tool?:string, inputs?:object}[]} */
export function openSteps(view) {
  if (view.closedAt) return [];
  const out = [];
  for (const e of view.possibleEvidence || []) {
    out.push({ step: `Link ${e.issueKey} "${e.summary}" as evidence, if it is about this vulnerability`, who: AGENT, tool: 'link-evidence', inputs: { reportKey: e.issueKey } });
  }
  const groups = new Map();
  for (const d of view.suggestedDecisions || []) {
    const r = view.rows.find((x) => x.firmwareKey === d.firmwareKey);
    if (!r) continue;
    const key = `${r.product}|${d.status}|${d.justification || ''}`;
    if (!groups.has(key)) groups.set(key, { product: r.product, status: d.status, justification: d.justification || undefined, versions: [] });
    groups.get(key).versions.push(r.version);
  }
  for (const g of groups.values()) {
    out.push({ step: `Decide ${g.product} ${g.versions.join(', ')}: suggested ${g.status.replace(/_/g, ' ')}`, who: AGENT, tool: 'record-decision', inputs: { ...g, versions: g.versions.join(', ') } });
  }
  const undecided = (view.rows || []).filter((r) => r.needsDecision && !r.decision && !(view.suggestedDecisions || []).some((d) => d.firmwareKey === r.firmwareKey));
  if (undecided.length) out.push({ step: `Check by hand and decide: ${undecided.map((r) => `${r.product} ${r.version}`).join(', ')}`, who: PERSON });
  if (view.rows.some((r) => r.decision && r.decision.status === 'affected')) {
    for (const f of (view.fixes || []).filter((x) => !(x.fix && (x.fix.taskKey || x.fix.availableAt)))) {
      const c = f.candidate;
      if (c && c.firmwareStatus !== 'in_development') {
        out.push({ step: `Record the fix as available for ${f.product}: firmware ${c.version} already contains it`, who: PERSON });
      } else {
        const version = c ? c.version : undefined;
        out.push({ step: `Plan the fix for ${f.product}${version ? ` in firmware ${version}` : '; ask which firmware version will contain it'}`, who: AGENT, tool: 'plan-fix', inputs: { product: f.product, firmwareVersion: version, summary: version ? planFixSummary(f, version, view.cveId) : undefined } });
      }
    }
    if (!(view.notifications || []).length) out.push({ step: 'Record awareness, only if it is actively exploited in the product. This starts the legal clocks', who: PERSON });
  }
  for (const n of view.notifications || []) {
    const s = n.stages.find((x) => !x.submission && x.dueAt);
    if (!s) continue;
    out.push({ step: `Draft the ${s.label.toLowerCase()} text for ${n.productName}, due ${s.dueText}`, who: AGENT, tool: 'draft-srp-fields', inputs: { product: n.productName, stage: s.key } });
    out.push({ step: `Submit the ${s.label.toLowerCase()} for ${n.productName} on the ENISA platform and record it`, who: PERSON });
  }
  if ((view.rows || []).some((r) => r.decision)) {
    for (const e of (view.evidence || []).filter((x) => !(x.replies || []).length)) out.push({ step: `Answer the customer on ${e.issueKey}`, who: PERSON });
  }
  return out;
}
