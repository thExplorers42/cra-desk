# DATA.md: where every piece of data comes from

Status: every source below was fetched and checked on **2026-12-21**. Raw downloads sit in `data/raw/` (git-ignored). Small unmodified copies used by the tests sit in `app/test/fixtures/` with a `NOTICE.md`.

## 1. Real data the product uses live

| Source | What we use | Access | Licence / terms (verified) | How we use it |
|---|---|---|---|---|
| **CISA Known Exploited Vulnerabilities (KEV)** catalog. https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json | `cveID`, `vendorProject`, `product`, `vulnerabilityName`, `dateAdded`, `shortDescription`, `requiredAction`, `knownRansomwareCampaignUse`, `notes`, `cwes` | One GET per sync (about 2 MB), no key | **CC0 1.0** (licence text checked in an earlier session) | Exploitation signal plus the human-readable description shown on the case. Catalog 2026.12.18 has **1,861** entries; **156** were added between 11 Sep and 18 Dec 2026. |
| **ENISA European Vulnerability Database (EUVD)**. https://euvdservices.enisa.europa.eu/api/kev/dump and `/api/enisaid?id=` | KEV dump: `cveId`, `euvdId`, `dateAdded`, `sources` (`cisa_kev`, `eukev_kev`). Record: `id`, `aliases`, `epss`, `exploitedSince`, `baseScore` | One GET per sync (about 290 KB), no key | ENISA Legal Notice: "Reproduction of ENISA material published on this website is authorized, provided the source is acknowledged". **No EUVD-specific data licence was found** (legal.md §11). We attribute "Source: ENISA European Vulnerability Database (EUVD)" and never imply endorsement. | The **EU signal**: the dump has **1,896** entries, and **32** come only from the EU KEV catalogue (not CISA). 178 were added since 11 Sep 2026. It also supplies the EUVD ID for SRP field v20 (CVE-2026-52910 → EUVD-2026-38034). |
| **NVD CVE API 2.0**. https://services.nvd.nist.gov/rest/json/cves/2.0 | `configurations` (CPE match criteria with version bounds), `cisaExploitAdd`, CVSS metrics, descriptions | Query by `hasKev` plus `kevStartDate`/`kevEndDate` (one call per 90-day window), then `cveId` for single records. 5 requests per 30 s without a key. | NVD Terms of Use: services must display **"This product uses the NVD API but is not endorsed or certified by the NVD."** We show it on the setup page and in the README. If we modify content, we must not attribute it to NVD. | Second, independent version-range source. It cross-checks the CNA data and is the fallback when a CNA gives coarse ranges (example: CVE-2024-1086, where the CNA says 3.15 ≤ v < 6.8 and NVD has per-branch fixes). |
| **CVE Program records (CVE JSON 5)**. https://cveawg.mitre.org/api/cve/{id} | CNA `affected` blocks (per-branch `lessThanOrEqual` ranges, `defaultStatus`), `programFiles`, descriptions, ADP containers | One GET per matched CVE | CVE Terms of Use: MITRE grants "a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare derivative works of, publicly display, publicly perform, sublicense, and distribute" CVE, "provided that you reproduce MITRE's copyright designation and this license in any such copy". `app/test/fixtures/NOTICE.md` carries it. | Primary range source for the Linux kernel. The kernel CNA publishes the exact fixed version per stable branch (CVE-2026-52910: 5.10.259, 5.15.210, 6.1.176, 6.6.143, 6.12.94, 6.18.36, 7.0.13). `programFiles` feeds the code-presence check. |

Live data verified on 2026-12-21 for the demo CVE:

