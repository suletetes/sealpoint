import { canonicalize } from './canonical';

export const ROW = Object.freeze({
  CHANGED: 'changed',
  UNCHANGED: 'unchanged',
  UNKNOWN: 'unknown',
});

export const RESULT = Object.freeze({
  SUPPORTED: 'supported',
  UNSUPPORTED: 'unsupported',
  PARTIAL: 'partial',
  UNAVAILABLE: 'unavailable',
});

function describe(value) {
  if (value === null || value === undefined) return 'none';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .map((key) => `${key}=${describe(value[key])}`)
      .join(', ');
  }
  return String(value);
}

function changeReason(sealedState, foundState) {
  const keys = Array.from(new Set([
    ...Object.keys(sealedState || {}),
    ...Object.keys(foundState || {}),
  ])).sort();
  const parts = [];
  for (const key of keys) {
    const before = sealedState ? sealedState[key] : undefined;
    const after = foundState ? foundState[key] : undefined;
    if (canonicalize(before) !== canonicalize(after)) {
      parts.push(`${key}: ${describe(before)} -> ${describe(after)}`);
    }
  }
  return parts.length ? parts.join('; ') : 'state differs';
}

/**
 * Pure, deterministic tri-state diff. An object is UNCHANGED only when the
 * caller supplied a provably ok result. Anything else is UNKNOWN and is never
 * counted as changed or safe.
 */
export function compareEvidence(sealedEvidence, observations) {
  const byAri = new Map((observations || []).map((item) => [item.ari, item]));
  const rows = (sealedEvidence || []).map((sealed) => {
    const observed = byAri.get(sealed.ari);
    if (!observed) {
      return {
        ari: sealed.ari,
        type: sealed.type,
        label: sealed.label,
        url: sealed.url,
        status: ROW.UNKNOWN,
        reason: 'No observation was returned for this object',
        sealedState: sealed.sealedState,
        foundState: null,
      };
    }
    if (observed.status !== 'ok' || observed.errors?.length) {
      return {
        ari: sealed.ari,
        type: sealed.type,
        label: sealed.label,
        url: sealed.url,
        status: ROW.UNKNOWN,
        reason: observed.reason || 'The object could not be checked',
        sealedState: sealed.sealedState,
        foundState: null,
      };
    }
    if (canonicalize(sealed.sealedState || {}) === canonicalize(observed.state || {})) {
      return {
        ari: sealed.ari,
        type: sealed.type,
        label: sealed.label,
        url: sealed.url,
        status: ROW.UNCHANGED,
        reason: 'Matches the sealed state',
        sealedState: sealed.sealedState,
        foundState: observed.state,
      };
    }
    return {
      ari: sealed.ari,
      type: sealed.type,
      label: sealed.label,
      url: sealed.url,
      status: ROW.CHANGED,
      reason: `${sealed.label}: ${changeReason(sealed.sealedState, observed.state)}`,
      sealedState: sealed.sealedState,
      foundState: observed.state,
    };
  });

  const changedCount = rows.filter((row) => row.status === ROW.CHANGED).length;
  const unknownCount = rows.filter((row) => row.status === ROW.UNKNOWN).length;
  let status = RESULT.SUPPORTED;
  if (changedCount > 0) status = RESULT.UNSUPPORTED;
  else if (unknownCount > 0) status = RESULT.PARTIAL;

  return {
    status,
    rows,
    changedCount,
    unknownCount,
    unchangedCount: rows.filter((row) => row.status === ROW.UNCHANGED).length,
    total: rows.length,
  };
}

export function summaryLine(result) {
  if (result.status === RESULT.SUPPORTED) return 'All sealed evidence is unchanged.';
  if (result.status === RESULT.UNAVAILABLE) return 'Evidence could not be checked. No conclusion was drawn.';
  if (result.status === RESULT.PARTIAL) {
    return `${result.unknownCount} object(s) could not be checked. They are not counted as unchanged.`;
  }
  return `Decision no longer supported — ${result.changedCount} of ${result.total} sealed evidence objects changed.`;
}
