// Assets (JSM) as the system of record for the product line:
// Product -> Firmware version -> Component, in the schema "Early Warning products".
import { jira, jiraOrNull, route } from './jira.js';
import { EU_NAMES, toEuCode } from '../engine/eu.js';

export const SCHEMA = { name: 'Early Warning products', key: 'CRAD', description: 'Products, firmware versions and SBOM components checked by Early Warning.' };

export const STATUS_LABELS = { on_market: 'On the market', end_of_support: 'Support ended', in_development: 'In development' };
const STATUS_FROM_LABEL = Object.fromEntries(Object.entries(STATUS_LABELS).map(([k, v]) => [v, k]));

/** Object types and attributes. type: text | textarea | int | select | ref.
 * Assets allows at most 70 characters in an object type description; attribute descriptions are kept as short. */
export const TYPES = {
  product: {
    name: 'Product',
    icon: 'Electronics',
    description: 'A product with digital elements placed on the EU market.',
    attributes: [
      { key: 'description', name: 'Description', type: 'textarea' },
      { key: 'productType', name: 'Product type', type: 'select', options: ['Default', 'Important', 'Critical'], description: 'CRA category: default, important (Annex III) or critical (Annex IV).' },
      { key: 'hardware', name: 'Hardware', type: 'text' },
      { key: 'manufacturer', name: 'Manufacturer', type: 'text' },
    ],
  },
  component: {
    name: 'Component',
    icon: 'Integrated Circuit',
    description: 'An identified SBOM component (with a CPE) shipped in firmware.',
    attributes: [
      { key: 'packageName', name: 'Package', type: 'text' },
      { key: 'version', name: 'Version', type: 'text' },
      { key: 'cpe', name: 'CPE product', type: 'text', description: 'vendor:product from the CPE in the SBOM' },
      { key: 'packages', name: 'Packages', type: 'int', description: 'SBOM packages with this CPE (kernel modules carry the kernel CPE).' },
      { key: 'licence', name: 'Licence', type: 'text' },
    ],
  },
  firmware: {
    name: 'Firmware version',
    icon: 'Module',
    description: 'A firmware version of a product, with the components from its SBOM.',
    attributes: [
      { key: 'product', name: 'Product', type: 'ref', target: 'product', refType: 'Reference' },
      { key: 'version', name: 'Version', type: 'text' },
      { key: 'status', name: 'Status', type: 'select', options: Object.values(STATUS_LABELS) },
      { key: 'markets', name: 'EU markets', type: 'select', options: Object.values(EU_NAMES), multi: true, description: 'Member States where this version is made available (SRP field 5).' },
      { key: 'kernel', name: 'Linux kernel', type: 'text' },
      { key: 'builtFrom', name: 'Built from', type: 'text' },
      { key: 'sbom', name: 'SBOM', type: 'text', description: 'Format and coverage of the SBOM Early Warning checks.' },
      { key: 'components', name: 'Components', type: 'ref', target: 'component', refType: 'Dependency', multi: true },
      { key: 'notChecked', name: 'Not checked', type: 'textarea', description: 'Packages without a CPE, so not matched to vulnerability records.' },
    ],
  },
};

const DEFAULT_TYPE_IDS = { text: 0, int: 1, textarea: 9, select: 10 };

export const ASSETS_NEEDED = 'This site has no Assets, where Early Warning keeps your products, firmware versions and SBOM components. Assets comes with Jira Service Management Standard, Premium and Enterprise, not with Free.';

export async function getWorkspaceId() {
  const r = await jiraOrNull('GET', route`/rest/servicedeskapi/assets/workspace`);
  const id = r && r.values && r.values[0] && r.values[0].workspaceId;
  if (!id) throw new Error(ASSETS_NEEDED);
  return id;
}

async function listSchemas(ws) {
  const r = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/objectschema/list?maxResults=100`);
  return r.values || [];
}

async function ensureSchema(ws, known) {
  if (known) {
    const s = await jiraOrNull('GET', route`/jsm/assets/workspace/${ws}/v1/objectschema/${known}`);
    if (s) return s.id;
  }
  const schemas = await listSchemas(ws);
  const sameName = schemas.find((s) => s.name === SCHEMA.name);
  if (sameName) return sameName.id; // created by an earlier, interrupted setup of this app
  let key = SCHEMA.key;
  const keys = new Set(schemas.map((s) => s.objectSchemaKey));
  for (let i = 2; keys.has(key); i += 1) key = `${SCHEMA.key}${i}`;
  const created = await jira('POST', route`/jsm/assets/workspace/${ws}/v1/objectschema/create`, { name: SCHEMA.name, objectSchemaKey: key, description: SCHEMA.description });
  return created.id;
}

async function iconIds(ws) {
  const icons = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/icon/global`);
  return Object.fromEntries(icons.map((i) => [i.name, i.id]));
}