| CVE | KEV added | EUVD | Kernel files | Fixed in (5.15 / 6.6 / 6.12) |
|---|---|---|---|---|
| CVE-2026-52910 (BPF reuseport race) | 2026-12-09 | EUVD-2026-38034, EPSS 0.67 | net/core/filter.c | 5.15.210 / 6.6.143 / 6.12.94 |
| CVE-2026-46300 (skbuff shared frags, via ESP) | 2026-10-28 | EUVD-2026-31535 | net/core/skbuff.c | 5.15.208 / 6.6.141 / 6.12.91 |
| CVE-2026-53266 (ebtables SNAT) | 2026-09-18 | EUVD-2026-39217 | net/bridge/netfilter/ebt_snat.c | 5.15.210 / 6.6.143 / 6.12.94 |
| CVE-2025-39964 (AF_ALG) | 2026-09-18 | from dump | crypto/af_alg.c | 5.15.194 / 6.6.108 / 6.12.49 |
| CVE-2025-39682 (kTLS receive) | 2026-09-18 | from dump | net/tls/tls_sw.c | introduced in 6.0 / 6.6.103 / 6.12.44 |

## 2. Real SBOMs: the demo product line's firmware

**OpenWrt release SBOMs (CycloneDX 1.4 JSON).** OpenWrt publishes one per target from 23.05.5 onward. It does not publish them for 22.03.7 or 23.05.0, which we checked; the downloads were empty. URL pattern, verified HTTP 200:

`https://downloads.openwrt.org/releases/<release>/targets/<target>/<subtarget>/openwrt-<release>-<target>-<subtarget>.bom.cdx.json`

| File (data/raw/openwrt/) | Release | Target | Kernel | Components | With CPE |
|---|---|---|---|---|---|
| 23.05.5-ramips-mt7621 | 23.05.5 | ramips/mt7621 | 5.15.167 | 116 | 14 |
| 23.05.6-bcm27xx-bcm2711 | 23.05.6 | bcm27xx/bcm2711 | 5.15.189 | 131 | 21 |
| 23.05.6-ramips-mt7621 | 23.05.6 | ramips/mt7621 | 5.15.189 | 116 | 14 |
| 24.10.0-mediatek-filogic | 24.10.0 | mediatek/filogic | 6.6.73 | 133 | 14 |
| 24.10.0-ramips-mt7621 | 24.10.0 | ramips/mt7621 | 6.6.73 | 126 | 14 |
| 24.10.4-ath79-generic | 24.10.4 | ath79/generic | 6.6.110 | 140 | 53 |
| 24.10.8-bcm27xx-bcm2711 | 24.10.8 | bcm27xx/bcm2711 | 6.6.144 | 134 | 59 |
| 24.10.8-ramips-mt7621 | 24.10.8 | ramips/mt7621 | 6.6.144 | 126 | 47 |
| 25.12.0-bcm27xx-bcm2711 | 25.12.0 | bcm27xx/bcm2711 | 6.12.71 | 142 | 59 |
| 25.12.0-ramips-mt7621 | 25.12.0 | ramips/mt7621 | 6.12.71 | 130 | 46 |
| 25.12.7-ath79-generic | 25.12.7 | ath79/generic | 6.12.122 | 145 | 52 |
| 25.12.7-mediatek-filogic | 25.12.7 | mediatek/filogic | 6.12.122 | 135 | 48 |
| 25.12.7-ramips-mt7621 | 25.12.7 | ramips/mt7621 | 6.12.122 | 130 | 46 |

