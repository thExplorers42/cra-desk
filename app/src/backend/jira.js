// Thin wrapper over the Jira, Jira Service Management and Assets REST APIs.
// Every call runs as the app unless asUser is set.
import api, { route } from '@forge/api';

export { route };

export class ApiError extends Error {
  constructor(status, body, what) {
    let detail = '';
    try {
      const j = JSON.parse(body);
      detail = [...(j.errorMessages || []), ...Object.values(j.errors || {})].join(' ') || j.message || j.errorMessage || '';
    } catch (e) {
      detail = String(body || '').slice(0, 300);
    }
    super(`${what} failed (${status})${detail ? `: ${detail}` : ''}`);
    this.status = status;
    this.detail = detail;
  }
}

export const EXPERIMENTAL = { 'X-ExperimentalApi': 'opt-in' };

export async function jira(method, path, body, { asUser = false, headers = {} } = {}) {
  const requester = asUser ? api.asUser() : api.asApp();
  const res = await requester.requestJira(path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const text = await res.text();
  if (!res.ok) throw new ApiError(res.status, text, `${method} ${String((path && path.value) || path).split('?')[0]}`);
  return text ? JSON.parse(text) : null;
}

/** Like jira(), but returns null on 404. */
export async function jiraOrNull(method, path, body, opts) {
  try {
    return await jira(method, path, body, opts);
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

export async function getIssueProperty(issueIdOrKey, key) {
  const r = await jiraOrNull('GET', route`/rest/api/3/issue/${issueIdOrKey}/properties/${key}`);
  return r ? r.value : null;
}

export async function setIssueProperty(issueIdOrKey, key, value) {
  return jira('PUT', route`/rest/api/3/issue/${issueIdOrKey}/properties/${key}`, value);
}

export async function addComment(issueIdOrKey, adfDoc, { internal = true } = {}) {
  return jira('POST', route`/rest/api/3/issue/${issueIdOrKey}/comment`, {
    body: adfDoc,
    ...(internal ? { properties: [{ key: 'sd.public.comment', value: { internal: true } }] } : {}),
  });
}

/** Values of app-owned custom fields (Forge jira:customField). value null clears. */
export async function setAppFieldValue(fieldId, issueIds, value) {
  return jira('PUT', route`/rest/api/3/app/field/${fieldId}/value`, {
    updates: [{ issueIds: issueIds.map(Number), value }],
  });
}

/** Enhanced JQL search; returns all issues up to `max`. */
export async function searchIssues(jql, { fields = ['summary', 'status'], properties = [], max = 200 } = {}) {
  const out = [];
  let nextPageToken;
  do {
    const page = await jira('POST', route`/rest/api/3/search/jql`, {
      jql,
      fields,
      properties,
      maxResults: Math.min(100, max - out.length),
      ...(nextPageToken ? { nextPageToken } : {}),
    });
    out.push(...(page.issues || []));
    nextPageToken = page.nextPageToken;
  } while (nextPageToken && out.length < max);
  return out;
}

/* ------------------------------------------------------------------ ADF -- */

export const adf = {
  doc: (...content) => ({ type: 'doc', version: 1, content: content.flat().filter(Boolean) }),
  p: (...parts) => ({ type: 'paragraph', content: parts.flat().filter(Boolean).map((x) => (typeof x === 'string' ? { type: 'text', text: x } : x)) }),
  text: (text, marks) => ({ type: 'text', text, ...(marks ? { marks } : {}) }),
  strong: (text) => ({ type: 'text', text, marks: [{ type: 'strong' }] }),
  code: (text) => ({ type: 'text', text, marks: [{ type: 'code' }] }),
  link: (text, href) => ({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] }),
  ul: (...items) => ({ type: 'bulletList', content: items.flat().filter(Boolean).map((i) => ({ type: 'listItem', content: [Array.isArray(i) || typeof i === 'string' ? adf.p(i) : i] })) }),
  heading: (level, text) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text }] }),
  panel: (panelType, ...content) => ({ type: 'panel', attrs: { panelType }, content: content.flat().filter(Boolean) }),
  rule: () => ({ type: 'rule' }),
  mention: (accountId, text) => ({ type: 'mention', attrs: { id: accountId, text: text || '' } }),
  /** A work item as a smart link when the site URL is known, else its key as text. */
  issue: (siteUrl, key) => (siteUrl ? { type: 'inlineCard', attrs: { url: `${siteUrl}/browse/${key}` } } : { type: 'text', text: key }),
};

/** Plain text of an ADF document (for scanning customer reports). */
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  const inner = (node.content || []).map(adfToText).join(node.type === 'doc' || node.type === 'bulletList' || node.type === 'orderedList' ? '\n' : '');
  return node.type === 'paragraph' || node.type === 'heading' || node.type === 'listItem' ? `${inner}\n` : inner;
}
