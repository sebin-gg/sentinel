# Sentinel local scanner preview (target: 2 minutes)

Use only synthetic values. Keep the recording under five minutes. The current
Atlassian site does not expose Rovo agents, so do not imply that the local
preview is a live Forge Rovo interaction.

1. **0:00–0:15 — Problem:** “Jira issues can accidentally expose credentials
   and personal data. Sentinel scans issue text with deterministic patterns.”
2. **0:15–0:35 — Setup:** Show the fake issue description and comment with a
   fake AWS key, GitHub token, JWT-shaped value, and email address.
3. **0:35–1:15 — Scan:** Run `pnpm demo`. Show categories, locations, and
   masked values from the same scanner module used by the Forge resolver.
   Mention that entropy checks can have false positives and unusual formats
   can be missed. This is a local fixture run, not a live Rovo action.
4. **1:15–1:40 — Optional response:** Explain that the deployed `comment-findings`
   action posts only finding categories and locations. Do not claim a comment
   was posted unless you have run that action live.
5. **1:40–2:00 — How it is built:** Show the public repository. Name the Forge
   modules: `rovo:agent`, `action`, and `function`. State that the resolver
   uses local regex and entropy checks, with no LLM calls or external services.
6. **2:00–2:10 — Install:** Show the production install link and say, “Open the
   link, sign in to Atlassian, and install Sentinel on Jira.”
