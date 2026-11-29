import { canonicalize } from './canonical';
import { hmacDigest } from './identity';

/**
 * The seal fingerprint covers the canonicalised ARI + state tuples, the seal
 * timestamp, the version and the decision id. A keyed HMAC prevents an
 * attacker with candidate text from confirming it, and the version prevents a
 * re-confirmation from colliding with the original seal.
 */
export function sealFingerprint({ decisionId, sealedAt, version, evidence }) {
  const tuples = (evidence || []).map((item) => ({
    ari: item.ari,
    type: item.type,
    state: item.sealedState || {},
  }));
  tuples.sort((a, b) => String(a.ari).localeCompare(String(b.ari)));
  return hmacDigest(canonicalize({
    decisionId,
    sealedAt,
    version,
    evidence: tuples,
  }));
}

/** Fingerprint used to detect a content change without persisting a bare hash. */
export function contentFingerprint(pageVersion, body) {
  return hmacDigest(canonicalize({ pageVersion, body }));
}
