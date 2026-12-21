// Atlassian Document Format builders for descriptions and comments, plus a plain-text reader.
// Pure, so the shapes can be checked by the unit tests (Jira rejects a whole request for one bad node).

const inline = (x) => (typeof x === 'string' ? { type: 'text', text: x } : x);
const present = (x) => x !== null && x !== undefined && x !== false && x !== '' && !(Array.isArray(x) && x.length === 0);

export const adf = {
  doc: (...content) => ({ type: 'doc', version: 1, content: content.flat().filter(present) }),
  /** A paragraph from strings and inline nodes; nested arrays are flattened, empty parts dropped. */
  p: (...parts) => ({ type: 'paragraph', content: parts.flat(Infinity).filter(present).map(inline) }),
  text: (text, marks) => ({ type: 'text', text, ...(marks ? { marks } : {}) }),
  strong: (text) => ({ type: 'text', text, marks: [{ type: 'strong' }] }),
  code: (text) => ({ type: 'text', text, marks: [{ type: 'code' }] }),
  link: (text, href) => ({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] }),
  /** A bullet list. Each item is a string, an array of inline parts (one paragraph) or a block node. */
  ul: (...items) => ({
    type: 'bulletList',
    content: items.filter(present).map((i) => ({ type: 'listItem', content: [Array.isArray(i) || typeof i === 'string' ? adf.p(i) : i] })),
  }),
  heading: (level, text) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text }] }),
  panel: (panelType, ...content) => ({ type: 'panel', attrs: { panelType }, content: content.flat().filter(present) }),
  rule: () => ({ type: 'rule' }),
  mention: (accountId, text) => ({ type: 'mention', attrs: { id: accountId, ...(text ? { text } : {}) } }),
  /** A work item as a smart link when the site URL is known, else its key as text. */
  issue: (siteUrl, key) => (siteUrl ? { type: 'inlineCard', attrs: { url: `${siteUrl}/browse/${key}` } } : { type: 'text', text: key }),
};

/** Plain text of an ADF document (for scanning customer reports). */
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'inlineCard') return (node.attrs && node.attrs.url) || '';
  if (node.type === 'mention') return (node.attrs && node.attrs.text) || '';
  const inner = (node.content || []).map(adfToText).join(node.type === 'doc' || node.type === 'bulletList' || node.type === 'orderedList' ? '\n' : '');
  return node.type === 'paragraph' || node.type === 'heading' || node.type === 'listItem' ? `${inner}\n` : inner;
}

/**
 * A short quote of a report for the case: one line of text without the greeting, ending at a word.
 * @param {string} text
 * @param {number} [max]
 */
export function excerptOf(text, max = 400) {
  let t = String(text || '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(?:hello|hi|hey|good (?:morning|afternoon|evening)|dear [^,.!:]{1,60})(?: (?:team|all|there))?\s*[,!.:]\s*/i, '');
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.(-]+$/, '')}…`;
}

const INLINE = new Set(['text', 'mention', 'inlineCard', 'hardBreak', 'emoji', 'date', 'status']);
const BLOCK_IN = {
  doc: new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'panel', 'rule', 'blockquote', 'codeBlock', 'table', 'expand', 'mediaSingle']),
  panel: new Set(['paragraph', 'heading', 'bulletList', 'orderedList']),
  bulletList: new Set(['listItem']),
  orderedList: new Set(['listItem']),
  listItem: new Set(['paragraph', 'bulletList', 'orderedList', 'codeBlock']),
};

/**
 * Structural check of the subset of ADF Early Warning writes. Returns a list of problems (empty when fine).
 * Not the full schema: it catches the mistakes that make Jira reject a request.
 */
export function adfProblems(node, path = 'doc') {
  const out = [];
  if (!node || typeof node !== 'object') return [`${path}: not a node`];
  if (path === 'doc' && (node.type !== 'doc' || node.version !== 1)) out.push('doc: root must be {type: doc, version: 1}');
  const kids = node.content || [];
  if (node.type === 'text') {
    if (typeof node.text !== 'string' || node.text.length === 0) out.push(`${path}: text node with empty text`);
    for (const m of node.marks || []) if (m.type === 'link' && !(m.attrs && m.attrs.href)) out.push(`${path}: link without href`);
    return out;
  }
  if (node.type === 'mention' && !(node.attrs && node.attrs.id)) out.push(`${path}: mention without id`);
  if (node.type === 'inlineCard' && !(node.attrs && node.attrs.url)) out.push(`${path}: inlineCard without url`);
  if (node.type === 'paragraph' || node.type === 'heading') {
    kids.forEach((k, i) => { if (!INLINE.has(k && k.type)) out.push(`${path}.${i}: ${k && k.type} is not inline`); });
  } else if (BLOCK_IN[node.type]) {
    if ((node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'listItem' || node.type === 'panel') && kids.length === 0) out.push(`${path}: ${node.type} is empty`);
    kids.forEach((k, i) => { if (!BLOCK_IN[node.type].has(k && k.type)) out.push(`${path}.${i}: ${k && k.type} not allowed in ${node.type}`); });
  }
  kids.forEach((k, i) => out.push(...adfProblems(k, `${path}.${i}`)));
  return out;
}
