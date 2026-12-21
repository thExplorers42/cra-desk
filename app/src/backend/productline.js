// The product line: products, firmware versions and their SBOM components, kept in
// Assets (for people, the portal and Rovo) and mirrored compactly in Forge storage
// (for fast matching).
import { parseSbom, kernelVersionOf } from '../engine/sbom.js';
import { distinctProducts, productLabel } from '../engine/triage.js';
import { DEMO_MANUFACTURER, DEMO_PRODUCTS, DEMO_FIRMWARE } from '../data/demo-product-line.js';
import { createObject, updateObject, findObjects, readObject, marketsToNames, marketsToCodes, STATUS_LABELS, statusFromLabel } from './assets.js';
import { getConfig, updateConfig, saveFirmware, loadFirmware } from './store.js';

import sbom2305bcm from '../data/sboms/23.05.6-bcm27xx-bcm2711.bom.cdx.json';
import sbom2410bcm from '../data/sboms/24.10.8-bcm27xx-bcm2711.bom.cdx.json';
import sbom2305ramips from '../data/sboms/23.05.5-ramips-mt7621.bom.cdx.json';
import sbom2512ramips from '../data/sboms/25.12.0-ramips-mt7621.bom.cdx.json';
import sbom25127ramips from '../data/sboms/25.12.7-ramips-mt7621.bom.cdx.json';
import sbom2410filogic from '../data/sboms/24.10.0-mediatek-filogic.bom.cdx.json';
import sbom25127filogic from '../data/sboms/25.12.7-mediatek-filogic.bom.cdx.json';

const BUNDLED_SBOMS = {
  '23.05.6-bcm27xx-bcm2711': sbom2305bcm,
  '24.10.8-bcm27xx-bcm2711': sbom2410bcm,
  '23.05.5-ramips-mt7621': sbom2305ramips,
  '25.12.0-ramips-mt7621': sbom2512ramips,
  '25.12.7-ramips-mt7621': sbom25127ramips,
  '24.10.0-mediatek-filogic': sbom2410filogic,
  '25.12.7-mediatek-filogic': sbom25127filogic,
};

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const firmwareKeyOf = (productName, version) => `${slug(productName)}@${version}`;

function sbomSummary(sbom) {
  const products = distinctProducts(sbom.components);
  return `${sbom.format} ${sbom.specVersion} · ${sbom.stats.total} packages · ${sbom.stats.identified} with an identifier (${products.length} distinct products)`;
}

function notCheckedText(sbom) {
  const names = sbom.components.filter((c) => !c.cpeKey).map((c) => `${c.name}${c.version ? ` ${c.version}` : ''}`);
  const text = names.join(', ');
  return text.length > 1800 ? `${text.slice(0, 1800)} … (${names.length} packages)` : `${text} (${names.length} packages)`;
}

/** Component objects for the identified products of an SBOM, reusing existing ones. */
async function ensureComponents(model, sbom, cache) {
  const keys = [];
  for (const p of distinctProducts(sbom.components)) {
    const label = productLabel(p.cpeKey);
    const name = `${label} ${p.version || ''}`.trim();
    let key = cache.get(name);
    if (!key) {
      const licence = (sbom.components.find((c) => c.name === p.name) || {}).licences || [];
      const created = await createObject(model, 'component', {
        name,
        packageName: p.packages.length > 1 ? `${p.name} and ${p.packages.length - 1} more` : p.name,
        version: p.version,
        cpe: p.cpeKey,
        packages: p.packages.length,
        licence: licence.join(', '),
      });
      key = created.objectKey;
      cache.set(name, key);
    }
    keys.push(key);
  }
  return keys;
}

async function componentCache(model) {
  const existing = await findObjects(model, 'component');
  return new Map(existing.map((o) => [o.label, o.objectKey]));
}

async function productObjects(model) {
  const list = await findObjects(model, 'product');
  return new Map(list.map((o) => [o.label, readObject(model, 'product', o)]));
}

/**
 * Add or update one firmware version: Assets objects plus the storage mirror.
 * @param {object} p { productName, version, status, markets (codes), sbom (parsed), builtFrom?, demo? }
 */
