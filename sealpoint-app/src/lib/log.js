import { randomBytes } from 'crypto';

// FR-21 observability. Structured, low-cardinality logs. NEVER include
// accountId, names, emails, page content, decision text, source URLs,
// credentials or query variables. An opaque accountId is still an indirect
// identifier. Kept under 100 lines / 200 KB per invocation by callers.
const BLOCKED = new Set([
  'accountId', 'name', 'email', 'emails', 'content', 'statement', 'text',
  'pageContent', 'body', 'variables', 'token', 'secret', 'hash', 'url',
  'webUrl', 'sealerAccountId', 'sealerViewerKey', 'viewerKey', 'query',
]);

let currentCorrelation = null;

export function newCorrelationId() {
  return randomBytes(8).toString('hex');
}

/** Set a per-invocation correlation id. Not persisted; not user-derived. */
export function setCorrelation(id) {
  currentCorrelation = id || newCorrelationId();
  return currentCorrelation;
}

export function emit(event) {
  try {
    const safe = {};
    for (const [key, value] of Object.entries(event || {})) {
      if (BLOCKED.has(key)) continue;
      if (value === undefined) continue;
      safe[key] = value;
    }
    if (currentCorrelation && safe.correlationId === undefined) safe.correlationId = currentCorrelation;
    safe.at = new Date().toISOString();
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(safe));
  } catch (error) {
    // logging must never break the request
  }
}
