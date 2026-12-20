/**
 * Is the vulnerable code actually shipped in this firmware?
 *
 * A Linux kernel CVE names the source files it touches ("programFiles" in the
 * kernel CNA's CVE record). Many kernel subsystems are optional and are shipped
 * as separate module packages: OpenWrt names them kmod-*, Yocto names them
 * kernel-module-*. If a CVE only touches an optional subsystem and none of that
 * subsystem's module packages is in the firmware's SBOM, the vulnerable code is
 * very likely not present. Core files (net/core, kernel/, mm/ ...) are always
 * built in.
 *
 * The result is a SUGGESTION with its evidence. A person confirms it; the app
 * never closes a case on this basis alone.
 */

// Order matters: the first rule whose prefix matches a file wins, so specific
// paths come before general ones.
export const SUBSYSTEM_RULES = [
  { id: 'ebtables', label: 'ebtables (bridge firewall)', kconfig: 'CONFIG_BRIDGE_NF_EBTABLES', prefixes: ['net/bridge/netfilter/'], packages: [/^kmod-ebtables/, /^kernel-module-ebt/, /^kernel-module-ebtable/] },
  { id: 'bridge-nf', label: 'bridge netfilter', kconfig: 'CONFIG_BRIDGE_NETFILTER', prefixes: ['net/bridge/br_netfilter'], packages: [/^kmod-br-netfilter$/, /^kernel-module-br-netfilter$/] },
  { id: 'nftables', label: 'nftables (nf_tables)', kconfig: 'CONFIG_NF_TABLES', prefixes: ['net/netfilter/nf_tables', 'net/netfilter/nft_', 'net/ipv4/netfilter/nft_', 'net/ipv6/netfilter/nft_'], packages: [/^kmod-nft-/, /^kernel-module-nf-tables/, /^kernel-module-nft-/] },
  { id: 'iptables', label: 'iptables (x_tables)', kconfig: 'CONFIG_NETFILTER_XTABLES', prefixes: ['net/netfilter/x_tables', 'net/netfilter/xt_', 'net/ipv4/netfilter/ip_tables', 'net/ipv4/netfilter/ipt_', 'net/ipv6/netfilter/ip6_tables', 'net/ipv6/netfilter/ip6t_'], packages: [/^kmod-ipt-/, /^kmod-nf-ipt/, /^kernel-module-x-tables/, /^kernel-module-ip-tables/, /^kernel-module-xt-/] },
  { id: 'netfilter', label: 'netfilter / connection tracking', kconfig: 'CONFIG_NETFILTER', prefixes: ['net/netfilter/', 'net/ipv4/netfilter/', 'net/ipv6/netfilter/'], packages: [/^kmod-nf-/, /^kmod-nft-/, /^kmod-ipt-/, /^kernel-module-nf-/] },
  { id: 'ktls', label: 'kernel TLS (kTLS)', kconfig: 'CONFIG_TLS', prefixes: ['net/tls/'], packages: [/^kmod-tls$/, /^kernel-module-tls$/] },
  { id: 'af_alg', label: 'AF_ALG user-space crypto interface', kconfig: 'CONFIG_CRYPTO_USER_API', prefixes: ['crypto/af_alg', 'crypto/algif_', 'include/crypto/if_alg'], packages: [/^kmod-crypto-user$/, /^kernel-module-af-alg$/, /^kernel-module-algif-/] },
  { id: 'ipsec', label: 'IPsec (ESP / XFRM)', kconfig: 'CONFIG_INET_ESP / CONFIG_INET6_ESP', prefixes: ['net/ipv4/esp4', 'net/ipv6/esp6', 'net/xfrm/', 'net/ipv4/xfrm', 'net/ipv6/xfrm'], packages: [/^kmod-ipsec/, /^kernel-module-esp4$/, /^kernel-module-esp6$/, /^kernel-module-xfrm/] },
  { id: 'uvc', label: 'USB video class (webcam) driver', kconfig: 'CONFIG_USB_VIDEO_CLASS', prefixes: ['drivers/media/usb/uvc/'], packages: [/^kmod-video-uvc$/, /^kernel-module-uvcvideo$/] },
  { id: 'usb-audio', label: 'USB audio driver', kconfig: 'CONFIG_SND_USB_AUDIO', prefixes: ['sound/usb/'], packages: [/^kmod-usb-audio$/, /^kernel-module-snd-usb-audio$/] },
  { id: 'hid', label: 'HID (input device) drivers', kconfig: 'CONFIG_HID', prefixes: ['drivers/hid/'], packages: [/^kmod-hid/, /^kmod-usb-hid/, /^kernel-module-hid/, /^kernel-module-usbhid$/] },
  { id: 'bluetooth', label: 'Bluetooth', kconfig: 'CONFIG_BT', prefixes: ['net/bluetooth/', 'drivers/bluetooth/'], packages: [/^kmod-bluetooth/, /^kmod-btusb/, /^kernel-module-bluetooth$/, /^kernel-module-btusb$/] },
  { id: 'smb', label: 'SMB / CIFS client', kconfig: 'CONFIG_CIFS', prefixes: ['fs/smb/', 'fs/cifs/'], packages: [/^kmod-fs-cifs$/, /^kmod-fs-smb/, /^kernel-module-cifs$/] },
  { id: 'nfs', label: 'NFS', kconfig: 'CONFIG_NFS_FS / CONFIG_NFSD', prefixes: ['fs/nfs/', 'fs/nfsd/', 'fs/nfs_common/'], packages: [/^kmod-fs-nfs/, /^kernel-module-nfs/] },
  { id: 'sched', label: 'traffic control (net/sched)', kconfig: 'CONFIG_NET_SCHED', prefixes: ['net/sched/'], packages: [/^kmod-sched/, /^kernel-module-sch-/, /^kernel-module-cls-/, /^kernel-module-act-/] },
  { id: 'sctp', label: 'SCTP', kconfig: 'CONFIG_IP_SCTP', prefixes: ['net/sctp/'], packages: [/^kmod-sctp$/, /^kernel-module-sctp$/] },
  { id: 'can', label: 'CAN bus', kconfig: 'CONFIG_CAN', prefixes: ['net/can/', 'drivers/net/can/'], packages: [/^kmod-can/, /^kernel-module-can/] },
  { id: 'l2tp', label: 'L2TP', kconfig: 'CONFIG_L2TP', prefixes: ['net/l2tp/'], packages: [/^kmod-l2tp/, /^kernel-module-l2tp/] },
  { id: 'wifi', label: 'Wi-Fi stack (cfg80211 / mac80211)', kconfig: 'CONFIG_CFG80211 / CONFIG_MAC80211', prefixes: ['net/wireless/', 'net/mac80211/'], packages: [/^kmod-cfg80211$/, /^kmod-mac80211$/, /^kernel-module-cfg80211$/, /^kernel-module-mac80211$/] },
  { id: 'usb', label: 'USB host stack', kconfig: 'CONFIG_USB', prefixes: ['drivers/usb/'], packages: [/^kmod-usb/, /^kernel-module-usb/] },
  { id: 'kvm', label: 'KVM virtualisation', kconfig: 'CONFIG_KVM', prefixes: ['virt/kvm/', 'arch/x86/kvm/', 'arch/arm64/kvm/'], packages: [/^kmod-kvm/, /^kernel-module-kvm/] },
  { id: 'gpu', label: 'GPU / DRM drivers', kconfig: 'CONFIG_DRM', prefixes: ['drivers/gpu/'], packages: [/^kmod-drm/, /^kernel-module-drm/] },
  // Always built in: anything below is part of every Linux kernel image.
  { id: 'core-net', label: 'core networking', prefixes: ['net/core/', 'net/socket.c', 'net/unix/', 'net/packet/', 'net/ipv4/', 'net/ipv6/', 'include/net/', 'include/linux/skbuff'], builtIn: true },
  { id: 'core', label: 'core kernel', prefixes: ['kernel/', 'mm/', 'init/', 'ipc/', 'lib/', 'block/', 'security/', 'fs/exec.c', 'fs/namei.c', 'fs/pipe.c', 'fs/splice.c', 'fs/open.c', 'fs/read_write.c', 'fs/super.c', 'fs/fs_context.c', 'fs/binfmt_elf.c', 'fs/proc/', 'fs/inode.c', 'fs/file.c', 'include/linux/'], builtIn: true },
];

