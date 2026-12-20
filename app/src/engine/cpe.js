/**
 * Parse CPE identifiers in both forms found in the wild:
 *   CPE 2.2 URI:            cpe:/o:linux:linux_kernel:5.15.167
 *   CPE 2.3 formatted str:  cpe:2.3:o:linux:linux_kernel:5.15.167:*:*:*:*:*:*:*
 * Returns null for anything that is not a CPE.
 */

function unescape23(value) {
  // CPE 2.3 escapes special characters with a backslash, e.g. pn\/dp
  return value.replace(/\\(.)/g, '$1');
}

function splitUnescaped(s) {
  const parts = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) {
      cur += c + s[i + 1];
      i++;
    } else if (c === ':') {
      parts.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  parts.push(cur);
  return parts;
}

export function parseCpe(cpe) {
  if (!cpe || typeof cpe !== 'string') return null;
  const s = cpe.trim();
  if (s.startsWith('cpe:2.3:')) {
    const p = splitUnescaped(s.slice('cpe:2.3:'.length));
    if (p.length < 4) return null;
    const [part, vendor, product, version, update] = p.map((x) => (x === undefined ? undefined : unescape23(x)));
    return normalise({ part, vendor, product, version, update });
  }
  if (s.startsWith('cpe:/')) {
    const p = s.slice('cpe:/'.length).split(':').map((x) => decodeURIComponent(x));
    const [part, vendor, product, version, update] = p;
    if (!vendor || !product) return null;
    return normalise({ part, vendor, product, version, update });
  }
  return null;
}

function normalise(c) {
  const clean = (x) => (x === undefined || x === '' ? undefined : x.toLowerCase());
  const anyOrNone = (x) => (x === undefined || x === '*' || x === '-' ? undefined : x);
  return {
    part: clean(c.part),
    vendor: clean(c.vendor),
    product: clean(c.product),
    version: anyOrNone(c.version),
    update: anyOrNone(clean(c.update)),
  };
}

/** "vendor:product" key used to join SBOM components with vulnerability data. */
export function cpeKey(cpe) {
  const p = typeof cpe === 'string' ? parseCpe(cpe) : cpe;
  if (!p || !p.vendor || !p.product) return null;
  return `${p.vendor}:${p.product}`;
}

/** Build the NVD virtualMatchString for a vendor:product key. */
export function virtualMatchString(key, part = '*') {
  const [vendor, product] = key.split(':');
  return `cpe:2.3:${part}:${vendor}:${product}`;
}