- **Licence.** The SBOMs are factual build metadata generated by the OpenWrt build system: package names, versions, CPEs, licences. OpenWrt states no separate licence for them. We use them **unmodified** and attribute "Source: OpenWrt Project, downloads.openwrt.org, release X, target Y" in the setup page, the README and the fixtures NOTICE. If the project objected, the demo would switch to SBOMs regenerated from the public build recipes.
- **Known limitation (shown in the product).** These SBOMs describe the image for a target, not a specific device. Device-specific packages such as Wi-Fi drivers and firmware blobs can be missing (openwrt/openwrt issue #26626, 2026-11-11). CVE matching only covers components that carry a CPE: 14 to 59 of 116 to 145 per image. The case and the firmware view say how many components could not be checked.
- **Kernel module names → kernel features.** Verified against OpenWrt's own package definitions in `package/kernel/linux/modules/` on branch `openwrt-24.10`, read via the GitHub API:
  - `kmod-crypto-user` ships `crypto/af_alg.ko` and `algif_*` (`CONFIG_CRYPTO_USER_API`)
  - `kmod-tls` ships `net/tls/tls.ko` (`CONFIG_TLS`)
  - `kmod-ipsec`, `kmod-ipsec4` and `kmod-ipsec6` ship ESP/XFRM (`CONFIG_INET_ESP` …)
  - `kmod-ebtables*` ship bridge netfilter (`CONFIG_BRIDGE_NF_EBTABLES`)

  We reference the names only; no OpenWrt code is copied.

## 3. How the data is transformed

1. **SBOM → components.** `app/src/engine/sbom.js` reads CycloneDX 1.2–1.6 and SPDX 2.x JSON. For each component it keeps name, version, CPE, purl and licence, plus `cpeKey = vendor:product` from the CPE. Duplicates are dropped. Nothing is invented: a component without a CPE stays "not identified" and is counted.
2. **Exploited list → candidates.** The EUVD KEV dump (CISA KEV plus EU KEV) gives CVE IDs and dates. CISA KEV adds descriptions. Only entries added since the last sync are new; the first sync starts at 11 Sep 2026, the day Art 14 started to apply (Guidance para 217).
3. **Candidate × component → verdict.** `app/src/engine/match.js` evaluates the CNA record and the NVD configurations against each component's version. Every verdict carries its rule ("5.15.189 is inside 4.5 ≤ v, below the 5.15.210 fix"), its source, the fixed version on the same branch, and a conflict flag when the two sources disagree.
4. **Verdict → code presence.** `app/src/engine/exposure.js` maps the CVE's `programFiles` to kernel subsystems, then checks the SBOM for the module packages that ship them. The result is a suggestion with a confidence and the evidence: the list of packages it looked for, and the kernel config option to confirm. A person confirms it.

Tests: `cd app && npm test` runs 90 tests. The engine tests use these real files: CNA and NVD ranges for 8 kernels, the two-block CVE-2026-53266 record, the coarse CVE-2024-1086 record, OpenSSH letter-suffix versions, real SBOM parsing, and the code-presence check.

## 4. What is synthetic (and labelled so in the product)

| Synthetic item | Why | How it is labelled |
|---|---|---|
| The manufacturer **Nordhafen Networks GmbH**, its three product names (Edge Gateway, Branch Router, Wi-Fi 6 Access Point) and their firmware version numbers | No real maker publishes its product-to-firmware mapping | "Demo product line (fictional maker, real OpenWrt SBOMs)" on the setup page; README; DATA.md |
| Mapping of firmware versions to OpenWrt images, e.g. Branch Router 3.0 = OpenWrt 25.12.0 ramips/mt7621 | It makes the real SBOMs belong to a product | Shown on each firmware object ("Built from OpenWrt 25.12.0, ramips/mt7621") |
| EU Member States where each version is sold | Needed for SRP field 5; no public source exists for a fictional maker | Demo label on the Assets objects |
| The customer who reports exploitation, its message and evidence | Real incident reports are confidential | Demo customer accounts use plus-addressed variants of the operator's own email; the request is marked as demo data |
| SRP reference numbers entered when recording a submission | The SRP is not called (it has no API) | The person types them; demo values look like `DEMO-…` |

**Demo emails.** No email is sent to any real person or company. Demo customers are JSM customer accounts on the demo site whose addresses are plus-addressed variants of the site operator's own address. The address is read from the environment and never printed or committed. The script that creates them is `scripts/demo-customers.mjs` (written during the build).

## 5. Data we decided not to use

- **OSV.dev**: good for language ecosystems (npm, PyPI). Embedded firmware SBOMs identify components by CPE, and the kernel CNA ranges already come from CVE records. It may be added later for purl-based SBOMs.
- **EPSS** (FIRST): shown when EUVD includes it, but never used as a trigger. Exploitation probability is not evidence of exploitation.
- **The EU KEV GitHub repo** (enisaeu/CNW): it has no licence (`license: null`), so we use the same data through the EUVD API under ENISA's legal notice instead.
