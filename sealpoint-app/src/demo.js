import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { requireActor } from './lib/identity';
import { assertReadable } from './lib/access';
import { reopenJiraIssue, editConfluencePage } from './lib/rest';

/**
 * The only demo mutation. It changes real sample data through the real Jira
 * and Confluence REST APIs; the detector is not told what changed. It is
 * restricted to a page that has an active sample record.
 */
export async function simulateChange(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = String(payload.pageId || context.extension?.content?.id || '').trim();
  await assertReadable(pageId);
  const sample = await kvs.get(`sample:v1:${pageId}`);
  if (!sample) {
    return { status: 'refused', reason: 'Simulate change is available only on sample pages.' };
  }

  const actions = [];
  const issue = (sample.issues || [])[0];
  if (issue) {
    const result = await reopenJiraIssue(api, issue.id);
    actions.push({ target: issue.key || issue.id, ok: result.ok, reason: result.reason });
  } else {
    actions.push({ target: 'sample issue', ok: false, reason: 'No sample issue exists' });
  }

  const runbook = (sample.pages || []).find((page) => /runbook/i.test(page.title || ''));
  if (runbook) {
    const result = await editConfluencePage(api, runbook.id);
    actions.push({ target: runbook.title, ok: result.ok, reason: result.reason });
  } else {
    actions.push({ target: 'runbook', ok: false, reason: 'No sample runbook exists' });
  }

  const ok = actions.length > 0 && actions.every((action) => action.ok);
  return {
    status: ok ? 'changed' : 'partial',
    actions,
    message: ok
      ? 'Real sample data was changed through Jira REST v3 and Confluence REST v2. Re-check the decision to read the new state.'
      : 'Some mutations did not complete. See the per-action reasons; no result was fabricated.',
  };
}
