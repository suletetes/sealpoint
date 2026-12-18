import { kvs, WhereConditions, Filter, FilterConditions } from '@forge/kvs';
import { viewerKey } from './identity';

export const SEAL_PREFIX = 'seal:v1:page:';
export const VIEWER_PREFIX = 'seal:v1:viewer:';
export const DRAFT_PREFIX = 'draft:v1:';
const MAX_PAGES = 20;
export const VERSION_ENTITY = 'sealpoint-version'; // app.storage.entities
export const META_PREFIX = 'seal:v1:meta:';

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
  let current = null;
  if (isUpdate) {
    // FR-12: retain the prior sealed version before replacing it.
    current = await kvs.getSecret(key);
    if (current) {
      await kvs.setSecret(archiveKey(key, current.version ?? 'prev'), current, { keyPolicy: 'OVERRIDE' });
    }
  }

  // 1) Canonical seal in SECRET store. kvs.setSecret keyPolicy is atomic per
  //    key. `kvs.transact` cannot target secrets (@forge/kvs), so the secret
  //    write is ordered first and is not inside the transaction below.
  await kvs.setSecret(key, record, {
    keyPolicy: isUpdate ? 'OVERRIDE' : 'FAIL_IF_EXISTS',
  });

  // 2) Optimistic-locking version check + per-actor index update in ONE
  //    kvs.transact (Custom Entity + regular key; <=25 ops; <=4MB). `conditions`
  //    require the version we read; a concurrent writer aborts the transaction.
  //    `kvs.transact` has no `setSecret`, hence not atomic with (1).
  const versionKey = `${META_PREFIX}${key}`;
  const expected = current ? (current.version ?? 0) : null;
  const versionCondition = new Filter().and(
    'version',
    expected === null ? FilterConditions.notExists() : FilterConditions.equalTo(expected),
  );
  const tx = kvs.transact()
    .set(viewerIndexKey(record.sealerViewerKey, record.decisionId), {
      decisionId: record.decisionId,
      pageId: record.pageId,
      state: record.status || 'sealed',
      sealedAt: record.sealedAt,
    })
    .set(versionKey, {
      version: record.version,
      decisionId: record.decisionId,
      pageId: record.pageId,
    }, { entityName: VERSION_ENTITY, conditions: versionCondition });
  await tx.execute();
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
