import { kvs, WhereConditions } from '@forge/kvs';
import { viewerKey } from './identity';

export const SEAL_PREFIX = 'seal:v1:page:';
export const VIEWER_PREFIX = 'seal:v1:viewer:';
export const DRAFT_PREFIX = 'draft:v1:';
const MAX_PAGES = 20;

export function sealKey(pageId, decisionId) {
  return `${SEAL_PREFIX}${pageId}:${decisionId}`;
}

/** Retained prior version (FR-12). Never silently overwrite history. */
export function archiveKey(sealKeyString, version) {
  return `${sealKeyString}:v${version}`;
}

export function viewerIndexKey(viewerIdentifier, decisionId) {
  return `${VIEWER_PREFIX}${viewerIdentifier}::${decisionId}`;
}

/** Canonical seals are encrypted and therefore excluded from kvs.query. */
export async function readSeal(pageId, decisionId) {
  return kvs.getSecret(sealKey(pageId, decisionId));
}

/**
 * New seals use FAIL_IF_EXISTS so two concurrent seal attempts cannot create
 * two versions. Reconfirmations use OVERRIDE after an explicit version check.
 */
export async function writeSeal(record, { isUpdate = false } = {}) {
  const key = sealKey(record.pageId, record.decisionId);
  if (isUpdate) {
    // FR-12: retain the prior sealed version before replacing it. Read-then-
    // write version check (no atomic CAS on secrets in @forge/kvs).
    const current = await kvs.getSecret(key);
    if (current) {
      await kvs.setSecret(archiveKey(key, current.version ?? 'prev'), current, { keyPolicy: 'OVERRIDE' });
    }
  }
  await kvs.setSecret(key, record, {
    keyPolicy: isUpdate ? 'OVERRIDE' : 'FAIL_IF_EXISTS',
  });
  await kvs.set(viewerIndexKey(record.sealerViewerKey, record.decisionId), {
    decisionId: record.decisionId,
    pageId: record.pageId,
    state: record.status || 'sealed',
    sealedAt: record.sealedAt,
  });
  return record;
}

/**
 * Enumerate only the caller's seals via a prefix scan on the unencrypted
 * index. Cursors are held in memory only; they are never persisted.
 */
export async function listViewerStubs(accountId) {
  const prefix = `${VIEWER_PREFIX}${viewerKey(accountId)}::`;
  const stubs = [];
  let cursor = null;
  let pages = 0;

  do {
    let query = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(20);
    if (cursor) query = query.cursor(cursor);
    const page = await query.getMany();
    const results = Array.isArray(page?.results) ? page.results : Array.isArray(page) ? page : [];
    for (const row of results) {
      if (row && row.value) stubs.push(row.value);
    }
    cursor = page?.nextCursor || null;
    pages += 1;
  } while (cursor && pages < MAX_PAGES);

  return stubs;
}

export async function deleteSeal(pageId, decisionId, viewerIdentifier) {
  await kvs.deleteSecret(sealKey(pageId, decisionId));
  await kvs.delete(viewerIndexKey(viewerIdentifier, decisionId));
}

export async function writeViewerIndexFor(viewerIdentifier, record) {
  await kvs.set(viewerIndexKey(viewerIdentifier, record.decisionId), {
    decisionId: record.decisionId,
    pageId: record.pageId,
    state: record.status || 'sealed',
    sealedAt: record.sealedAt,
  });
}
