import { authorize } from '@forge/api';

/** Fail-closed page visibility check. Never accept an LLM-supplied key here. */
export async function canReadPage(pageId) {
  if (!/^\d+$/.test(String(pageId))) return false;
  try {
    return Boolean(await authorize().onConfluenceContent(String(pageId)).canRead());
  } catch (error) {
    return false;
  }
}

export async function assertReadable(pageId) {
  const allowed = await canReadPage(pageId);
  if (!allowed) {
    const error = new Error('The current user cannot read this page');
    error.code = 'NOT_VISIBLE';
    throw error;
  }
  return true;
}
