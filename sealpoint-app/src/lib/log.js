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

// FR-21 / NFR-10 hard caps per invocation.
const MAX_LINES = 100;
const MAX_BYTES = 200 * 1024;
let lineCount = 0;
let byteCount = 0;

export function newCorrelationId() {
  return randomBytes(8).toString('hex');
}

/** Set a per-invocation correlation id. Not persisted; not user-derived. */
export function setCorrelation(id) {
  currentCorrelation = id || newCorrelationId();
  lineCount = 0;
  byteCount = 0;
  return currentCorrelation;
}

export function emit(event) {
  try {
    if (lineCount >= MAX_LINES || byteCount >= MAX_BYTES) return; // cap
    const safe = {};
    for (const [key, value] of Object.entries(event || {})) {
      if (BLOCKED.has(key)) continue;
      if (value === undefined) continue;
      safe[key] = value;
    }
    if (currentCorrelation && safe.correlationId === undefined) safe.correlationId = currentCorrelation;
    safe.at = new Date().toISOString();
    const line = JSON.stringify(safe);
    if (byteCount + line.length > MAX_BYTES) return; // cap; never partial
    lineCount += 1;
    byteCount += line.length;
    // eslint-disable-next-line no-console
    console.log(line);
  } catch (error) {
    // logging must never break the request
  }
}