// Words in a vulnerability description that name the subsystem an exploit goes through.
export const PATH_KEYWORDS = [
  { re: /\b(ESP|IPsec|xfrm)\b/i, rule: 'ipsec' },
  { re: /\bebtables\b/i, rule: 'ebtables' },
  { re: /\bAF_ALG\b/i, rule: 'af_alg' },
  { re: /\bTLS receive path|kTLS|kernel TLS\b/i, rule: 'ktls' },
  { re: /\bnf_tables|nftables\b/i, rule: 'nftables' },
  { re: /\bUSB Video Class|uvcvideo|UVC\b/i, rule: 'uvc' },
  { re: /\bUSB-audio|USB audio\b/i, rule: 'usb-audio' },
  { re: /\bHID report|\bHID\b/i, rule: 'hid' },
  { re: /\bBluetooth\b/i, rule: 'bluetooth' },
];

function ruleForFile(file) {
  return SUBSYSTEM_RULES.find((r) => r.prefixes.some((p) => file.startsWith(p))) || null;
}

function packagesFor(rule, componentNames) {
  return componentNames.filter((n) => rule.packages.some((re) => re.test(n)));
}

/**
 * @param {string[]} programFiles kernel source files the fix touches
 * @param {string[]} componentNames names of all components in the firmware SBOM
 * @param {string} [description] vulnerability description (KEV short description or CVE text)
 * @returns {{presence:'present'|'absent'|'unknown', suggestion:string|null, confidence:string, reasons:string[], subsystems:object[]}}
 */
