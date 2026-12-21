/** EU Member States, ISO 3166-1 alpha-2 code → English short name. */
export const EU_NAMES = Object.freeze({
  AT: 'Austria', BE: 'Belgium', BG: 'Bulgaria', HR: 'Croatia', CY: 'Cyprus', CZ: 'Czechia', DK: 'Denmark',
  EE: 'Estonia', FI: 'Finland', FR: 'France', DE: 'Germany', GR: 'Greece', HU: 'Hungary', IE: 'Ireland',
  IT: 'Italy', LV: 'Latvia', LT: 'Lithuania', LU: 'Luxembourg', MT: 'Malta', NL: 'Netherlands', PL: 'Poland',
  PT: 'Portugal', RO: 'Romania', SK: 'Slovakia', SI: 'Slovenia', ES: 'Spain', SE: 'Sweden',
});

export const EU_CODES = Object.freeze(Object.keys(EU_NAMES).sort((a, b) => EU_NAMES[a].localeCompare(EU_NAMES[b])));

/** Normalise "de", "Germany", " DE " → "DE"; unknown values → null. */
export function toEuCode(value) {
  if (!value) return null;
  const v = String(value).trim();
  const up = v.toUpperCase();
  if (EU_NAMES[up]) return up;
  if (up === 'EL') return 'GR';
  const byName = Object.entries(EU_NAMES).find(([, n]) => n.toLowerCase() === v.toLowerCase());
  return byName ? byName[0] : null;
}
