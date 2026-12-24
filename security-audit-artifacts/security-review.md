# Sentinel security review

Review date: 2026-12-22 UTC

## Summary

No confirmed exploitable findings. The app exposes two Rovo actions backed by
Forge functions. Both Jira API requests use `api.asUser()`. No web triggers,
scheduled triggers, storage, remotes, or external fetch permissions are declared.

## Attack surface and controls

- **Authentication and authorization:** `scanIssue` and `commentFindings` are
  Rovo action handlers. Their Jira requests run as the invoking user, so Jira
  applies that user's issue permissions. The issue key is validated before it
  enters a Forge `route` template. The comment action requires
  `write:jira-work` and posts only categories and locations.
- **Tenant isolation:** No cross-tenant storage, cache, or remote data path.
  Jira requests are bound to the Forge installation and invoking user.
- **Input and injection:** Issue keys are checked against a Jira key pattern;
  requests use Forge `route` templates. No SQL or shell sinks exist.
- **Egress:** No external fetch, remote, or third-party API use.
- **Secrets and PII:** Scanner output masks credential values. Email output now
  hides both the remainder of the local part and the domain. No scanner value
  is logged. No secret storage is used.
- **External entry points:** No web triggers or anonymous endpoints.
- **Data lifecycle:** The app reads issue text and comments for each scan, does
  not persist it, and posts only a summary when the user invokes the comment
  action.

## Findings

| Severity | Source | Finding | Evidence / description |
|---|---|---|---|
| None | Static analysis and manual review | No confirmed exploitable findings | FSRT and OpenGrep reported zero findings. Manual review confirmed user-context Jira calls, validated issue keys, no external egress, and no persistence. |

## Coverage and evidence gaps

- FSRT v0.1.1 completed with zero findings. Verbose output reached both
  `scanIssue` and `commentFindings`; its JSON report has `scanned: [""]`, so
  file-level coverage metadata is unreliable.
- OpenGrep 1.16.2 completed with zero errors, warnings, and file errors. It
  scanned `manifest.yml`, `scripts/demo.mjs`, and four `src` files. It did not
  list `test/scanner.test.js` in scanned paths.
- `pnpm audit --prod` reported no known vulnerabilities.
- The project is not currently installed with Rovo available in the target
  Jira site. Live action authorization and Jira response behavior still need a
  Rovo-enabled site for runtime verification.
- No confirmed finding requires a CVSS score or PoC.
