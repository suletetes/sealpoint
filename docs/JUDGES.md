# Scope justifications — Sealpoint

18 scopes in `sealpoint-app/manifest.yml`. Confluence is the only required host
(`app.compatibility.jira.required: false`); Jira scopes exist for the optional
sample-evidence helper and graph evidence, not to require a Jira install.

| Scope | Why |
| --- | --- |
| `read:page:confluence` | Read the trigger page and generated sample pages (Confluence v2 REST) for state hashes. |
| `write:page:confluence` | Create sample pages, edit the runbook in `Simulate change`, and link sample objects from the trigger page. |
| `delete:page:confluence` | `Remove sample data` deletes only the pages this app created. |
| `read:space:confluence` | Resolve the trigger space and read Confluence space nodes in Teamwork Graph. |
| `read:content.permission:confluence` | Required by `@forge/api authorize().onConfluenceContent(id).canRead()`, which POSTs `/rest/api/content/{id}/permission/check`. Without it every action fails closed with `Authentication Required`. Added 2026-12-06 after live testing. |
| `storage:app` | `@forge/kvs` seal records (`setSecret`), viewer index, drafts, sample records, and `sealpoint-version` entity. |
| `read:jira-work` | Read sample issue status/summary/description (Canonical ADF) and Jira graph issues. |
| `read:jira-user` | Resolve the sample issue assignee accountId. |
| `write:jira-work` | Create and delete only sample issues; reopen ORB-41 via a workflow transition in `Simulate change`. |
| `read:graph:page:confluence` | Confluence page nodes in Teamwork Graph evidence. |
| `read:graph:space:confluence` | Confluence space nodes in Teamwork Graph evidence. |
| `read:graph:issue:jira` | Jira issue nodes in Teamwork Graph evidence. |
| `read:graph:project:jira` | Jira project nodes in Teamwork Graph evidence. |
| `read:graph:user:atlassian` | Atlassian user nodes in Teamwork Graph evidence. |
| `read:graph:team:atlassian` | Atlassian team nodes in Teamwork Graph evidence. |
| `read:graph:goal:atlassian` | Goal nodes for goal re-check. |
| `read:graph:goal-update:atlassian` | Goal update nodes for goal re-check. |
| `read:graph:pull-request:external` | Linked external pull requests in Teamwork Graph evidence. |

Missing scopes are not treated as errors: Atlassian can return HTTP 200 with an
empty graph result, which Sealpoint reports as `unknown` and refuses to treat as
`unchanged`. Grant requires an **organization admin**, followed by ~60–120 s
propagation, `forge deploy -e development`, and `forge install --upgrade`.
