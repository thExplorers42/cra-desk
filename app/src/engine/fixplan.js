// Wording for planning a fix, shared by the case panel. Pure: no Forge APIs.

/**
 * The default summary of the fix task for one product (an item of fixCandidates).
 * A build still in development that already contains the fix names its own fixed component;
 * any other version names the upstream fix of the affected branches.
 */
export function planFixSummary(item, version, cveId) {
  const cand = item.candidate;
  const building = cand && cand.firmwareStatus === 'in_development' && cand.version === version ? cand : null;
  const label = item.componentLabel || 'component';
  const fix = building && building.componentVersion ? `the fixed ${label} ${building.componentVersion}`
    : item.fixedIn.length ? `${label} ${item.fixedIn.join(' or ')} or later` : `a fixed ${label}`;
  return `${item.product}${version ? ` ${version}` : ''}: ship ${building ? 'with ' : ''}${fix} (${cveId})`;
}

