# Sentinel

Sentinel is a Forge Rovo agent for deterministic secret and PII checks in Jira
issue descriptions and comments. It makes no LLM calls and contacts no external
services.

## Install

1. Open the production install link supplied with this submission.
2. Sign in to the Atlassian site where you want Sentinel installed.
3. Review and approve the requested Jira permissions.
4. Open Rovo and ask Sentinel to scan an issue, such as `PROJ-123`.

For a site administrator installing from source, run these commands from this
directory:

```sh
pnpm install
forge deploy --non-interactive --e production
forge install --non-interactive --site your-site.atlassian.net --product jira --environment production
```

## Actions

- `scan-issue` reads the issue description and comments with Jira REST API v3.
  It returns a count, finding category, location, and masked value.
- `comment-findings` runs the same scan and posts only a count and finding
  categories/locations to the issue. Invoke it only when you ask Sentinel to
  post a comment.

Detectors cover AWS access key IDs, GitHub personal access tokens, JWTs, PEM
private key blocks, email addresses, and high-entropy strings. Entropy matching
can flag harmless values, and unusual or encoded secrets can be missed. Rotate
credentials if you confirm a leak.

## Codegeist technical requirement

This project is an Atlassian Forge app. `manifest.yml` declares a `rovo:agent`
module (`sentinel-agent`), two `action` modules (`scan-issue` and
`comment-findings`), and two `function` modules that point to the resolver
exports in `src/index.js`. The resolver uses the Forge `@forge/api` package and
Jira REST API v3. The app requests only `read:jira-work` and `write:jira-work`.

See [PRIVACY.md](PRIVACY.md) for data handling details and
[docs/demo-script.md](docs/demo-script.md) for the demo outline.

## Local checks

```sh
forge lint
```
