/**
 * Demo product line. The maker, the product names, the firmware version numbers and
 * the EU markets are fictional. Every firmware version is built from a real, unmodified
 * OpenWrt release image SBOM (source: OpenWrt Project, downloads.openwrt.org).
 */
export const DEMO_MANUFACTURER = {
  name: 'Nordhafen Networks GmbH (fictional demo maker)',
  mainEstablishment: 'DE',
  timeZone: 'Europe/Berlin',
};

export const DEMO_PRODUCTS = [
  {
    key: 'edge-gateway',
    name: 'Edge Gateway',
    description: 'Industrial edge gateway (demo product, fictional maker)',
    productType: 'Default',
    hardware: 'Raspberry Pi 4 class board (OpenWrt target bcm27xx/bcm2711)',
  },
  {
    key: 'branch-router',
    name: 'Branch Router',
    description: 'Small-office branch router (demo product, fictional maker)',
    productType: 'Important',
    hardware: 'MT7621 router board (OpenWrt target ramips/mt7621)',
  },
  {
    key: 'wifi6-ap',
    name: 'Wi-Fi 6 Access Point',
    description: 'Ceiling-mount Wi-Fi 6 access point (demo product, fictional maker)',
    productType: 'Default',
    hardware: 'MediaTek Filogic board (OpenWrt target mediatek/filogic)',
  },
];

/**
 * status: on_market | end_of_support | in_development
 * markets: ISO 3166-1 alpha-2 codes of EU Member States where the version is made available
 */
export const DEMO_FIRMWARE = [
  { product: 'edge-gateway', version: '3.4', status: 'on_market', markets: ['DE', 'AT', 'NL', 'DK'], sbom: '23.05.6-bcm27xx-bcm2711', openwrt: { release: '23.05.6', target: 'bcm27xx/bcm2711' } },
  { product: 'edge-gateway', version: '4.1', status: 'on_market', markets: ['DE', 'AT', 'NL', 'DK', 'BE'], sbom: '24.10.8-bcm27xx-bcm2711', openwrt: { release: '24.10.8', target: 'bcm27xx/bcm2711' } },
  { product: 'branch-router', version: '2.8', status: 'on_market', markets: ['DE', 'PL', 'CZ'], sbom: '23.05.5-ramips-mt7621', openwrt: { release: '23.05.5', target: 'ramips/mt7621' } },
  { product: 'branch-router', version: '3.0', status: 'on_market', markets: ['DE', 'PL', 'CZ', 'SK', 'AT'], sbom: '25.12.0-ramips-mt7621', openwrt: { release: '25.12.0', target: 'ramips/mt7621' } },
  { product: 'branch-router', version: '3.1', status: 'in_development', markets: [], sbom: '25.12.7-ramips-mt7621', openwrt: { release: '25.12.7', target: 'ramips/mt7621' } },
  { product: 'wifi6-ap', version: '1.2', status: 'on_market', markets: ['DE', 'FR', 'IT'], sbom: '24.10.0-mediatek-filogic', openwrt: { release: '24.10.0', target: 'mediatek/filogic' } },
  { product: 'wifi6-ap', version: '1.6', status: 'on_market', markets: ['DE', 'FR', 'IT', 'ES'], sbom: '25.12.7-mediatek-filogic', openwrt: { release: '25.12.7', target: 'mediatek/filogic' } },
];
