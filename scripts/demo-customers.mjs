#!/usr/bin/env node
// Demo customers and a customer report for the Early Warning golden journey.
//
// Demo e-mail addresses are plus-addressed variants of the site admin's own address
// (FORGE_EMAIL from the context pack .env), for example name+cra-demo-1@example.com. Mail sent to
// them reaches only the admin's own inbox. No other address is ever used, and this script never
// prints an address or the site hostname.
//
// Usage: node scripts/demo-customers.mjs [report]
//   (no argument)  create the demo customers and add them to the CRA service project
//   report         also raise the demo report "Branch routers rooted" on behalf of demo customer 1
import { readFileSync } from 'node:fs';

const ENV = process.env.CRA_DESK_ENV || new URL('../../../codegeist-context/.env', import.meta.url).pathname;
const env = Object.fromEntries(readFileSync(ENV, 'utf8').split('\n')
  .map((l) => l.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
  .filter(Boolean)
  .map(([, k, v]) => [k, v.replace(/^['"]|['"]$/g, '')]));
const site = `https://${env.FORGE_TEST_SITE.replace(/^https:\/\//, '').replace(/\/$/, '')}`;
const auth = `Basic ${Buffer.from(`${env.FORGE_EMAIL}:${env.FORGE_API_TOKEN}`).toString('base64')}`;
const [local, domain] = env.FORGE_EMAIL.split('@');
const demoEmail = (tag) => `${local.split('+')[0]}+${tag}@${domain}`;

const CUSTOMERS = [
  { tag: 'cra-demo-1', displayName: 'Lena Marquardt (Stadtwerke Elbtal, network operations)' },
  { tag: 'cra-demo-2', displayName: 'Tomás Rey (independent security researcher)' },
];

const REPORT = {
  summary: 'Two Branch Router units on firmware 3.0 were rooted',
  description: [
    'Hello,',
    '',
    'Two of our Branch Router units running firmware 3.0 were compromised last night. Our SOC found an unknown binary in /tmp running as root and outbound connections to an address we do not know.',
    'We isolated both units. A third unit on firmware 2.8 shows the same binary.',
    'The national CERT bulletin mentions a Linux kernel flaw that is being exploited (CVE-2026-52910). Is our firmware affected, and is an update available?',
    '',
    'Lena Marquardt, network operations',
  ].join('\n'),
};

const mask = (s) => String(s).split(env.FORGE_EMAIL.split('@')[1]).join('<domain>').split(site).join('<site>');

async function api(method, path, body) {
  const res = await fetch(`${site}${path}`, {
    method,
    headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json', 'X-ExperimentalApi': 'opt-in' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  return { status: res.status, json, text };
}

async function serviceDeskId() {
  const r = await api('GET', '/rest/servicedeskapi/servicedesk?limit=100');
  const sd = (r.json.values || []).find((x) => x.projectKey === 'CRA');
  if (!sd) throw new Error('No service project CRA. Run Early Warning setup first.');
  return sd.id;
}

async function ensureCustomer(sdId, c) {
  const email = demoEmail(c.tag);
  const created = await api('POST', '/rest/servicedeskapi/customer', { email, displayName: c.displayName });
  let accountId = created.json && created.json.accountId;
  if (!accountId) {
    // Already exists: find it among the project's customers, or by searching users.
    const found = await api('GET', `/rest/servicedeskapi/servicedesk/${sdId}/customer?query=${encodeURIComponent(c.tag)}&limit=50`);
    accountId = found.json && (found.json.values || []).map((v) => v.accountId)[0];
    if (!accountId) {
      const users = await api('GET', `/rest/api/3/user/search?query=${encodeURIComponent(email)}`);
      accountId = Array.isArray(users.json) && users.json[0] ? users.json[0].accountId : null;
    }
  }
  if (!accountId) throw new Error(`Could not create or find demo customer ${c.tag} (HTTP ${created.status}: ${mask(created.text).slice(0, 200)})`);
  const add = await api('POST', `/rest/servicedeskapi/servicedesk/${sdId}/customer`, { accountIds: [accountId] });
  if (add.status >= 300) throw new Error(`Could not add ${c.tag} to the service project (HTTP ${add.status})`);
  console.log(`demo customer ${c.tag} ready: ${c.displayName}`);
  return accountId;
}

async function raiseReport(sdId, onBehalfOf) {
  const types = await api('GET', `/rest/servicedeskapi/servicedesk/${sdId}/requesttype?limit=100`);
  const prefer = ['Report a security problem', 'Report a system problem', 'Report a bug', 'Get help', 'Get IT help'];
  const list = types.json.values || [];
  const type = prefer.map((n) => list.find((t) => t.name === n)).find(Boolean) || list.find((t) => t.name !== 'Exposure case');
  const r = await api('POST', '/rest/servicedeskapi/request', {
    serviceDeskId: sdId,
    requestTypeId: type.id,
    raiseOnBehalfOf: onBehalfOf,
    requestFieldValues: { summary: REPORT.summary, description: REPORT.description },
  });
  if (r.status >= 300) throw new Error(`Could not raise the report (HTTP ${r.status}: ${mask(r.text).slice(0, 300)})`);
  console.log(`report ${r.json.issueKey} raised as "${type.name}" on behalf of demo customer 1`);
}

const sdId = await serviceDeskId();
const ids = [];
for (const c of CUSTOMERS) ids.push(await ensureCustomer(sdId, c));
if (process.argv[2] === 'report') await raiseReport(sdId, ids[0]);
