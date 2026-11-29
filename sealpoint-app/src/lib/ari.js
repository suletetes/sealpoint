export function pageAri(pageId, cloudId) {
  return `ari:cloud:confluence:${cloudId}:page/${pageId}`;
}

export function userAri(accountId) {
  return `ari:cloud:identity::user/${accountId}`;
}

export function issueAri(issueId, cloudId) {
  return `ari:cloud:jira:${cloudId}:issue/${issueId}`;
}

export function goalAri(goalId, cloudId) {
  return `ari:cloud:townsquare:${cloudId}:goal/${goalId}`;
}

export function lastSegment(ari) {
  if (typeof ari !== 'string') return '';
  const parts = ari.split('/');
  return parts[parts.length - 1] || '';
}
