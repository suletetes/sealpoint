import { createHmac } from 'crypto';

/**
 * Identity is taken ONLY from server-provided function context.
 * Action `inputs` are LLM-extracted and are never an identity source:
 * `payload.context` is client-supplied, so it is deliberately not a candidate.
 * Canonical function context uses `principal.accountId`; resolver context may
 * use `accountId`. Chat / MCP invocations outside a page view can omit both.
 */
export function getActor(context) {
  const candidates = [
    context?.principal?.accountId,
    context?.accountId,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

export function requireActor(context) {
  const actor = getActor(context);
  if (!actor) {
    const error = new Error('No authenticated identity in function context');
    error.code = 'NO_IDENTITY';
    throw error;
  }
  return actor;
}

let cachedSecret = null;

function secretKey() {
  if (cachedSecret) return cachedSecret;
  const value = process.env.SEALPOINT_HMAC_SECRET;
  if (typeof value !== 'string' || value.length < 16) {
    const error = new Error('SEALPOINT_HMAC_SECRET is not configured');
    error.code = 'NO_SECRET';
    throw error;
  }
  cachedSecret = value;
  return value;
}

/** Stable, non-reversible per-user identifier used for KVS indexes and seals. */
export function viewerKey(accountId) {
  if (typeof accountId !== 'string' || !accountId) {
    throw new Error('viewerKey requires an accountId');
  }
  return createHmac('sha256', secretKey()).update(accountId).digest('hex').slice(0, 32);
}

/** Keyed digest of arbitrary content — never a bare hash of user content. */
export function hmacDigest(value) {
  return 'hmac-sha256:' + createHmac('sha256', secretKey()).update(value).digest('hex');
}