export async function upsertFirmware(cfg, p, caches = {}) {
  const model = cfg.assets;
  const products = caches.products || (await productObjects(model));
  const product = products.get(p.productName);
  if (!product) throw new Error(`Product "${p.productName}" does not exist in Assets.`);
  const compCache = caches.components || (await componentCache(model));
  const componentKeys = await ensureComponents(model, p.sbom, compCache);
  const name = `${p.productName} ${p.version}`;
  const kernel = kernelVersionOf(p.sbom.components);
  const values = {
    name,
    product: product.objectKey,
    version: p.version,
    status: STATUS_LABELS[p.status] || STATUS_LABELS.on_market,
    markets: marketsToNames(p.markets),
    kernel,
    builtFrom: p.builtFrom || '',
    sbom: sbomSummary(p.sbom),
    components: componentKeys,
    notChecked: notCheckedText(p.sbom),
  };
  const existing = (caches.firmwareObjects || (await findObjects(model, 'firmware'))).find((o) => o.label === name);
  const obj = existing ? (await updateObject(model, 'firmware', existing.id, values), existing) : await createObject(model, 'firmware', values);
  const fw = {
    key: firmwareKeyOf(p.productName, p.version),
    objectId: String(obj.id),
    objectKey: obj.objectKey,
    product: p.productName,
    productObjectKey: product.objectKey,
    productType: product.productType || null,
    version: p.version,
    status: p.status,
    markets: p.markets,
    kernel,
    builtFrom: p.builtFrom || null,
    sbomStats: { format: p.sbom.format, specVersion: p.sbom.specVersion, total: p.sbom.stats.total, identified: p.sbom.stats.identified, products: distinctProducts(p.sbom.components).length },
    demo: Boolean(p.demo),
    components: p.sbom.components,
    addedAt: new Date().toISOString(),
  };
  await saveFirmware(fw);
  return fw;
}

/** A product object in Assets, created when it does not exist yet. */
export async function ensureProduct(cfg, name, productType = 'Default') {
  const products = await productObjects(cfg.assets);
  if (products.has(name)) return products.get(name);
  const org = cfg.organisation || {};
  const created = await createObject(cfg.assets, 'product', { name, productType, manufacturer: org.manufacturer || '' });
  return { objectKey: created.objectKey, id: created.id, productType };
}

/** Load the demo product line. Idempotent: existing objects are reused. */
export async function loadDemoProductLine({ report = async () => {} } = {}) {
  const cfg = await getConfig();
  if (!cfg.setupDone || !cfg.assets) throw new Error('Run setup first.');
  const model = cfg.assets;
  const products = await productObjects(model);
  for (const p of DEMO_PRODUCTS) {
    if (products.has(p.name)) continue;
    const created = await createObject(model, 'product', { name: p.name, description: p.description, productType: p.productType, hardware: p.hardware, manufacturer: DEMO_MANUFACTURER.name });
    products.set(p.name, { objectKey: created.objectKey, id: created.id, productType: p.productType });
  }
  await report(`${DEMO_PRODUCTS.length} products ready in Assets`);
  const caches = { products, components: await componentCache(model), firmwareObjects: await findObjects(model, 'firmware') };
  let n = 0;
  for (const f of DEMO_FIRMWARE) {
    const product = DEMO_PRODUCTS.find((p) => p.key === f.product);
    const sbom = parseSbom(BUNDLED_SBOMS[f.sbom]);
    await upsertFirmware(cfg, {
      productName: product.name,
      version: f.version,
      status: f.status,
      markets: f.markets,
      sbom,
      builtFrom: `OpenWrt ${f.openwrt.release}, ${f.openwrt.target} (real SBOM, downloads.openwrt.org)`,
      demo: true,
    }, caches);
    n += 1;
    await report(`Firmware ${product.name} ${f.version} ready (${n} of ${DEMO_FIRMWARE.length})`);
  }
  await updateConfig((current) => {
    const org = current.organisation || {};
    return {
      ...current,
      organisation: {
        ...org,
        manufacturer: org.manufacturer || DEMO_MANUFACTURER.name,
        mainEstablishment: org.mainEstablishment || DEMO_MANUFACTURER.mainEstablishment,
        timeZone: org.timeZone || DEMO_MANUFACTURER.timeZone,
      },
      demoLoaded: true,
      demoLoadedAt: new Date().toISOString(),
    };
  });
  return loadFirmware({ expand: false });
}

/** Refresh the storage mirror from Assets (status and markets may be edited there). */
export async function syncFirmwareFromAssets() {
  const cfg = await getConfig();
  if (!cfg.assets) return [];
  const model = cfg.assets;
  const objects = await findObjects(model, 'firmware');
  const stored = await loadFirmware();
  const out = [];
  for (const fw of stored) {
    const o = objects.find((x) => String(x.id) === String(fw.objectId));
    if (!o) continue;
    const a = readObject(model, 'firmware', o);
    const status = statusFromLabel(a.status);
    const markets = marketsToCodes(a.markets || []);
    if (status !== fw.status || markets.join() !== (fw.markets || []).join()) {
      await saveFirmware({ ...fw, status, markets });
      out.push({ key: fw.key, status, markets });
    }
  }
  return out;
}