export function assessKernelExposure(programFiles = [], componentNames = [], description = '') {
  const reasons = [];
  const subsystems = [];
  const hasModules = componentNames.some((n) => /^kmod-|^kernel-module-/.test(n));

  if (!programFiles.length) {
    return { presence: 'unknown', suggestion: null, confidence: 'none', reasons: ['The CVE record does not list the kernel files involved.'], subsystems };
  }

  let anyBuiltIn = false;
  let anyUnknown = false;
  let anyShipped = false;
  for (const f of programFiles) {
    const rule = ruleForFile(f);
    if (!rule) {
      anyUnknown = true;
      reasons.push(`${f}: not in the subsystem table; check the kernel configuration.`);
      continue;
    }
    if (rule.builtIn) {
      anyBuiltIn = true;
      subsystems.push({ id: rule.id, label: rule.label, builtIn: true });
      reasons.push(`${f} is ${rule.label}, which is built into every Linux kernel.`);
      continue;
    }
    const shipped = packagesFor(rule, componentNames);
    subsystems.push({ id: rule.id, label: rule.label, builtIn: false, shippedPackages: shipped });
    if (shipped.length) {
      anyShipped = true;
      reasons.push(`${f} is ${rule.label}; the SBOM ships ${shipped.join(', ')}.`);
    } else {
      reasons.push(`${f} is ${rule.label}; no ${rule.label} module package is in the SBOM. Confirm ${rule.kconfig} is not built in (=y) in the firmware kernel configuration.`);
    }
  }

  if (anyBuiltIn || anyShipped) {
    // Code is present. Check whether the described exploit path needs an optional subsystem.
    const pathHint = exploitPathHint(description, componentNames);
    if (pathHint && !pathHint.shipped.length && hasModules) {
      return {
        presence: 'present',
        suggestion: 'vulnerable_code_not_in_execute_path',
        confidence: 'medium',
        reasons: [...reasons, `The described exploit goes through ${pathHint.rule.label}, and no ${pathHint.rule.label} module package is in the SBOM. Confirm ${pathHint.rule.kconfig} is not built in (=y).`],
        subsystems,
      };
    }
    return { presence: 'present', suggestion: null, confidence: 'high', reasons, subsystems };
  }
  if (anyUnknown || !hasModules) {
    if (!hasModules) reasons.push('The SBOM lists no kernel module packages, so module presence cannot be judged.');
    return { presence: 'unknown', suggestion: null, confidence: 'none', reasons, subsystems };
  }
  return { presence: 'absent', suggestion: 'vulnerable_code_not_present', confidence: 'high', reasons, subsystems };
}

function exploitPathHint(description, componentNames) {
  if (!description) return null;
  for (const k of PATH_KEYWORDS) {
    if (k.re.test(description)) {
      const rule = SUBSYSTEM_RULES.find((r) => r.id === k.rule);
      if (rule) return { rule, shipped: packagesFor(rule, componentNames) };
    }
  }
  return null;
}

export const VEX_JUSTIFICATIONS = {
  component_not_present: 'Component not present',
  vulnerable_code_not_present: 'Vulnerable code not present',
  vulnerable_code_not_in_execute_path: 'Vulnerable code not in execute path',
  vulnerable_code_cannot_be_controlled_by_adversary: 'Vulnerable code cannot be controlled by an adversary',
  inline_mitigations_already_exist: 'Inline mitigations already exist',
};
