# Sentinel demo script (target: 2 minutes)

Use only a disposable Jira issue with fake values. Keep the recording under
five minutes and show the actual Forge Rovo agent.

1. **0:00–0:15 — Problem:** “Jira issues can accidentally expose credentials
   and personal data. Sentinel scans issue text with deterministic patterns.”
2. **0:15–0:35 — Setup:** Show the fake issue description and comment with a
   fake AWS key, GitHub token, JWT-shaped value, and email address.
3. **0:35–1:15 — Scan:** Ask Sentinel to scan the issue. Show categories,
   locations, and masked values. Mention that entropy checks can have false
   positives and unusual formats can be missed.
4. **1:15–1:40 — Optional response:** Ask Sentinel to post a findings summary.
   Show the Jira comment contains categories and locations, not secret values.
5. **1:40–2:00 — How it is built:** Show the public repository. Name the Forge
   modules: `rovo:agent`, `action`, and `function`. State that the resolver
   uses local regex and entropy checks, with no LLM calls or external services.
6. **2:00–2:10 — Install:** Show the production install link and say, “Open the
   link, sign in to Atlassian, and install Sentinel on Jira.”
