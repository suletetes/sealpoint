import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { requireActor } from './lib/identity';
import { assertReadable } from './lib/access';

const SAMPLE_PREFIX = 'sample:v1:';

function sampleKey(pageId) {
  return `${SAMPLE_PREFIX}${pageId}`;
}

async function json(response) {
  if (!response) return { ok: false, reason: 'No response' };
  const status = response.status || 0;
  let body = null;
  try {
    body = typeof response.json === 'function' ? await response.json() : response.body;
  } catch (error) {
    return { ok: false, reason: `Invalid JSON: ${error.message}`, status };
  }
  return { ok: status >= 200 && status < 300, status, body };
}

async function createPage(spaceId, title, value) {
  const response = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      spaceId: String(spaceId),
      status: 'current',
      title,
      body: { representation: 'storage', value },
    }),
  });
  const result = await json(response);
  if (!result.ok) throw new Error(`Page creation failed: ${result.status || 'error'}`);
  return { id: String(result.body.id), title };
}

async function createIssue(projectKey, accountId, summary) {
  const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary,
        issuetype: { name: 'Bug' },
        assignee: { accountId },
        description: {
          type: 'doc',
          version: 1,
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sealpoint sample evidence.' }] }],
        },
      },
    }),
  });
  const result = await json(response);
  if (!result.ok) throw new Error(`Issue creation failed: ${result.status || 'error'}`);
  return { id: String(result.body.id), key: result.body.key };
}

async function linkFromTriggerPage(pageId, created) {
  const get = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`, {
    headers: { Accept: 'application/json' },
  });
  const current = await json(get);
  if (!current.ok) throw new Error(`Page read failed: ${current.status || 'error'}`);
  const version = current.body.version?.number || 1;
  const storage = current.body.body?.storage?.value || '';
  const pageLinks = (created.pages || [])
    .map((page) => `<p><ac:link><ri:page ri:content-title="${page.title}" /></ac:link></p>`)
    .join('');
  const issueLinks = (created.issues || [])
    .map((issue) => `<p><a href="/browse/${issue.key}">${issue.key}</a></p>`)
    .join('');
  const value = `${storage}<h2>Sealpoint sample evidence</h2>${pageLinks}${issueLinks}`;
  const put = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${pageId}`, {
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: String(pageId),
      status: 'current',
      title: current.body.title,
      spaceId: current.body.spaceId,
      body: { representation: 'storage', value },
      version: { number: version + 1, message: 'Sealpoint sample links' },
    }),
  });
  const result = await json(put);
  if (!result.ok) throw new Error(`Page link update failed: ${result.status || 'error'}`);
  return { pageId, version: version + 1 };
}


export async function loadSample(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const pageId = String(payload.pageId || context.extension?.content?.id || '').trim();
  const spaceId = String(payload.spaceId || context.extension?.space?.id || '').trim();
  const projectKey = String(payload.projectKey || context.extension?.space?.key || 'PAY').trim();
  const cloudId = String(payload.cloudId || context.cloudId || '').trim();
  await assertReadable(pageId);
  if (!spaceId) return { status: 'refused', reason: 'A Confluence space id is required for sample creation.' };

  const existing = await kvs.get(sampleKey(pageId));
  if (existing) return { status: 'created', ...existing, idempotent: true };

  const notes = [];
  const created = { pageId, cloudId, projectKey, actor, pages: [], issues: [], at: new Date().toISOString() };

  try {
    const runbook = await createPage(
      spaceId,
      'Pricing migration runbook',
      '<p>Steps for retiring the legacy pricing service.</p>',
    );
    created.pages.push(runbook);
  } catch (error) {
    notes.push(error.message);
  }

  try {
    const decision = await createPage(
      spaceId,
      'Decision: retire the legacy pricing service',
      '<h2>Decision</h2><p>Retire the legacy pricing service after the Q4 checkout reliability goal is met.</p>'
        + '<p>Evidence: <ac:link><ri:page ri:content-title="Pricing migration runbook"/></ac:link></p>',
    );
    created.pages.push(decision);
    created.decisionPageId = decision.id;
  } catch (error) {
    notes.push(error.message);
  }

  for (const summary of ['ORB-41: checkout fails on legacy pricing fallback', 'ORB-42: migrate pricing cache keys']) {
    try {
      created.issues.push(await createIssue(projectKey, actor, summary));
    } catch (error) {
      notes.push(error.message);
    }
  }

  try {
    created.triggerLink = await linkFromTriggerPage(pageId, created);
  } catch (error) {
    notes.push(error.message);
  }

  await kvs.set(sampleKey(pageId), created);
  return {
    status: 'created',
    ...created,
    notes,
    graphReady: false,
    message: `Sample created: ${created.pages.length} page(s), ${created.issues.length} issue(s). Teamwork Graph indexing takes about 5 minutes.`,
  };
}

export async function removeSample(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const pageId = String(payload.pageId || context.extension?.content?.id || '').trim();
  // FR-17: only a user who can read the trigger page may remove its sample.
  await assertReadable(pageId);
  const record = await kvs.get(sampleKey(pageId));
  if (!record) return { status: 'clean', removed: { pages: 0, issues: 0 }, message: 'No sample data existed.' };

  let pages = 0;
  let issues = 0;
  for (const page of record.pages || []) {
    try {
      const response = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${page.id}`, { method: 'DELETE' });
      if (response.status >= 200 && response.status < 300) pages += 1;
    } catch (error) {
      // reported below
    }
  }
  for (const issue of record.issues || []) {
    try {
      const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issue.id}`, { method: 'DELETE' });
      if (response.status >= 200 && response.status < 300) issues += 1;
    } catch (error) {
      // reported below
    }
  }
  await kvs.delete(sampleKey(pageId));
  return {
    status: 'clean',
    removed: { pages, issues },
    message: `Removed ${pages} page(s) and ${issues} issue(s). Graph links persist until propagation.`,
    actor,
  };
}
