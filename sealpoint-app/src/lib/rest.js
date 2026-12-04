import { hmacDigest } from './identity';
import { canonicalize } from './canonical';

async function parse(response) {
  if (!response) return { ok: false, reason: 'No response from Atlassian REST API' };
  if (typeof response.json === 'function') {
    try {
      return { ok: response.status >= 200 && response.status < 300, status: response.status, body: await response.json() };
    } catch (error) {
      return { ok: false, status: response.status, reason: `Invalid JSON: ${error.message}` };
    }
  }
  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    body: response.body || response.data,
  };
}

export async function getConfluencePage(api, pageId) {
  // FR-10/T3.5: a thrown transport/timeout error becomes `unknown`, never a
  // thrown rejection that could collapse the whole check.
  let response;
  try {
    response = await api.asUser().requestConfluence(
      `/wiki/api/v2/pages/${encodeURIComponent(pageId)}?body-format=storage`,
    );
  } catch (error) {
    return { status: 'unknown', reason: error.message || 'Confluence request failed' };
  }
  const parsed = await parse(response);
  if (!parsed.ok) {
    return { status: 'unknown', reason: `Confluence returned ${parsed.status || 'an error'}` };
  }
  const body = parsed.body || {};
  const storage = body.body?.storage?.value || '';
  return {
    status: 'ok',
    state: {
      version: body.version?.number ?? null,
      pageStatus: body.status ?? null,
      ownerId: body.ownerId ?? null,
      title: body.title ?? null,
      content: hmacDigest(String(storage)),
    },
  };
}

export async function getJiraIssue(api, issueIdOrKey) {
  let response;
  try {
    response = await api.asUser().requestJira(
      `/rest/api/3/issue/${encodeURIComponent(issueIdOrKey)}?fields=status,summary,description`,
    );
  } catch (error) {
    return { status: 'unknown', reason: error.message || 'Jira request failed' };
  }
  const parsed = await parse(response);
  if (!parsed.ok) {
    return { status: 'unknown', reason: `Jira returned ${parsed.status || 'an error'}` };
  }
  const fields = parsed.body?.fields || {};
  return {
    status: 'ok',
    state: {
      status: fields.status?.name ?? null,
      statusCategory: fields.status?.statusCategory?.key ?? null,
      summary: fields.summary ?? null,
      // Jira Cloud v3 returns description as an Atlassian Document Format
      // object; `String(obj)` would be "[object Object]" and never detect a
      // change. Canonicalise the structure before keyed hashing.
      description: hmacDigest(canonicalize(fields.description ?? null)),
    },
  };
}

/** Real mutation used by the demo helper: reopen a sample Jira work item. */
export async function reopenJiraIssue(api, issueIdOrKey) {
  const transitions = await api.asUser().requestJira(
    `/rest/api/3/issue/${encodeURIComponent(issueIdOrKey)}/transitions`,
  );
  const parsed = await parse(transitions);
  if (!parsed.ok) return { ok: false, reason: `Could not read transitions: ${parsed.status || 'error'}` };
  const options = parsed.body?.transitions || [];
  const target = options.find((item) => /reopen|to do|open/i.test(item.name || '')) || options[0];
  if (!target) return { ok: false, reason: 'No reopen transition is available in this workflow' };
  const updated = await api.asUser().requestJira(
    `/rest/api/3/issue/${encodeURIComponent(issueIdOrKey)}/transitions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transition: { id: String(target.id) } }),
    },
  );
  const result = await parse(updated);
  return { ok: result.ok, reason: result.ok ? null : `Transition failed: ${result.status || 'error'}` };
}

/** Real mutation used by the demo helper: edit a sample Confluence page. */
export async function editConfluencePage(api, pageId) {
  const current = await getConfluencePage(api, pageId);
  if (current.status !== 'ok') return { ok: false, reason: current.reason };
  const fetched = await api.asUser().requestConfluence(
    `/wiki/api/v2/pages/${encodeURIComponent(pageId)}?body-format=storage`,
  );
  const parsed = await parse(fetched);
  const body = parsed.body || {};
  const storage = body.body?.storage?.value || '<p>Sample runbook.</p>';
  const suffix = '<p>Updated after decision sign-off.</p>';
  const updated = await api.asUser().requestConfluence(
    `/wiki/api/v2/pages/${encodeURIComponent(pageId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: String(pageId),
        status: body.status || 'current',
        title: body.title || 'Pricing migration runbook',
        body: { representation: 'storage', value: `${storage}${suffix}` },
        version: { number: (body.version?.number || current.state.version || 1) + 1, message: 'Sealpoint sample change' },
      }),
    },
  );
  const result = await parse(updated);
  return { ok: result.ok, reason: result.ok ? null : `Page edit failed: ${result.status || 'error'}` };
}