async function referenceTypeIds(ws) {
  const list = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/config/referencetype`);
  return Object.fromEntries(list.map((r) => [r.name, r.id]));
}

/**
 * Create (or find) the schema, object types and attributes. Idempotent.
 * @returns {{workspaceId, schemaId, schemaKey, types: {product:{id, attrs:{}}, ...}}}
 */
export async function ensureAssetsModel(known = {}) {
  const ws = known.workspaceId || (await getWorkspaceId());
  const schemaId = await ensureSchema(ws, known.schemaId);
  const schema = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/objectschema/${schemaId}`);
  const existingTypes = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/objectschema/${schemaId}/objecttypes/flat`);
  const icons = await iconIds(ws);
  const refTypes = await referenceTypeIds(ws);
  const types = {};
  // product and component first: firmware references them
  for (const tk of ['product', 'component', 'firmware']) {
    const def = TYPES[tk];
    let type = existingTypes.find((t) => t.name === def.name);
    if (!type) {
      type = await jira('POST', route`/jsm/assets/workspace/${ws}/v1/objecttype/create`, {
        name: def.name,
        description: def.description,
        iconId: icons[def.icon] || Object.values(icons)[0],
        objectSchemaId: String(schemaId),
      });
    }
    const attrs = await jira('GET', route`/jsm/assets/workspace/${ws}/v1/objecttype/${type.id}/attributes`);
    const ids = { name: attrs.find((a) => a.name === 'Name' && a.label).id, key: attrs.find((a) => a.name === 'Key').id };
    for (const a of def.attributes) {
      const found = attrs.find((x) => x.name === a.name);
      if (found) {
        ids[a.key] = found.id;
        continue;
      }
      const body = { name: a.name, description: a.description || '', minimumCardinality: 0, maximumCardinality: a.multi ? -1 : 1 };
      if (a.type === 'ref') {
        Object.assign(body, { type: 1, typeValue: String(types[a.target].id), additionalValue: refTypes[a.refType] || refTypes.Reference || Object.values(refTypes)[0] });
      } else {
        Object.assign(body, { type: 0, defaultTypeId: DEFAULT_TYPE_IDS[a.type] });
        if (a.type === 'select') body.options = a.options.join(',');
      }
      const created = await jira('POST', route`/jsm/assets/workspace/${ws}/v1/objecttypeattribute/${type.id}`, body);
      ids[a.key] = created.id;
    }
    types[tk] = { id: type.id, name: def.name, attrs: ids };
  }
  return { workspaceId: ws, schemaId: String(schemaId), schemaKey: schema.objectSchemaKey, types };
}

/* ------------------------------------------------------------- objects -- */

function attrValues(model, typeKey, values) {
  const t = model.types[typeKey];
  const out = [];
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || (Array.isArray(v) && !v.length) || v === '') continue;
    const id = t.attrs[k];
    if (!id) continue;
    const list = Array.isArray(v) ? v : [v];
    out.push({ objectTypeAttributeId: String(id), objectAttributeValues: list.map((x) => ({ value: String(x) })) });
  }
  return out;
}

export async function findObjects(model, typeKey, extraAql = '') {
  const t = model.types[typeKey];
  const out = [];
  let startAt = 0;
  for (;;) {
    const q = `objectSchemaId = ${model.schemaId} AND objectTypeId = ${t.id}${extraAql ? ` AND ${extraAql}` : ''}`;
    const page = await jira('POST', route`/jsm/assets/workspace/${model.workspaceId}/v1/object/aql?startAt=${startAt}&maxResults=100&includeAttributes=true`, { qlQuery: q });
    out.push(...(page.values || []));
    if (page.isLast !== false || !(page.values || []).length) break;
    startAt += page.values.length;
  }
  return out;
}

/** Read an object's attributes into { key: value | [values] } using the model's attribute ids. */
export function readObject(model, typeKey, obj) {
  const t = model.types[typeKey];
  const byId = Object.fromEntries(Object.entries(t.attrs).map(([k, id]) => [String(id), k]));
  const out = { id: obj.id, objectKey: obj.objectKey, label: obj.label };
  for (const a of obj.attributes || []) {
    const k = byId[String(a.objectTypeAttributeId)];
    if (!k) continue;
    const vals = (a.objectAttributeValues || []).map((v) => (v.referencedObject ? { objectKey: v.referencedObject.objectKey, label: v.referencedObject.label, id: v.referencedObject.id } : v.value));
    out[k] = vals.length > 1 || TYPES[typeKey].attributes.find((x) => x.key === k && x.multi) ? vals : vals[0];
  }
  return out;
}

export async function createObject(model, typeKey, values) {
  return jira('POST', route`/jsm/assets/workspace/${model.workspaceId}/v1/object/create`, {
    objectTypeId: String(model.types[typeKey].id),
    attributes: attrValues(model, typeKey, values),
  });
}

export async function updateObject(model, typeKey, objectId, values) {
  return jira('PUT', route`/jsm/assets/workspace/${model.workspaceId}/v1/object/${objectId}`, {
    objectTypeId: String(model.types[typeKey].id),
    attributes: attrValues(model, typeKey, values),
  });
}

export function marketsToNames(codes = []) {
  return codes.map((c) => EU_NAMES[c]).filter(Boolean);
}

export function marketsToCodes(names = []) {
  return (Array.isArray(names) ? names : [names]).map(toEuCode).filter(Boolean);
}

export function statusFromLabel(label) {
  return STATUS_FROM_LABEL[label] || 'on_market';
}

export function objectUrlPath(model, obj) {
  return `/jira/assets/object-schema/${model.schemaId}?typeId=${obj.objectTypeId || ''}&objectId=${obj.id}`;
}
